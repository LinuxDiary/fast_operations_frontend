/**
 * 插件 Worker 线程
 * 在独立的线程中运行插件代码，实现运行时隔离
 */

const { parentPort, workerData } = require('worker_threads');
const path = require('path');
const fs = require('fs');

const { pluginId, pluginPath, metadata, allowedModules } = workerData;

// 创建沙箱环境
const sandbox = {
  console: {
    log: (...args) => {
      parentPort.postMessage({
        type: 'log',
        data: args,
      });
    },
    error: (...args) => {
      parentPort.postMessage({
        type: 'error',
        data: args,
      });
    },
    warn: (...args) => {
      parentPort.postMessage({
        type: 'warn',
        data: args,
      });
    },
  },
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  process: {
    env: {
      NODE_ENV: process.env.NODE_ENV || 'production',
    },
    platform: process.platform,
    versions: {
      electron: process.versions.electron,
      node: process.versions.node,
    },
  },
  require: (module) => {
    if (allowedModules.includes(module)) {
      return require(module);
    }
    throw new Error(`Module ${module} is not allowed in sandbox`);
  },
  __pluginMetadata: metadata,
  __pluginPath: pluginPath,
};

// 存储插件实例
let pluginInstance = null;

// 加载插件代码
function loadPlugin() {
  try {
    const mainPath = path.join(pluginPath, metadata.main);
    if (!fs.existsSync(mainPath)) {
      throw new Error(`Plugin main file not found: ${mainPath}`);
    }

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

    const PluginClass = pluginFunction(sandbox);
    
    if (!PluginClass) {
      throw new Error('Plugin does not export a valid Plugin class');
    }

    // 实例化插件
    pluginInstance = new PluginClass({
      id: metadata.id,
      name: metadata.name,
      version: metadata.version,
      displayName: metadata.displayName,
      description: metadata.description,
      author: metadata.author,
      icon: metadata.icon,
      metadata,
    });

    parentPort.postMessage({
      type: 'loaded',
      pluginId,
    });

    return pluginInstance;
  } catch (error) {
    parentPort.postMessage({
      type: 'error',
      pluginId,
      error: error.message,
    });
    throw error;
  }
}

// 处理来自主线程的消息
parentPort.on('message', (data) => {
  try {
    switch (data.type) {
      case 'load':
        loadPlugin();
        break;

      case 'activate':
        if (pluginInstance && pluginInstance.activate) {
          pluginInstance.activate().then(() => {
            parentPort.postMessage({
              type: 'activated',
              pluginId,
              requestId: data.requestId,
            });
          }).catch((error) => {
            parentPort.postMessage({
              type: 'error',
              pluginId,
              requestId: data.requestId,
              error: error.message,
            });
          });
        } else {
          parentPort.postMessage({
            type: 'error',
            pluginId,
            requestId: data.requestId,
            error: 'Plugin not loaded or no activate method',
          });
        }
        break;

      case 'deactivate':
        if (pluginInstance && pluginInstance.deactivate) {
          pluginInstance.deactivate().then(() => {
            parentPort.postMessage({
              type: 'deactivated',
              pluginId,
              requestId: data.requestId,
            });
          }).catch((error) => {
            parentPort.postMessage({
              type: 'error',
              pluginId,
              requestId: data.requestId,
              error: error.message,
            });
          });
        } else {
          parentPort.postMessage({
            type: 'error',
            pluginId,
            requestId: data.requestId,
            error: 'Plugin not loaded or no deactivate method',
          });
        }
        break;

      case 'invoke':
        if (pluginInstance && pluginInstance[data.method]) {
          pluginInstance[data.method](...data.args).then((result) => {
            parentPort.postMessage({
              type: 'result',
              pluginId,
              requestId: data.requestId,
              result,
            });
          }).catch((error) => {
            parentPort.postMessage({
              type: 'error',
              pluginId,
              requestId: data.requestId,
              error: error.message,
            });
          });
        } else {
          parentPort.postMessage({
            type: 'error',
            pluginId,
            requestId: data.requestId,
            error: `Method ${data.method} not found`,
          });
        }
        break;

      default:
        parentPort.postMessage({
          type: 'error',
          pluginId,
          error: `Unknown message type: ${data.type}`,
        });
    }
  } catch (error) {
    parentPort.postMessage({
      type: 'error',
      pluginId,
      requestId: data.requestId,
      error: error.message,
    });
  }
});

// 通知主线程 Worker 已准备就绪
parentPort.postMessage({
  type: 'ready',
  pluginId,
});
