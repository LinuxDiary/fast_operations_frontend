<template>
  <div class="step-project">
  <!-- 只读模式：el-form disabled 会向下传递，禁用所有子表单控件 -->
  <el-form :disabled="readonly">

    <!-- 项目名称 -->
    <div class="field-group">
      <div class="field-label required">项目名称</div>
      <el-input
        v-model="config.projectName"
        placeholder="请输入项目名称，用于标识本次发布项目"
        maxlength="120"
        show-word-limit
        clearable
        style="max-width: 480px"
      />
    </div>

    <!-- 云账号配置 -->
    <div class="field-group">
      <div class="field-label required">云账号与区域</div>
      <div class="account-grid">
        <div class="account-item">
          <div class="account-item__label required">AWS 账号</div>
          <selectAwsAccount v-model="config.awsAccountId" style="width: 100%" />
        </div>
        <div class="account-item">
          <div class="account-item__label required">Cloudflare 账号</div>
          <SelectAccount
            v-model="config.cfAccountId"
            :accountType="'cloudflare'"
            type="id"
            style="width: 100%"
          />
        </div>
        <div class="account-item">
          <div class="account-item__label required">AWS 区域</div>
          <el-select
            v-model="config.awsRegion"
            filterable
            placeholder="请选择区域"
            style="width: 100%"
          >
            <el-option
              v-for="r in awsRegions"
              :key="r.value"
              :label="`${r.label}（${r.value}）`"
              :value="r.value"
            />
          </el-select>
        </div>
      </div>
    </div>

    <!-- 项目来源 -->
    <div class="sources-area">
      <div class="sources-header">
        <div class="field-label required">项目来源</div>
        <span class="sources-hint">可同时添加多个资源路径或 GitLab 仓库</span>
      </div>

      <div v-if="config.sources.length === 0" class="sources-empty">
        <el-icon size="32" color="var(--el-text-color-placeholder)"><FolderOpened /></el-icon>
        <p>请至少添加一个项目来源</p>
      </div>

      <div v-else class="source-list">
        <div v-for="(src, idx) in config.sources" :key="idx" class="source-item">
          <div class="source-item__icon">
            <el-icon v-if="src.type === 'resource'" size="18" color="var(--el-color-primary)"><Files /></el-icon>
            <el-icon v-else size="18" color="var(--el-color-warning)"><Link /></el-icon>
          </div>
          <div class="source-item__info">
            <div class="source-item__type">
              <el-tag :type="src.type === 'resource' ? 'primary' : 'warning'" size="small" effect="plain">
                {{ src.type === 'resource' ? '资源管理' : 'GitLab 仓库' }}
              </el-tag>
            </div>
            <div class="source-item__name">{{ src.name || src.repo_url || src.path }}</div>
            <div v-if="src.type === 'gitlab' && src.default_branch" class="source-item__sub">
              分支：{{ src.default_branch }}
            </div>
            <div v-if="src.type === 'resource' && src.path" class="source-item__sub">
              路径：{{ src.path }}
            </div>
          </div>
          <el-button type="danger" link size="small" @click="removeSource(idx)">
            <el-icon><Delete /></el-icon>
          </el-button>
        </div>
      </div>

      <div class="add-actions">
        <el-button size="small" @click="showAddResource = true">
          <el-icon><Plus /></el-icon>添加资源管理项目
        </el-button>
        <el-button size="small" @click="openAddGitlab">
          <el-icon><Plus /></el-icon>添加 GitLab 仓库
        </el-button>
      </div>
    </div>

    <!-- 资源选择抽屉 -->
    <ResourcePickerDrawer v-model="showAddResource" @select="onResourceSelect" />

    <!-- 添加 GitLab 仓库对话框 -->
    <el-dialog
      v-model="showGitlabDialog"
      title="添加 GitLab 仓库"
      width="560px"
      :close-on-click-modal="false"
      @close="resetGitlabForm"
    >
      <el-form :model="gitlabForm" label-width="90px" label-position="left">
        <!-- 授权面板：无需提前填写地址，自动发现上次账号 -->
          <GitLabAuthPanel
            :visible="showGitlabDialog"
            :auto-discover="false"
            v-model="gitlabForm.token"
            v-model:repository="gitlabForm.repo_url"
            v-model:client-id="gitlabForm.clientId"
            @authorized="onGitlabAuthorized"
            @onRepoChange="onRepoChange"
          />

        <!-- 授权成功后才显示仓库和分支选择 -->
        <template v-if="gitlabForm.token">
          <!-- <el-form-item label="仓库搜索">
            <el-select
              v-model="gitlabForm.repo_url"
              filterable
              remote
              :remote-method="searchRepos"
              :loading="repoLoading"
              placeholder="输入关键字搜索，或直接展开选择"
              style="width: 100%"
              value-key="http_url_to_repo"
              @focus="onRepoSelectFocus"
              @change="onRepoChange"
            >
              <el-option
                v-for="r in repos"
                :key="r.id"
                :label="r.name_with_namespace"
                :value="r.http_url_to_repo"
              />
            </el-select>
          </el-form-item> -->

          <el-form-item v-if="gitlabForm.repo_url" label="默认分支">
            <el-select
              v-model="gitlabForm.default_branch"
              filterable
              allow-create
              :loading="branchLoading"
              placeholder="选择或输入分支名"
              style="width: 100%"
            >
              <el-option v-for="b in branches" :key="b" :label="b" :value="b" />
            </el-select>
          </el-form-item>
        </template>

        <!-- 未授权提示 -->
        <el-form-item v-else label=" ">
          <el-text type="info" size="small">完成 GitLab 授权后即可选择仓库和分支</el-text>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showGitlabDialog = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!gitlabForm.token || !gitlabForm.repo_url"
          @click="confirmAddGitlab"
        >确认添加</el-button>
      </template>
    </el-dialog>

  </el-form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { FolderOpened, Files, Link, Delete, Plus } from '@element-plus/icons-vue';
import GitLabAuthPanel from '@/components/GitLabAuthPanel/index.vue';
import ResourcePickerDrawer from '@/components/ResourcePickerDrawer/index.vue';
import SelectAccount from '@/components/selectAccount/index.vue';
import selectAwsAccount from '@/components/selectAwsAccount/index.vue';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';
import { AWS_REGION_MAP } from '@/utils/aws-regions';

const props = defineProps<{ modelValue: Record<string, any>; readonly?: boolean }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: Record<string, any>): void }>();

const config = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

// ── AWS 区域列表 ──────────────────────────────────────────
const awsRegions = Object.entries(AWS_REGION_MAP).map(([value, label]) => ({ value, label }));

// ── 资源管理来源 ──────────────────────────────────────────
const showAddResource = ref(false);

const onResourceSelect = (row: any) => {
  config.value.sources.push({
    type: 'resource',
    name: row.name || row.rs_path,
    path: row.rs_path ?? row.path ?? '',
  });
  showAddResource.value = false;
};

// ── GitLab 来源 ───────────────────────────────────────────
const showGitlabDialog = ref(false);
const gitlabForm = ref({ repo_url: '', token: '', clientId: '', default_branch: '' });
const repos = ref<any[]>([]);
const repoLoading = ref(false);
const branches = ref<string[]>([]);
const branchLoading = ref(false);

// 从 token 存储的 base_url 推断实例地址（由 GitLabAuthPanel 内部的 LAST_BASE_KEY 决定）
const gitlabBase = computed(() => {
  const { repo_url } = gitlabForm.value;
  try { return new URL(repo_url.trim()).origin; } catch { return ''; }
});

const openAddGitlab = () => { resetGitlabForm(); showGitlabDialog.value = true; };
const resetGitlabForm = () => {
  gitlabForm.value = { repo_url: '', token: '', clientId: '', default_branch: '' };
  repos.value = [];
  branches.value = [];
};

// token 就绪后（新授权或缓存自动加载）拉取全量仓库列表
const loadAllRepos = async () => {
  const lastBase = localStorage.getItem('projectV2.gitlabToken.lastBase') ?? '';
  if (!lastBase || !gitlabForm.value.token) return;
  await searchRepos('', lastBase);
};

const onGitlabAuthorized = async (token: string) => {
  gitlabForm.value.token = token;
  await loadAllRepos();
};

// token 从缓存自动填充时（v-model 更新），同样触发加载
watch(() => gitlabForm.value.token, (val) => {
  if (val && repos.value.length === 0) nextTick(loadAllRepos);
});

// 下拉框打开时，若仓库列表为空则补一次全量请求
const onRepoSelectFocus = () => {
  if (repos.value.length === 0) loadAllRepos();
};

const searchRepos = async (query: string, baseOverride?: string) => {
  // gitlabBase 在仓库未选中时为空，fallback 到上次授权缓存的实例地址
  const base = baseOverride || gitlabBase.value || localStorage.getItem('projectV2.gitlabToken.lastBase') || '';
  const { token } = gitlabForm.value;
  if (!base || !token) return;
  repoLoading.value = true;
  try {
    const data = await gitlabGetJsonWithFallback(
      `${base}/api/v4/projects?membership=true&search=${encodeURIComponent(query)}&per_page=100`,
      token,
    );
    repos.value = Array.isArray(data) ? data : [];
  } finally {
    repoLoading.value = false;
  }
};

const onRepoChange = async (url: string) => {
  if (!url || !gitlabForm.value.token) return;
  gitlabForm.value.default_branch = '';
  branchLoading.value = true;
  try {
    const base = new URL(url.trim()).origin;
    const projectPath = url.replace(base + '/', '').replace(/\.git$/, '');
    const data = await gitlabGetJsonWithFallback(
      `${base}/api/v4/projects/${encodeURIComponent(projectPath)}/repository/branches?per_page=50`,
      gitlabForm.value.token,
    );
    branches.value = Array.isArray(data) ? data.map((b: any) => b.name) : [];
    if (branches.value.length > 0) {
      gitlabForm.value.default_branch =
        branches.value.find((b) => b === 'main' || b === 'master') ?? branches.value[0];
    }
  } finally {
    branchLoading.value = false;
  }
};

const confirmAddGitlab = () => {
  if (!gitlabForm.value.repo_url || !gitlabForm.value.token) return;
  const repoName = gitlabForm.value.repo_url.split('/').pop()?.replace(/\.git$/, '') || gitlabForm.value.repo_url;
  config.value.sources.push({
    type: 'gitlab',
    name: repoName,
    repo_url: gitlabForm.value.repo_url,
    default_branch: gitlabForm.value.default_branch || 'main',
    token: gitlabForm.value.token,
  });
  if (gitlabForm.value.token) config.value.gitlabToken = gitlabForm.value.token;
  showGitlabDialog.value = false;
};

const removeSource = (idx: number) => { config.value.sources.splice(idx, 1); };
</script>

<style scoped lang="scss">
.step-project {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);

  &.required::before {
    content: '* ';
    color: var(--el-color-danger);
  }
}

// 3列 grid，小屏降为2列
.account-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;

  @media (max-width: 800px) {
    grid-template-columns: repeat(2, 1fr);
  }
}

.account-item {
  display: flex;
  flex-direction: column;
  gap: 6px;

  &__label {
    font-size: 12px;
    color: var(--el-text-color-secondary);

    &.required::before {
      content: '* ';
      color: var(--el-color-danger);
    }
  }
}

.sources-area {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sources-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sources-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.sources-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 90px;
  border: 2px dashed var(--el-border-color);
  border-radius: 8px;
  color: var(--el-text-color-placeholder);

  p { margin: 0; font-size: 13px; }
}

.source-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.source-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  background: var(--el-fill-color-extra-light);
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  transition: border-color 0.2s;

  &:hover { border-color: var(--el-border-color); }

  &__icon { flex-shrink: 0; margin-top: 2px; }

  &__info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  &__type { display: flex; }

  &__name {
    font-size: 13px;
    font-weight: 500;
    color: var(--el-text-color-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__sub {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.add-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
</style>
