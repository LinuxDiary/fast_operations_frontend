/**
 * 插件配置 API
 * 提供配置管理功能，用于插件配置的读取和修改
 */

import { EventEmitter } from 'events';

export class ConfigAPI extends EventEmitter {
  private configs = new Map<string, Record<string, any>>();

  /**
   * 获取插件配置
   */
  async getConfig(pluginId: string): Promise<Record<string, any>> {
    return this.configs.get(pluginId) || {};
  }

  /**
   * 设置插件配置
   */
  async setConfig(pluginId: string, config: Record<string, any>): Promise<void> {
    const oldConfig = this.configs.get(pluginId) || {};
    this.configs.set(pluginId, { ...oldConfig, ...config });
    this.emit('configChanged', pluginId, config, oldConfig);
  }

  /**
   * 更新插件配置
   */
  async updateConfig(pluginId: string, updates: Record<string, any>): Promise<void> {
    const currentConfig = this.configs.get(pluginId) || {};
    const newConfig = { ...currentConfig, ...updates };
    this.configs.set(pluginId, newConfig);
    this.emit('configChanged', pluginId, newConfig, currentConfig);
  }

  /**
   * 重置插件配置
   */
  async resetConfig(pluginId: string): Promise<void> {
    const oldConfig = this.configs.get(pluginId) || {};
    this.configs.set(pluginId, {});
    this.emit('configReset', pluginId, oldConfig);
  }

  /**
   * 删除插件配置
   */
  async deleteConfig(pluginId: string): Promise<void> {
    const oldConfig = this.configs.get(pluginId) || {};
    this.configs.delete(pluginId);
    this.emit('configDeleted', pluginId, oldConfig);
  }

  /**
   * 检查插件配置是否存在
   */
  async hasConfig(pluginId: string): Promise<boolean> {
    return this.configs.has(pluginId);
  }

  /**
   * 获取所有插件配置
   */
  async getAllConfigs(): Promise<Record<string, Record<string, any>>> {
    const result: Record<string, Record<string, any>> = {};
    this.configs.forEach((config, pluginId) => {
      result[pluginId] = config;
    });
    return result;
  }

  /**
   * 获取配置项
   */
  async getConfigItem(pluginId: string, key: string): Promise<any> {
    const config = this.configs.get(pluginId);
    return config ? config[key] : undefined;
  }

  /**
   * 设置配置项
   */
  async setConfigItem(pluginId: string, key: string, value: any): Promise<void> {
    const config = this.configs.get(pluginId) || {};
    const oldValue = config[key];
    config[key] = value;
    this.configs.set(pluginId, config);
    this.emit('configItemChanged', pluginId, key, value, oldValue);
  }

  /**
   * 删除配置项
   */
  async deleteConfigItem(pluginId: string, key: string): Promise<void> {
    const config = this.configs.get(pluginId);
    if (config && config[key] !== undefined) {
      const oldValue = config[key];
      delete config[key];
      this.emit('configItemDeleted', pluginId, key, oldValue);
    }
  }
}
