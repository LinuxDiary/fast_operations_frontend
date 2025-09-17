/**
 * 下载数据库管理器
 * 使用IndexedDB存储下载记录，支持跨窗口数据共享
 */

// 下载数据接口
interface DownloadData {
  download_id: string;
  source_type: string;
  source_id: string;
  name: string;
  filename: string;
  total_size: number;
  downloaded_size: number;
  progress: number;
  status: 'pending' | 'downloading' | 'paused' | 'completed' | 'failed' | 'cancelled';
  speed: number;
  remaining_time: number;
  file_path?: string; // 完成后的文件路径
  temp_path?: string; // 临时文件路径
  error_message?: string;
  created_at: number; // 创建时间戳
  updated_at: number; // 更新时间戳
  started_at?: number; // 开始下载时间戳
  completed_at?: number; // 完成时间戳
}

// 数据库配置
const DB_NAME = 'FastOperationsDownloadDB';
const DB_VERSION = 1;
const STORE_NAME = 'downloads';

/**
 * IndexedDB下载数据库管理器
 */
export class DownloadDatabase {
  private db: IDBDatabase | null = null;
  private initPromise: Promise<void> | null = null;

  /**
   * 初始化数据库
   */
  private async init(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('IndexedDB打开失败:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.log('下载数据库初始化成功');
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // 创建下载记录存储
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'download_id' });

          // 创建索引
          store.createIndex('status', 'status', { unique: false });
          store.createIndex('source_type', 'source_type', { unique: false });
          store.createIndex('created_at', 'created_at', { unique: false });
          store.createIndex('updated_at', 'updated_at', { unique: false });

          console.log('下载数据库表创建成功');
        }
      };
    });

    return this.initPromise;
  }

  /**
   * 确保数据库已初始化
   */
  private async ensureInit(): Promise<void> {
    if (!this.db) {
      await this.init();
    }
  }

  /**
   * 保存下载记录
   * @param downloadData 下载数据
   */
  async saveDownload(downloadData: Omit<DownloadData, 'created_at' | 'updated_at'>): Promise<void> {
    await this.ensureInit();

    if (!this.db) {
      throw new Error('数据库未初始化');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      const now = Date.now();
      const dataToSave: DownloadData = {
        ...downloadData,
        created_at: now,
        updated_at: now
      };

      // 检查是否已存在
      const getRequest = store.get(downloadData.download_id);

      getRequest.onsuccess = () => {
        const existingData = getRequest.result;

        if (existingData) {
          // 更新现有记录，保留创建时间
          dataToSave.created_at = existingData.created_at;
          dataToSave.updated_at = now;
        }

        const putRequest = store.put(dataToSave);

        putRequest.onsuccess = () => {
          console.log('下载记录保存成功:', downloadData.download_id);
          resolve();
        };

        putRequest.onerror = () => {
          console.error('下载记录保存失败:', putRequest.error);
          reject(putRequest.error);
        };
      };

      getRequest.onerror = () => {
        console.error('查询下载记录失败:', getRequest.error);
        reject(getRequest.error);
      };

      transaction.onerror = () => {
        console.error('下载数据库事务失败:', transaction.error);
        reject(transaction.error);
      };
    });
  }

  /**
   * 获取下载记录
   * @param downloadId 下载ID
   */
  async getDownload(downloadId: string): Promise<DownloadData | null> {
    await this.ensureInit();

    if (!this.db) {
      throw new Error('数据库未初始化');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(downloadId);

      request.onsuccess = () => {
        resolve(request.result || null);
      };

      request.onerror = () => {
        console.error('获取下载记录失败:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 获取所有下载记录
   * @param limit 限制数量
   */
  async getAllDownloads(limit?: number): Promise<DownloadData[]> {
    await this.ensureInit();

    if (!this.db) {
      throw new Error('数据库未初始化');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const index = store.index('updated_at');

      // 按更新时间倒序排列
      const request = index.openCursor(null, 'prev');
      const results: DownloadData[] = [];
      let count = 0;

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;

        if (cursor && (!limit || count < limit)) {
          results.push(cursor.value);
          count++;
          cursor.continue();
        } else {
          resolve(results);
        }
      };

      request.onerror = () => {
        console.error('获取所有下载记录失败:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 删除下载记录
   * @param downloadId 下载ID
   */
  async deleteDownload(downloadId: string): Promise<void> {
    await this.ensureInit();

    if (!this.db) {
      throw new Error('数据库未初始化');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(downloadId);

      request.onsuccess = () => {
        console.log('下载记录删除成功:', downloadId);
        resolve();
      };

      request.onerror = () => {
        console.error('下载记录删除失败:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 清空所有下载记录
   */
  async clearAllDownloads(): Promise<void> {
    await this.ensureInit();

    if (!this.db) {
      throw new Error('数据库未初始化');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();

      request.onsuccess = () => {
        console.log('所有下载记录已清空');
        resolve();
      };

      request.onerror = () => {
        console.error('清空下载记录失败:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 获取下载记录数量
   */
  async getDownloadCount(): Promise<number> {
    await this.ensureInit();

    if (!this.db) {
      throw new Error('数据库未初始化');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.count();

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        console.error('获取下载记录数量失败:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 关闭数据库连接
   */
  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.initPromise = null;
      console.log('下载数据库连接已关闭');
    }
  }
}

// 导出单例实例
export const downloadDatabase = new DownloadDatabase();

// 导出类型
export type { DownloadData };
