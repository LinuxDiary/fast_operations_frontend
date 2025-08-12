import { io, Socket } from 'socket.io-client'
import { useUserStore } from '@/stores/user'

/**
 * Socket连接管理器
 * 用于管理全局的Socket.io连接，避免多个store创建重复连接
 */
class SocketManager {
    private static instance: SocketManager
    private sockets: Map<string, Socket> = new Map()
    private eventHandlers: Map<string, Map<string, Array<(data: any) => void>>> = new Map()

    private constructor() {}

    /**
     * 获取单例实例
     */
    static getInstance(): SocketManager {
        if (!SocketManager.instance) {
            SocketManager.instance = new SocketManager()
        }
        return SocketManager.instance
    }

    /**
     * 获取或创建Socket连接
     * @param namespace 命名空间
     * @param options 连接选项
     */
    getSocket(namespace: string, options?: any): Socket {
        const socketKey = namespace
        
        // 如果连接已存在且正常，直接返回
        if (this.sockets.has(socketKey)) {
            const existingSocket = this.sockets.get(socketKey)!
            if (existingSocket.connected) {
                return existingSocket
            }
            // 如果存在但未连接，不要立即断开，而是尝试重连
            if (!existingSocket.connected) {
                existingSocket.connect()
            }
            return existingSocket
        }

        // 检查token是否存在
        const userStore = useUserStore()
        if (!userStore.token) {
            throw new Error('No token available for socket connection')
        }

        const defaultOptions = {
            query: {
                token: userStore.token.replace('Bearer ', '')
            },
            autoConnect: false, // 改为手动连接，避免立即连接
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 2000,
            reconnectionDelayMax: 10000,
            timeout: 10000,
            transports: ['websocket']
        }

        const socket = io(`${import.meta.env.VITE_API_BASE_URL}${namespace}`, {
            ...defaultOptions,
            ...options
        })

        // 监听基础连接事件
        socket.on('connect', () => {
        })

        socket.on('connect_error', (error: any) => {
            console.error(`Socket连接失败: ${namespace}`, error)
        })

        socket.on('disconnect', (reason: string) => {
            console.warn(`Socket连接断开: ${namespace}`, reason)
        })

        socket.on('reconnect', (attemptNumber: number) => {
            console.info(`Socket重新连接成功: ${namespace}，尝试次数: ${attemptNumber}`)
        })

        socket.on('reconnect_attempt', (attemptNumber: number) => {
            console.info(`Socket尝试重新连接: ${namespace}，第 ${attemptNumber} 次`)
        })

        this.sockets.set(socketKey, socket)
        this.eventHandlers.set(socketKey, new Map())

        return socket
    }

    /**
     * 注册事件监听器
     * @param namespace 命名空间
     * @param event 事件名
     * @param handler 处理函数
     * @param handlerId 处理器ID，用于后续移除
     */
    on(namespace: string, event: string, handler: (data: any) => void, handlerId: string) {
        const socketKey = namespace
        
        // 检查是否已经注册过相同的事件监听器
        if (!this.eventHandlers.has(socketKey)) {
            this.eventHandlers.set(socketKey, new Map())
        }
        
        const handlers = this.eventHandlers.get(socketKey)!
        const eventKey = `${event}_${handlerId}`
        
        // 如果已经注册过，先移除旧的监听器
        if (handlers.has(eventKey)) {
            this.off(namespace, event, handlerId)
        }
        
        // 获取socket（不会重复创建）
        const socket = this.getSocket(namespace)
        
        handlers.set(eventKey, [handler])
        socket.on(event, handler)
        
    }

    /**
     * 移除事件监听器
     * @param namespace 命名空间
     * @param event 事件名
     * @param handlerId 处理器ID
     */
    off(namespace: string, event: string, handlerId: string) {
        const socket = this.sockets.get(namespace)
        if (!socket) return
        
        const handlers = this.eventHandlers.get(namespace)
        if (!handlers) return
        
        const eventKey = `${event}_${handlerId}`
        const eventHandlers = handlers.get(eventKey)
        
        if (eventHandlers) {
            eventHandlers.forEach(handler => {
                socket.off(event, handler)
            })
            handlers.delete(eventKey)
        }
    }

    /**
     * 发送消息
     * @param namespace 命名空间
     * @param event 事件名
     * @param data 数据
     */
    emit(namespace: string, event: string, data?: any) {
        const socket = this.sockets.get(namespace)
        if (socket && socket.connected) {
            socket.emit(event, data)
        } else {
        }
    }

    /**
     * 断开指定命名空间的连接
     * @param namespace 命名空间
     */
    disconnect(namespace: string) {
        const socket = this.sockets.get(namespace)
        if (socket) {
            socket.disconnect()
            this.sockets.delete(namespace)
            this.eventHandlers.delete(namespace)
        }
    }

    /**
     * 断开所有连接
     */
    disconnectAll() {
        this.sockets.forEach((socket) => {
            socket.disconnect()
        })
        this.sockets.clear()
        this.eventHandlers.clear()
    }

    /**
     * 检查连接状态
     * @param namespace 命名空间
     */
    isConnected(namespace: string): boolean {
        const socket = this.sockets.get(namespace)
        return socket ? socket.connected : false
    }

    /**
     * 确保连接可用
     * @param namespace 命名空间
     * @param options 连接选项
     */
    async ensureConnection(namespace: string, options?: any): Promise<boolean> {
        return new Promise((resolve) => {
            // 检查token是否存在
            const userStore = useUserStore()
            if (!userStore.token) {
                console.info(`无token，跳过Socket连接: ${namespace}`)
                resolve(false)
                return
            }

            let socket
            try {
                socket = this.getSocket(namespace, options)
            } catch (error) {
                console.info(`获取Socket失败: ${namespace}`, error)
                resolve(false)
                return
            }
            
            if (socket.connected) {
                resolve(true)
                return
            }

            // 设置连接成功监听器
            const onConnect = () => {
                socket.off('connect', onConnect)
                socket.off('connect_error', onError)
                console.info(`Socket连接建立成功: ${namespace}`)
                resolve(true)
            }

            // 设置连接失败监听器
            const onError = (error: any) => {
                socket.off('connect', onConnect)
                socket.off('connect_error', onError)
                console.error(`Socket连接建立失败: ${namespace}`, error)
                resolve(false)
            }

            socket.on('connect', onConnect)
            socket.on('connect_error', onError)

            // 如果未连接，尝试连接
            if (!socket.connected) {
                console.info(`开始连接Socket: ${namespace}`)
                socket.connect()
            }

            // 设置超时
            setTimeout(() => {
                socket.off('connect', onConnect)
                socket.off('connect_error', onError)
                console.warn(`Socket连接超时: ${namespace}`)
                resolve(false)
            }, 5000)
        })
    }
}

// 导出单例实例
export const socketManager = SocketManager.getInstance()
export default socketManager