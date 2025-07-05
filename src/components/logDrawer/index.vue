<template>
    <el-drawer v-model="logDrawerVisibel" size="60%" :index="99" title="操作日志" @close="handleClose">
        <div class="log-container">
            <!-- 日志切换标签页 -->
            <div class="log-tabs" v-if="logIds.length > 0">
                <el-tabs v-model="currentLogId" type="card" closable @tab-remove="handleTabRemove">
                    <el-tab-pane 
                        v-for="logId in logIds" 
                        :key="logId" 
                        :label="getTabLabel(logId)" 
                        :name="logId"
                    >
                        <!-- 日志详情 -->
                        <div class="log-detail" v-if="getCurrentLog()">
                            <!-- 基本信息 -->
                            <el-card class="log-info-card" shadow="never">
                                <template #header>
                                    <div class="log-header">
                                        <span class="log-title">日志信息</span>
                                        <el-tag 
                                            :type="getStatusType(getCurrentLog()?.status)"
                                            size="small"
                                        >
                                            {{ getStatusText(getCurrentLog()?.status) }}
                                        </el-tag>
                                    </div>
                                </template>
                                
                                <el-descriptions :column="2" border>
                                    <el-descriptions-item label="日志ID">
                                        <el-text type="primary">{{ getCurrentLog()?.log_id }}</el-text>
                                    </el-descriptions-item>
                                    <el-descriptions-item label="按钮名称" v-if="getCurrentLog()?.button_name">
                                        <el-tag type="success">{{ getCurrentLog()?.button_name }}</el-tag>
                                    </el-descriptions-item>
                                    <el-descriptions-item label="命令">
                                        <el-text class="command-text">{{ getCurrentLog()?.cmd || '无' }}</el-text>
                                    </el-descriptions-item>
                                    <el-descriptions-item label="开始时间">
                                        {{ formatTime(getCurrentLog()?.start_time) }}
                                    </el-descriptions-item>
                                    <el-descriptions-item label="结束时间">
                                        {{ formatTime(getCurrentLog()?.end_time) || '进行中...' }}
                                    </el-descriptions-item>
                                </el-descriptions>
                            </el-card>

                            <!-- 输出内容 -->
                            <div class="log-output">
                                <!-- 标准输出 -->
                                <el-card class="output-card" shadow="never" v-if="getCurrentLog()?.stdout">
                                    <template #header>
                                        <div class="output-header">
                                            <el-icon><Document /></el-icon>
                                            <span>标准输出 (stdout)</span>
                                        </div>
                                    </template>
                                    <div class="output-content stdout" ref="stdoutRef">
                                        <pre>{{ getCurrentLog()?.stdout }}</pre>
                                    </div>
                                </el-card>

                                <!-- 错误输出 -->
                                <el-card class="output-card" shadow="never" v-if="getCurrentLog()?.stderr">
                                    <template #header>
                                        <div class="output-header error">
                                            <el-icon><Warning /></el-icon>
                                            <span>错误输出 (stderr)</span>
                                        </div>
                                    </template>
                                    <div class="output-content stderr" ref="stderrRef">
                                        <pre>{{ getCurrentLog()?.stderr }}</pre>
                                    </div>
                                </el-card>

                                <!-- 无输出提示 -->
                                <el-empty 
                                    v-if="!getCurrentLog()?.stdout && !getCurrentLog()?.stderr" 
                                    description="暂无输出内容"
                                    :image-size="100"
                                />
                            </div>
                        </div>
                    </el-tab-pane>
                </el-tabs>
            </div>

            <!-- 无日志提示 -->
            <el-empty 
                v-else 
                description="暂无日志数据" 
                :image-size="120"
            >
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
import { computed, nextTick, watch, ref } from 'vue'
import { useLogStore } from '@/stores/log'
import { storeToRefs } from 'pinia'
import { Document, Warning } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const logStore = useLogStore()
const { logDrawerVisibel, currentLogId, logIds } = storeToRefs(logStore)

// 输出容器的引用
const stdoutRef = ref<HTMLElement>()
const stderrRef = ref<HTMLElement>()

/**
 * 获取当前日志数据
 */
const getCurrentLog = () => {
    return logStore.getCurrentLog()
}

/**
 * 滚动到底部
 * @param element 要滚动的元素
 */
const scrollToBottom = (element?: HTMLElement) => {
    if (element) {
        nextTick(() => {
            element.scrollTop = element.scrollHeight
        })
    }
}

// 监听当前日志变化，自动滚动到底部
watch(
    () => {
        const log = getCurrentLog()
        return {
            stdout: log?.stdout,
            stderr: log?.stderr,
            logId: currentLogId.value
        }
    },
    (newVal, oldVal) => {
        // 当日志内容发生变化时，滚动到底部
        if (newVal.stdout !== oldVal?.stdout) {
            scrollToBottom(stdoutRef.value)
        }
        if (newVal.stderr !== oldVal?.stderr) {
            scrollToBottom(stderrRef.value)
        }
    },
    { deep: true, immediate: true }
)

/**
 * 设置当前活跃的标签页
 * @param logId 日志ID
 */
const setActiveTab = (logId: string) => {
    logStore.switchToLog(logId)
    // 切换标签页后，滚动到底部
    nextTick(() => {
        scrollToBottom(stdoutRef.value)
        scrollToBottom(stderrRef.value)
    })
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
        height: 600px;
        overflow-y: auto;
        background-color: #1e1e1e;
        border-radius: 6px;
        padding: 12px;
        scroll-behavior: smooth;
        
        pre {
            margin: 0;
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            font-size: 12px;
            line-height: 1.5;
            white-space: pre-wrap;
            word-wrap: break-word;
        }
        
        &::-webkit-scrollbar {
            width: 8px;
        }
        
        &::-webkit-scrollbar-track {
            background: #2d2d2d;
            border-radius: 4px;
        }
        
        &::-webkit-scrollbar-thumb {
            background: #555;
            border-radius: 4px;
            
            &:hover {
                background: #777;
            }
        }
        
        &.stdout pre {
            color: #a9dc76;
        }
        
        &.stderr pre {
            color: #ff6b6b;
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