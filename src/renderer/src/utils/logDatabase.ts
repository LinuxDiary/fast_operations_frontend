/**
 * 日志数据库管理器
 * 使用IndexedDB存储日志数据，支持跨窗口数据共享
 */

// 日志数据接口
interface LogData {
  cmd: string;
  start_time: string;
  stdout: string;
  stderr: string;
  log_id: string;
  end_time?: string;
  status?: 'running' | 'completed' | 'failed';
  button_name?: string;
  button_id?: string;
  created_at: number; // 创建时间戳
  updated_at: number; // 更新时间戳
}

// 数据库配置
const DB_NAME = 'FastOperationsLogDB';
const DB_VERSION = 1;
const STORE_NAME = 'logs';

/**
 * IndexedDB日志数据库管理器
 */
export class LogDatabase {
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
        console.log('IndexedDB初始化成功');
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // 创建日志存储对象
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'log_id' });
          
          // 创建索引
          store.createIndex('created_at', 'created_at', { unique: false });
          store.createIndex('status', 'status', { unique: false });
          store.createIndex('button_id', 'button_id', { unique: false });
          
          console.log('IndexedDB对象存储创建成功');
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
   * 添加或更新日志数据
   * @param logData 日志数据
   */
  async saveLog(logData: Omit<LogData, 'created_at' | 'updated_at'>): Promise<void> {
    await this.ensureInit();
    
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('数据库未初始化'));
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      // 先尝试获取现有数据
      const getRequest = store.get(logData.log_id);
      
      getRequest.onsuccess = () => {
        const existingData = getRequest.result;
        const now = Date.now();
        
        let dataToSave: LogData;
        
        if (existingData) {
          // 更新现有数据，累加stdout和stderr
          dataToSave = {
            ...existingData,
            ...logData,
            stdout: (existingData.stdout || '') + (logData.stdout || ''),
            stderr: (existingData.stderr || '') + (logData.stderr || ''),
            updated_at: now,
            // 保持原有的创建时间和按钮信息
            created_at: existingData.created_at,
            button_name: existingData.button_name || logData.button_name,
            button_id: existingData.button_id || logData.button_id,
          };
        } else {
          // 创建新数据
          dataToSave = {
            ...logData,
            created_at: now,
            updated_at: now,
          };
        }
        
        const putRequest = store.put(dataToSave);
        
        putRequest.onsuccess = () => {
          console.log(`日志数据已保存: ${logData.log_id}`);
          resolve();
        };
        
        putRequest.onerror = () => {
          console.error('保存日志数据失败:', putRequest.error);
          reject(putRequest.error);
        };
      };
      
      getRequest.onerror = () => {
        console.error('获取现有日志数据失败:', getRequest.error);
        reject(getRequest.error);
      };
    });
  }

  /**
   * 获取指定日志数据
   * @param logId 日志ID
   */
  async getLog(logId: string): Promise<LogData | null> {
    await this.ensureInit();
    
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('数据库未初始化'));
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(logId);
      
      request.onsuccess = () => {
        resolve(request.result || null);
      };
      
      request.onerror = () => {
        console.error('获取日志数据失败:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 获取所有日志数据
   * @param limit 限制数量（可选）
   */
  async getAllLogs(limit?: number): Promise<LogData[]> {
    await this.ensureInit();
    
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('数据库未初始化'));
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const index = store.index('created_at');
      
      // 按创建时间倒序获取
      const request = index.openCursor(null, 'prev');
      const results: LogData[] = [];
      let count = 0;
      
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor && (!limit || count < limit)) {
          results.push(cursor.value);
          count++;
          cursor.continue();
        } else {
          resolve(results);
        }
      };
      
      request.onerror = () => {
        console.error('获取所有日志数据失败:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 删除指定日志数据
   * @param logId 日志ID
   */
  async deleteLog(logId: string): Promise<void> {
    await this.ensureInit();
    
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('数据库未初始化'));
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(logId);
      
      request.onsuccess = () => {
        console.log(`日志数据已删除: ${logId}`);
        resolve();
      };
      
      request.onerror = () => {
        console.error('删除日志数据失败:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 清空所有日志数据
   */
  async clearAllLogs(): Promise<void> {
    await this.ensureInit();
    
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('数据库未初始化'));
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();
      
      request.onsuccess = () => {
        console.log('所有日志数据已清空');
        resolve();
      };
      
      request.onerror = () => {
        console.error('清空日志数据失败:', request.error);
        reject(request.error);
      };
    });
  }

  /**
   * 获取日志数量
   */
  async getLogCount(): Promise<number> {
    await this.ensureInit();
    
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('数据库未初始化'));
        return;
      }

      const transaction = this.db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.count();
      
      request.onsuccess = () => {
        resolve(request.result);
      };
      
      request.onerror = () => {
        console.error('获取日志数量失败:', request.error);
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
      console.log('IndexedDB连接已关闭');
    }
  }
}

// 导出单例实例
export const logDatabase = new LogDatabase();

// 导出类型
export type { LogData };