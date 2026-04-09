import { Plugin, PluginInstance, PluginMetadata, PluginStatus } from '../types/plugin';
import { PluginConfigDefinition } from '../types/config';
import { EventEmitter } from 'events';

/**
 * 插件加载器
 * 负责插件的加载、卸载和生命周期管理
 */
export class PluginLoader extends EventEmitter {
  private plugins = new Map<string, Plugin>();
  private instances = new Map<string, PluginInstance>();
  private configDefinitions = new Map<string, PluginConfigDefinition>();

  /**
   * 加载插件
   */
  async loadPlugin(pluginPath: string): Promise<Plugin> {
    try {
      // 1. 验证插件包
      const pluginInfo = await this.validatePlugin(pluginPath);
      if (!pluginInfo) {
        throw new Error('Invalid plugin package');
      }

      // 2. 创建插件沙箱环境
      const sandbox = await this.createSandbox(pluginInfo);

      // 3. 加载插件代码
      const pluginCode = await this.loadPluginCode(pluginPath, sandbox);

      // 4. 实例化插件
      const plugin = await this.instantiatePlugin(pluginCode, pluginInfo);

      // 5. 注册插件
      this.plugins.set(plugin.id, plugin);
      this.emit('pluginLoaded', plugin);

      return plugin;
    } catch (error) {
      console.error('Failed to load plugin:', error);
      throw error;
    }
  }

  /**
   * 卸载插件
   */
  async unloadPlugin(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    try {
      // 1. 调用插件卸载钩子
      if (plugin.lifecycle?.onUninstall) {
        await plugin.lifecycle.onUninstall();
      }

      // 2. 停止插件活动
      if (plugin.deactivate) {
        await plugin.deactivate();
      }

      // 3. 清理插件资源
      await this.cleanupPlugin(plugin);

      // 4. 从注册表中移除
      this.plugins.delete(pluginId);
      this.instances.delete(pluginId);
      this.emit('pluginUnloaded', plugin);
    } catch (error) {
      console.error('Failed to unload plugin:', error);
      throw error;
    }
  }

  /**
   * 启用插件
   */
  async enablePlugin(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    try {
      // 1. 调用启用钩子
      if (plugin.lifecycle?.onEnable) {
        await plugin.lifecycle.onEnable();
      }

      // 2. 激活插件
      if (plugin.activate) {
        await plugin.activate();
      }

      // 3. 更新实例状态
      const instance = this.instances.get(pluginId);
      if (instance) {
        instance.status = PluginStatus.ENABLED;
        instance.enabled = true;
        instance.updatedAt = new Date().toISOString();
      }

      this.emit('pluginEnabled', plugin);
    } catch (error) {
      console.error('Failed to enable plugin:', error);
      throw error;
    }
  }

  /**
   * 禁用插件
   */
  async disablePlugin(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    try {
      // 1. 调用禁用钩子
      if (plugin.lifecycle?.onDisable) {
        await plugin.lifecycle.onDisable();
      }

      // 2. 停用插件
      if (plugin.deactivate) {
        await plugin.deactivate();
      }

      // 3. 更新实例状态
      const instance = this.instances.get(pluginId);
      if (instance) {
        instance.status = PluginStatus.DISABLED;
        instance.enabled = false;
        instance.updatedAt = new Date().toISOString();
      }

      this.emit('pluginDisabled', plugin);
    } catch (error) {
      console.error('Failed to disable plugin:', error);
      throw error;
    }
  }

  /**
   * 验证插件包
   */
  private async validatePlugin(pluginPath: string): Promise<PluginMetadata | null> {
    try {
      // 1. 检查文件是否存在
      const fs = await import('fs');
      const path = await import('path');

      if (!fs.existsSync(pluginPath)) {
        throw new Error('Plugin file not found');
      }

      // 2. 读取插件包（简化版，实际可能需要解压）
      const pluginJsonPath = path.join(pluginPath, 'plugin.json');
      if (!fs.existsSync(pluginJsonPath)) {
        throw new Error('plugin.json not found');
      }

      const pluginJson = JSON.parse(fs.readFileSync(pluginJsonPath, 'utf-8'));

      // 3. 验证必需字段
      const requiredFields = ['name', 'version', 'main', 'permissions'];
      for (const field of requiredFields) {
        if (!pluginJson[field]) {
          throw new Error(`Missing required field: ${field}`);
        }
      }

      // 4. 验证权限
      if (pluginJson.permissions && !Array.isArray(pluginJson.permissions)) {
        throw new Error('Permissions must be an array');
      }

      return {
        ...pluginJson,
        id: pluginJson.name,
        fileSize: 0, // 实际需要计算
        checksum: '', // 实际需要计算
        publishedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        downloads: 0,
        rating: 0,
        ratingCount: 0,
      } as PluginMetadata;
    } catch (error) {
      console.error('Plugin validation failed:', error);
      return null;
    }
  }

  /**
   * 创建插件沙箱环境
   */
  private async createSandbox(metadata: PluginMetadata): Promise<any> {
    // 这里实现沙箱隔离
    // 限制访问 Node.js 模块
    const sandbox = {
      console,
      setTimeout,
      clearTimeout,
      setInterval,
      clearInterval,
      process: {
        env: {
          NODE_ENV: 'production',
        },
        platform: process.platform,
        versions: {
          electron: process.versions.electron,
        },
      },
      require: (module: string) => {
        // 白名单模块
        const allowedModules = ['path', 'fs', 'util'];
        if (allowedModules.includes(module)) {
          return require(module);
        }
        throw new Error(`Module ${module} not allowed`);
      },
      __pluginMetadata: metadata,
    };

    return sandbox;
  }

  /**
   * 加载插件代码
   */
  private async loadPluginCode(pluginPath: string, sandbox: any): Promise<any> {
    // 简化实现，实际需要更复杂的加载逻辑
    const fs = await import('fs');
    const path = await import('path');

    const mainPath = path.join(pluginPath, sandbox.__pluginMetadata.main);
    const code = fs.readFileSync(mainPath, 'utf-8');

    // 使用 Function 构造函数执行代码，传入沙箱变量
    const pluginFunction = new Function(
      'sandbox',
      `
        with (sandbox) {
          ${code}
          return typeof Plugin === 'function' ? Plugin : null;
        }
      `
    );

    return pluginFunction(sandbox);
  }

  /**
   * 实例化插件
   */
  private async instantiatePlugin(pluginCode: any, metadata: PluginMetadata): Promise<Plugin> {
    if (!pluginCode) {
      throw new Error('Plugin code does not export a valid Plugin class');
    }

    // 创建插件实例
    const plugin = new pluginCode({
      id: metadata.id,
      name: metadata.name,
      version: metadata.version,
      displayName: metadata.displayName,
      description: metadata.description,
      author: metadata.author,
      icon: metadata.icon,
      metadata,
    });

    // 创建插件实例信息
    const instance: PluginInstance = {
      id: metadata.id,
      metadata,
      status: PluginStatus.INSTALLED,
      installedPath: '', // 实际需要设置
      enabled: false,
      config: {},
      permissions: metadata.permissions,
      installedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.instances.set(metadata.id, instance);

    return plugin;
  }

  /**
   * 清理插件资源
   */
  private async cleanupPlugin(plugin: Plugin): Promise<void> {
    // 清理插件占用的资源
    // 关闭文件句柄、网络连接等
  }

  /**
   * 获取所有已加载的插件
   */
  getLoadedPlugins(): Plugin[] {
    return Array.from(this.plugins.values());
  }

  /**
   * 获取插件实例
   */
  getPluginInstance(pluginId: string): PluginInstance | undefined {
    return this.instances.get(pluginId);
  }

  /**
   * 检查插件是否已加载
   */
  isPluginLoaded(pluginId: string): boolean {
    return this.plugins.has(pluginId);
  }
}

// 创建全局插件加载器实例
export const pluginLoader = new PluginLoader();