<template>
    <!-- 下载抽屉 -->
    <el-drawer 
        v-model="downloadDrawerVisible" 
        size="900px" 
        direction="rtl" 
        :index="99" 
        title="下载管理" 
        @close="handleClose"
        class="download-drawer"
    >
        <div class="download-container">
            <!-- 下载列表 -->
            <div class="download-list" v-if="downloadIds.length > 0">
                <div 
                    v-for="downloadId in downloadIds" 
                    :key="downloadId" 
                    class="download-item"
                    :class="{ 'active': currentDownloadId === downloadId }"
                    @click="switchToDownload(downloadId)"
                >
                    <!-- 下载项头部 -->
                    <div class="download-header">
                        <div class="download-info">
                            <el-icon class="file-icon">
                                <Document />
                            </el-icon>
                            <div class="file-details">
                                <div class="filename" :title="getDownload(downloadId)?.filename">
                                    {{ getDownload(downloadId)?.filename || '未知文件' }}
                                </div>
                                <div class="source-info">
                                    <el-tag size="small" :type="getSourceTagType(getDownload(downloadId)?.source_type)">
                                        {{ getSourceText(getDownload(downloadId)?.source_type) }}
                                    </el-tag>
                                    <span class="source-name" v-if="getDownload(downloadId)?.source_name">
                                        {{ getDownload(downloadId)?.source_name }}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div class="download-actions">
                            <el-tag :type="getStatusType(getDownload(downloadId)?.status)" size="small">
                                {{ getStatusText(getDownload(downloadId)?.status) }}
                            </el-tag>
                            <el-button 
                                v-if="getDownload(downloadId)?.status === DownloadStatus.ERROR"
                                type="text" 
                                size="small" 
                                @click.stop="retryDownload(downloadId)"
                                title="重试下载"
                            >
                                <el-icon><Refresh /></el-icon>
                            </el-button>
                            <el-button 
                                type="text" 
                                size="small" 
                                @click.stop="removeDownload(downloadId)"
                            >
                                <el-icon><Close /></el-icon>
                            </el-button>
                        </div>
                    </div>

                    <!-- 进度条 -->
                    <div class="download-progress" v-if="getDownload(downloadId)?.status !== DownloadStatus.ERROR">
                        <el-progress 
                            :percentage="getDownload(downloadId)?.progress || 0"
                            :status="getProgressStatus(getDownload(downloadId)?.status)"
                            :stroke-width="6"
                            :show-text="false"
                        />
                        <div class="progress-text">
                            <span class="progress-percentage">
                                {{ Math.round(getDownload(downloadId)?.progress || 0) }}%
                            </span>
                            <span class="file-size" v-if="getDownload(downloadId)?.total_size">
                                {{ formatFileSize(getDownload(downloadId)?.downloaded_size || 0) }} / 
                                {{ formatFileSize(getDownload(downloadId)?.total_size || 0) }}
                            </span>
                        </div>
                    </div>

                    <!-- 错误信息 -->
                    <div class="error-message" v-if="getDownload(downloadId)?.status === DownloadStatus.ERROR">
                        <el-alert 
                            :title="getDownload(downloadId)?.error_message || '下载失败'"
                            type="error"
                            :closable="false"
                            show-icon
                        />
                    </div>

                    <!-- 时间信息 -->
                    <div class="download-time">
                        <span class="start-time">
                            开始时间: {{ formatTime(getDownload(downloadId)?.start_time) }}
                        </span>
                        <span class="end-time" v-if="getDownload(downloadId)?.end_time">
                            完成时间: {{ formatTime(getDownload(downloadId)?.end_time) }}
                        </span>
                    </div>
                </div>
            </div>

            <!-- 无下载提示 -->
            <el-empty v-else description="暂无下载任务" :image-size="80">
                <el-button type="primary" @click="handleClose">关闭</el-button>
            </el-empty>
        </div>

        <!-- 底部操作栏 -->
        <template #footer>
            <div class="drawer-footer">
                <el-button @click="handleClearCompleted" :disabled="!hasCompleted">
                    清除已完成
                </el-button>
                <el-button @click="handleClearAll" :disabled="downloadIds.length === 0">
                    清空所有
                </el-button>
                <el-button type="primary" @click="handleClose">
                    关闭
                </el-button>
            </div>
        </template>
    </el-drawer>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { useDownloadStore, DownloadStatus, SourceType } from '@/stores/download'
import { useUserStore } from '@/stores/user'
import { storeToRefs } from 'pinia'
import {  Document, Close, Refresh } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const downloadStore = useDownloadStore()
const { downloadDrawerVisible, currentDownloadId, downloadIds } = storeToRefs(downloadStore)

/**
 * 获取下载数据
 * @param downloadId 下载ID
 */
const getDownload = (downloadId: string) => {
    return downloadStore.getDownloadById(downloadId)
}


/**
 * 是否有已完成的任务
 */
const hasCompleted = computed(() => {
    return downloadIds.value.some(id => {
        const download = getDownload(id)
        return download?.status === DownloadStatus.COMPLETED
    })
})


/**
 * 获取来源标签类型
 * @param sourceType 来源类型
 */
const getSourceTagType = (sourceType?: SourceType) => {
    switch (sourceType) {
        case SourceType.PROJECT: return 'primary'
        case SourceType.TEMPLATE: return 'success'
        case SourceType.TASK: return 'warning'
        default: return 'info'
    }
}

/**
 * 获取来源文本
 * @param sourceType 来源类型
 */
const getSourceText = (sourceType?: SourceType) => {
    switch (sourceType) {
        case SourceType.PROJECT: return '项目'
        case SourceType.TEMPLATE: return '模板'
        case SourceType.TASK: return '任务'
        default: return '未知'
    }
}

/**
 * 获取状态类型
 * @param status 状态
 */
const getStatusType = (status?: DownloadStatus) => {
    switch (status) {
        case DownloadStatus.COMPLETED: return 'success'
        case DownloadStatus.ERROR: return 'danger'
        case DownloadStatus.DOWNLOADING: return 'warning'
        case DownloadStatus.WAITING: return 'info'
        default: return 'info'
    }
}

/**
 * 获取状态文本
 * @param status 状态
 */
const getStatusText = (status?: DownloadStatus) => {
    switch (status) {
        case DownloadStatus.COMPLETED: return '已完成'
        case DownloadStatus.ERROR: return '下载失败'
        case DownloadStatus.DOWNLOADING: return '下载中'
        case DownloadStatus.WAITING: return '等待中'
        default: return '未知'
    }
}

/**
 * 获取进度条状态
 * @param status 状态
 */
const getProgressStatus = (status?: DownloadStatus) => {
    switch (status) {
        case DownloadStatus.COMPLETED: return 'success'
        case DownloadStatus.ERROR: return 'exception'
        default: return undefined
    }
}

/**
 * 格式化时间
 * @param time 时间字符串
 */
const formatTime = (time?: string) => {
    if (!time) return ''
    try {
        return new Date(time).toLocaleString('zh-CN', {
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        })
    } catch {
        return time
    }
}

/**
 * 格式化文件大小
 * @param bytes 字节数
 */
const formatFileSize = (bytes: number): string => {
    return downloadStore.formatFileSize(bytes)
}

/**
 * 切换到指定下载
 * @param downloadId 下载ID
 */
const switchToDownload = (downloadId: string) => {
    downloadStore.switchToDownload(downloadId)
}

/**
 * 移除下载记录
 * @param downloadId 下载ID
 */
const removeDownload = (downloadId: string) => {
    const download = getDownload(downloadId)
    if (!download) {
        ElMessage.warning('下载记录不存在')
        return
    }
    
    // 如果是正在下载中，则取消下载
    if (download.status === DownloadStatus.DOWNLOADING) {
        const success = downloadStore.cancelDownload(downloadId)
        if (success) {
            ElMessage.success('已取消下载')
        } else {
            ElMessage.error('取消下载失败')
        }
        return
    }
    
    // 其他状态直接删除记录
    downloadStore.removeDownload(downloadId)
    ElMessage.success('下载记录已删除')
}

/**
 * 重试下载
 * @param downloadId 下载ID
 */
const retryDownload = (downloadId: string) => {
    const download = getDownload(downloadId)
    if (!download) {
        ElMessage.error('下载记录不存在')
        return
    }
    
    if (download.status !== DownloadStatus.ERROR) {
        ElMessage.warning('只能重试失败的下载任务')
        return
    }
    
    // 调用Store的重试方法
    const success = downloadStore.retryDownload(downloadId)
    if (success) {
        ElMessage.success('重试下载已开始')
    } else {
        ElMessage.error('重试下载失败')
    }
}

/**
 * 清除已完成的下载
 */
const handleClearCompleted = () => {
    ElMessageBox.confirm(
        '确定要清除所有已完成的下载记录吗？',
        '确认清除',
        {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
        }
    ).then(() => {
        const completedIds = downloadIds.value.filter(id => {
            const download = getDownload(id)
            return download?.status === DownloadStatus.COMPLETED
        })
        
        completedIds.forEach(id => {
            downloadStore.removeDownload(id)
        })
        
        ElMessage.success('已完成的下载记录已清除')
    }).catch(() => {
        // 用户取消
    })
}

/**
 * 清空所有下载记录
 */
const handleClearAll = () => {
    ElMessageBox.confirm(
        '确定要清空所有下载记录吗？此操作不可恢复。',
        '确认清空',
        {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
        }
    ).then(() => {
        downloadStore.clearAllDownloads()
        ElMessage.success('所有下载记录已清空')
    }).catch(() => {
        // 用户取消
    })
}

/**
 * 处理抽屉关闭
 */
const handleClose = () => {
    downloadStore.closeDownloadDrawer()
}

// 组件挂载时初始化Socket（仅在有token时）
onMounted(() => {
    const userStore = useUserStore()
    if (userStore.token) {
        downloadStore.initSocket()
    }
})

// 组件卸载时断开Socket连接
onUnmounted(() => {
    downloadStore.disconnect()
})
</script>

<style lang="scss" scoped>

.download-drawer {
    :deep(.el-drawer__header) {
        padding: 16px 20px;
        border-bottom: 1px solid #ebeef5;
        margin-bottom: 0;
    }
    
    :deep(.el-drawer__body) {
        padding: 0;
    }
}

.download-container {
    height: 100%;
    display: flex;
    flex-direction: column;
}

.download-list {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
}

.download-item {
    background: #fff;
    border: 1px solid #ebeef5;
    border-radius: 8px;
    padding: 16px;
    margin-bottom: 12px;
    cursor: pointer;
    transition: all 0.3s ease;
    
    &:hover {
        border-color: #409eff;
        box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
    }
    
    &.active {
        border-color: #409eff;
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
    margin-bottom: 12px;
}

.download-info {
    display: flex;
    align-items: flex-start;
    flex: 1;
    min-width: 0;
    
    .file-icon {
        font-size: 20px;
        color: #409eff;
        margin-right: 12px;
        margin-top: 2px;
        flex-shrink: 0;
    }
}

.file-details {
    flex: 1;
    min-width: 0;
    
    .filename {
        font-weight: 600;
        font-size: 14px;
        color: #303133;
        margin-bottom: 4px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
    
    .source-info {
        display: flex;
        align-items: center;
        gap: 8px;
        
        .source-name {
            font-size: 12px;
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
    gap: 8px;
    flex-shrink: 0;
}

.download-progress {
    margin-bottom: 12px;
    
    .progress-text {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 4px;
        font-size: 12px;
        
        .progress-percentage {
            color: #409eff;
            font-weight: 600;
        }
        
        .file-size {
            color: #909399;
        }
    }
}

.error-message {
    margin-bottom: 12px;
    
    :deep(.el-alert) {
        padding: 8px 12px;
        
        .el-alert__title {
            font-size: 12px;
        }
    }
}

.download-time {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: #c0c4cc;
    
    .start-time,
    .end-time {
        flex: 1;
    }
    
    .end-time {
        text-align: right;
    }
}

.drawer-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 20px;
    border-top: 1px solid #ebeef5;
    background: #fafafa;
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