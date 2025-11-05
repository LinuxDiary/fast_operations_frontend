<template>
  <el-dialog v-model="internalVisible" title="选择项目" width="800px" @close="emit('close')">
    <div>已获取到访问令牌，正在请求项目列表…</div>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { rawRequest } from '@/api/raw';
import type { GitLabProject } from '@/types/gitlab';

interface Props {
  visible: boolean;
  baseUrl: string;
  accessToken: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{ (e: 'close'): void }>();

const internalVisible = ref<boolean>(props.visible);
watch(
  () => props.visible,
  v => {
    internalVisible.value = v;
  }
);

const fetchProjects = async (): Promise<void> => {
  const base = props.baseUrl.trim().replace(/\/+$/, '');
  const url = `${base}/api/v4/projects`;
  try {
    const res = await rawRequest.get<GitLabProject[]>(url, {
      headers: {
        Authorization: `Bearer ${props.accessToken}`,
      },
    });
    console.log('[GitLab] projects response:', res.data);
  } catch (err) {
    console.warn('[GitLab] projects request failed:', err);
  }
};

onMounted(() => {
  if (internalVisible.value) {
    fetchProjects();
  }
});

watch(internalVisible, v => {
  if (v) {
    fetchProjects();
  }
});
</script>
