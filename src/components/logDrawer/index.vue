<template>
    <el-drawer v-model="logDrawerVisibel" size="60%" :index="99" title="操作日志" @close="handleClose">
        <div class="log-container">
            <!-- 日志切换标签页 -->
            <div class="log-tabs" v-if="logIds.length > 0">
                <el-tabs v-model="currentLogId" type="card" closable @tab-remove="handleTabRemove">
                    <el-tab-pane v-for="logId in logIds" :key="logId" :label="getTabLabel(logId)" :name="logId">
                        <!-- 日志详情 -->
                        <div class="log-detail" v-if="getCurrentLog()">
                            <!-- 基本信息 -->
                            <el-card class="log-info-card" shadow="never">
                                <template #header>
                                    <div class="log-header">
                                        <span class="log-title">日志信息</span>
                                        <el-tag :type="getStatusType(getCurrentLog()?.status)" size="small">
                                            {{ getStatusText(getCurrentLog()?.status) }}
                                        </el-tag>
                                    </div>
                                </template>

                                <el-descriptions :column="2" border label-width="130px">
                                    <el-descriptions-item label="日志ID" width="40%">
                                        <el-text type="primary">{{ getCurrentLog()?.log_id }}</el-text>
                                    </el-descriptions-item>
                                    <el-descriptions-item width="40%" label="按钮名称" v-if="getCurrentLog()?.button_name">
                                        <el-tag type="success">{{ getCurrentLog()?.button_name }}</el-tag>
                                    </el-descriptions-item>
                                    <el-descriptions-item width="40%" label="命令">
                                        <el-tooltip :content="getCurrentLog()?.cmd || '无'" placement="top"
                                            :disabled="!getCurrentLog()?.cmd || getCurrentLog()?.cmd.length <= 50">
                                            <el-text class="command-text">{{ getCurrentLog()?.cmd || '无' }}</el-text>
                                        </el-tooltip>
                                    </el-descriptions-item>
                                    <el-descriptions-item width="40%" label="开始时间">
                                        {{ formatTime(getCurrentLog()?.start_time) }}
                                    </el-descriptions-item>
                                    <el-descriptions-item width="40%" label="结束时间">
                                        {{ formatTime(getCurrentLog()?.end_time) || '进行中...' }}
                                    </el-descriptions-item>
                                </el-descriptions>
                            </el-card>

                            <!-- 输出内容 -->
                            <div class="log-output">
                                <!-- 标准输出 -->
                                <el-card class="output-card" shadow="never">
                                    <template #header>
                                        <div class="output-header">
                                            <el-icon>
                                                <Document />
                                            </el-icon>
                                            <span>标准输出 (stdout)</span>
                                        </div>
                                    </template>
                                    <div ref="stdoutContainer" class="output-content stdout">
                                        <div v-for="(line, index) in getStdoutLines()" :key="`stdout-${index}`"
                                            class="log-line">
                                            {{ line }}
                                        </div>
                                    </div>
                                </el-card>

                                <!-- 错误输出 -->
                                <el-card class="output-card" shadow="never" v-if="getCurrentLog()?.stderr">
                                    <template #header>
                                        <div class="output-header error">
                                            <el-icon>
                                                <Warning />
                                            </el-icon>
                                            <span>错误输出 (stderr)</span>
                                        </div>
                                    </template>
                                    <div ref="stderrContainer" class="output-content stderr">
                                        <div v-for="(line, index) in getStderrLines()" :key="`stderr-${index}`"
                                            class="log-line">
                                            {{ line }}
                                        </div>
                                    </div>
                                </el-card>

                            </div>
                        </div>
                    </el-tab-pane>
                </el-tabs>
            </div>

            <!-- 无日志提示 -->
            <el-empty v-else description="暂无日志数据" :image-size="120">
                <el-button type="primary" @click="handleRefresh">刷新</el-button>
            </el-empty>
        </div>

        <!-- 底部操作栏 -->
        <template #footer>
            <div class="drawer-footer">
                <el-button @click="handleClearAll" :disabled="logIds.length === 0">
                    清空所有日志
                </el-button>
                <el-button type="primary" @click="handleClose">
                    关闭
                </el-button>
            </div>
        </template>
    </el-drawer>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, onUnmounted, watch } from 'vue'
import { useLogStore } from '@/stores/log'
import { storeToRefs } from 'pinia'
import { Document, Warning } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const logStore = useLogStore()
const { logDrawerVisibel, currentLogId, logIds } = storeToRefs(logStore)

// DOM 引用
const stdoutContainer = ref()
const stderrContainer = ref()

/**
 * 获取当前日志数据
 */
const getCurrentLog = () => {
    return logStore.getCurrentLog()
}

/**
 * 获取 stdout 日志行数组（从上到下输出）
 */
const getStdoutLines = () => {
    const stdout = getCurrentLog()?.stdout || ''
    if (!stdout) return []
    const lines = stdout.split('\n')
    // 移除最后的空行（如果存在）
    if (lines.length > 0 && lines[lines.length - 1] === '') {
        lines.pop()
    }
    return lines
}

/**
 * 获取 stderr 日志行数组（从上到下输出）
 */
const getStderrLines = () => {
    const stderr = getCurrentLog()?.stderr || ''
    if (!stderr) return []
    const lines = stderr.split('\n')
    // 移除最后的空行（如果存在）
    if (lines.length > 0 && lines[lines.length - 1] === '') {
        lines.pop()
    }
    return lines
}

/**
 * 自动滚动到容器底部
 * @param containerType 容器类型：'stdout' 或 'stderr'
 */
const scrollToBottom = (containerType: 'stdout' | 'stderr') => {
    nextTick(() => {
        // Element Plus tabs 生成的DOM结构中，活跃的tab面板有 el-tab-pane 类
        // 并且当前显示的tab面板不会有 display: none 样式
        const activeTabPane = document.querySelector('.el-tab-pane:not([style*="display: none"])')
        if (activeTabPane) {
            const container = activeTabPane.querySelector(`.output-content.${containerType}`)
            if (container) {
                container.scrollTop = container.scrollHeight
            }
        }
    })
}

/**
 * 监听当前日志数据变化，自动滚动到最新内容
 */
watch(
    () => getCurrentLog(),
    (newLog, oldLog) => {
        if (newLog && oldLog && newLog.log_id === currentLogId.value) {
            // 检查 stdout 是否有新内容
            if (newLog.stdout !== oldLog.stdout) {
                scrollToBottom('stdout')
            }
            // 检查 stderr 是否有新内容
            if (newLog.stderr !== oldLog.stderr) {
                scrollToBottom('stderr')
            }
        }
    },
    { deep: true }
)

/**
 * 监听当前日志ID变化，切换标签页时滚动到底部
 */
watch(
    currentLogId,
    () => {
        // 延迟执行，确保tab切换完成
        setTimeout(() => {
            scrollToBottom('stdout')
            scrollToBottom('stderr')
        }, 100)
    }
)

/**
 * 设置当前活跃的标签页
 * @param logId 日志ID
 */
const setActiveTab = (logId: string) => {
    logStore.switchToLog(logId)
    // 切换标签页后，滚动到底部
    setTimeout(() => {
        scrollToBottom('stdout')
        scrollToBottom('stderr')
    }, 100)
}

// 暴露方法给父组件
defineExpose({
    setActiveTab
})

/**
 * 获取标签页标题
 * @param logId 日志ID
 */
const getTabLabel = (logId: string) => {
    const log = logStore.getLogById(logId)
    
    // 优先显示按钮名称
    if (log?.button_name) {
        return log.button_name
    }
    
    // 其次显示命令内容（截取前20个字符）
    if (log?.cmd) {
        return log.cmd.length > 20 ? log.cmd.substring(0, 20) + '...' : log.cmd
    }
    
    // 最后显示日志ID
    return `日志 ${logId.substring(0, 8)}`
}

/**
 * 获取状态类型
 * @param status 状态
 */
const getStatusType = (status?: string) => {
    switch (status) {
        case 'completed': return 'success'
        case 'failed': return 'danger'
        case 'running': return 'warning'
        default: return 'info'
    }
}

/**
 * 获取状态文本
 * @param status 状态
 */
const getStatusText = (status?: string) => {
    switch (status) {
        case 'completed': return '已完成'
        case 'failed': return '执行失败'
        case 'running': return '执行中'
        default: return '未知'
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
            year: 'numeric',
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
 * 处理标签页移除
 * @param logId 要移除的日志ID
 */
const handleTabRemove = (logId: string) => {
    ElMessageBox.confirm(
        '确定要删除这个日志吗？',
        '确认删除',
        {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
        }
    ).then(() => {
        logStore.removeLog(logId)
        ElMessage.success('日志已删除')
    }).catch(() => {
        // 用户取消删除
    })
}

/**
 * 处理清空所有日志
 */
const handleClearAll = () => {
    ElMessageBox.confirm(
        '确定要清空所有日志吗？此操作不可恢复。',
        '确认清空',
        {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
        }
    ).then(() => {
        logStore.clearAllLogs()
        ElMessage.success('所有日志已清空')
    }).catch(() => {
        // 用户取消清空
    })
}

/**
 * 处理刷新
 */
const handleRefresh = () => {
    // 可以在这里添加刷新逻辑
    ElMessage.info('请在项目详情页执行命令以生成日志')
}

/**
 * 处理抽屉关闭
 */
const handleClose = () => {
    logStore.closeLogDrawer()
}
</script>

<style lang="scss" scoped>
.log-container {
    height: 100%;
    display: flex;
    flex-direction: column;
}

.log-tabs {
    flex: 1;
    
    :deep(.el-tabs__content) {
        height: calc(100vh - 300px);
        overflow-y: auto;
    }
}

.log-detail {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.log-info-card {
    flex-shrink: 0;
    
    .log-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        
        .log-title {
            font-weight: 600;
            font-size: 16px;
        }
    }
    
    .command-text {
        font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
        background-color: #f5f7fa;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 12px;
        // max-width: 50%;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
        text-overflow: ellipsis;
        word-break: break-all;
        line-height: 2;
    }
}

.log-output {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 0;
}

.output-card {
    flex: 1;
    min-height: 200px;
    
    .output-header {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 600;
        
        &.error {
            color: #f56c6c;
        }
    }
    
    .output-content {
        padding: 12px;
        height: 400px;
        overflow-y: auto;
        background-color: #1e1e1e;
        color: #d4d4d4;
        font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
        font-size: 12px;
        line-height: 1.5;
        border-radius: 4px;
        
        .log-line {
            margin-bottom: 2px;
            white-space: pre-wrap;
            word-wrap: break-word;
        }
        
        &::-webkit-scrollbar {
            width: 6px;
        }
        
        &::-webkit-scrollbar-track {
            background: #2d2d2d;
        }
        
        &::-webkit-scrollbar-thumb {
            background: #555;
            border-radius: 3px;
            
            &:hover {
                background: #777;
            }
        }
        
        &.stdout .log-line {
            color: #d4d4d4;
        }
        
        &.stderr .log-line {
            color: #ff6b6b;
        }
        
        pre {
            margin: 0;
            font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', 'Monaco', 'Courier New', monospace;
            font-size: 13px;
            line-height: 1.6;
            white-space: pre-wrap;
            word-wrap: break-word;
            letter-spacing: 0.5px;
        }
    }
}

.drawer-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 0;
}

// 滚动条样式
:deep(.el-tabs__content),
.output-content {
    &::-webkit-scrollbar {
        width: 6px;
        height: 6px;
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