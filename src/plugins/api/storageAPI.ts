/**
 * 插件存储 API
 * 提供数据存储功能，用于插件持久化数据
 */

import { EventEmitter } from 'events';

export class StorageAPI extends EventEmitter {
  private storage = new Map<string, any>();

  constructor() {
    super();
  }

  /**
   * 获取数据
   */
  async get(key: string): Promise<any> {
    return this.storage.get(key);
  }

  /**
   * 设置数据
   */
  async set(key: string, value: any): Promise<void> {
    const oldValue = this.storage.get(key);
    this.storage.set(key, value);
    this.emit('storageChanged', key, value, oldValue);
  }

  /**
   * 删除数据
   */
  async delete(key: string): Promise<void> {
    const value = this.storage.get(key);
    this.storage.delete(key);
    this.emit('storageDeleted', key, value);
  }

  /**
   * 检查键是否存在
   */
  async has(key: string): Promise<boolean> {
    return this.storage.has(key);
  }

  /**
   * 清空所有数据
   */
  async clear(): Promise<void> {
    this.storage.clear();
    this.emit('storageCleared');
  }

  /**
   * 获取所有键
   */
  async keys(): Promise<string[]> {
    return Array.from(this.storage.keys());
  }

  /**
   * 获取所有数据
   */
  async getAll(): Promise<Record<string, any>> {
    const result: Record<string, any> = {};
    this.storage.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }

  /**
   * 批量设置
   */
  async setMultiple(data: Record<string, any>): Promise<void> {
    Object.entries(data).forEach(([key, value]) => {
      this.storage.set(key, value);
    });
    this.emit('storageChangedMultiple', data);
  }

  /**
   * 批量删除
   */
  async deleteMultiple(keys: string[]): Promise<void> {
    keys.forEach((key) => {
      this.storage.delete(key);
    });
    this.emit('storageDeletedMultiple', keys);
  }
}
