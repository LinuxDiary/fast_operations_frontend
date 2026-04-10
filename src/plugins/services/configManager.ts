import { PluginConfigDefinition, PluginConfigStorage, ConfigPermissionEnum } from '../types/config';
import type { PluginConfigManager as IPluginConfigManager } from '../types/config';

/**
 * 插件配置存储实现（使用 localStorage）
 */
class LocalStorageConfigStorage implements PluginConfigStorage {
  async get(pluginId: string): Promise<Record<string, any>> {
    try {
      const data = localStorage.getItem(`plugin_config_${pluginId}`);
      return data ? JSON.parse(data) : {};
    } catch (error) {
      console.error(`Failed to get config for plugin ${pluginId}:`, error);
      return {};
    }
  }

  async set(pluginId: string, config: Record<string, any>): Promise<void> {
    try {
      localStorage.setItem(`plugin_config_${pluginId}`, JSON.stringify(config));
    } catch (error) {
      console.error(`Failed to set config for plugin ${pluginId}:`, error);
      throw error;
    }
  }

  async delete(pluginId: string): Promise<void> {
    localStorage.removeItem(`plugin_config_${pluginId}`);
  }

  async exists(pluginId: string): Promise<boolean> {
    return !!localStorage.getItem(`plugin_config_${pluginId}`);
  }

  async list(): Promise<string[]> {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('plugin_config_')) {
        keys.push(key.replace('plugin_config_', ''));
      }
    }
    return keys;
  }
}

/**
 * 插件配置管理器实现
 */
export class PluginConfigManager implements IPluginConfigManager {
  private storage: PluginConfigStorage;
  private configDefinitions = new Map<string, PluginConfigDefinition>();
  private configCallbacks = new Map<string, Set<(config: Record<string, any>) => void>>();

  constructor(storage?: PluginConfigStorage) {
    this.storage = storage || new LocalStorageConfigStorage();
  }

  /**
   * 注册配置定义
   */
  registerConfigDefinition(definition: PluginConfigDefinition): void {
    this.configDefinitions.set(definition.id, definition);
  }

  /**
   * 获取插件配置
   */
  async getPluginConfig(pluginId: string): Promise<Record<string, any>> {
    const config = await this.storage.get(pluginId);
    const definition = this.configDefinitions.get(pluginId);

    if (definition) {
      // 合并默认配置
      return {
        ...definition.defaultConfig,
        ...config,
      };
    }

    return config;
  }

  /**
   * 设置插件配置
   */
  async setPluginConfig(pluginId: string, config: Record<string, any>): Promise<void> {
    await this.storage.set(pluginId, config);
    this.notifyConfigChange(pluginId, config);
  }

  /**
   * 更新插件配置
   */
  async updatePluginConfig(pluginId: string, updates: Partial<Record<string, any>>): Promise<void> {
    const currentConfig = await this.getPluginConfig(pluginId);
    const newConfig = { ...currentConfig, ...updates };
    await this.setPluginConfig(pluginId, newConfig);
  }

  /**
   * 重置插件配置
   */
  async resetPluginConfig(pluginId: string): Promise<void> {
    const definition = this.configDefinitions.get(pluginId);
    if (definition) {
      await this.setPluginConfig(pluginId, { ...definition.defaultConfig });
    } else {
      await this.storage.delete(pluginId);
    }
  }

  /**
   * 验证配置
   */
  async validateConfig(pluginId: string, config: Record<string, any>): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = [];
    const definition = this.configDefinitions.get(pluginId);

    if (!definition) {
      return { valid: true, errors: [] };
    }

    // 验证每个设置项
    for (const setting of definition.settings) {
      const value = config[setting.key];

      // 检查必填项
      if (setting.required && (value === undefined || value === null || value === '')) {
        errors.push(`${setting.label} 是必填项`);
        continue;
      }

      // 类型验证
      if (value !== undefined && value !== null) {
        const typeValid = this.validateType(value, setting.type);
        if (!typeValid) {
          errors.push(`${setting.label} 必须是 ${setting.type} 类型`);
        }
      }

      // 自定义验证
      if (setting.validation?.custom && value !== undefined) {
        const result = setting.validation.custom(value);
        if (typeof result === 'string') {
          errors.push(`${setting.label}: ${result}`);
        }
      }

      // 正则验证
      if (setting.validation?.pattern && typeof value === 'string') {
        if (!new RegExp(setting.validation.pattern).test(value)) {
          errors.push(`${setting.label} 格式不正确`);
        }
      }

      // 长度/数值范围验证
      if (setting.validation) {
        const validation = setting.validation;
        if (typeof value === 'string') {
          if (validation.minLength && value.length < validation.minLength) {
            errors.push(`${setting.label} 至少需要 ${validation.minLength} 个字符`);
          }
          if (validation.maxLength && value.length > validation.maxLength) {
            errors.push(`${setting.label} 最多允许 ${validation.maxLength} 个字符`);
          }
        }
        if (typeof value === 'number') {
          if (validation.min !== undefined && value < validation.min) {
            errors.push(`${setting.label} 不能小于 ${validation.min}`);
          }
          if (validation.max !== undefined && value > validation.max) {
            errors.push(`${setting.label} 不能大于 ${validation.max}`);
          }
        }
      }
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * 验证单个设置项
   */
  async validateSetting(pluginId: string, settingKey: string, value: any): Promise<{ valid: boolean; error?: string }> {
    const definition = this.configDefinitions.get(pluginId);
    if (!definition) {
      return { valid: true };
    }

    const setting = definition.settings.find(s => s.key === settingKey);
    if (!setting) {
      return { valid: true };
    }

    // 类型验证
    if (!this.validateType(value, setting.type)) {
      return { valid: false, error: `必须是 ${setting.type} 类型` };
    }

    // 其他验证逻辑...
    return { valid: true };
  }

  /**
   * 配置迁移
   */
  async migrateConfig(pluginId: string, fromVersion: string, toVersion: string): Promise<Record<string, any>> {
    const currentConfig = await this.getPluginConfig(pluginId);

    // 这里可以实现具体的迁移逻辑
    // 简化实现，直接返回当前配置
    return currentConfig;
  }

  /**
   * 获取配置组
   */
  getGroups(pluginId: string): any[] {
    const definition = this.configDefinitions.get(pluginId);
    if (!definition) {
      return [];
    }

    const groups = new Map<string, any>();

    // 按组分组设置
    definition.settings.forEach(setting => {
      const groupId = setting.group || 'default';
      if (!groups.has(groupId)) {
        groups.set(groupId, {
          id: groupId,
          label: groupId === 'default' ? '常规' : groupId,
          settings: [],
        });
      }
      groups.get(groupId).settings.push(setting);
    });

    // 排序
    return Array.from(groups.values()).sort((a, b) => {
      const orderA = a.settings[0]?.order || 0;
      const orderB = b.settings[0]?.order || 0;
      return orderA - orderB;
    });
  }

  /**
   * 获取分组中的设置项
   */
  getSettingsByGroup(pluginId: string, groupId: string): any[] {
    const definition = this.configDefinitions.get(pluginId);
    if (!definition) {
      return [];
    }

    return definition.settings
      .filter(setting => setting.group === groupId)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  /**
   * 获取配置模板
   */
  getConfigTemplate(pluginId: string): PluginConfigDefinition | null {
    return this.configDefinitions.get(pluginId) || null;
  }

  /**
   * 获取默认配置
   */
  getDefaultConfig(pluginId: string): Record<string, any> {
    const definition = this.configDefinitions.get(pluginId);
    return definition?.defaultConfig || {};
  }

  /**
   * 监听配置变化
   */
  onConfigChange(pluginId: string, callback: (config: Record<string, any>) => void): void {
    if (!this.configCallbacks.has(pluginId)) {
      this.configCallbacks.set(pluginId, new Set());
    }
    this.configCallbacks.get(pluginId)!.add(callback);
  }

  /**
   * 取消监听配置变化
   */
  offConfigChange(pluginId: string, callback: (config: Record<string, any>) => void): void {
    const callbacks = this.configCallbacks.get(pluginId);
    if (callbacks) {
      callbacks.delete(callback);
      if (callbacks.size === 0) {
        this.configCallbacks.delete(pluginId);
      }
    }
  }

  /**
   * 验证数据类型
   */
  private validateType(value: any, type: string): boolean {
    switch (type) {
      case 'string':
        return typeof value === 'string';
      case 'number':
        return typeof value === 'number' && !isNaN(value);
      case 'boolean':
        return typeof value === 'boolean';
      case 'textarea':
        return typeof value === 'string';
      case 'select':
        return true; // 选择框的值可以是任意类型
      case 'array':
        return Array.isArray(value);
      case 'object':
        return typeof value === 'object' && value !== null;
      default:
        return true;
    }
  }

  /**
   * 通知配置变化
   */
  private notifyConfigChange(pluginId: string, config: Record<string, any>): void {
    const callbacks = this.configCallbacks.get(pluginId);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(config);
        } catch (error) {
          console.error(`Error in config change callback for plugin ${pluginId}:`, error);
        }
      });
    }
  }
}