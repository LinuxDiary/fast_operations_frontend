<template>
  <el-dialog v-model="internalVisible" title="选择项目" width="1200px" @close="emit('close')">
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
              <div class="links-toolbar">
                <el-button type="success" size="small" @click="syncSelected(row)"
                  >同步（{{ getSelectedCount(row) }}）</el-button
                >
              </div>
              <el-table
                :data="row.assets?.links ?? []"
                style="width: 100%"
                @selection-change="sel => onLinkSelectionChange(row, sel)"
              >
                <el-table-column type="selection" width="48" />
                <!-- <el-table-column prop="id" label="ID" width="90" /> -->
                <el-table-column prop="name" label="名称" width="290" />
                <el-table-column label="URL">
                  <template #default="{ row: linkRow }">
                    <el-link :href="linkRow.url" target="_blank" type="primary">{{ linkRow.url }}</el-link>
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
import type { GitLabProject, GitLabRelease, GitLabReleaseAssetLink } from '@/types/gitlab';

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
const selectedProjectName = ref<string>('');
const selectedLinksByRelease = ref<Map<string, Map<number, GitLabReleaseAssetLink>>>(new Map());
const releaseKey = (r: GitLabRelease): string => r.tag_name || r.name;
const getSelectedCount = (r: GitLabRelease): number => {
  const m = selectedLinksByRelease.value.get(releaseKey(r));

  return m ? m.size : 0;
};
const syncSelected = (r: GitLabRelease): void => {
  const m = selectedLinksByRelease.value.get(releaseKey(r));
  console.log('[GitLab] sync selected:', selectedLinksByRelease.value);
  if (!m) return;
  const selected = Array.from(m.values());
  console.log('[GitLab] sync selected:', selected);
};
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
    const p = projects.value.find(item => item.id === v);
    selectedProjectName.value = p ? p.name : '';
    selectedLinksByRelease.value.clear();
  } else {
    releases.value = [];
    selectedProjectName.value = '';
    selectedLinksByRelease.value.clear();
  }
});

const onLinkSelectionChange = (release: GitLabRelease, selected: GitLabReleaseAssetLink[]): void => {
  const map = new Map<number, GitLabReleaseAssetLink>();
  for (const l of selected) {
    map.set(l.id, l);
  }
  selectedLinksByRelease.value.set(releaseKey(release), map);
};
</script>
<style scoped lang="scss">
.released-table {
  :deep(.el-table__body-wrapper) {
    max-height: 600px;
    overflow: auto;
  }
}
.links-toolbar {
  text-align: right;
  margin-bottom: 8px;
  margin-right: 20px;
}
</style>
