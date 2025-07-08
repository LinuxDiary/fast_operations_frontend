import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'
import { useUserStore } from './user'
import { io, Socket } from 'socket.io-client'

// 滚动事件类型
type ScrollCallback = (logId: string) => void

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
     * @param logId 日志ID
     */
    trigger(logId: string) {
        this.callbacks.forEach(callback => {
            try {
                callback(logId)
            } catch (error) {
                console.error('滚动回调执行失败:', error)
            }
        })
    }
}

// 全局滚动事件管理器
const scrollEventManager = new ScrollEventManager()

/**
 * 日志数据接口定义
 */
interface LogData {
    cmd: string
    start_time: string
    stdout: string
    stderr: string
    log_id: string
    end_time?: string
    status?: 'running' | 'completed' | 'failed'
    button_name?: string
    button_id?: string
}

/**
 * 日志存储管理
 */
export const useLogStore = defineStore('log', () => {
    const logDrawerVisibel = ref(false)
    const currentLogId = ref<string>('')
    const logs = reactive<Map<string, LogData>>(new Map())
    const logIds = ref<string[]>([])
    
    let socket: any = null

    /**
     * 初始化Socket连接
     */
    const initSocket = () => {
        // 如果Socket已连接，则不重复初始化
        if (socket && socket.connected) {
            console.log('Socket已连接，跳过初始化')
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
            reconnectionAttempts: 3,
            reconnectionDelay: 5000,
            reconnectionDelayMax: 5000,
            timeout: 5000,
            transports: ['websocket']
        })

        // 监听连接成功
        socket.on('connect', () => {
            console.log('✓ 日志Socket连接成功')
        })

        // 监听日志数据
        socket.on('logs', (data: LogData) => {
            console.log('收到日志数据:', data)
            updateLog(data)
        })

        // 监听日志完成事件
        socket.on('complete', (data: { log_id: string, time: string }) => {
            console.log('收到日志完成事件:', data)
            completeLog(data.log_id, data.time)
        })

        // 监听连接错误
        socket.on('connect_error', (error: any) => {
            console.error('日志Socket连接失败:', error)
        })

        // 监听断开连接
        socket.on('disconnect', (reason: string) => {
            console.warn('日志Socket连接断开:', reason)
        })
    }

    /**
     * 发送添加日志请求
     * @param logId 日志ID
     * @param buttonInfo 按钮信息（可选）
     */
    const addLog = (logId: string, buttonInfo?: { name: string, id: string }) => {
        if (!socket || !socket.connected) {
            console.warn('Socket未连接，无法发送add_log请求')
            return false
        }

        try {
            socket.emit('add-log', { log_id: logId })
            console.log(`发送add_log请求: ${logId}`)
            
            // 如果提供了按钮信息，先创建一个基础日志记录
            if (buttonInfo) {
                const baseLog: LogData = {
                    log_id: logId,
                    cmd: '',
                    start_time: new Date().toISOString(),
                    stdout: '',
                    stderr: '',
                    status: 'running',
                    button_name: buttonInfo.name,
                    button_id: buttonInfo.id
                }
                logs.set(logId, baseLog)
            }
            
            // 添加到日志ID列表
            if (!logIds.value.includes(logId)) {
                logIds.value.push(logId)
            }
            
            // 设置为当前查看的日志（新添加的日志总是成为活跃标签）
            currentLogId.value = logId
            
            return true
        } catch (error) {
            console.error('发送add_log失败:', error)
            return false
        }
    }

    /**
     * 更新日志数据
     * @param data 日志数据
     */
    const updateLog = (data: LogData) => {
        if (!data.log_id) {
            console.warn('收到无效的日志数据，缺少log_id')
            return
        }

        // 更新或创建日志记录
        const existingLog = logs.get(data.log_id)
        if (existingLog) {
            // 更新现有日志，累加stdout和stderr内容
            const updatedLog = {
                ...existingLog,
                ...data,
                // 累加stdout内容
                stdout: (existingLog.stdout || '') + (data.stdout || ''),
                // 累加stderr内容
                stderr: (existingLog.stderr || '') + (data.stderr || ''),
                // 确保按钮信息不被覆盖
                button_name: existingLog.button_name || data.button_name,
                button_id: existingLog.button_id || data.button_id
            }
            logs.set(data.log_id, updatedLog)
        } else {
            // 创建新日志记录
            logs.set(data.log_id, { ...data, status: 'running' })
        }

        // 确保日志ID在列表中
        if (!logIds.value.includes(data.log_id)) {
            logIds.value.push(data.log_id)
        }

        // 触发滚动到底部事件
        triggerScrollToBottom(data.log_id)
    }

    /**
     * 完成日志记录
     * @param logId 日志ID
     * @param endTime 完成时间
     */
    const completeLog = (logId: string, endTime: string) => {
        const existingLog = logs.get(logId)
        if (existingLog) {
            const updatedLog = {
                ...existingLog,
                end_time: endTime,
                status: 'completed' as const
            }
            logs.set(logId, updatedLog)
            console.log(`日志 ${logId} 已完成`)
        } else {
            console.warn(`尝试完成不存在的日志: ${logId}`)
        }
    }

    /**
     * 获取当前查看的日志数据
     */
    const getCurrentLog = () => {
        return currentLogId.value ? logs.get(currentLogId.value) : null
    }

    /**
     * 获取指定ID的日志数据
     * @param logId 日志ID
     */
    const getLogById = (logId: string) => {
        return logs.get(logId)
    }

    /**
     * 切换当前查看的日志
     * @param logId 日志ID
     */
    const switchToLog = (logId: string) => {
        if (logs.has(logId)) {
            currentLogId.value = logId
        }
    }

    /**
     * 清除指定日志
     * @param logId 日志ID
     */
    const removeLog = (logId: string) => {
        logs.delete(logId)
        const index = logIds.value.indexOf(logId)
        if (index > -1) {
            logIds.value.splice(index, 1)
        }
        
        // 如果删除的是当前查看的日志，切换到第一个可用日志
        if (currentLogId.value === logId) {
            currentLogId.value = logIds.value.length > 0 ? logIds.value[0] : ''
        }
    }

    /**
     * 清除所有日志
     */
    const clearAllLogs = () => {
        logs.clear()
        logIds.value = []
        currentLogId.value = ''
    }

    /**
     * 打开日志抽屉
     */
    const openLogDrawer = () => {
        logDrawerVisibel.value = true
    }

    /**
     * 关闭日志抽屉
     */
    const closeLogDrawer = () => {
        logDrawerVisibel.value = false
    }

    /**
     * 触发滚动到底部事件
     * @param logId 日志ID
     */
    const triggerScrollToBottom = (logId: string) => {
        scrollEventManager.trigger(logId)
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

    return {
        // 响应式数据
        logDrawerVisibel,
        currentLogId,
        logs,
        logIds,
        
        // 方法
        initSocket,
        addLog,
        updateLog,
        completeLog,
        getCurrentLog,
        getLogById,
        switchToLog,
        removeLog,
        
        // 滚动事件管理器
        scrollEventManager,
        clearAllLogs,
        openLogDrawer,
        closeLogDrawer,
        disconnect
    }
})
