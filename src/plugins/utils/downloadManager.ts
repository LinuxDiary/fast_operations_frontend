/**
 * 插件下载管理器
 * 负责管理插件的下载、进度跟踪、断点续传等功能
 */

import { EventEmitter } from 'events';

export interface DownloadTask {
  id: string;
  pluginId: string;
  pluginName: string;
  version: string;
  url: string;
  status: 'pending' | 'downloading' | 'paused' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  loaded: number;
  total: number;
  speed: number;
  error?: string;
  filePath?: string;
  createdAt: string;
  completedAt?: string;
}

export interface DownloadOptions {
  onProgress?: (task: DownloadTask) => void;
  onComplete?: (task: DownloadTask) => void;
  onError?: (task: DownloadTask, error: Error) => void;
  autoRetry?: boolean;
  maxRetries?: number;
}

/**
 * 插件下载管理器
 */
export class PluginDownloadManager extends EventEmitter {
  private downloads = new Map<string, DownloadTask>();
  private activeDownloads = new Set<string>();
  private maxConcurrentDownloads = 3;

  /**
   * 创建下载任务
   */
  createDownloadTask(
    pluginId: string,
    pluginName: string,
    version: string,
    url: string
  ): DownloadTask {
    const task: DownloadTask = {
      id: this.generateDownloadId(),
      pluginId,
      pluginName,
      version,
      url,
      status: 'pending',
      progress: 0,
      loaded: 0,
      total: 0,
      speed: 0,
      createdAt: new Date().toISOString(),
    };

    this.downloads.set(task.id, task);
    this.emit('taskCreated', task);

    return task;
  }

  /**
   * 开始下载
   */
  async startDownload(taskId: string, options: DownloadOptions = {}): Promise<void> {
    const task = this.downloads.get(taskId);
    if (!task) {
      throw new Error(`Download task ${taskId} not found`);
    }

    if (this.activeDownloads.size >= this.maxConcurrentDownloads) {
      task.status = 'pending';
      this.emit('taskQueued', task);
      return;
    }

    task.status = 'downloading';
    this.activeDownloads.add(taskId);
    this.emit('taskStarted', task);

    try {
      await this.downloadFile(task, options);
    } catch (error) {
      task.status = 'failed';
      task.error = error instanceof Error ? error.message : String(error);
      this.activeDownloads.delete(taskId);
      this.emit('taskFailed', task);
      options.onError?.(task, error as Error);

      // 自动重试
      if (options.autoRetry !== false) {
        const maxRetries = options.maxRetries || 3;
        await this.retryDownload(taskId, maxRetries, options);
      }
    }
  }

  /**
   * 暂停下载
   */
  pauseDownload(taskId: string): void {
    const task = this.downloads.get(taskId);
    if (!task || task.status !== 'downloading') {
      return;
    }

    task.status = 'paused';
    this.activeDownloads.delete(taskId);
    this.emit('taskPaused', task);
  }

  /**
   * 恢复下载
   */
  async resumeDownload(taskId: string, options: DownloadOptions = {}): Promise<void> {
    const task = this.downloads.get(taskId);
    if (!task || task.status !== 'paused') {
      return;
    }

    await this.startDownload(taskId, options);
  }

  /**
   * 取消下载
   */
  cancelDownload(taskId: string): void {
    const task = this.downloads.get(taskId);
    if (!task) {
      return;
    }

    task.status = 'cancelled';
    this.activeDownloads.delete(taskId);
    this.emit('taskCancelled', task);
  }

  /**
   * 重试下载
   */
  async retryDownload(
    taskId: string,
    maxRetries: number = 3,
    options: DownloadOptions = {}
  ): Promise<void> {
    const task = this.downloads.get(taskId);
    if (!task) {
      return;
    }

    let retryCount = 0;
    while (retryCount < maxRetries) {
      retryCount++;
      this.emit('taskRetrying', { task, retryCount });

      try {
        await this.startDownload(taskId, options);
        return;
      } catch (error) {
        if (retryCount >= maxRetries) {
          task.status = 'failed';
          task.error = `下载失败，已重试 ${maxRetries} 次`;
          this.emit('taskFailed', task);
          return;
        }

        // 等待一段时间后重试
        await new Promise(resolve => setTimeout(resolve, 2000 * retryCount));
      }
    }
  }

  /**
   * 获取下载任务
   */
  getDownloadTask(taskId: string): DownloadTask | undefined {
    return this.downloads.get(taskId);
  }

  /**
   * 获取所有下载任务
   */
  getAllDownloadTasks(): DownloadTask[] {
    return Array.from(this.downloads.values());
  }

  /**
   * 获取活跃的下载任务
   */
  getActiveDownloads(): DownloadTask[] {
    return Array.from(this.downloads.values()).filter(
      task => task.status === 'downloading'
    );
  }

  /**
   * 获取已完成的下载任务
   */
  getCompletedDownloads(): DownloadTask[] {
    return Array.from(this.downloads.values()).filter(
      task => task.status === 'completed'
    );
  }

  /**
   * 删除下载任务
   */
  deleteDownloadTask(taskId: string): void {
    const task = this.downloads.get(taskId);
    if (task) {
      // 如果任务正在下载，先取消
      if (task.status === 'downloading') {
        this.cancelDownload(taskId);
      }
      this.downloads.delete(taskId);
      this.emit('taskDeleted', task);
    }
  }

  /**
   * 清理已完成的下载任务
   */
  clearCompletedDownloads(): void {
    const completedTasks = this.getCompletedDownloads();
    completedTasks.forEach(task => {
      this.deleteDownloadTask(task.id);
    });
  }

  /**
   * 清理所有下载任务
   */
  clearAllDownloads(): void {
    this.downloads.forEach(task => {
      if (task.status === 'downloading') {
        this.cancelDownload(task.id);
      }
    });
    this.downloads.clear();
    this.emit('allTasksCleared');
  }

  /**
   * 下载文件
   */
  private async downloadFile(
    task: DownloadTask,
    options: DownloadOptions
  ): Promise<void> {
    // 这里应该实现实际的文件下载逻辑
    // 由于这是前端代码，需要使用 Electron 的 API 或浏览器下载功能
    // 这里提供一个模拟实现

    const totalSize = 10 * 1024 * 1024; // 模拟 10MB
    task.total = totalSize;

    const chunkSize = 1024 * 100; // 每次下载 100KB
    let loaded = task.loaded;

    const downloadInterval = setInterval(() => {
      if (task.status !== 'downloading') {
        clearInterval(downloadInterval);
        return;
      }

      loaded += chunkSize;
      task.loaded = Math.min(loaded, totalSize);
      task.progress = (task.loaded / totalSize) * 100;
      task.speed = chunkSize / 0.1; // KB/s

      this.emit('taskProgress', task);
      options.onProgress?.(task);

      if (task.loaded >= totalSize) {
        clearInterval(downloadInterval);
        task.status = 'completed';
        task.completedAt = new Date().toISOString();
        this.activeDownloads.delete(task.id);
        this.emit('taskCompleted', task);
        options.onComplete?.(task);
      }
    }, 100);

    return new Promise((resolve, reject) => {
      const checkStatus = () => {
        if (task.status === 'completed') {
          resolve();
        } else if (task.status === 'failed' || task.status === 'cancelled') {
          reject(new Error(task.error || 'Download cancelled'));
        } else {
          setTimeout(checkStatus, 100);
        }
      };
      checkStatus();
    });
  }

  /**
   * 生成下载 ID
   */
  private generateDownloadId(): string {
    return `download_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 获取下载统计信息
   */
  getDownloadStats(): {
    total: number;
    downloading: number;
    completed: number;
    failed: number;
    totalSize: number;
    downloadedSize: number;
  } {
    const tasks = Array.from(this.downloads.values());
    return {
      total: tasks.length,
      downloading: tasks.filter(t => t.status === 'downloading').length,
      completed: tasks.filter(t => t.status === 'completed').length,
      failed: tasks.filter(t => t.status === 'failed').length,
      totalSize: tasks.reduce((sum, t) => sum + t.total, 0),
      downloadedSize: tasks.reduce((sum, t) => sum + t.loaded, 0),
    };
  }
}

// 创建全局下载管理器实例
export const downloadManager = new PluginDownloadManager();
