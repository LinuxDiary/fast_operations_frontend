import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'
import { useUserStore } from './user'
import { io, Socket } from 'socket.io-client'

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
}

/**
 * 任务日志存储管理
 */
export const useTaskLogStore = defineStore('tasklog', () => {
    const currentTaskId = ref<string>('')
    const taskLogs = reactive<Map<string, TaskLogData>>(new Map())
    const taskIds = ref<string[]>([])

    let socket: Socket | null = null

    /**
     * 初始化Socket连接
     * 在项目启动时建立连接，确保连接的稳定性
     */
    const initSocket = () => {
        // 如果Socket已连接，则不重复初始化
        if (socket && socket.connected) {
            console.log('TaskLog Socket已连接，跳过初始化')
            return
        }

        if (socket) {
            socket.disconnect()
        }

        socket = io(`${import.meta.env.VITE_API_BASE_URL}/command`, {
            query: {
                token: useUserStore().token.replace('Bearer ', '')
            },
            autoConnect: true,
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 2000,
            reconnectionDelayMax: 10000,
            timeout: 10000,
            transports: ['websocket']
        })

        // 监听连接成功
        socket.on('connect', () => {
            console.log('✓ TaskLog Socket连接成功')
        })

        // 监听任务日志数据
        socket.on('task_logs', (data: TaskLogData) => {
            updateTaskLog(data)
        })

        // 监听任务完成事件
        socket.on('task_complete', (data: { task_id: string, time: string }) => {
            completeTaskLog(data.task_id, data.time)
        })

        // 监听连接错误
        socket.on('connect_error', (error: any) => {
            console.error('TaskLog Socket连接失败:', error)
        })

        // 监听断开连接
        socket.on('disconnect', (reason: string) => {
            console.warn('TaskLog Socket连接断开:', reason)
        })

        // 监听重新连接
        socket.on('reconnect', (attemptNumber: number) => {
            console.log(`TaskLog Socket重新连接成功，尝试次数: ${attemptNumber}`)
        })

        // 监听重新连接尝试
        socket.on('reconnect_attempt', (attemptNumber: number) => {
            console.log(`TaskLog Socket尝试重新连接，第 ${attemptNumber} 次`)
        })
    }

    /**
     * 确保Socket连接可用
     * 检查连接状态，如果断开则重新连接
     */
    const ensureSocketConnection = async (): Promise<boolean> => {
        return new Promise((resolve) => {
            if (!socket) {
                initSocket()
            }

            if (socket && socket.connected) {
                resolve(true)
                return
            }

            // 如果未连接，尝试连接
            if (socket && !socket.connected) {
                console.log('TaskLog Socket未连接，尝试重新连接...')

                // 设置连接成功监听器
                const onConnect = () => {
                    socket?.off('connect', onConnect)
                    socket?.off('connect_error', onError)
                    resolve(true)
                }

                // 设置连接失败监听器
                const onError = () => {
                    socket?.off('connect', onConnect)
                    socket?.off('connect_error', onError)
                    resolve(false)
                }

                socket.on('connect', onConnect)
                socket.on('connect_error', onError)

                // 尝试连接
                socket.connect()

                // 设置超时
                setTimeout(() => {
                    socket?.off('connect', onConnect)
                    socket?.off('connect_error', onError)
                    resolve(false)
                }, 5000)
            } else {
                resolve(false)
            }
        })
    }

    /**
     * 发送添加任务日志请求
     * @param taskId 任务ID
     * @param taskName 任务名称（可选）
     */
    const addTaskLog = async (taskId: string, taskName?: string): Promise<boolean> => {
        try {
            // 确保Socket连接可用
            const isConnected = await ensureSocketConnection()
            if (!isConnected) {
                console.error('无法建立Socket连接，发送addlog请求失败')
                return false
            }

            // 发送addlog请求
            socket!.emit('add-log', { log_id: taskId })
            console.log(`发送addlog请求: ${taskId}`)

            // 创建一个基础任务日志记录
            const baseTaskLog: TaskLogData = {
                finished: false,
                isError: false,
                log: '',
                log_id: taskId,
                taskId: taskId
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
        if (!data.taskId) {
            console.warn('收到无效的任务日志数据，缺少log_id或taskId')
            return
        }

        const taskId = data.log_id || data.taskId

        // 更新或创建任务日志记录
        const existingLog = taskLogs.get(taskId)
        if (existingLog) {
            // 更新现有日志，累加log内容
            const updatedLog = {
                ...existingLog,
                ...data,
                // 累加log内容
                log: (existingLog.log || '') + (data.log || ''),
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
     * @param endTime 完成时间（可选）
     */
    const completeTaskLog = (taskId: string, endTime?: string) => {
        const existingLog = taskLogs.get(taskId)
        if (existingLog) {
            const updatedLog = {
                ...existingLog,
                finished: true
            }
            taskLogs.set(taskId, updatedLog)
            console.log(`任务日志 ${taskId} 已完成`)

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
        if (socket) {
            socket.disconnect()
            socket = null
        }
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