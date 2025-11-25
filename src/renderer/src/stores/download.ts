import { defineStore } from 'pinia';
import { ref, reactive } from 'vue';
import { socketManager } from '@/utils/socketManager';
import { downloadDatabase, type DownloadData as DatabaseDownloadData } from '@/utils/downloadDatabase';
import { useWindowManagerStore } from './windowManager';
import CryptoJS from 'crypto-js';

/**
 * 下载状态枚举
 */
export enum DownloadStatus {
  WAITING = 'waiting',
  DOWNLOADING = 'downloading',
  COMPLETED = 'completed',
  ERROR = 'error',
}

/**
 * 下载来源类型枚举
 */
export enum SourceType {
  PROJECT = 'project',
  TEMPLATE = 'template',
  TASK = 'task',
  HOST = 'host_file_download',
  SCRIPT = 'script',
}

/**
 * 下载数据接口定义
 */
interface DownloadData {
  download_id: string;
  filename: string;
  total_size: number;
  downloaded_size: number;
  progress: number;
  status: DownloadStatus;
  start_time: string;
  end_time?: string;
  error_message?: string;
  chunks: Uint8Array[];
  source_type: SourceType;
  source_id: string;
  source_name?: string;
  md5?: string;
  total_chunks?: number;
  mime_type?: string;
  speed: number;
  remaining_time: number;
  file_path?: string; // 完成后的文件路径
  temp_path?: string; // 临时文件路径
}

/**
 * 下载窗口间通信消息类型
 */
interface DownloadWindowMessage {
  type: 'DOWNLOAD_UPDATE' | 'DOWNLOAD_COMPLETE' | 'DOWNLOAD_DELETED' | 'LOAD_HISTORY' | 'CLEAR_ALL';
  data?: DownloadData | { download_id: string } | { downloadIds: string[] };
}

/**
 * 下载存储管理
 */
export const useDownloadStore = defineStore('download', () => {
  const windowManagerStore = useWindowManagerStore();
  const downloadDrawerVisible = ref(false);
  const currentDownloadId = ref<string>('');
  const downloads = reactive<Map<string, DownloadData>>(new Map());
  const downloadIds = ref<string[]>([]);
  const isSocketInitialized = ref(false);

  const NAMESPACE = '/download';
  const HANDLER_ID = 'download';

  /**
   * 获取或创建下载记录的通用方法
   * @param downloadId 下载ID
   * @param createIfNotExists 如果不存在是否创建
   * @param filename 文件名（可选，仅在创建时使用）
   */
  const getOrCreateDownload = (
    downloadId: string,
    createIfNotExists = false,
    filename?: string
  ): DownloadData | undefined => {
    let download = downloads.get(downloadId);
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
        source_id: downloadId,
      };
      downloads.set(downloadId, download);
      if (!downloadIds.value.includes(downloadId)) {
        downloadIds.value.unshift(downloadId);
      }
    }
    return download;
  };

  /**
   * 发送消息给下载窗口
   * @param message 消息内容
   */
  const sendMessageToDownloadWindow = (message: DownloadWindowMessage) => {
    if (window.electronAPI) {
      try {
        // 创建可序列化的消息副本，移除不可克隆的属性
        const serializableMessage = {
          type: message.type,
          data: message.data
            ? {
                ...message.data,
                chunks: undefined, // 移除Uint8Array，因为它不能被克隆
              }
            : undefined,
        };

        window.electronAPI.sendDetailWindowMessage({
          targetWindowId: 'download-window',
          message: serializableMessage,
        });
      } catch (error) {
        console.error('发送消息到下载窗口失败:', error);
      }
    }
  };

  /**
   * 从数据库加载历史下载数据
   */
  const loadHistoryFromDatabase = async (): Promise<DownloadData[]> => {
    try {
      const dbDownloads = await downloadDatabase.getAllDownloads();
      return dbDownloads.map(dbDownload => ({
        download_id: dbDownload.download_id,
        filename: dbDownload.filename,
        total_size: dbDownload.total_size,
        downloaded_size: dbDownload.downloaded_size,
        progress: dbDownload.progress,
        status: dbDownload.status as DownloadStatus,
        start_time: new Date(dbDownload.created_at).toISOString(),
        end_time: dbDownload.completed_at ? new Date(dbDownload.completed_at).toISOString() : undefined,
        error_message: dbDownload.error_message,
        chunks: [], // 不加载chunks到内存
        source_type: dbDownload.source_type as SourceType,
        source_id: dbDownload.source_id,
        source_name: dbDownload.name,
        speed: dbDownload.speed,
        remaining_time: dbDownload.remaining_time,
        file_path: dbDownload.file_path,
        temp_path: dbDownload.temp_path,
      }));
    } catch (error) {
      console.error('从数据库加载历史下载数据失败:', error);
      return [];
    }
  };

  /**
   * 初始化Socket连接
   */
  const initSocket = () => {
    // 防止重复初始化
    if (isSocketInitialized.value) {
      console.log('下载Socket已经初始化，跳过重复初始化');
      return;
    }

    // 先移除可能存在的旧监听器
    socketManager.off(NAMESPACE, 'download_started', `${HANDLER_ID}_download_started`);
    socketManager.off(NAMESPACE, 'download_data_chunk', `${HANDLER_ID}_download_data_chunk`);
    socketManager.off(NAMESPACE, 'download_completed', `${HANDLER_ID}_download_completed`);
    socketManager.off(NAMESPACE, 'download_error', `${HANDLER_ID}_download_error`);

    // 注册下载开始事件监听器
    socketManager.on(
      NAMESPACE,
      'download_started',
      async (data: {
        msg: string;
        fileName: string;
        fileSize: number;
        md5: string;
        totalChunks: number;
        downloadType: string;
        targetId: number;
        downloadId: string;
        mimeType?: string;
      }) => {
        const download = getOrCreateDownload(data.downloadId, true, data.fileName);
        if (download) {
          Object.assign(download, {
            total_size: data.fileSize,
            status: DownloadStatus.DOWNLOADING,
            md5: data.md5,
            total_chunks: data.totalChunks,
            mime_type: data.mimeType,
            speed: 0,
            remaining_time: 0,
          });
          currentDownloadId.value = data.downloadId;

          // 保存到IndexedDB
          try {
            await downloadDatabase.saveDownload({
              download_id: download.download_id,
              source_type: download.source_type,
              source_id: download.source_id,
              name: download.source_name || download.filename,
              filename: download.filename,
              total_size: download.total_size,
              downloaded_size: download.downloaded_size,
              progress: download.progress,
              status: 'downloading',
              speed: download.speed,
              remaining_time: download.remaining_time,
              temp_path: download.temp_path,
            });
          } catch (error) {
            console.error('保存下载记录到数据库失败:', error);
          }

          // 发送消息给下载窗口
          sendMessageToDownloadWindow({
            type: 'DOWNLOAD_UPDATE',
            data: download,
          });
        }
      },
      `${HANDLER_ID}_download_started`
    );

    // 注册下载数据分片事件监听器
    socketManager.on(
      NAMESPACE,
      'download_data_chunk',
      async (data: {
        chunk: string;
        size: number;
        chunkIndex: number;
        totalChunks: number;
        progress: number;
        downloadId: string;
      }) => {
        // 使用服务器传来的downloadId处理分片数据，如果不存在则创建
        const download = getOrCreateDownload(data.downloadId, true);
        if (download) {
          // 将base64字符串转换为Uint8Array
          const binaryString = atob(data.chunk);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }

          // 写入临时文件而不是存储在内存中
          if (window.electronAPI) {
            try {
              await window.electronAPI.writeDownloadChunk({
                downloadId: data.downloadId,
                chunkIndex: data.chunkIndex,
                chunkData: Array.from(bytes),
              });
            } catch (error) {
              console.error('写入下载分片失败:', error);
            }
          }

          addDownloadChunk(data.downloadId, bytes, data.chunkIndex);
          socketManager.emit(NAMESPACE, 'chunk_received', {
            downloadId: data.downloadId,
            chunkIndex: data.chunkIndex,
          });
          // 更新下载进度
          download.progress = data.progress;
          download.downloaded_size = Math.floor((data.progress / 100) * download.total_size);

          // 计算下载速度和剩余时间
          const now = Date.now();
          const startTime = new Date(download.start_time).getTime();
          const elapsedTime = (now - startTime) / 1000; // 秒
          download.speed = elapsedTime > 0 ? download.downloaded_size / elapsedTime : 0;
          download.remaining_time =
            download.speed > 0 ? (download.total_size - download.downloaded_size) / download.speed : 0;

          // 保存到IndexedDB
          try {
            await downloadDatabase.saveDownload({
              download_id: download.download_id,
              source_type: download.source_type,
              source_id: download.source_id,
              name: download.source_name || download.filename,
              filename: download.filename,
              total_size: download.total_size,
              downloaded_size: download.downloaded_size,
              progress: download.progress,
              status: 'downloading',
              speed: download.speed,
              remaining_time: download.remaining_time,
              temp_path: download.temp_path,
            });
          } catch (error) {
            console.error('保存下载进度到数据库失败:', error);
          }

          // 发送消息给下载窗口
          sendMessageToDownloadWindow({
            type: 'DOWNLOAD_UPDATE',
            data: download,
          });
        }
      },
      `${HANDLER_ID}_download_data_chunk`
    );

    // 注册下载完成事件监听器
    socketManager.on(
      NAMESPACE,
      'download_complete',
      async (data: { downloadId: string; msg: string }) => {
        // 使用服务器传来的downloadId直接查找下载记录
        const download = getOrCreateDownload(data.downloadId, true);
        if (download) {
          // 合并文件并移动到最终位置
          if (window.electronAPI) {
            try {
              const result = await window.electronAPI.completeDownload({
                downloadId: data.downloadId,
                filename: download.filename,
                totalSize: download.total_size,
              });

              download.file_path = result.filePath;
              download.status = DownloadStatus.COMPLETED;
              download.end_time = new Date().toISOString();
              download.progress = 100;
              download.downloaded_size = download.total_size;

              // 保存到IndexedDB
              await downloadDatabase.saveDownload({
                download_id: download.download_id,
                source_type: download.source_type,
                source_id: download.source_id,
                name: download.source_name || download.filename,
                filename: download.filename,
                total_size: download.total_size,
                downloaded_size: download.downloaded_size,
                progress: download.progress,
                status: 'completed',
                speed: download.speed,
                remaining_time: 0,
                file_path: download.file_path,
                completed_at: Date.now(),
              });

              // 发送消息给下载窗口
              sendMessageToDownloadWindow({
                type: 'DOWNLOAD_COMPLETE',
                data: download,
              });
            } catch (error) {
              console.error('完成下载失败:', error);
              download.status = DownloadStatus.ERROR;
              download.error_message = error instanceof Error ? error.message : '下载完成处理失败';
            }
          } else {
            // 直接完成下载，使用已有的文件信息
            await completeDownload(data.downloadId, download.filename, download.total_size);
          }
        }
      },
      `${HANDLER_ID}_download_complete`
    );

    // 注册下载错误事件监听器
    socketManager.on(
      NAMESPACE,
      'download_error',
      async (data: { downloadId: string; msg: string }) => {
        const download = getOrCreateDownload(data.downloadId, true);
        if (download) {
          download.status = DownloadStatus.ERROR;
          download.error_message = data.msg;
          download.end_time = new Date().toISOString();

          // 保存到IndexedDB
          try {
            await downloadDatabase.saveDownload({
              download_id: download.download_id,
              source_type: download.source_type,
              source_id: download.source_id,
              name: download.source_name || download.filename,
              filename: download.filename,
              total_size: download.total_size,
              downloaded_size: download.downloaded_size,
              progress: download.progress,
              status: 'failed',
              speed: download.speed,
              remaining_time: 0,
              error_message: download.error_message,
            });
          } catch (error) {
            console.error('保存下载错误到数据库失败:', error);
          }

          // 发送消息给下载窗口
          sendMessageToDownloadWindow({
            type: 'DOWNLOAD_UPDATE',
            data: download,
          });

          errorDownload(data.downloadId, data.msg);
        }
      },
      `${HANDLER_ID}_download_error`
    );

    isSocketInitialized.value = true;
    console.log('下载Socket初始化完成');
  };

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
    filename?: string,
    hostId?: string,
    path?: string,
    cloud_host_id?: string | number
  ) => {
    console.log(cloud_host_id, 'sdsdsd');

    if (!socketManager.isConnected(NAMESPACE)) {
      console.warn('Socket未连接，无法开始下载');
      return false;
    }

    try {
      const id = downloadId || `${sourceType}_${sourceId}_${Date.now()}`;

      // 使用通用方法创建下载记录
      const downloadData = getOrCreateDownload(id, true, filename || `${sourceType}_${sourceId}`);
      if (downloadData) {
        Object.assign(downloadData, {
          source_type: sourceType,
          source_id: sourceId,
          source_name: sourceName,
        });
      }
      interface StartDownloadParams {
        downloadId: string;
        type: SourceType;
        path?: string;
        host_id?: string;
        cloud_host_id?: string | number;
      }
      currentDownloadId.value = id;
      if (path) {
        const params: StartDownloadParams = {
          downloadId: downloadId,
          type: sourceType,
          path: path,
        };
        if (hostId?.includes('server_')) {
          params.host_id = hostId.replace('server_', '');
        }
        if (hostId?.includes('host_')) {
          // params.cloud_host_id = hostId.replace('host_', '');
          params.cloud_host_id = cloud_host_id;
        }
        socketManager.emit(NAMESPACE, 'start_download', params);
      } else {
        // 发送下载请求
        socketManager.emit(NAMESPACE, 'start_download', {
          downloadId: downloadId,
          type: sourceType,
          id: JSON.parse(sourceId),
          // downloadId: id,
          // type: sourceType,
          // id: sourceId
        });
      }

      openDownloadDrawer();

      console.log(`开始下载: ${id}`);
      return id;
    } catch (error) {
      console.error('开始下载失败:', error);
      return false;
    }
  };

  /**
   * 更新下载进度
   * @param data 进度数据
   */
  const updateDownloadProgress = (data: {
    download_id: string;
    progress: number;
    downloaded_size: number;
    total_size: number;
  }) => {
    const download = downloads.get(data.download_id);
    if (download) {
      download.progress = data.progress;
      download.downloaded_size = data.downloaded_size;
      download.total_size = data.total_size;
      download.status = DownloadStatus.DOWNLOADING;
    }
  };

  /**
   * 添加下载数据分片
   * @param downloadId 下载ID
   * @param chunk 数据分片
   * @param chunkIndex 分片索引
   */
  const addDownloadChunk = (downloadId: string, chunk: Uint8Array, chunkIndex: number) => {
    const download = downloads.get(downloadId);
    if (download) {
      // 确保chunks数组有足够的长度
      while (download.chunks.length <= chunkIndex) {
        download.chunks.push(new Uint8Array(0));
      }
      download.chunks[chunkIndex] = chunk;
    }
  };

  /**
   * 完成下载
   * @param downloadId 下载ID
   * @param filename 文件名
   * @param totalSize 总大小
   */
  const completeDownload = async (downloadId: string, filename: string, totalSize: number) => {
    const download = downloads.get(downloadId);
    if (download) {
      download.status = DownloadStatus.COMPLETED;
      download.end_time = new Date().toISOString();
      download.filename = filename;
      download.total_size = totalSize;
      download.progress = 100;

      // 合并所有分片并下载文件
      await downloadFile(downloadId);

      // 发送下载完成事件
      if (socketManager.isConnected(NAMESPACE)) {
        socketManager.emit(NAMESPACE, 'download_finished', { downloadId });
      }

      console.log(`下载完成: ${downloadId}`);
    }
  };

  /**
   * 下载错误
   * @param downloadId 下载ID
   * @param errorMessage 错误信息
   */
  const errorDownload = (downloadId: string, errorMessage: string) => {
    const download = downloads.get(downloadId);
    if (download) {
      download.status = DownloadStatus.ERROR;
      download.error_message = errorMessage;
      download.end_time = new Date().toISOString();
      console.error(`下载失败: ${downloadId}, 错误: ${errorMessage}`);
    }
  };

  /**
   * 计算数据的MD5哈希值
   * @param data 要计算MD5的数据
   * @returns string MD5哈希值
   */
  const calculateMD5 = (data: Uint8Array): string => {
    // 将Uint8Array转换为WordArray
    const wordArray = CryptoJS.lib.WordArray.create(data);
    // 计算MD5哈希值
    const hash = CryptoJS.MD5(wordArray);
    // 返回十六进制字符串
    return hash.toString(CryptoJS.enc.Hex);
  };

  /**
   * 合并分片并下载文件
   * @param downloadId 下载ID
   */
  const downloadFile = async (downloadId: string) => {
    const download = downloads.get(downloadId);
    if (!download || download.chunks.length === 0) {
      console.error('无法下载文件，数据不完整');
      return;
    }

    try {
      // 计算总大小
      const totalSize = download.chunks.reduce((sum, chunk) => sum + chunk.length, 0);

      // 合并所有分片
      const mergedData = new Uint8Array(totalSize);
      let offset = 0;

      for (const chunk of download.chunks) {
        mergedData.set(chunk, offset);
        offset += chunk.length;
      }

      // MD5校验（如果服务器提供了MD5值）
      if (download.md5) {
        console.log('开始MD5校验...');
        try {
          const calculatedMD5 = calculateMD5(mergedData);
          if (calculatedMD5.toLowerCase() !== download.md5.toLowerCase()) {
            console.error(`MD5校验失败: 期望 ${download.md5}, 实际 ${calculatedMD5}`);
            download.status = DownloadStatus.ERROR;
            download.error_message = `文件完整性校验失败 (MD5不匹配)`;
            return;
          }
          console.log('MD5校验通过');
        } catch (md5Error) {
          console.error('MD5计算失败:', md5Error);
          download.status = DownloadStatus.ERROR;
          download.error_message = 'MD5校验计算失败';
          return;
        }
      }

      // 创建Blob并下载
      const blob = new Blob([mergedData]);
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = download.filename;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // 清理URL对象
      URL.revokeObjectURL(url);

      console.log(`文件下载成功: ${download.filename}`);
    } catch (error) {
      console.error('文件下载失败:', error);
      download.status = DownloadStatus.ERROR;
      download.error_message = '文件合并失败';
    }
  };

  /**
   * 获取当前查看的下载数据
   */
  const getCurrentDownload = () => {
    return currentDownloadId.value ? downloads.get(currentDownloadId.value) : null;
  };

  /**
   * 获取指定ID的下载数据
   * @param downloadId 下载ID
   */
  const getDownloadById = (downloadId: string) => {
    return downloads.get(downloadId);
  };

  /**
   * 切换当前查看的下载
   * @param downloadId 下载ID
   */
  const switchToDownload = (downloadId: string) => {
    if (downloads.has(downloadId)) {
      currentDownloadId.value = downloadId;
    }
  };

  /**
   * 移除下载记录
   * @param downloadId 下载ID
   */
  const removeDownload = async (downloadId: string) => {
    // 从内存中删除
    downloads.delete(downloadId);
    const index = downloadIds.value.indexOf(downloadId);
    if (index > -1) {
      downloadIds.value.splice(index, 1);
    }

    // 从数据库中删除
    try {
      await downloadDatabase.deleteDownload(downloadId);
      console.log(`已从数据库删除下载记录: ${downloadId}`);
    } catch (error) {
      console.error('从数据库删除下载记录失败:', error);
    }

    // 如果删除的是当前查看的下载，切换到第一个可用下载
    if (currentDownloadId.value === downloadId) {
      currentDownloadId.value = downloadIds.value.length > 0 ? downloadIds.value[0] : '';
    }

    // 发送消息给下载窗口
    sendMessageToDownloadWindow({
      type: 'DOWNLOAD_DELETED',
      data: { download_id: downloadId },
    });
  };

  /**
   * 清除所有下载记录
   */
  const clearAllDownloads = async () => {
    // 从内存中清除
    downloads.clear();
    downloadIds.value = [];
    currentDownloadId.value = '';

    // 从数据库中清除
    try {
      await downloadDatabase.clearAllDownloads();
      console.log('已清空数据库中的所有下载记录');
    } catch (error) {
      console.error('清空数据库下载记录失败:', error);
    }

    // 发送消息给下载窗口
    sendMessageToDownloadWindow({
      type: 'CLEAR_ALL',
    });
  };

  /**
   * 打开下载独立窗口
   */
  const openDownloadDrawer = () => {
    windowManagerStore.openDetailWindow({
      windowId: `download-window`,
      component: 'download-window',
      title: '下载管理',
      params: {},
    });
  };

  /**
   * 打开下载独立窗口
   */
  const openDownloadWindow = () => {
    windowManagerStore.openDetailWindow({
      windowId: `download-window`,
      component: 'download-window',
      title: '下载管理',
      params: {},
    });
  };

  /**
   * 关闭下载抽屉
   */
  const closeDownloadDrawer = () => {
    downloadDrawerVisible.value = false;
  };

  /**
   * 断开Socket连接
   */
  const disconnect = () => {
    // 移除事件监听器
    socketManager.off(NAMESPACE, 'download_started', `${HANDLER_ID}_download_started`);
    socketManager.off(NAMESPACE, 'download_data_chunk', `${HANDLER_ID}_download_data_chunk`);
    socketManager.off(NAMESPACE, 'download_complete', `${HANDLER_ID}_download_complete`);
    socketManager.off(NAMESPACE, 'download_error', `${HANDLER_ID}_download_error`);

    // 重置初始化标志
    isSocketInitialized.value = false;
    console.log('下载Socket连接已断开');
  };

  /**
   * 格式化文件大小
   * @param bytes 字节数
   */
  const formatFileSize = (bytes: number): string => {
    if (!bytes || bytes === 0) return '0 B';

    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const k = 1024;
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${units[i]}`;
  };

  /**
   * 取消下载
   * @param downloadId 下载ID
   */
  const cancelDownload = (downloadId: string) => {
    const download = downloads.get(downloadId);
    if (!download) {
      console.warn('下载记录不存在');
      return false;
    }

    // 只有正在下载的任务才能取消
    if (download.status !== DownloadStatus.DOWNLOADING) {
      console.warn('只能取消正在下载的任务');
      return false;
    }

    try {
      // 发送取消下载事件
      if (socketManager.isConnected(NAMESPACE)) {
        socketManager.emit(NAMESPACE, 'cancel_download', { downloadId });
      }

      // 更新下载状态为错误
      Object.assign(download, {
        status: DownloadStatus.ERROR,
        error_message: '用户取消下载',
        end_time: new Date().toISOString(),
      });

      console.log(`已取消下载: ${downloadId}`);
      return true;
    } catch (error) {
      console.error('取消下载失败:', error);
      return false;
    }
  };

  /**
   * 重试下载
   * @param downloadId 下载ID
   */
  const retryDownload = (downloadId: string): boolean | string => {
    const download = downloads.get(downloadId);
    if (!download) {
      console.error('下载记录不存在:', downloadId);
      return false;
    }

    if (download.status !== DownloadStatus.ERROR) {
      console.warn('只能重试失败的下载任务');
      return false;
    }

    // 生成新的下载ID
    const newDownloadId = `download_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

    // 重新开始下载，使用新的下载ID替换原有记录
    const success = startDownload(
      newDownloadId,
      download.source_type,
      download.source_id,
      download.source_name,
      download.filename
    );

    if (success) {
      // 删除原有的失败记录
      removeDownload(downloadId);
    }

    return success;
  };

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
    openDownloadWindow,
    closeDownloadDrawer,
    disconnect,
    formatFileSize,
    cancelDownload,
    retryDownload,
    sendMessageToDownloadWindow,
    loadHistoryFromDatabase,
  };
});
