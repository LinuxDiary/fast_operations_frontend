import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'
import { socketManager } from '@/utils/socketManager'
import CryptoJS from 'crypto-js'

/**
 * 下载状态枚举
 */
export enum DownloadStatus {
    WAITING = 'waiting',
    DOWNLOADING = 'downloading',
    COMPLETED = 'completed',
    ERROR = 'error'
}

/**
 * 下载来源类型枚举
 */
export enum SourceType {
    PROJECT = 'project',
    TEMPLATE = 'template',
    TASK = 'task'
}

/**
 * 下载数据接口定义
 */
interface DownloadData {
    download_id: string
    filename: string
    total_size: number
    downloaded_size: number
    progress: number
    status: DownloadStatus
    start_time: string
    end_time?: string
    error_message?: string
    chunks: Uint8Array[]
    source_type: SourceType
    source_id: string
    source_name?: string
    md5?: string
    total_chunks?: number
    mime_type?: string
}

/**
 * 下载存储管理
 */
export const useDownloadStore = defineStore('download', () => {
    const downloadDrawerVisible = ref(false)
    const currentDownloadId = ref<string>('')
    const downloads = reactive<Map<string, DownloadData>>(new Map())
    const downloadIds = ref<string[]>([])
    
    const NAMESPACE = '/download'
    const HANDLER_ID = 'download'

    /**
     * 获取或创建下载记录的通用方法
     * @param downloadId 下载ID
     * @param createIfNotExists 如果不存在是否创建
     * @param filename 文件名（可选，仅在创建时使用）
     */
    const getOrCreateDownload = (downloadId: string, createIfNotExists = false, filename?: string): DownloadData | undefined => {
        let download = downloads.get(downloadId)
        if (!download && createIfNotExists) {
            download = {
                download_id: downloadId,
                filename: filename || '正在获取文件信息...',
                total_size: 0,
                downloaded_size: 0,
                progress: 0,
                status: DownloadStatus.WAITING,
                start_time: new Date().toISOString(),
                chunks: [],
                source_type: SourceType.PROJECT,
                source_id: downloadId
            }
            downloads.set(downloadId, download)
            if (!downloadIds.value.includes(downloadId)) {
                downloadIds.value.push(downloadId)
            }
        }
        return download
    }

    /**
     * 初始化Socket连接
     */
    const initSocket = () => {
        
        // 注册下载开始事件监听器
        socketManager.on(NAMESPACE, 'download_started', (data: {
            msg: string
            fileName: string
            fileSize: number
            md5: string
            totalChunks: number
            downloadType: string
            targetId: number
            downloadId: string
            mimeType?: string
        }) => {
            const download = getOrCreateDownload(data.downloadId, true, data.fileName)
            if (download) {
                Object.assign(download, {
                    total_size: data.fileSize,
                    status: DownloadStatus.DOWNLOADING,
                    md5: data.md5,
                    total_chunks: data.totalChunks,
                    mime_type: data.mimeType
                })
                currentDownloadId.value = data.downloadId
            }
        }, `${HANDLER_ID}_download_started`)

        // 注册下载数据分片事件监听器
        socketManager.on(NAMESPACE, 'download_data_chunk', (data: {
            chunk: string
            size: number
            chunkIndex: number
            totalChunks: number
            progress: number
            downloadId: string
        }) => {
            // 使用服务器传来的downloadId处理分片数据，如果不存在则创建
            const download = getOrCreateDownload(data.downloadId, true)
            if (download) {
                // 将base64字符串转换为Uint8Array
                const binaryString = atob(data.chunk)
                const bytes = new Uint8Array(binaryString.length)
                for (let i = 0; i < binaryString.length; i++) {
                    bytes[i] = binaryString.charCodeAt(i)
                }
                addDownloadChunk(data.downloadId, bytes, data.chunkIndex)
                socketManager.emit(NAMESPACE, 'chunk_received', {
                    downloadId: data.downloadId,
                    chunkIndex: data.chunkIndex,
                })
                // 更新下载进度
                download.progress = data.progress
                download.downloaded_size = Math.floor((data.progress / 100) * download.total_size)
            }
        }, `${HANDLER_ID}_download_data_chunk`)

        // 注册下载完成事件监听器
        socketManager.on(NAMESPACE, 'download_complete', async (data: {
            downloadId: string
            msg: string
        }) => {
            // 使用服务器传来的downloadId直接查找下载记录
            const download = getOrCreateDownload(data.downloadId, true)
            if (download) {
                // 直接完成下载，使用已有的文件信息
                await completeDownload(data.downloadId, download.filename, download.total_size)
            }
        }, `${HANDLER_ID}_download_complete`)

        // 注册下载错误事件监听器
        socketManager.on(NAMESPACE, 'download_error', (data: {
            downloadId: string
            msg: string
        }) => {
            const download = getOrCreateDownload(data.downloadId, true)
            if (download) {
                errorDownload(data.downloadId, data.msg)
            }
        }, `${HANDLER_ID}_download_error`)
        
    }

    /**
     * 开始下载
     * @param sourceType 来源类型
     * @param sourceId 来源ID
     * @param sourceName 来源名称
     * @param downloadId 下载ID（可选，如果不提供则自动生成）
     */
    const startDownload = (
        downloadId: string,
        sourceType: SourceType,
        sourceId: string,
        sourceName?: string,
        filename?: string
    ) => {
        if (!socketManager.isConnected(NAMESPACE)) {
            console.warn('Socket未连接，无法开始下载')
            return false
        }

        try {
            const id = downloadId || `${sourceType}_${sourceId}_${Date.now()}`
            
            // 使用通用方法创建下载记录
            const downloadData = getOrCreateDownload(id, true, filename || `${sourceType}_${sourceId}`)
            if (downloadData) {
                Object.assign(downloadData, {
                    source_type: sourceType,
                    source_id: sourceId,
                    source_name: sourceName
                })
            }
            
            currentDownloadId.value = id
            
            // 发送下载请求
            socketManager.emit(NAMESPACE, 'start_download', {
              downloadId: downloadId,
              type:sourceType,
              id:sourceId  
              // downloadId: id,
                // type: sourceType,
                // id: sourceId
            })
            
            openDownloadDrawer()
            
            console.log(`开始下载: ${id}`)
            return id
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
            download.status = DownloadStatus.DOWNLOADING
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
            download.status = DownloadStatus.COMPLETED
            download.end_time = new Date().toISOString()
            download.filename = filename
            download.total_size = totalSize
            download.progress = 100
            
            // 合并所有分片并下载文件
            await downloadFile(downloadId)
            
            // 发送下载完成事件
            if (socketManager.isConnected(NAMESPACE)) {
                socketManager.emit(NAMESPACE, 'download_finished', { downloadId })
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
            download.status = DownloadStatus.ERROR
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
                        download.status = DownloadStatus.ERROR
                        download.error_message = `文件完整性校验失败 (MD5不匹配)`
                        return
                    }
                    console.log('MD5校验通过')
                } catch (md5Error) {
                    console.error('MD5计算失败:', md5Error)
                    download.status = DownloadStatus.ERROR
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
            download.status = DownloadStatus.ERROR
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
        // 移除事件监听器
        socketManager.off(NAMESPACE, 'download_started', `${HANDLER_ID}_download_started`)
        socketManager.off(NAMESPACE, 'download_data_chunk', `${HANDLER_ID}_download_data_chunk`)
        socketManager.off(NAMESPACE, 'download_complete', `${HANDLER_ID}_download_complete`)
        socketManager.off(NAMESPACE, 'download_error', `${HANDLER_ID}_download_error`)
    }

    /**
     * 格式化文件大小
     * @param bytes 字节数
     */
    const formatFileSize = (bytes: number): string => {
        if (!bytes || bytes === 0) return '0 B'
        
        const units = ['B', 'KB', 'MB', 'GB', 'TB']
        const k = 1024
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        
        return `${(bytes / Math.pow(k, i)).toFixed(2)} ${units[i]}`
    }

    /**
     * 取消下载
     * @param downloadId 下载ID
     */
    const cancelDownload = (downloadId: string) => {
        const download = downloads.get(downloadId)
        if (!download) {
            console.warn('下载记录不存在')
            return false
        }
        
        // 只有正在下载的任务才能取消
        if (download.status !== DownloadStatus.DOWNLOADING) {
            console.warn('只能取消正在下载的任务')
            return false
        }
        
        try {
            // 发送取消下载事件
            if (socketManager.isConnected(NAMESPACE)) {
                socketManager.emit(NAMESPACE, 'cancel_download', { downloadId })
            }
            
            // 更新下载状态为错误
            Object.assign(download, {
                status: DownloadStatus.ERROR,
                error_message: '用户取消下载',
                end_time: new Date().toISOString()
            })
            
            console.log(`已取消下载: ${downloadId}`)
            return true
        } catch (error) {
            console.error('取消下载失败:', error)
            return false
        }
    }

    /**
     * 重试下载
     * @param downloadId 下载ID
     */
    const retryDownload = (downloadId: string): boolean | string => {
        const download = downloads.get(downloadId)
        if (!download) {
            console.error('下载记录不存在:', downloadId)
            return false
        }
        
        if (download.status !== DownloadStatus.ERROR) {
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
        cancelDownload,
        retryDownload
    }
})