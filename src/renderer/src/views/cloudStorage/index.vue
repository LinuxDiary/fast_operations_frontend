<template>
  <div class="page-container cloud-storage">
    <!-- 顶部工具栏：面包屑导航 + 操作按钮 -->
    <div class="storage-toolbar">
      <el-breadcrumb separator="/">
        <el-breadcrumb-item>
          <span class="path-link" @click="navigateTo('')">根目录</span>
        </el-breadcrumb-item>
        <el-breadcrumb-item v-for="(seg, idx) in pathSegments" :key="idx">
          <span
            class="path-link"
            :class="{ 'path-current': idx === pathSegments.length - 1 }"
            @click="navigateTo(pathSegments.slice(0, idx + 1).join('/') + '/')"
          >{{ seg }}</span>
        </el-breadcrumb-item>
      </el-breadcrumb>

      <div class="toolbar-actions">
        <el-button :loading="loading" @click="loadList">刷新</el-button>
        <el-button type="primary" @click="triggerUpload" :loading="uploading">
          上传文件
        </el-button>
        <!-- 隐藏的文件选择器，支持多选 -->
        <input
          ref="fileInputRef"
          type="file"
          multiple
          style="display: none"
          @change="handleFileSelected"
        />
      </div>
    </div>

    <!-- 上传进度提示 -->
    <div v-if="uploadQueue.length > 0" class="upload-progress-bar">
      <el-alert type="info" :closable="false" show-icon>
        <template #default>
          正在上传 {{ uploadQueue.length }} 个文件...
          <el-progress
            :percentage="uploadProgress"
            :stroke-width="6"
            style="margin-top: 6px"
          />
        </template>
      </el-alert>
    </div>

    <!-- 文件列表 -->
    <el-table
      :data="objects"
      v-loading="loading"
      style="width: 100%"
      height="calc(100vh - 220px)"
      row-key="key"
    >
      <el-table-column width="40">
        <template #default="{ row }">
          <el-icon v-if="row.type === 'folder'" class="icon-folder"><Folder /></el-icon>
          <el-icon v-else class="icon-file"><Document /></el-icon>
        </template>
      </el-table-column>

      <el-table-column label="名称" min-width="300">
        <template #default="{ row }">
          <span
            v-if="row.type === 'folder'"
            class="folder-name"
            @click="enterFolder(row.key)"
          >{{ folderDisplayName(row.key) }}</span>
          <span v-else class="file-name">{{ fileDisplayName(row.key) }}</span>
        </template>
      </el-table-column>

      <el-table-column label="大小" width="120">
        <template #default="{ row }">
          <span v-if="row.type === 'file'">{{ formatSize(row.size) }}</span>
          <span v-else class="text-muted">—</span>
        </template>
      </el-table-column>

      <el-table-column label="修改时间" width="200">
        <template #default="{ row }">
          <span v-if="row.lastModified">{{ formatDate(row.lastModified) }}</span>
          <span v-else class="text-muted">—</span>
        </template>
      </el-table-column>

      <el-table-column label="操作" width="160" fixed="right">
        <template #default="{ row }">
          <div class="row-actions" v-if="row.type === 'file'">
            <el-button size="small" type="primary" plain @click="handleDownload(row)">下载</el-button>
            <el-popconfirm title="确定删除此文件？" @confirm="handleDelete(row)">
              <template #reference>
                <el-button size="small" type="danger" plain>删除</el-button>
              </template>
            </el-popconfirm>
          </div>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { Folder, Document } from '@element-plus/icons-vue';
import { s3Storage } from '@/api';

interface S3Object {
  key: string;
  type: 'folder' | 'file';
  size?: number;
  lastModified?: string;
}

const loading = ref(false);
const uploading = ref(false);
const objects = ref<S3Object[]>([]);
// 当前目录前缀，空字符串表示根目录，子目录以 / 结尾
const currentPrefix = ref('');
const fileInputRef = ref<HTMLInputElement>();

// 面包屑路径段（去掉空串）
const pathSegments = computed(() => {
  if (!currentPrefix.value) return [];
  return currentPrefix.value.replace(/\/$/, '').split('/').filter(Boolean);
});

// 上传队列管理
const uploadQueue = ref<File[]>([]);
const uploadDone = ref(0);
const uploadProgress = computed(() =>
  uploadQueue.value.length === 0
    ? 0
    : Math.round((uploadDone.value / uploadQueue.value.length) * 100)
);

const loadList = async () => {
  loading.value = true;
  try {
    const params: { prefix?: string } = {};
    if (currentPrefix.value) params.prefix = currentPrefix.value;
    const res = await s3Storage.list(params);
    objects.value = Array.isArray(res) ? res : (res?.data ?? []);
  } catch (e: any) {
    ElMessage.error('获取文件列表失败：' + (e?.message ?? '未知错误'));
  } finally {
    loading.value = false;
  }
};

// 进入子目录
const enterFolder = (folderKey: string) => {
  // 后端返回的 folder key 本身已以 / 结尾
  currentPrefix.value = folderKey;
  loadList();
};

// 面包屑跳转
const navigateTo = (prefix: string) => {
  currentPrefix.value = prefix;
  loadList();
};

// 从完整 key 提取文件夹显示名（去掉父前缀和末尾 /）
const folderDisplayName = (key: string) => {
  const name = key.slice(currentPrefix.value.length).replace(/\/$/, '');
  return name || key;
};

// 从完整 key 提取文件显示名
const fileDisplayName = (key: string) => {
  return key.slice(currentPrefix.value.length) || key;
};

const formatSize = (bytes?: number) => {
  if (bytes == null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
};

const formatDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return iso;
  }
};

// 触发文件选择
const triggerUpload = () => {
  fileInputRef.value?.click();
};

// 用户选择文件后开始上传
const handleFileSelected = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  if (!files.length) return;
  input.value = '';

  uploadQueue.value = files;
  uploadDone.value = 0;
  uploading.value = true;

  let failCount = 0;
  for (const file of files) {
    try {
      const key = currentPrefix.value + file.name;
      // 从后端获取预签名 URL，再直接 PUT 到 S3，避免通过服务器中转
      const presignedUrl = await s3Storage.presignUpload({
        key,
        contentType: file.type || 'application/octet-stream',
      });
      await fetch(presignedUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
      });
    } catch {
      failCount++;
    }
    uploadDone.value++;
  }

  uploading.value = false;
  uploadQueue.value = [];
  uploadDone.value = 0;

  if (failCount > 0) {
    ElMessage.warning(`上传完成，${failCount} 个文件失败`);
  } else {
    ElMessage.success(`成功上传 ${files.length} 个文件`);
  }
  loadList();
};

// 下载：获取预签名 URL 后在新标签页打开
const handleDownload = async (row: S3Object) => {
  try {
    const url = await s3Storage.presignDownload({ key: row.key });
    window.open(url, '_blank');
  } catch (e: any) {
    ElMessage.error('获取下载链接失败：' + (e?.message ?? '未知错误'));
  }
};

// 删除
const handleDelete = async (row: S3Object) => {
  try {
    await s3Storage.deleteObject({ key: row.key });
    ElMessage.success('删除成功');
    loadList();
  } catch (e: any) {
    ElMessage.error('删除失败：' + (e?.message ?? '未知错误'));
  }
};

onMounted(() => {
  loadList();
});
</script>

<style lang="scss" scoped>
.cloud-storage {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
}

.storage-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  padding: 10px 14px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;

  .toolbar-actions {
    display: flex;
    gap: 8px;
    flex-shrink: 0;
  }
}

.upload-progress-bar {
  margin-bottom: 10px;
}

.path-link {
  cursor: pointer;
  color: var(--el-color-primary);

  &:hover {
    text-decoration: underline;
  }

  &.path-current {
    color: var(--el-text-color-primary);
    cursor: default;
    font-weight: 500;

    &:hover {
      text-decoration: none;
    }
  }
}

.folder-name {
  cursor: pointer;
  color: var(--el-color-primary);
  font-weight: 500;

  &:hover {
    text-decoration: underline;
  }
}

.file-name {
  color: var(--el-text-color-primary);
}

.icon-folder {
  color: #f5a623;
  font-size: 18px;
}

.icon-file {
  color: #909399;
  font-size: 18px;
}

.text-muted {
  color: var(--el-text-color-placeholder);
}

.row-actions {
  display: flex;
  gap: 6px;
}
</style>
