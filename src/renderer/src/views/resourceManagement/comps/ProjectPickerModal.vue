<template>
  <el-dialog v-model="internalVisible" title="选择项目" width="1200px" @close="emit('close')">
    <el-form label-width="100px">
      <el-form-item label="选择项目">
        <el-select v-model="selectedProjectId" placeholder="请选择项目" style="width: 100%" filterable clearable>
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
        <el-table
          :data="releases"
          :max-height="600"
          style="width: 100%"
          class="released-table"
          :row-key="row => releaseKey(row)"
          v-model:expand-row-keys="expandedRowKeys"
          :key="'project-' + (selectedProjectId ?? 0)"
        >
          <el-table-column type="expand">
            <template #default="{ row }">
              <div class="links-toolbar">
                <el-button
                  type="success"
                  size="small"
                  :disabled="getSelectedCount(row) === 0 || syncingReleases.has(releaseKey(row))"
                  :loading="syncingReleases.has(releaseKey(row))"
                  @click="syncSelected(row)"
                >
                  同步（{{ getSelectedCount(row) }}）
                </el-button>
              </div>
              <el-table
                :data="getAssetRows(row)"
                style="width: 100%"
                row-key="id"
                :reserve-selection="true"
                :key="releaseKey(row) + '-inner'"
                @selection-change="sel => onAssetSelectionChange(row, sel)"
              >
                <el-table-column type="selection" width="48" />
                <!-- <el-table-column prop="id" label="ID" width="90" /> -->
                <el-table-column prop="name" label="名称" width="290" />
                <el-table-column label="URL" class-name="url-col">
                  <template #default="{ row: linkRow }">
                    <el-link :href="linkRow.url" target="_blank" type="primary">{{ linkRow.url }}</el-link>
                  </template>
                </el-table-column>
                <el-table-column label="进度" width="280">
                  <template #default="{ row: linkRow }">
                    <div class="progress-cell">
                      <div class="progress-line">
                        <span class="progress-label">下载</span>
                        <el-progress :percentage="getProgressPercent(row, linkRow.id, 'download')" :show-text="false" />
                        <span class="progress-info">{{ getProgressInfo(row, linkRow.id, 'download') }}</span>
                      </div>
                      <div class="progress-line">
                        <span class="progress-label">上传</span>
                        <el-progress :percentage="getProgressPercent(row, linkRow.id, 'upload')" :show-text="false" />
                        <span class="progress-info">{{ getProgressInfo(row, linkRow.id, 'upload') }}</span>
                      </div>
                    </div>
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
import { ref, watch, onMounted, reactive } from 'vue';
import { rawRequest } from '@/api/raw';
import type { GitLabProject, GitLabRelease, LinkSyncProgress, SelectedAsset } from '@/types/gitlab';
import { resourceSpace } from '@/api/internal';
import { ElMessage } from 'element-plus';
import { routeInterceptor } from '@/utils/routeInterceptor';
import { normalizePath, joinPath } from '@/utils/path';
import { fileNameFromUrl } from '@/utils/url';
import { gitlabGetJsonWithFallback, gitlabFetchWithFallback } from '@/utils/gitlab';
import type { CreateResourceParams } from '@/types/typeTeam/resource-management';
import { useUserStore } from '@/stores/user';

interface Props {
  visible: boolean;
  baseUrl: string;
  accessToken: string;
  rootPath?: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'synced', path: string): void }>();

const internalVisible = ref<boolean>(props.visible);
const projects = ref<GitLabProject[]>([]);
const selectedProjectId = ref<number | null>(null);
const releases = ref<GitLabRelease[]>([]);
const selectedProjectName = ref<string>('');
const selectedAssetsByRelease = ref<Map<string, Map<number, SelectedAsset>>>(new Map());
const syncingReleases = reactive(new Map<string, boolean>());
const linkProgress = ref<Map<string, Map<number, LinkSyncProgress>>>(new Map());
const expandedRowKeys = ref<string[]>([]);
// 缓存每个发布的资源行，保持数组引用稳定，避免选择状态重置
const assetRowsByRelease = ref<Map<string, SelectedAsset[]>>(new Map());
const releaseKey = (r: GitLabRelease): string => `${selectedProjectId.value ?? 0}::${r.tag_name || r.name}`;
const getSelectedCount = (r: GitLabRelease): number => {
  const m = selectedAssetsByRelease.value.get(releaseKey(r));

  return m ? m.size : 0;
};
// 获取/更新进度存储
const ensureLinkProgress = (relKey: string, linkId: number): LinkSyncProgress => {
  if (!linkProgress.value.has(relKey)) {
    linkProgress.value.set(relKey, new Map<number, LinkSyncProgress>());
  }
  const mp = linkProgress.value.get(relKey)!;
  if (!mp.has(linkId)) {
    mp.set(linkId, {
      downloadProgress: 0,
      downloadLoaded: 0,
      downloadTotal: 0,
      downloadSpeed: 0,
      uploadProgress: 0,
      uploadLoaded: 0,
      uploadTotal: 0,
      uploadSpeed: 0,
      status: 'idle',
    });
  }
  return mp.get(linkId)!;
};

const getProgressPercent = (release: GitLabRelease, linkId: number, type: 'download' | 'upload'): number => {
  const relKey = releaseKey(release);
  const mp = linkProgress.value.get(relKey);
  const info = mp?.get(linkId);
  if (!info) return 0;
  return type === 'download' ? info.downloadProgress : info.uploadProgress;
};

const formatSize = (n: number): string => {
  if (n <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(n) / Math.log(1024));
  return `${(n / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
};

const getProgressInfo = (release: GitLabRelease, linkId: number, type: 'download' | 'upload'): string => {
  const relKey = releaseKey(release);
  const info = linkProgress.value.get(relKey)?.get(linkId);
  if (!info) return '';
  if (type === 'download') {
    const speed = info.downloadSpeed > 0 ? `${formatSize(info.downloadSpeed)}/s` : '';
    return `${formatSize(info.downloadLoaded)} / ${formatSize(info.downloadTotal)} ${speed}`.trim();
  } else {
    const speed = info.uploadSpeed > 0 ? `${formatSize(info.uploadSpeed)}/s` : '';
    return `${formatSize(info.uploadLoaded)} / ${formatSize(info.uploadTotal)} ${speed}`.trim();
  }
};

// 复用父组件思路：XMLHttpRequest 上传进度
const uploadFileWithProgress = async (
  file: File,
  path: string,
  abortController?: AbortController,
  onProgress?: (loaded: number, total: number, speed: number) => void
): Promise<API.Response> => {
  const startTime = Date.now();
  let lastLoaded = 0;
  let lastTime = startTime;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', event => {
      if (event.lengthComputable && onProgress) {
        const currentTime = Date.now();
        const timeDiff = currentTime - lastTime;
        const loadedDiff = event.loaded - lastLoaded;
        const speed = timeDiff > 0 ? (loadedDiff / timeDiff) * 1000 : 0;
        onProgress(event.loaded, event.total, speed);
        lastLoaded = event.loaded;
        lastTime = currentTime;
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const result = JSON.parse(xhr.responseText);
          resolve(result);
        } catch {
          resolve(xhr.responseText as unknown as API.Response);
        }
      } else {
        reject(new Error(`上传失败: ${xhr.status} ${xhr.statusText}`));
      }
    });

    xhr.addEventListener('error', () => reject(new Error('网络错误')));
    xhr.addEventListener('abort', () => {
      const error = new Error('上传已取消');
      (error as Error).name = 'AbortError';
      reject(error);
    });

    if (abortController) {
      abortController.signal.addEventListener('abort', () => xhr.abort());
    }

    const baseURL = routeInterceptor.getBaseURL();
    const uploadURL = `${baseURL}/resource-spaces/upload`;
    xhr.open('POST', uploadURL);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.setRequestHeader('X-Filename', encodeURIComponent(file.name));
    xhr.setRequestHeader('X-Filesize', String(file.size));
    xhr.setRequestHeader('X-Filepath', encodeURIComponent(path));
    // 设置授权头（XMLHttpRequest不走axios拦截器）
    const store = useUserStore();
    xhr.setRequestHeader('Authorization', store.token);
    xhr.send(file);
  });
};

// 通过 fetch 下载 GitLab 资源，并返回 File
const downloadToFile = async (
  url: string,
  fileName: string,
  onProgress?: (loaded: number, total: number, speed: number) => void
): Promise<File> => {
  const response = await gitlabFetchWithFallback(url, props.accessToken);
  if (!response.ok) throw new Error(`下载失败: ${response.status} ${response.statusText}`);

  const contentLength = response.headers.get('content-length');
  const total = contentLength ? parseInt(contentLength, 10) : 0;
  const reader = response.body?.getReader();
  if (!reader) throw new Error('无法获取响应流');

  const startTime = Date.now();
  let lastLoaded = 0;
  let lastTime = startTime;

  const chunks: Uint8Array[] = [];
  let loaded = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    if (onProgress) {
      const currentTime = Date.now();
      const timeDiff = currentTime - lastTime;
      if (timeDiff >= 300) {
        const loadedDiff = loaded - lastLoaded;
        const speed = Math.round((loadedDiff / timeDiff) * 1000);
        onProgress(loaded, total, speed);
        lastLoaded = loaded;
        lastTime = currentTime;
      }
    }
  }

  const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }

  const contentType = response.headers.get('content-type') || 'application/octet-stream';
  const blob = new Blob([result], { type: contentType });
  const file = new File([blob], fileName, { type: contentType });
  return file;
};

// 检查父路径下是否已存在同名文件夹，存在则跳过创建
const ensureFolderExists = async (name: string, parentPath: string): Promise<void> => {
  const normalizedParent = normalizePath(parentPath, {
    leadingSlash: true,
    ensureTrailingSlash: true,
    dedupeSlashes: true,
  });
  const targetPath = joinPath(normalizedParent, name, { ensureTrailingSlash: true });
  try {
    const listRes = await resourceSpace.getResourceList({ rs_path: normalizedParent, page: 1, pageSize: 999 });
    const exists = Array.isArray(listRes?.list)
      ? (listRes.list as API.ResourceInfo[]).some(item => item.rs_name === name || item.rs_path === targetPath)
      : false;
    if (!exists) {
      const params: CreateResourceParams = {
        rs_name: name,
        rs_path: targetPath,
        rs_description: '同步资源',
      };
      await resourceSpace.createResource(params);
    }
  } catch {
    // 查询/创建异常时不阻断后续流程（可能后端已存在）
  }
};

const syncSelected = async (r: GitLabRelease): Promise<void> => {
  const m = selectedAssetsByRelease.value.get(releaseKey(r));
  if (!m || m.size === 0) return;
  const relKey = releaseKey(r);
  syncingReleases.set(relKey, true);

  const rootPath = normalizePath(props.rootPath || '/gitlabStorehouse/', { ensureTrailingSlash: true });
  const parentProjectPath = joinPath(rootPath, selectedProjectName.value, { ensureTrailingSlash: true });
  const targetFolderPath = joinPath(parentProjectPath, r.tag_name, { ensureTrailingSlash: true });

  // 先确保父级与当前发布目录存在（存在则不创建）
  await ensureFolderExists(selectedProjectName.value, rootPath);
  await ensureFolderExists(r.tag_name, parentProjectPath);

  const selected = Array.from(m.values());

  try {
    await Promise.all(
      selected.map(async asset => {
        const prog = ensureLinkProgress(relKey, asset.id);
        prog.status = 'downloading';

        // 下载
        const file = await downloadToFile(asset.url, asset.name, (loaded, total, speed) => {
          const p = total > 0 ? Math.round((loaded / total) * 100) : 0;
          prog.downloadLoaded = loaded;
          prog.downloadTotal = total;
          prog.downloadSpeed = speed;
          prog.downloadProgress = p;
        });

        // 上传
        prog.status = 'uploading';
        const abortController = new AbortController();
        await uploadFileWithProgress(file, targetFolderPath, abortController, (loaded, total, speed) => {
          const p = total > 0 ? Math.round((loaded / total) * 100) : 0;
          prog.uploadLoaded = loaded;
          prog.uploadTotal = total;
          prog.uploadSpeed = speed;
          prog.uploadProgress = p;
        });

        prog.status = 'done';
      })
    );

    ElMessage.success('同步完成');
    emit('synced', targetFolderPath);
  } catch (err) {
    console.error('[GitLab] 同步失败:', err);
    ElMessage.error('同步失败,文件缺失');
    // emit('synced', targetFolderPath);
  } finally {
    syncingReleases.delete(relKey);
  }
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
    const data = await gitlabGetJsonWithFallback<GitLabProject[]>(url, props.accessToken, {
      page: 1,
      per_page: 100,
    });
    console.log(data)
    projects.value = data;
    console.log('[GitLab] projects response:', data);
  } catch (err) {
    console.warn('[GitLab] projects request failed:', err);
  }
};

const fetchReleases = async (): Promise<void> => {
  if (!selectedProjectId.value) return;
  const base = props.baseUrl.trim().replace(/\/+$/, '');
  const url = `${base}/api/v4/projects/${selectedProjectId.value}/releases`;
  try {
    const data = await gitlabGetJsonWithFallback<GitLabRelease[]>(url, props.accessToken, {
      page: 1,
      per_page: 100,
    });
    releases.value = data;
    expandedRowKeys.value = [];
    console.log('[GitLab] releases response:', data);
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
    selectedAssetsByRelease.value.clear();
    assetRowsByRelease.value.clear();
    linkProgress.value.clear();
    syncingReleases.clear();
    expandedRowKeys.value = [];
  } else {
    releases.value = [];
    selectedProjectName.value = '';
    selectedAssetsByRelease.value.clear();
    assetRowsByRelease.value.clear();
    linkProgress.value.clear();
    syncingReleases.clear();
    expandedRowKeys.value = [];
  }
});

const getAssetRows = (release: GitLabRelease): SelectedAsset[] => {
  const key = releaseKey(release);
  const cached = assetRowsByRelease.value.get(key);
  if (cached) return cached;

  const assets = release.assets;
  if (!assets) {
    assetRowsByRelease.value.set(key, []);
    return [];
  }

  const linkList = Array.isArray(assets.links) ? assets.links : [];
  if (linkList.length > 0) {
    const rows = linkList.map(l => ({ id: l.id, name: l.name, url: l.url, kind: 'link' as const }));
    assetRowsByRelease.value.set(key, rows);
    return rows;
  }

  const sourceList = Array.isArray(assets.sources) ? assets.sources : [];
  const rows = sourceList.map((s, idx) => ({
    id: idx + 1,
    name: fileNameFromUrl(s.url),
    url: s.url,
    kind: 'source' as const,
  }));
  assetRowsByRelease.value.set(key, rows);
  return rows;
};

const onAssetSelectionChange = (release: GitLabRelease, selected: SelectedAsset[]): void => {
  const map = new Map<number, SelectedAsset>();
  for (const item of selected) {
    map.set(item.id, item);
  }
  selectedAssetsByRelease.value.set(releaseKey(release), map);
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
/* 仅让 URL 列支持自动换行，避免溢出 */
:deep(.url-col .cell) {
  white-space: normal;
  word-break: break-all;
  line-height: 20px;
}
</style>
