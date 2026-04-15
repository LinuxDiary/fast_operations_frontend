<template>
  <div class="step-project">
    <!-- 项目名称 -->
    <div class="field-group">
      <div class="field-label required">项目名称</div>
      <el-input
        v-model="config.projectName"
        placeholder="请输入项目名称，用于标识本次部署"
        maxlength="120"
        show-word-limit
        clearable
        style="max-width: 480px"
      />
    </div>

    <!-- 已添加的源列表 -->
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
          <el-button type="danger" link size="small" class="source-item__remove" @click="removeSource(idx)">
            <el-icon><Delete /></el-icon>
          </el-button>
        </div>
      </div>

      <!-- 添加按钮 -->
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
        <el-form-item label="仓库地址" required>
          <el-input
            v-model="gitlabForm.repo_url"
            placeholder="https://gitlab.example.com/group/repo"
            clearable
          />
        </el-form-item>

        <el-form-item label="GitLab 授权">
          <GitLabAuthPanel
            :gitlab-url="gitlabBase"
            :visible="showGitlabDialog"
            v-model="gitlabForm.token"
            v-model:client-id="gitlabForm.clientId"
            @authorized="onGitlabAuthorized"
          />
        </el-form-item>

        <el-form-item label="默认分支">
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
      </el-form>

      <template #footer>
        <el-button @click="showGitlabDialog = false">取消</el-button>
        <el-button type="primary" :disabled="!gitlabForm.repo_url" @click="confirmAddGitlab">确认添加</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { FolderOpened, Files, Link, Delete, Plus } from '@element-plus/icons-vue';
import GitLabAuthPanel from '@/components/GitLabAuthPanel/index.vue';
import ResourcePickerDrawer from '@/components/ResourcePickerDrawer/index.vue';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';

const props = defineProps<{ modelValue: Record<string, any> }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: Record<string, any>): void }>();

const config = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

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
const branches = ref<string[]>([]);
const branchLoading = ref(false);

// 从仓库地址提取 GitLab 实例根地址
const gitlabBase = computed(() => {
  try { return new URL(gitlabForm.value.repo_url.trim()).origin; } catch { return ''; }
});

const openAddGitlab = () => {
  resetGitlabForm();
  showGitlabDialog.value = true;
};

const resetGitlabForm = () => {
  gitlabForm.value = { repo_url: '', token: '', clientId: '', default_branch: '' };
  branches.value = [];
};

const onGitlabAuthorized = async (token: string) => {
  gitlabForm.value.token = token;
  await loadBranches();
};

const loadBranches = async () => {
  const { repo_url, token } = gitlabForm.value;
  if (!repo_url || !token) return;
  branchLoading.value = true;
  try {
    const base = new URL(repo_url.trim()).origin;
    const projectPath = repo_url.replace(base + '/', '').replace(/\.git$/, '');
    const encoded = encodeURIComponent(projectPath);
    const data = await gitlabGetJsonWithFallback(
      `${base}/api/v4/projects/${encoded}/repository/branches?per_page=50`,
      token,
    );
    branches.value = Array.isArray(data) ? data.map((b: any) => b.name) : [];
    if (branches.value.length > 0 && !gitlabForm.value.default_branch) {
      gitlabForm.value.default_branch = branches.value.find((b) => b === 'main' || b === 'master') ?? branches.value[0];
    }
  } finally {
    branchLoading.value = false;
  }
};

// 仓库地址填写后自动加载分支（如果已有 token）
watch(() => gitlabForm.value.repo_url, () => {
  if (gitlabForm.value.token) loadBranches();
});

const confirmAddGitlab = () => {
  if (!gitlabForm.value.repo_url) return;
  const repoName = gitlabForm.value.repo_url.split('/').pop()?.replace(/\.git$/, '') || gitlabForm.value.repo_url;
  config.value.sources.push({
    type: 'gitlab',
    name: repoName,
    repo_url: gitlabForm.value.repo_url,
    default_branch: gitlabForm.value.default_branch || 'main',
    // token 存在内存中，提交时从 config 读取
    token: gitlabForm.value.token,
  });
  // 只要有一个 gitlab token 就存到顶层（后端只需一个 token）
  if (gitlabForm.value.token) {
    config.value.gitlabToken = gitlabForm.value.token;
  }
  showGitlabDialog.value = false;
};

// ── 移除来源 ──────────────────────────────────────────────
const removeSource = (idx: number) => {
  config.value.sources.splice(idx, 1);
};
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

  &__icon {
    flex-shrink: 0;
    margin-top: 2px;
  }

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

  &__remove {
    flex-shrink: 0;
    margin-top: 2px;
  }
}

.add-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
</style>
