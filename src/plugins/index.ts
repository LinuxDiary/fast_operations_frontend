/**
 * 插件系统入口文件
 */

// 类型声明
declare global {
  interface Window {
    electron?: {
      on: (event: string, callback: () => void) => void;
    };
  }
}

// 导入类型定义
export * from './types/plugin';
export * from './types/config';

// 导入服务
import { PluginManager } from './services/pluginManager';
import { PluginConfigManager } from './services/configManager';
import { PluginApiService } from './services/pluginService';

// 导入工具
import { PluginLoader, pluginLoader } from './utils/pluginLoader';
import { parsePluginPackage, validatePluginStructure, extractFileList, readPluginFile } from './utils/pluginParser';
import { PluginDownloadManager, downloadManager } from './utils/downloadManager';
import { PluginUpdateChecker, updateChecker } from './utils/updateChecker';

// 创建实例
const configManager = new PluginConfigManager();
const pluginApiService = new PluginApiService();
const pluginManager = new PluginManager(configManager);

// 导出类
export {
  PluginManager,
  PluginConfigManager,
  PluginApiService,
  PluginLoader,
  PluginDownloadManager,
  PluginUpdateChecker,
};

// 导出工具函数
export {
  parsePluginPackage,
  validatePluginStructure,
  extractFileList,
  readPluginFile,
};

// 导出单例实例
export {
  pluginLoader,
  downloadManager,
  updateChecker,
  pluginManager,
  configManager,
  pluginApiService,
};

// 自动初始化
export async function initializePluginSystem(): Promise<void> {
  try {
    console.log('Initializing plugin system...');

    // 从本地插件目录加载插件
    await loadPluginsFromDirectory();

    // 加载已安装的插件
    const userPlugins = await pluginApiService.getUserPlugins();
    console.log(`Found ${userPlugins.length} user plugins`);

    console.log('Plugin system initialized successfully');
  } catch (error) {
    console.error('Failed to initialize plugin system:', error);
    throw error;
  }
}

/**
 * 从本地插件目录加载插件
 */
async function loadPluginsFromDirectory(): Promise<void> {
  try {
    const fs = await import('fs');
    const path = await import('path');

    const pluginsDir = path.join(process.cwd(), 'plugins');

    // 检查插件目录是否存在
    if (!fs.existsSync(pluginsDir)) {
      console.log('Plugins directory not found, skipping local plugin loading');
      return;
    }

    console.log(`Loading plugins from directory: ${pluginsDir}`);

    // 读取插件目录
    const pluginDirs = fs.readdirSync(pluginsDir);

    for (const pluginDir of pluginDirs) {
      const pluginPath = path.join(pluginsDir, pluginDir);
      const pluginJsonPath = path.join(pluginPath, 'plugin.json');

      // 检查是否为目录且包含 plugin.json
      if (fs.statSync(pluginPath).isDirectory() && fs.existsSync(pluginJsonPath)) {
        try {
          // 读取 plugin.json
          const pluginJsonContent = fs.readFileSync(pluginJsonPath, 'utf-8');
          const pluginMetadata = JSON.parse(pluginJsonContent);

          console.log(`Found plugin: ${pluginMetadata.name} v${pluginMetadata.version}`);

          // 使用 pluginLoader 加载插件
          await pluginLoader.loadPlugin(pluginPath);

          console.log(`Successfully loaded plugin: ${pluginMetadata.name}`);
        } catch (error) {
          console.error(`Failed to load plugin from ${pluginDir}:`, error);
        }
      }
    }
  } catch (error) {
    console.error('Failed to load plugins from directory:', error);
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