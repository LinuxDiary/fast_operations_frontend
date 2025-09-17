<template>
  <div class="download-window">
    <!-- 下载内容 -->
    <div class="download-content">
      <div class="download-container">
        <!-- 下载列表 -->
        <div class="download-list" v-if="downloadIds.length > 0">
          <div
            v-for="downloadId in downloadIds"
            :key="downloadId"
            class="download-item"
            :class="{ active: currentDownloadId === downloadId }"
            @click="switchToDownload(downloadId)"
          >
            <!-- 下载项头部 -->
            <div class="download-header">
              <div class="download-info">
                <el-icon class="file-icon">
                  <Document />
                </el-icon>
                <div class="file-details">
                  <div class="filename" :title="getDownloadById(downloadId)?.filename">
                    {{ getDownloadById(downloadId)?.filename || '未知文件' }}
                  </div>
                  <div class="source-info">
                    <el-tag size="small" :type="getSourceTagType(getDownloadById(downloadId)?.source_type)">
                      {{ getSourceText(getDownloadById(downloadId)?.source_type) }}
                    </el-tag>
                    <span class="source-name" v-if="getDownloadById(downloadId)?.source_name">
                      {{ getDownloadById(downloadId)?.source_name }}
                    </span>
                  </div>
                </div>
              </div>
              <div class="download-actions">
                <el-tag :type="getStatusType(getDownloadById(downloadId)?.status)" size="small">
                  {{ getStatusText(getDownloadById(downloadId)?.status) }}
                </el-tag>
                <el-button
                  v-if="getDownloadById(downloadId)?.status === 'failed'"
                  type="text"
                  size="small"
                  @click.stop="retryDownload(downloadId)"
                  title="重试下载"
                >
                  <el-icon><RefreshRight /></el-icon>
                </el-button>
                <el-button
                  v-if="getDownloadById(downloadId)?.file_path"
                  type="text"
                  size="small"
                  @click.stop="openFileFolder(getDownloadById(downloadId)?.file_path)"
                  title="打开文件夹"
                >
                  <el-icon><FolderOpened /></el-icon>
                </el-button>
                <el-button type="text" size="small" @click.stop="handleTabRemove(downloadId)">
                  <el-icon><Close /></el-icon>
                </el-button>
              </div>
            </div>

            <!-- 进度条 -->
            <div class="download-progress" v-if="getDownloadById(downloadId)?.status !== 'failed'">
              <el-progress
                :percentage="getDownloadById(downloadId)?.progress || 0"
                :status="getProgressStatus(getDownloadById(downloadId)?.status)"
                :stroke-width="6"
                :show-text="false"
              />
              <div class="progress-text">
                <span class="progress-percentage"> {{ Math.round(getDownloadById(downloadId)?.progress || 0) }}% </span>
                <span class="file-size" v-if="getDownloadById(downloadId)?.total_size">
                  {{ formatFileSize(getDownloadById(downloadId)?.downloaded_size || 0) }} /
                  {{ formatFileSize(getDownloadById(downloadId)?.total_size || 0) }}
                </span>
                <span class="download-speed" v-if="getDownloadById(downloadId)?.speed">
                  {{ formatSpeed(getDownloadById(downloadId)?.speed || 0) }}
                </span>
              </div>
            </div>

            <!-- 错误信息 -->
            <div class="error-message" v-if="getDownloadById(downloadId)?.status === 'failed'">
              <el-alert
                :title="getDownloadById(downloadId)?.error_message || '下载失败'"
                type="error"
                :closable="false"
                show-icon
              />
            </div>

            <!-- 时间信息 -->
            <div class="download-time">
              <span class="start-time"> 开始时间: {{ formatDateTime(getDownloadById(downloadId)?.start_time) }} </span>
              <span class="end-time" v-if="getDownloadById(downloadId)?.end_time">
                完成时间: {{ formatDateTime(getDownloadById(downloadId)?.end_time) }}
              </span>
            </div>
          </div>
        </div>

        <!-- 无下载提示 -->
        <el-empty v-else description="暂无下载任务" :image-size="120">
          <el-button type="primary" @click="handleRefresh">刷新</el-button>
        </el-empty>
      </div>

      <!-- 底部操作栏 -->
      <div class="window-footer">
        <el-button @click="handleClearAll" :disabled="downloadIds.length === 0"> 清空所有下载 </el-button>
        <el-button type="primary" @click="handleClose"> 关闭窗口 </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, onUnmounted, watch, onMounted, reactive } from 'vue';
import { FolderOpened, RefreshRight, Close, Document } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRoute } from 'vue-router';

// 下载数据接口
interface DownloadData {
  download_id: string;
  filename: string;
  total_size: number;
  downloaded_size: number;
  progress: number;
  status: 'waiting' | 'downloading' | 'completed' | 'failed' | 'cancelled';
  start_time: string;
  end_time?: string;
  error_message?: string;
  source_type: string;
  source_id: string;
  source_name?: string;
  speed: number;
  remaining_time: number;
  file_path?: string;
  temp_path?: string;
}

// 窗口间通信消息类型
interface DownloadWindowMessage {
  type: 'DOWNLOAD_UPDATE' | 'DOWNLOAD_COMPLETE' | 'DOWNLOAD_DELETED' | 'LOAD_HISTORY' | 'CLEAR_ALL';
  data?: DownloadData | { download_id: string } | { downloadIds: string[] };
}

const route = useRoute();

// 本地状态管理
const currentDownloadId = ref<string>('');
const downloads = reactive<Map<string, DownloadData>>(new Map());
const downloadIds = ref<string[]>([]);
const loading = ref(false);

// 初始化下载ID
const initDownloadId = ref('');

/**
 * 获取当前下载数据
 */
const getCurrentDownload = (): DownloadData | null => {
  return currentDownloadId.value ? downloads.get(currentDownloadId.value) || null : null;
};

/**
 * 获取指定ID的下载数据
 */
const getDownloadById = (downloadId: string): DownloadData | null => {
  return downloads.get(downloadId) || null;
};

/**
 * 添加或更新下载数据
 * @param downloadData 下载数据
 * @param autoSwitch 是否自动切换到新下载tab（默认false）
 */
const updateDownloadData = (downloadData: DownloadData, autoSwitch: boolean = false) => {
  const existingDownload = downloads.get(downloadData.download_id);

  if (existingDownload) {
    // 更新现有下载
    const updatedDownload = {
      ...existingDownload,
      ...downloadData,
    };
    downloads.set(downloadData.download_id, updatedDownload);
  } else {
    // 新增下载
    downloads.set(downloadData.download_id, downloadData);
    if (!downloadIds.value.includes(downloadData.download_id)) {
      downloadIds.value.unshift(downloadData.download_id);
      // 只有在autoSwitch为true时才自动切换到新创建的下载tab
      if (autoSwitch) {
        currentDownloadId.value = downloadData.download_id;
      }
    }
  }
};

/**
 * 删除下载数据
 */
const removeDownloadData = (downloadId: string) => {
  downloads.delete(downloadId);
  const index = downloadIds.value.indexOf(downloadId);
  if (index > -1) {
    downloadIds.value.splice(index, 1);
  }

  // 如果删除的是当前查看的下载，切换到第一个可用下载
  if (currentDownloadId.value === downloadId) {
    currentDownloadId.value = downloadIds.value.length > 0 ? downloadIds.value[0] : '';
  }
};

/**
 * 清空所有下载数据
 */
const clearAllDownloadData = () => {
  downloads.clear();
  downloadIds.value = [];
  currentDownloadId.value = '';
};

/**
 * 切换到指定下载
 * @param downloadId 下载ID
 */
const switchToDownload = (downloadId: string) => {
  currentDownloadId.value = downloadId;
};

/**
 * 获取来源标签类型
 * @param sourceType 来源类型
 */
const getSourceTagType = (sourceType?: string) => {
  switch (sourceType) {
    case 'project':
      return 'primary';
    case 'template':
      return 'success';
    case 'task':
      return 'warning';
    default:
      return 'info';
  }
};

/**
 * 获取来源文本
 * @param sourceType 来源类型
 */
const getSourceText = (sourceType?: string) => {
  switch (sourceType) {
    case 'project':
      return '项目';
    case 'template':
      return '模板';
    case 'task':
      return '任务';
    default:
      return '未知';
  }
};

/**
 * 获取状态类型
 * @param status 状态
 */
const getStatusType = (status?: string) => {
  switch (status) {
    case 'completed':
      return 'success';
    case 'failed':
    case 'cancelled':
      return 'danger';
    case 'downloading':
      return 'warning';
    case 'waiting':
      return 'info';
    default:
      return 'info';
  }
};

/**
 * 获取状态文本
 * @param status 状态
 */
const getStatusText = (status?: string) => {
  switch (status) {
    case 'completed':
      return '已完成';
    case 'failed':
      return '下载失败';
    case 'cancelled':
      return '已取消';
    case 'downloading':
      return '下载中';
    case 'waiting':
      return '等待中';
    default:
      return '未知';
  }
};

/**
 * 获取进度条状态
 * @param status 状态
 */
const getProgressStatus = (status?: string) => {
  switch (status) {
    case 'completed':
      return 'success';
    case 'failed':
    case 'cancelled':
      return 'exception';
    default:
      return undefined;
  }
};

/**
 * 格式化文件大小
 * @param bytes 字节数
 */
const formatFileSize = (bytes: number): string => {
  if (!bytes || bytes === 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + units[i];
};

/**
 * 格式化下载速度
 * @param speed 速度（字节/秒）
 */
const formatSpeed = (speed: number): string => {
  if (!speed || speed === 0) return '0 B/s';
  return formatFileSize(speed) + '/s';
};

/**
 * 格式化时间
 * @param seconds 秒数
 */
const formatTime = (seconds: number): string => {
  if (!seconds || seconds === 0) return '0秒';

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}小时${minutes}分钟${secs}秒`;
  } else if (minutes > 0) {
    return `${minutes}分钟${secs}秒`;
  } else {
    return `${secs}秒`;
  }
};

/**
 * 格式化日期时间
 * @param time 时间字符串
 */
const formatDateTime = (time?: string) => {
  if (!time) return '';
  try {
    return new Date(time).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return time;
  }
};

/**
 * 处理窗口间通信消息
 */
const handleWindowMessage = (message: DownloadWindowMessage) => {
  console.log('下载窗口收到消息:', message);

  switch (message.type) {
    case 'DOWNLOAD_UPDATE':
    case 'DOWNLOAD_COMPLETE':
      if (message.data && 'download_id' in message.data) {
        // 实时消息启用自动切换功能
        updateDownloadData(message.data as DownloadData, true);
      }
      break;

    case 'DOWNLOAD_DELETED':
      if (message.data && 'download_id' in message.data) {
        removeDownloadData((message.data as { download_id: string }).download_id);
      }
      break;

    case 'CLEAR_ALL':
      clearAllDownloadData();
      break;
  }
};

/**
 * 加载历史下载数据
 */
const loadHistoryDownloads = async (targetDownloadId?: string) => {
  if (!window.electronAPI) {
    console.warn('ElectronAPI不可用，无法加载历史下载');
    return;
  }

  loading.value = true;

  try {
    // 加载所有历史下载，不限制特定ID
    const historyDownloads = await window.electronAPI.loadDownloadHistory('');
    console.log('加载到历史下载:', historyDownloads);

    // 清空现有数据
    clearAllDownloadData();

    // 添加历史下载数据（按时间倒序添加，确保最新的在最上面）
    historyDownloads.forEach((downloadData: DownloadData) => {
      // 直接添加到downloads Map
      downloads.set(downloadData.download_id, downloadData);
      // 按顺序添加到downloadIds数组（数据库已经按时间倒序返回）
      downloadIds.value.push(downloadData.download_id);
    });

    // 如果指定了目标下载ID，切换到该下载
    if (targetDownloadId && downloads.has(targetDownloadId)) {
      currentDownloadId.value = targetDownloadId;
    } else if (downloadIds.value.length > 0) {
      // 默认切换到最新的下载（第一个）
      currentDownloadId.value = downloadIds.value[0];
    }

  } catch (error) {
    console.error('加载历史下载失败:', error);
    ElMessage.error('加载历史下载失败');
  } finally {
    loading.value = false;
  }
};

/**
 * 通知主窗口删除下载
 */
const notifyMainWindowDeleteDownload = (downloadId: string) => {
  if (window.electronAPI) {
    window.electronAPI.sendDetailWindowMessage({
      targetWindowId: 'main',
      message: {
        type: 'DELETE_DOWNLOAD',
        data: { download_id: downloadId }
      }
    });
  }
};

/**
 * 通知主窗口清空所有下载
 */
const notifyMainWindowClearAll = () => {
  if (window.electronAPI) {
    window.electronAPI.sendDetailWindowMessage({
      targetWindowId: 'main',
      message: {
        type: 'CLEAR_ALL_DOWNLOADS'
      }
    });
  }
};

/**
 * 处理标签页移除
 * @param downloadId 要移除的下载ID
 */
const handleTabRemove = (downloadId: string) => {
  ElMessageBox.confirm('确定要删除这个下载记录吗？', '确认删除', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      // 本地删除
      removeDownloadData(downloadId);
      // 通知主窗口删除IndexedDB中的数据
      notifyMainWindowDeleteDownload(downloadId);
      ElMessage.success('下载记录已删除');
    })
    .catch(() => {
      // 用户取消删除
    });
};

/**
 * 处理清空所有下载
 */
const handleClearAll = () => {
  ElMessageBox.confirm('确定要清空所有下载记录吗？此操作不可恢复。', '确认清空', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      // 本地清空
      clearAllDownloadData();
      // 通知主窗口清空IndexedDB中的数据
      notifyMainWindowClearAll();
      ElMessage.success('所有下载记录已清空');
    })
    .catch(() => {
      // 用户取消清空
    });
};

/**
 * 处理刷新
 */
const handleRefresh = () => {
  loadHistoryDownloads();
};

/**
 * 处理关闭窗口
 */
const handleClose = () => {
  if (window.electronAPI) {
    window.electronAPI.closeCurrentWindow();
  }
};

/**
 * 重试下载
 */
const retryDownload = (downloadId?: string) => {
  if (!downloadId) return;

  // 通知主窗口重试下载
  if (window.electronAPI) {
    window.electronAPI.sendDetailWindowMessage({
      targetWindowId: 'main',
      message: {
        type: 'RETRY_DOWNLOAD',
        data: { download_id: downloadId }
      }
    });
  }

  ElMessage.info('已重新开始下载');
};

/**
 * 取消下载
 */
const cancelDownload = (downloadId?: string) => {
  if (!downloadId) return;

  ElMessageBox.confirm('确定要取消这个下载吗？', '确认取消', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      // 通知主窗口取消下载
      if (window.electronAPI) {
        window.electronAPI.sendDetailWindowMessage({
          targetWindowId: 'main',
          message: {
            type: 'CANCEL_DOWNLOAD',
            data: { download_id: downloadId }
          }
        });
      }

      ElMessage.success('下载已取消');
    })
    .catch(() => {
      // 用户取消操作
    });
};

/**
 * 打开文件夹
 */
const openFileFolder = (filePath?: string) => {
  if (!filePath) {
    ElMessage.warning('文件路径不存在');
    return;
  }

  if (window.electronAPI) {
    window.electronAPI.openFileFolder({ filePath })
      .then(() => {
        console.log('已打开文件夹:', filePath);
      })
      .catch((error) => {
        console.error('打开文件夹失败:', error);
        ElMessage.error('打开文件夹失败');
      });
  }
};

// 组件挂载时初始化
onMounted(async () => {
  console.log('下载窗口组件挂载');

  // 从URL参数获取初始下载ID
  const downloadId = route.query.downloadId as string;
  if (downloadId) {
    initDownloadId.value = downloadId;
  }

  // 设置窗口间通信监听
  if (window.electronAPI) {
    window.electronAPI.onDetailWindowMessage(handleWindowMessage);
    console.log('已设置窗口间通信监听');
  }

  // 加载历史下载数据
  await loadHistoryDownloads(downloadId);
});

// 组件卸载时清理
onUnmounted(() => {
  console.log('下载窗口组件卸载');

  // 移除窗口间通信监听
  if (window.electronAPI) {
    window.electronAPI.removeDetailWindowMessageListener();
    console.log('已移除窗口间通信监听');
  }
});
</script>

<style lang="scss" scoped>
.download-window {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

.download-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 12px;
  overflow: hidden;
}

.download-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border-radius: 6px;
  padding: 12px;
  overflow: hidden;
}

.download-list {
  flex: 1;
  overflow-y: auto;
}

.download-item {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.3s ease;

  &:hover {
    border-color: #67c23a;
    box-shadow: 0 2px 6px rgba(103, 194, 58, 0.15);
  }

  &.active {
    border-color: #67c23a;
    background: #f0f9ff;
  }

  &:last-child {
    margin-bottom: 0;
  }
}

.download-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
}

.download-info {
  display: flex;
  align-items: flex-start;
  flex: 1;
  min-width: 0;

  .file-icon {
    font-size: 18px;
    color: #67c23a;
    margin-right: 10px;
    margin-top: 1px;
    flex-shrink: 0;
  }
}

.file-details {
  flex: 1;
  min-width: 0;

  .filename {
    font-weight: 600;
    font-size: 13px;
    color: #303133;
    margin-bottom: 3px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .source-info {
    display: flex;
    align-items: center;
    gap: 8px;

    .source-name {
      font-size: 11px;
      color: #909399;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}

.download-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.download-progress {
  margin-bottom: 8px;

  .progress-text {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 3px;
    font-size: 11px;

    .progress-percentage {
      color: #67c23a;
      font-weight: 600;
    }

    .file-size {
      color: #909399;
    }

    .download-speed {
      color: #e6a23c;
      font-weight: 500;
    }
  }
}

.error-message {
  margin-bottom: 8px;

  :deep(.el-alert) {
    padding: 6px 10px;

    .el-alert__title {
      font-size: 11px;
    }
  }
}

.download-time {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: #c0c4cc;
  margin-top: 2px;

  .start-time,
  .end-time {
    flex: 1;
  }

  .end-time {
    text-align: right;
  }
}

.window-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0 0 0;
  border-top: 1px solid #e0e0e0;
  margin-top: 12px;
}

// 滚动条样式
.download-list {
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 3px;
  }

  &::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 3px;

    &:hover {
      background: #a8a8a8;
    }
  }
}
</style>
