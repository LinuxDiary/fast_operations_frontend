import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'
import { useUserStore } from './user'
import { io } from 'socket.io-client'
import CryptoJS from 'crypto-js'

/**
 * 下载数据接口定义
 */
interface DownloadData {
    download_id: string
    filename: string
    total_size: number
    downloaded_size: number
    progress: number
    status: 'waiting' | 'downloading' | 'completed' | 'error'
    start_time: string
    end_time?: string
    error_message?: string
    chunks: Uint8Array[]
    source_type: 'project' | 'template' | 'task'
    source_id: string
    source_name?: string
    md5?: string
    total_chunks?: number
}

/**
 * 下载存储管理
 */
export const useDownloadStore = defineStore('download', () => {
    const downloadDrawerVisible = ref(false)
    const currentDownloadId = ref<string>('')
    const downloads = reactive<Map<string, DownloadData>>(new Map())
    const downloadIds = ref<string[]>([])
    
    let socket: any = null

    /**
     * 初始化Socket连接
     */
    const initSocket = () => {
        // 如果Socket已连接，则不重复初始化
        if (socket && socket.connected) {
            console.log('下载Socket已连接，跳过初始化')
            return
        }
        
        if (socket) {
            socket.disconnect()
        }
        
        // TODO: 替换为实际的下载WebSocket地址
        socket = io(`${import.meta.env.VITE_API_BASE_URL}/download`, {
            query: {
                token: useUserStore().token.replace('Bearer ', '')
            },
            autoConnect: true,
            reconnection: true,
            reconnectionAttempts: 3,
            reconnectionDelay: 5000,
            reconnectionDelayMax: 5000,
            timeout: 5000,
            transports: ['websocket'],
        })

        // 监听连接成功
        socket.on('connect', () => {
            console.log('✓ 下载Socket连接成功')
        })

        // 监听下载开始
        socket.on('download_started', (data: {
            msg: string
            fileName: string
            fileSize: number
            md5: string
            totalChunks: number
            downloadType: string
            targetId: number
            downloadId: string
        }) => {
            // 使用服务器传来的downloadId直接查找下载记录
            const download = downloads.get(data.downloadId)
            if (download) {
                download.filename = data.fileName
                download.total_size = data.fileSize
                download.status = 'downloading'
                download.md5 = data.md5
                download.total_chunks = data.totalChunks
                
                // 设置为当前查看的下载
                currentDownloadId.value = data.downloadId
            }
        })

        // 监听下载数据分片
        socket.on('download_data_chunk', (data: {
            chunk: string
            size: number
            chunkIndex: number
            totalChunks: number
            progress: number
            downloadId: string
        }) => {
            // 使用服务器传来的downloadId处理分片数据
            const download = downloads.get(data.downloadId)
            if (download) {
                // 将base64字符串转换为Uint8Array
                const binaryString = atob(data.chunk)
                const bytes = new Uint8Array(binaryString.length)
                for (let i = 0; i < binaryString.length; i++) {
                    bytes[i] = binaryString.charCodeAt(i)
                }
                addDownloadChunk(data.downloadId, bytes, data.chunkIndex)
                socket.emit('chunk_received', {
                    downloadId: data.downloadId,
                    chunkIndex: data.chunkIndex,
                })
                // 更新下载进度
                download.progress = data.progress
                download.downloaded_size = Math.floor((data.progress / 100) * download.total_size)
            }
        })

        // 监听下载完成
        socket.on('download_complete', async (data: {
            message: string
            fileName: string
            size: number
            md5: string
            totalChunks: number
            downloadType: string
            targetId: number
            downloadId: string
        }) => {
            // 使用服务器传来的downloadId直接查找下载记录
            const download = downloads.get(data.downloadId)
            if (download) {
                // 更新MD5值
                download.md5 = data.md5
                await completeDownload(data.downloadId, data.fileName, data.size)
            }
        })

        // 监听下载错误
        socket.on('download_error', (data: {
            downloadId: string
            msg: string
        }) => {
            errorDownload(data.downloadId, data.msg)
        })

        // 监听连接错误
        socket.on('connect_error', (error: any) => {
            console.error('下载Socket连接失败:', error)
        })

        // 监听断开连接
        socket.on('disconnect', (reason: string) => {
            console.warn('下载Socket连接断开:', reason)
        })
    }

    /**
     * 开始下载
     * @param downloadId 下载ID
     * @param sourceType 来源类型
     * @param sourceId 来源ID
     * @param sourceName 来源名称
     * @param filename 文件名
     */
    const startDownload = (
        downloadId: string,
        sourceType: 'project' | 'template' | 'task',
        sourceId: string,
        sourceName?: string,
        filename?: string
    ) => {
        if (!socket || !socket.connected) {
            console.warn('Socket未连接，无法开始下载')
            return false
        }

        try {
            // 创建下载记录
            const downloadData: DownloadData = {
                download_id: downloadId,
                filename: filename || `${sourceType}_${sourceId}`,
                total_size: 0,
                downloaded_size: 0,
                progress: 0,
                status: 'waiting',
                start_time: new Date().toISOString(),
                chunks: [],
                source_type: sourceType,
                source_id: sourceId,
                source_name: sourceName
            }
            
            downloads.set(downloadId, downloadData)
            
            // 添加到下载ID列表
            if (!downloadIds.value.includes(downloadId)) {
                downloadIds.value.push(downloadId)
            }
            
            // 设置为当前查看的下载
            currentDownloadId.value = downloadId
            
            // 发送下载请求
            socket.emit('start_download', {
                downloadId: downloadId,
                // source_type: sourceType,
                // source_id: sourceId,
                type:sourceType,
                id:sourceId
            })
            
            // 自动打开下载抽屉
            downloadDrawerVisible.value = true
            
            console.log(`开始下载: ${downloadId}`)
            return true
        } catch (error) {
            console.error('开始下载失败:', error)
            return false
        }
    }

    /**
     * 更新下载进度
     * @param data 进度数据
     */
    const updateDownloadProgress = (data: {
        download_id: string
        progress: number
        downloaded_size: number
        total_size: number
    }) => {
        const download = downloads.get(data.download_id)
        if (download) {
            download.progress = data.progress
            download.downloaded_size = data.downloaded_size
            download.total_size = data.total_size
            download.status = 'downloading'
        }
    }

    /**
     * 添加下载数据分片
     * @param downloadId 下载ID
     * @param chunk 数据分片
     * @param chunkIndex 分片索引
     */
    const addDownloadChunk = (downloadId: string, chunk: Uint8Array, chunkIndex: number) => {
        const download = downloads.get(downloadId)
        if (download) {
            // 确保chunks数组有足够的长度
            while (download.chunks.length <= chunkIndex) {
                download.chunks.push(new Uint8Array(0))
            }
            download.chunks[chunkIndex] = chunk
        }
    }

    /**
     * 完成下载
     * @param downloadId 下载ID
     * @param filename 文件名
     * @param totalSize 总大小
     */
    const completeDownload = async (downloadId: string, filename: string, totalSize: number) => {
        const download = downloads.get(downloadId)
        if (download) {
            download.status = 'completed'
            download.end_time = new Date().toISOString()
            download.filename = filename
            download.total_size = totalSize
            download.progress = 100
            
            // 合并所有分片并下载文件
            await downloadFile(downloadId)
            
            // 发送下载完成事件
            if (socket) {
                socket.emit('download_finished', { downloadId })
            }
            
            console.log(`下载完成: ${downloadId}`)
        }
    }

    /**
     * 下载错误
     * @param downloadId 下载ID
     * @param errorMessage 错误信息
     */
    const errorDownload = (downloadId: string, errorMessage: string) => {
        const download = downloads.get(downloadId)
        if (download) {
            download.status = 'error'
            download.error_message = errorMessage
            download.end_time = new Date().toISOString()
            console.error(`下载失败: ${downloadId}, 错误: ${errorMessage}`)
        }
    }

    /**
     * 计算数据的MD5哈希值
     * @param data 要计算MD5的数据
     * @returns string MD5哈希值
     */
    const calculateMD5 = (data: Uint8Array): string => {
        // 将Uint8Array转换为WordArray
        const wordArray = CryptoJS.lib.WordArray.create(data)
        // 计算MD5哈希值
        const hash = CryptoJS.MD5(wordArray)
        // 返回十六进制字符串
        return hash.toString(CryptoJS.enc.Hex)
    }

    /**
     * 合并分片并下载文件
     * @param downloadId 下载ID
     */
    const downloadFile = async (downloadId: string) => {
        const download = downloads.get(downloadId)
        if (!download || download.chunks.length === 0) {
            console.error('无法下载文件，数据不完整')
            return
        }

        try {
            // 计算总大小
            const totalSize = download.chunks.reduce((sum, chunk) => sum + chunk.length, 0)
            
            // 合并所有分片
            const mergedData = new Uint8Array(totalSize)
            let offset = 0
            
            for (const chunk of download.chunks) {
                mergedData.set(chunk, offset)
                offset += chunk.length
            }
            
            // MD5校验（如果服务器提供了MD5值）
            if (download.md5) {
                console.log('开始MD5校验...')
                try {
                    const calculatedMD5 = calculateMD5(mergedData)
                    if (calculatedMD5.toLowerCase() !== download.md5.toLowerCase()) {
                        console.error(`MD5校验失败: 期望 ${download.md5}, 实际 ${calculatedMD5}`)
                        download.status = 'error'
                        download.error_message = `文件完整性校验失败 (MD5不匹配)`
                        return
                    }
                    console.log('MD5校验通过')
                } catch (md5Error) {
                    console.error('MD5计算失败:', md5Error)
                    download.status = 'error'
                    download.error_message = 'MD5校验计算失败'
                    return
                }
            }
            
            // 创建Blob并下载
            const blob = new Blob([mergedData])
            const url = URL.createObjectURL(blob)
            
            const link = document.createElement('a')
            link.href = url
            link.download = download.filename
            link.target = '_blank'
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            
            // 清理URL对象
            URL.revokeObjectURL(url)
            
            console.log(`文件下载成功: ${download.filename}`)
        } catch (error) {
            console.error('文件下载失败:', error)
            download.status = 'error'
            download.error_message = '文件合并失败'
        }
    }

    /**
     * 获取当前查看的下载数据
     */
    const getCurrentDownload = () => {
        return currentDownloadId.value ? downloads.get(currentDownloadId.value) : null
    }

    /**
     * 获取指定ID的下载数据
     * @param downloadId 下载ID
     */
    const getDownloadById = (downloadId: string) => {
        return downloads.get(downloadId)
    }

    /**
     * 切换当前查看的下载
     * @param downloadId 下载ID
     */
    const switchToDownload = (downloadId: string) => {
        if (downloads.has(downloadId)) {
            currentDownloadId.value = downloadId
        }
    }

    /**
     * 移除下载记录
     * @param downloadId 下载ID
     */
    const removeDownload = (downloadId: string) => {
        downloads.delete(downloadId)
        const index = downloadIds.value.indexOf(downloadId)
        if (index > -1) {
            downloadIds.value.splice(index, 1)
        }
        
        // 如果删除的是当前查看的下载，切换到第一个可用下载
        if (currentDownloadId.value === downloadId) {
            currentDownloadId.value = downloadIds.value.length > 0 ? downloadIds.value[0] : ''
        }
    }

    /**
     * 清除所有下载记录
     */
    const clearAllDownloads = () => {
        downloads.clear()
        downloadIds.value = []
        currentDownloadId.value = ''
    }

    /**
     * 打开下载抽屉
     */
    const openDownloadDrawer = () => {
        downloadDrawerVisible.value = true
    }

    /**
     * 关闭下载抽屉
     */
    const closeDownloadDrawer = () => {
        downloadDrawerVisible.value = false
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

    /**
     * 格式化文件大小
     * @param bytes 字节数
     */
    const formatFileSize = (bytes: number): string => {
        if (bytes === 0) return '0 B'
        const k = 1024
        const sizes = ['B', 'KB', 'MB', 'GB']
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }

    /**
     * 重试下载
     * @param downloadId 下载ID
     */
    const retryDownload = (downloadId: string): boolean => {
        const download = downloads.get(downloadId)
        if (!download) {
            console.error('下载记录不存在:', downloadId)
            return false
        }
        
        if (download.status !== 'error') {
            console.warn('只能重试失败的下载任务')
            return false
        }
        
        // 生成新的下载ID
        const newDownloadId = `download_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        
        // 重新开始下载，使用新的下载ID替换原有记录
        const success = startDownload(
            newDownloadId,
            download.source_type,
            download.source_id,
            download.source_name,
            download.filename
        )
        
        if (success) {
            // 删除原有的失败记录
            removeDownload(downloadId)
        }
        
        return success
    }

    return {
        // 响应式数据
        downloadDrawerVisible,
        currentDownloadId,
        downloads,
        downloadIds,
        
        // 方法
        initSocket,
        startDownload,
        updateDownloadProgress,
        addDownloadChunk,
        completeDownload,
        errorDownload,
        downloadFile,
        getCurrentDownload,
        getDownloadById,
        switchToDownload,
        removeDownload,
        clearAllDownloads,
        openDownloadDrawer,
        closeDownloadDrawer,
        disconnect,
        formatFileSize,
        retryDownload
    }
})