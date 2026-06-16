<template>
  <div class="gitlab-branch-select">
    <el-select
      :model-value="modelValue"
      filterable
      allow-create
      default-first-option
      :loading="loading"
      :disabled="disabled"
      :placeholder="placeholder"
      style="width: 100%"
      @visible-change="handleVisibleChange"
      @update:model-value="value => emit('update:modelValue', value)"
    >
      <el-option v-for="branch in branches" :key="branch" :label="branch" :value="branch" />
    </el-select>
    <el-button :loading="loading" :disabled="disabled || !canFetch" @click="fetchBranches">刷新</el-button>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';

const FIXED_GITLAB_BASE = 'https://team.superbullb.com';

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    repository?: string;
    token?: string;
    gitlabUrl?: string;
    fixedProjectV2?: boolean;
    disabled?: boolean;
    placeholder?: string;
  }>(),
  {
    modelValue: '',
    repository: '',
    token: '',
    gitlabUrl: '',
    fixedProjectV2: true,
    disabled: false,
    placeholder: '选择或输入分支名',
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const branches = ref<string[]>([]);
const loading = ref(false);
const loadedRepo = ref('');

const base = computed(() => {
  if (props.fixedProjectV2) return FIXED_GITLAB_BASE;
  const explicit = props.gitlabUrl.trim().replace(/\/+$/, '');
  if (explicit) return explicit;
  try {
    return new URL(props.repository.trim()).origin;
  } catch {
    return '';
  }
});

const canFetch = computed(() => Boolean(base.value && props.repository.trim() && props.token.trim()));

const projectPath = computed(() => {
  try {
    return new URL(props.repository.trim()).pathname.replace(/^\//, '').replace(/\.git$/, '');
  } catch {
    return '';
  }
});

const fetchBranches = async () => {
  if (!canFetch.value) return;
  if (!projectPath.value) {
    ElMessage.warning('无法解析仓库地址');
    return;
  }

  loading.value = true;
  try {
    const url = `${base.value}/api/v4/projects/${encodeURIComponent(projectPath.value)}/repository/branches`;
    const data = await gitlabGetJsonWithFallback<{ name: string }[]>(url, props.token, { per_page: 100 });
    branches.value = data.map(item => item.name).filter(Boolean);
    loadedRepo.value = props.repository;
    if (!props.modelValue && branches.value.length) {
      emit('update:modelValue', branches.value.includes('main') ? 'main' : branches.value[0]);
    }
  } catch {
    branches.value = [];
    ElMessage.error('拉取分支列表失败，请检查仓库地址和授权');
  } finally {
    loading.value = false;
  }
};

const handleVisibleChange = (visible: boolean) => {
  if (!visible) return;
  if (loadedRepo.value === props.repository && branches.value.length > 0) return;
  void fetchBranches();
};

watch(
  () => [props.repository, props.token, base.value],
  () => {
    branches.value = [];
    loadedRepo.value = '';
  }
);
</script>

<style scoped lang="scss">
.gitlab-branch-select {
  width: 100%;
  display: flex;
  gap: 8px;
}
</style>
