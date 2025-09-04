import { socketManager } from './socketManager'
import { useUserStore } from '@/stores/user'
import { useDownloadStore } from '@/stores/download'
import { useLogStore } from '@/stores/log'
import { useTaskLogStore } from '@/stores/tasklog'

/**
 * 全局Socket初始化管理
 * 在应用启动时建立所有必要的Socket连接
 */
class SocketInitializer {
    private static instance: SocketInitializer
    private initialized = false

    private constructor() {}

    static getInstance(): SocketInitializer {
        if (!SocketInitializer.instance) {
            SocketInitializer.instance = new SocketInitializer()
        }
        return SocketInitializer.instance
    }

    /**
     * 初始化所有Socket连接
     */
    async initializeAll() {
        if (this.initialized) {
            console.info('Socket连接已初始化，跳过重复初始化')
            return
        }

        try {
            const userStore = useUserStore()

            // 检查用户是否已登录
            if (!userStore.token) {
                console.warn('用户未登录，跳过Socket初始化')
                this.initialized = false // 确保未登录时重置初始化状态
                return
            }


            // 先初始化各个store的事件监听器（这会创建socket但不立即连接）
            const downloadStore = useDownloadStore()
            const logStore = useLogStore()
            const taskLogStore = useTaskLogStore()

            downloadStore.initSocket()
            logStore.initSocket()
            taskLogStore.initSocket()


            await this.waitForConnections(['/command', '/download'])

            this.initialized = true

        } catch (error) {
            console.error('Socket初始化失败:', error)
        }
    }

    /**
     * 等待指定的Socket连接建立
     * @param namespaces 命名空间列表
     * @param timeout 超时时间（毫秒）
     */
    private async waitForConnections(namespaces: string[], timeout = 10000): Promise<void> {
        const promises = namespaces.map(namespace =>
            socketManager.ensureConnection(namespace)
        )

        try {
            await Promise.race([
                Promise.all(promises),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Socket连接超时')), timeout)
                )
            ])
        } catch (error) {
            console.warn('部分Socket连接可能未建立:', error)
        }
    }

    /**
     * 重新初始化所有连接（用于用户重新登录等场景）
     */
    async reinitialize() {
        console.info('重新初始化Socket连接...')

        // 断开所有现有连接
        socketManager.disconnectAll()

        // 重置初始化状态
        this.initialized = false

        // 重新初始化
        await this.initializeAll()
    }

    /**
     * 检查token并初始化连接（用于用户登录后）
     */
    async checkTokenAndInitialize() {
        const userStore = useUserStore()
        if (userStore.token && !this.initialized) {
            await this.initializeAll()
        } else if (!userStore.token && this.initialized) {
            socketManager.disconnectAll()
            this.initialized = false
        }
    }

    /**
     * 检查是否已初始化
     */
    isInitialized(): boolean {
        return this.initialized
    }

    /**
     * 检查所有关键连接是否正常
     */
    checkConnections(): { command: boolean, download: boolean } {
        return {
            command: socketManager.isConnected('/command'),
            download: socketManager.isConnected('/download')
        }
    }

    /**
     * 检查特定host的连接状态
     * @param hostId 主机ID
     */
    checkHostConnection(hostId: string): boolean {
        return socketManager.isConnected(`/host_${hostId}`)
    }
}

// 导出单例实例
export const socketInitializer = SocketInitializer.getInstance()
export default socketInitializer
