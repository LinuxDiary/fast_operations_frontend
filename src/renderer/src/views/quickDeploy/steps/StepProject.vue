<template>
  <div class="step-project">
    <div class="step-section-title">选择项目来源</div>

    <!-- 模式切换 -->
    <el-radio-group v-model="config.projectSource" class="mode-group" @change="onModeChange">
      <el-radio-button value="resource">
        <el-icon style="vertical-align: -2px; margin-right: 4px"><Files /></el-icon>资源管理
      </el-radio-button>
      <el-radio-button value="gitlab">
        <el-icon style="vertical-align: -2px; margin-right: 4px"><Link /></el-icon>GitLab 仓库
      </el-radio-button>
    </el-radio-group>

    <!-- 资源管理模式 -->
    <template v-if="config.projectSource === 'resource'">
      <div v-if="config.selectedResource" class="resource-card">
        <div class="resource-card__icon">
          <el-icon size="24"><Folder /></el-icon>
        </div>
        <div class="resource-card__info">
          <div class="resource-card__name">{{ config.selectedResource.name }}</div>
          <div class="resource-card__path">{{ config.selectedResource.rs_path }}</div>
        </div>
        <el-button type="primary" link @click="pickerVisible = true">重新选择</el-button>
      </div>
      <div v-else class="resource-empty" @click="pickerVisible = true">
        <el-icon size="32" color="var(--el-text-color-placeholder)"><FolderOpened /></el-icon>
        <p>点击选择资源</p>
      </div>
    </template>

    <!-- GitLab 模式 -->
    <template v-else>
      <el-form label-width="90px" label-position="left" class="gitlab-form">
        <el-form-item label="仓库地址" required>
          <el-input
            v-model="config.gitlabUrl"
            placeholder="https://gitlab.example.com/group/repo"
            clearable
            @blur="onRepoUrlBlur"
          />
        </el-form-item>

        <el-form-item label="GitLab 授权">
          <GitLabAuthPanel
            :gitlab-url="gitlabBase"
            :visible="true"
            v-model="config.gitlabToken"
            v-model:client-id="config.gitlabClientId"
            @authorized="onAuthorized"
          />
        </el-form-item>

        <el-form-item v-if="config.gitlabToken" label="选择仓库" required>
          <el-select
            v-model="config.gitlabRepo"
            filterable
            remote
            :remote-method="searchRepos"
            :loading="repoLoading"
            placeholder="输入关键字搜索仓库"
            style="width: 100%"
            @change="onRepoChange"
          >
            <el-option v-for="r in repos" :key="r.id" :label="r.name_with_namespace" :value="r.http_url_to_repo" />
          </el-select>
        </el-form-item>

        <el-form-item v-if="config.gitlabRepo" label="选择分支" required>
          <el-select
            v-model="config.gitlabBranch"
            filterable
            :loading="branchLoading"
            placeholder="请选择分支"
            style="width: 100%"
          >
            <el-option v-for="b in branches" :key="b" :label="b" :value="b" />
          </el-select>
        </el-form-item>
      </el-form>
    </template>

    <!-- 资源选择抽屉 -->
    <ResourcePickerDrawer v-model="pickerVisible" @select="onResourceSelect" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { Files, Link, Folder, FolderOpened } from '@element-plus/icons-vue';
import GitLabAuthPanel from '@/components/GitLabAuthPanel/index.vue';
import ResourcePickerDrawer from '@/components/ResourcePickerDrawer/index.vue';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';

const props = defineProps<{ modelValue: Record<string, any> }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: Record<string, any>): void }>();

// 用代理对象同步到父组件
const config = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

// ── 资源选择 ──────────────────────────────────────────────
const pickerVisible = ref(false);

const onResourceSelect = (row: any) => {
  config.value.selectedResource = row;
  pickerVisible.value = false;
};

// ── GitLab 模式 ───────────────────────────────────────────
// 从仓库地址提取 GitLab 实例根地址
const gitlabBase = computed(() => {
  try { return new URL(config.value.gitlabUrl.trim()).origin; } catch { return ''; }
});

const repos = ref<any[]>([]);
const repoLoading = ref(false);
const branches = ref<string[]>([]);
const branchLoading = ref(false);

const onModeChange = () => {
  // 切换模式时清空另一模式的选择
};

const onRepoUrlBlur = () => {
  // 地址输入完毕，尝试触发 GitLabAuthPanel 自动加载
};

const searchRepos = async (query: string) => {
  if (!config.value.gitlabToken || !gitlabBase.value) return;
  repoLoading.value = true;
  try {
    const data = await gitlabGetJsonWithFallback(
      `${gitlabBase.value}/api/v4/projects?membership=true&search=${encodeURIComponent(query)}&per_page=30`,
      config.value.gitlabToken,
    );
    repos.value = Array.isArray(data) ? data : [];
  } finally {
    repoLoading.value = false;
  }
};

const onAuthorized = (token: string) => {
  config.value.gitlabToken = token;
  searchRepos('');
};

const onRepoChange = async (url: string) => {
  if (!url || !config.value.gitlabToken) return;
  config.value.gitlabBranch = '';
  branchLoading.value = true;
  try {
    // 从仓库 http url 推断 project id（encoded path）
    const projectPath = url.replace(gitlabBase.value + '/', '').replace(/\.git$/, '');
    const encoded = encodeURIComponent(projectPath);
    const data = await gitlabGetJsonWithFallback(
      `${gitlabBase.value}/api/v4/projects/${encoded}/repository/branches?per_page=50`,
      config.value.gitlabToken,
    );
    branches.value = Array.isArray(data) ? data.map((b: any) => b.name) : [];
  } finally {
    branchLoading.value = false;
  }
};

// 授权 token 变化时重新拉取仓库列表
watch(() => config.value.gitlabToken, (token) => {
  if (token && config.value.projectSource === 'gitlab') searchRepos('');
});
</script>

<style scoped lang="scss">
.step-project {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.step-section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.mode-group {
  :deep(.el-radio-button__inner) {
    padding: 8px 20px;
  }
}

.resource-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  background: var(--el-color-primary-light-9);
  border: 1px solid var(--el-color-primary-light-5);
  border-radius: 8px;
  cursor: default;

  &__icon {
    color: var(--el-color-primary);
    flex-shrink: 0;
  }

  &__info {
    flex: 1;
    overflow: hidden;
  }

  &__name {
    font-size: 14px;
    font-weight: 500;
    color: var(--el-text-color-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__path {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-top: 2px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.resource-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 120px;
  border: 2px dashed var(--el-border-color);
  border-radius: 8px;
  cursor: pointer;
  color: var(--el-text-color-placeholder);
  transition: border-color 0.2s, color 0.2s;

  p { margin: 0; font-size: 13px; }

  &:hover {
    border-color: var(--el-color-primary);
    color: var(--el-color-primary);
  }
}

.gitlab-form {
  :deep(.el-form-item__label) {
    font-size: 13px;
  }
}
</style>
