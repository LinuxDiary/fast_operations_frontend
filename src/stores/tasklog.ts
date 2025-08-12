import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'
import { socketManager } from '@/utils/socketManager'

// 滚动事件类型
type ScrollCallback = (taskId: string) => void

// 滚动事件管理器
class ScrollEventManager {
    private callbacks: ScrollCallback[] = []

    /**
     * 注册滚动回调
     * @param callback 回调函数
     */
    onScroll(callback: ScrollCallback) {
        this.callbacks.push(callback)
        return () => {
            const index = this.callbacks.indexOf(callback)
            if (index > -1) {
                this.callbacks.splice(index, 1)
            }
        }
    }

    /**
     * 触发滚动事件
     * @param taskId 任务ID
     */
    trigger(taskId: string) {
        this.callbacks.forEach(callback => {
            try {
                callback(taskId)
            } catch (error) {
                console.error('滚动回调执行失败:', error)
            }
        })
    }
}

// 全局滚动事件管理器
const scrollEventManager = new ScrollEventManager()

/**
 * 任务日志数据接口定义
 */
interface TaskLogData {
    finished: boolean,
    isError: false,
    log: string,
    log_id: string,
    taskId: string,
    stdout:string
}

/**
 * 任务日志存储管理
 */
export const useTaskLogStore = defineStore('tasklog', () => {
    const currentTaskId = ref<string>('')
    const taskLogs = reactive<Map<string, TaskLogData>>(new Map())
    const taskIds = ref<string[]>([])

    const NAMESPACE = '/command'
    const HANDLER_ID = 'tasklog'

    /**
     * 初始化Socket连接
     */
    const initSocket = () => {
        
        // 注册任务日志数据监听器
        socketManager.on(NAMESPACE, 'task_logs', (data: TaskLogData) => {
            updateTaskLog(data)
        }, `${HANDLER_ID}_task_logs`)

        // 注册任务完成事件监听器
        socketManager.on(NAMESPACE, 'task_complete', (data: { task_id: string }) => {
            completeTaskLog(data.task_id)
        }, `${HANDLER_ID}_task_complete`)
        
    }

    /**
     * 确保Socket连接可用
     * 检查连接状态，如果断开则重新连接
     */
    const ensureSocketConnection = async (): Promise<boolean> => {
        try {
            return socketManager.isConnected(NAMESPACE)
        } catch (error) {
            console.error('获取Socket连接失败:', error)
            return false
        }
    }

    /**
     * 发送添加任务日志请求
     * @param taskId 任务ID
     */
    const addTaskLog = async (taskId: string): Promise<boolean> => {
        try {
            // 确保Socket连接可用
            const isConnected = await ensureSocketConnection()
            if (!isConnected) {
                console.error('无法建立Socket连接，发送addlog请求失败')
                return false
            }

            // 发送addlog请求
            console.log(`准备发送addlog请求，NAMESPACE: ${NAMESPACE}, taskId: ${taskId}`)
            socketManager.emit(NAMESPACE, 'add-log', { log_id: taskId })
            console.log(`已发送addlog请求: ${taskId}`)

            // 创建一个基础任务日志记录
            const baseTaskLog: TaskLogData = {
                finished: false,
                isError: false,
                log: '',
                log_id: taskId,
                taskId: taskId,
                stdout: ''
            }
            taskLogs.set(taskId, baseTaskLog)

            // 添加到任务ID列表
            if (!taskIds.value.includes(taskId)) {
                taskIds.value.push(taskId)
            }

            // 设置为当前查看的任务日志
            currentTaskId.value = taskId

            // 持久化存储
            saveToLocalStorage()

            return true
        } catch (error) {
            console.error('发送addlog失败:', error)
            return false
        }
    }

    /**
     * 更新任务日志数据
     * @param data 任务日志数据
     */
    const updateTaskLog = (data: TaskLogData) => {
        // console.log('收到任务日志数据:', data)
        
        if (!data.taskId && !data.log_id) {
            // console.warn('收到无效的任务日志数据，缺少log_id或taskId')
            return
        }

        const taskId = data.log_id || data.taskId
        // console.log('处理任务日志，taskId:', taskId)

        // 更新或创建任务日志记录
        const existingLog = taskLogs.get(taskId)
        if (existingLog) {
            // 更新现有日志，累加log内容
            const updatedLog = {
                ...existingLog,
                ...data,
                // 累加log内容
                log: (existingLog.log || '') + (data.stdout || ''),
                // 保持log_id和taskId的一致性
                log_id: taskId,
                taskId: taskId
            }
            taskLogs.set(taskId, updatedLog)
        } else {
            // 创建新任务日志记录
            const newLog = {
                ...data,
                log_id: taskId,
                taskId: taskId
            }
            taskLogs.set(taskId, newLog)
        }

        // 确保任务ID在列表中
        if (!taskIds.value.includes(taskId)) {
            taskIds.value.push(taskId)
        }

        // 持久化存储
        saveToLocalStorage()

        // 触发滚动到底部事件
        triggerScrollToBottom(taskId)
    }

    /**
     * 完成任务日志记录
     * @param taskId 任务ID
     */
    const completeTaskLog = (taskId: string) => {
        const existingLog = taskLogs.get(taskId)
        if (existingLog) {
            const updatedLog = {
                ...existingLog,
                finished: true
            }
            taskLogs.set(taskId, updatedLog)
            // console.log(`任务日志 ${taskId} 已完成`)

            // 持久化存储
            saveToLocalStorage()
        } else {
            console.warn(`尝试完成不存在的任务日志: ${taskId}`)
        }
    }

    /**
     * 获取当前查看的任务日志数据
     */
    const getCurrentTaskLog = () => {
        return currentTaskId.value ? taskLogs.get(currentTaskId.value) : null
    }

    /**
     * 获取指定ID的任务日志数据
     * @param taskId 任务ID
     */
    const getTaskLogById = (taskId: string) => {
        return taskLogs.get(taskId)
    }

    /**
     * 切换当前查看的任务日志
     * @param taskId 任务ID
     */
    const switchToTaskLog = (taskId: string) => {
        if (taskLogs.has(taskId)) {
            currentTaskId.value = taskId
        }
    }

    /**
     * 清除指定任务日志
     * @param taskId 任务ID
     */
    const removeTaskLog = (taskId: string) => {
        taskLogs.delete(taskId)
        const index = taskIds.value.indexOf(taskId)
        if (index > -1) {
            taskIds.value.splice(index, 1)
        }

        // 如果删除的是当前查看的任务日志，切换到第一个可用日志
        if (currentTaskId.value === taskId) {
            currentTaskId.value = taskIds.value.length > 0 ? taskIds.value[0] : ''
        }

        // 持久化存储
        saveToLocalStorage()
    }

    /**
     * 清除所有任务日志
     */
    const clearAllTaskLogs = () => {
        taskLogs.clear()
        taskIds.value = []
        currentTaskId.value = ''

        // 清除本地存储
        localStorage.removeItem('taskLogs')
        localStorage.removeItem('taskIds')
    }

    /**
     * 触发滚动到底部事件
     * @param taskId 任务ID
     */
    const triggerScrollToBottom = (taskId: string) => {
        scrollEventManager.trigger(taskId)
    }

    /**
     * 保存到本地存储
     */
    const saveToLocalStorage = () => {
        try {
            const logsData = Array.from(taskLogs.entries())
            localStorage.setItem('taskLogs', JSON.stringify(logsData))
            localStorage.setItem('taskIds', JSON.stringify(taskIds.value))
        } catch (error) {
            console.error('保存任务日志到本地存储失败:', error)
        }
    }

    /**
     * 从本地存储加载数据
     */
    const loadFromLocalStorage = () => {
        try {
            const savedLogs = localStorage.getItem('taskLogs')
            const savedIds = localStorage.getItem('taskIds')

            if (savedLogs) {
                const logsData = JSON.parse(savedLogs)
                taskLogs.clear()
                logsData.forEach(([key, value]: [string, TaskLogData]) => {
                    taskLogs.set(key, value)
                })
            }

            if (savedIds) {
                taskIds.value = JSON.parse(savedIds)
            }
        } catch (error) {
            console.error('从本地存储加载任务日志失败:', error)
        }
    }

    /**
     * 断开Socket连接
     */
    const disconnect = () => {
        // 移除事件监听器
        socketManager.off(NAMESPACE, 'task_logs', `${HANDLER_ID}_task_logs`)
        socketManager.off(NAMESPACE, 'task_complete', `${HANDLER_ID}_task_complete`)
    }

    // 初始化时加载本地存储的数据
    loadFromLocalStorage()

    return {
        // 响应式数据
        currentTaskId,
        taskLogs,
        taskIds,

        // 方法
        initSocket,
        ensureSocketConnection,
        addTaskLog,
        updateTaskLog,
        completeTaskLog,
        getCurrentTaskLog,
        getTaskLogById,
        switchToTaskLog,
        removeTaskLog,
        clearAllTaskLogs,
        saveToLocalStorage,
        loadFromLocalStorage,

        // 滚动事件管理器
        scrollEventManager,
        disconnect
    }
})