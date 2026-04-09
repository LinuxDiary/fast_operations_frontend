import { Plugin, PluginManager as IPluginManager, PluginInstance, PluginMetadata, PluginStatus, PluginInstallOptions, PluginActionResult } from '../types/plugin';
import { PluginLoader } from '../utils/pluginLoader';
import { PluginConfigManager } from '../services/configManager';
import { EventEmitter } from 'events';

/**
 * 插件管理器
 * 实现插件系统的核心管理功能
 */
export class PluginManager extends EventEmitter implements IPluginManager {
  private pluginLoader = pluginLoader;
  private configManager: PluginConfigManager;
  private eventListeners = new Map<string, Set<Function>>();

  constructor(configManager: PluginConfigManager) {
    super();
    this.configManager = configManager;

    // 监听插件加载器事件
    this.pluginLoader.on('pluginLoaded', (plugin) => {
      this.emit('pluginLoaded', plugin);
    });

    this.pluginLoader.on('pluginUnloaded', (plugin) => {
      this.emit('pluginUnloaded', plugin);
    });
  }

  /**
   * 注册插件
   */
  async register(plugin: Plugin): Promise<PluginActionResult> {
    try {
      // 检查插件是否已注册
      if (this.pluginLoader.isPluginLoaded(plugin.id)) {
        return {
          success: false,
          message: `Plugin ${plugin.id} is already registered`,
        };
      }

      // 加载插件
      await this.pluginLoader.loadPlugin(plugin.metadata.id);

      return {
        success: true,
        message: `Plugin ${plugin.id} registered successfully`,
        data: plugin,
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to register plugin ${plugin.id}: ${error}`,
      };
    }
  }

  /**
   * 注销插件
   */
  async unregister(pluginId: string): Promise<PluginActionResult> {
    try {
      // 检查插件是否存在
      if (!this.pluginLoader.isPluginLoaded(pluginId)) {
        return {
          success: false,
          message: `Plugin ${pluginId} is not registered`,
        };
      }

      // 如果插件已启用，先禁用
      const instance = this.pluginLoader.getPluginInstance(pluginId);
      if (instance && instance.enabled) {
        await this.disablePlugin(pluginId);
      }

      // 卸载插件
      await this.pluginLoader.unloadPlugin(pluginId);

      return {
        success: true,
        message: `Plugin ${pluginId} unregistered successfully`,
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to unregister plugin ${pluginId}: ${error}`,
      };
    }
  }

  /**
   * 安装插件
   */
  async install(options: PluginInstallOptions): Promise<PluginActionResult> {
    try {
      // TODO: 实现插件下载逻辑
      // 这里应该从插件服务器下载插件包

      // 创建插件实例
      const instance: PluginInstance = {
        id: options.pluginId,
        metadata: {} as PluginMetadata, // 实际需要从插件包获取
        status: PluginStatus.INSTALLED,
        installedPath: options.installPath || '',
        enabled: false,
        config: options.config || {},
        permissions: options.permissions || [],
        installedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // 保存配置
      await this.configManager.setPluginConfig(options.pluginId, options.config || {});

      this.emit('pluginInstalled', instance);

      return {
        success: true,
        message: `Plugin ${options.pluginId} installed successfully`,
        data: instance,
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to install plugin ${options.pluginId}: ${error}`,
      };
    }
  }

  /**
   * 卸载插件
   */
  async uninstall(pluginId: string): Promise<PluginActionResult> {
    try {
      // 检查插件是否已安装
      const instance = this.pluginLoader.getPluginInstance(pluginId);
      if (!instance) {
        return {
          success: false,
          message: `Plugin ${pluginId} is not installed`,
        };
      }

      // 如果插件已启用，先禁用
      if (instance.enabled) {
        await this.disablePlugin(pluginId);
      }

      // 调用卸载钩子
      const plugin = this.pluginLoader.getLoadedPlugins().find(p => p.id === pluginId);
      if (plugin?.lifecycle?.onUninstall) {
        await plugin.lifecycle.onUninstall();
      }

      // 删除配置
      await this.configManager.deletePluginConfig(pluginId);

      // 清理插件
      await this.pluginLoader.unloadPlugin(pluginId);

      return {
        success: true,
        message: `Plugin ${pluginId} uninstalled successfully`,
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to uninstall plugin ${pluginId}: ${error}`,
      };
    }
  }

  /**
   * 启用插件
   */
  async enable(pluginId: string): Promise<PluginActionResult> {
    try {
      await this.pluginLoader.enablePlugin(pluginId);

      return {
        success: true,
        message: `Plugin ${pluginId} enabled successfully`,
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to enable plugin ${pluginId}: ${error}`,
      };
    }
  }

  /**
   * 禁用插件
   */
  async disable(pluginId: string): Promise<PluginActionResult> {
    try {
      await this.pluginLoader.disablePlugin(pluginId);

      return {
        success: true,
        message: `Plugin ${pluginId} disabled successfully`,
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to disable plugin ${pluginId}: ${error}`,
      };
    }
  }

  /**
   * 更新插件
   */
  async update(pluginId: string, version?: string): Promise<PluginActionResult> {
    try {
      // TODO: 实现插件更新逻辑
      // 1. 下载新版本
      // 2. 备份当前版本
      // 3. 安装新版本
      // 4. 迁移配置

      return {
        success: true,
        message: `Plugin ${pluginId} updated successfully`,
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to update plugin ${pluginId}: ${error}`,
      };
    }
  }

  /**
   * 获取插件
   */
  getPlugin(pluginId: string): Plugin | null {
    return this.pluginLoader.getLoadedPlugins().find(p => p.id === pluginId) || null;
  }

  /**
   * 获取所有插件
   */
  getAllPlugins(): Plugin[] {
    return this.pluginLoader.getLoadedPlugins();
  }

  /**
   * 获取已安装的插件
   */
  getInstalledPlugins(): Plugin[] {
    return this.pluginLoader.getLoadedPlugins().filter(plugin => {
      const instance = this.pluginLoader.getPluginInstance(plugin.id);
      return instance && instance.status !== PluginStatus.ERROR;
    });
  }

  /**
   * 获取已启用的插件
   */
  getEnabledPlugins(): Plugin[] {
    return this.pluginLoader.getLoadedPlugins().filter(plugin => {
      const instance = this.pluginLoader.getPluginInstance(plugin.id);
      return instance && instance.enabled;
    });
  }

  /**
   * 搜索插件
   */
  async searchPlugins(params: any): Promise<{ plugins: PluginMetadata[]; total: number }> {
    // TODO: 实现插件搜索逻辑
    // 这里应该调用后端 API 获取插件列表

    return {
      plugins: [],
      total: 0,
    };
  }

  /**
   * 获取插件配置
   */
  getPluginConfig(pluginId: string): Record<string, any> {
    return this.configManager.getPluginConfig(pluginId);
  }

  /**
   * 更新插件配置
   */
  async updatePluginConfig(pluginId: string, config: Record<string, any>): Promise<PluginActionResult> {
    try {
      await this.configManager.setPluginConfig(pluginId, config);

      // 通知插件配置变化
      const plugin = this.getPlugin(pluginId);
      if (plugin?.lifecycle?.onConfigChange) {
        await plugin.lifecycle.onConfigChange(config);
      }

      return {
        success: true,
        message: `Plugin ${pluginId} config updated successfully`,
        data: config,
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to update plugin ${pluginId} config: ${error}`,
      };
    }
  }

  /**
   * 监听事件
   */
  on(event: string, listener: (event: any) => void): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    this.eventListeners.get(event)!.add(listener);
  }

  /**
   * 取消监听事件
   */
  off(event: string, listener: (event: any) => void): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.delete(listener);
      if (listeners.size === 0) {
        this.eventListeners.delete(event);
      }
    }
  }

  /**
   * 触发事件
   */
  emit(event: string, data?: any): void {
    super.emit(event, data);

    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(listener => {
        try {
          listener(data);
        } catch (error) {
          console.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  /**
   * 获取插件状态
   */
  getPluginStatus(pluginId: string): PluginStatus {
    const instance = this.pluginLoader.getPluginInstance(pluginId);
    return instance?.status || PluginStatus.ERROR;
  }

  /**
   * 设置插件状态
   */
  setPluginStatus(pluginId: string, status: PluginStatus): void {
    const instance = this.pluginLoader.getPluginInstance(pluginId);
    if (instance) {
      instance.status = status;
      instance.updatedAt = new Date().toISOString();
      this.emit('pluginStatusChanged', { pluginId, status });
    }
  }
}

// 创建全局插件管理器实例
export let pluginManager: PluginManager;