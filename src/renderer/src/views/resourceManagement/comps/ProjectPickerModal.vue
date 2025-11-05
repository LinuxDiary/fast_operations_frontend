<template>
  <el-dialog v-model="internalVisible" title="选择项目" width="1000px" @close="emit('close')">
    <el-form label-width="100px">
      <el-form-item label="选择项目">
        <el-select v-model="selectedProjectId" placeholder="请选择项目" style="width: 100%">
          <el-option
            v-for="p in projects"
            :key="p.id"
            :label="`${p.name_with_namespace}${p.description ? ' - ' + p.description : ''}`"
            :value="p.id"
          >
          </el-option>
        </el-select>
      </el-form-item>

      <el-form-item label="发布列表" v-if="releases.length > 0">
        <el-table :data="releases" :max-height="600" style="width: 100%" class="released-table">
          <el-table-column type="expand">
            <template #default="{ row }">
              <el-table :data="row.assets?.links ?? []" style="width: 100%">
                <el-table-column prop="id" label="ID" width="90" />
                <el-table-column prop="name" label="名称" />
                <el-table-column label="URL">
                  <template #default="{ row: linkRow }">
                    <el-link :href="linkRow.url" target="_blank" type="primary">{{ linkRow.url }}</el-link>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="120">
                  <template #default>
                    <el-button type="success" size="small">同步</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </template>
          </el-table-column>
          <el-table-column prop="name" label="名称" />
          <el-table-column prop="tag_name" label="标签" />
          <el-table-column label="作者">
            <template #default="{ row }">
              {{ row.author?.name }}
            </template>
          </el-table-column>
        </el-table>
      </el-form-item>
      <el-form-item v-else label="发布列表">
        <el-empty style="margin: 0 auto" description="暂无发布" />
      </el-form-item>
    </el-form>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { rawRequest } from '@/api/raw';
import type { GitLabProject, GitLabRelease } from '@/types/gitlab';

interface Props {
  visible: boolean;
  baseUrl: string;
  accessToken: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{ (e: 'close'): void }>();

const internalVisible = ref<boolean>(props.visible);
const projects = ref<GitLabProject[]>([]);
const selectedProjectId = ref<number | null>(null);
const releases = ref<GitLabRelease[]>([]);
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
      params: {
        page: 1,
        per_page: 100,
      },
    });
    projects.value = res.data;
    console.log('[GitLab] projects response:', res.data);
  } catch (err) {
    console.warn('[GitLab] projects request failed:', err);
  }
};

const fetchReleases = async (): Promise<void> => {
  if (!selectedProjectId.value) return;
  const base = props.baseUrl.trim().replace(/\/+$/, '');
  const url = `${base}/api/v4/projects/${selectedProjectId.value}/releases`;
  try {
    const res = await rawRequest.get<GitLabRelease[]>(url, {
      headers: {
        Authorization: `Bearer ${props.accessToken}`,
      },
    });
    releases.value = res.data;
    console.log('[GitLab] releases response:', res.data);
  } catch (err) {
    console.warn('[GitLab] releases request failed:', err);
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

watch(selectedProjectId, v => {
  if (v) {
    fetchReleases();
  } else {
    releases.value = [];
  }
});
</script>
<style scoped lang="scss">
.released-table {
  :deep(.el-table__body-wrapper) {
    max-height: 600px;
    overflow: auto;
  }
}
</style>
