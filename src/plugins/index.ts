/**
 * 插件系统入口文件
 */

// 导入类型定义
export * from './types/plugin';
export * from './types/config';

// 导入服务
import { PluginManager } from './services/pluginManager';
import { PluginConfigManager } from './services/configManager';
import { PluginApiService } from './services/pluginService';

// 导入工具
import { PluginLoader } from './utils/pluginLoader';

// 创建实例
const configManager = new PluginConfigManager();
const pluginApiService = new PluginApiService();
const pluginManager = new PluginManager(configManager);

// 导出实例
export {
  PluginManager,
  PluginConfigManager,
  PluginApiService,
  PluginLoader,
  pluginManager,
  configManager,
  pluginApiService,
};

// 自动初始化
export async function initializePluginSystem(): Promise<void> {
  try {
    console.log('Initializing plugin system...');

    // 加载已安装的插件
    const userPlugins = await pluginApiService.getUserPlugins();
    console.log(`Found ${userPlugins.length} user plugins`);

    // 可以在这里添加更多初始化逻辑
    console.log('Plugin system initialized successfully');
  } catch (error) {
    console.error('Failed to initialize plugin system:', error);
    throw error;
  }
}

// 检查是否在主进程或渲染进程中
if (typeof window !== 'undefined' && window.electron) {
  // 渲染进程
  window.electron.on('plugin-ready', () => {
    initializePluginSystem();
  });
} else {
  // 主进程或其他环境
  initializePluginSystem();
}

export default {
  initializePluginSystem,
  pluginManager,
  configManager,
  pluginApiService,
};