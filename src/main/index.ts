import { app, BrowserWindow, Menu, ipcMain, shell, dialog, screen, protocol, net, session } from 'electron';
import { attachGlobalErrorHandlers, attachWebContentsErrorHandlers } from './utils/errorHandlers';
// 移除重复导入，已在文件顶部导入 path 与 pathToFileURL

// 判断是否为开发环境
const isDev = process.env.NODE_ENV === 'development';

// 开发服务器端口配置
const DEV_SERVER_PORT = process.env.VITE_DEV_SERVER_PORT || 8089;

// 在开发环境中统一 userData 路径和 AppUserModelId，确保不同启动方式共享同一锁
const APP_USER_MODEL_ID = 'com.fastops.desktop';
try {
  // 统一 Windows AppUserModelId（仅影响通知和任务栏分组，不改变生产配置）
  if (process.platform === 'win32') {
    app.setAppUserModelId(APP_USER_MODEL_ID);
  }
  // 强制统一 userData 路径（所有环境），确保所有启动方式共享同一单实例锁
  const installedProductNameDir = '快速运维';
  app.setPath('userData', require('path').join(app.getPath('appData'), installedProductNameDir));
  // 记录关键路径与锁信息，便于排查双实例问题
  const userDataPath = app.getPath('userData');
  const exePath = process.execPath;
  console.log('[single-instance] userData:', userDataPath);
  console.log('[single-instance] execPath:', exePath);
} catch (e) {
  console.warn('未能统一 userData 或 AppUserModelId:', (e as Error).message);
}

// 单实例锁：必须尽早设置，防止第二实例创建窗口
let mainWindow: BrowserWindow | null;
const AI_ASSISTANT_WINDOW_ID = 'ai-assistant-window';
const AI_ASSISTANT_WIDTH = 420;
let mainBoundsBeforeAi: Electron.Rectangle | null = null;
let mainWasFullScreenBeforeAi = false;
let mainWasMaximizedBeforeAi = false;

type ElectronProxyConfig = {
  enabled?: boolean;
  type?: 'http' | 'https' | 'socks5';
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  bypass?: string[];
};

let currentProxyConfig: ElectronProxyConfig | null = null;

const getProxyRules = (config: ElectronProxyConfig) => {
  if (!config.type || !config.host || !config.port) return '';
  return `${config.type}://${config.host}:${config.port}`;
};

const getProxyBypassRules = (config: ElectronProxyConfig) => {
  const rules = Array.isArray(config.bypass) && config.bypass.length ? config.bypass : ['localhost', '127.0.0.1'];
  return rules.filter(Boolean).join(',');
};

const setProxyForPrimarySessions = async (proxyConfig: ElectronProxyConfig | null) => {
  const targetSessions = new Set<Electron.Session>([
    session.defaultSession,
    session.fromPartition('persist:proxy-browser'),
  ]);
  if (mainWindow && !mainWindow.isDestroyed()) {
    targetSessions.add(mainWindow.webContents.session);
  }

  if (!proxyConfig?.enabled) {
    await Promise.all(Array.from(targetSessions).map(item => item.setProxy({})));
    return;
  }

  const proxyRules = getProxyRules(proxyConfig);
  if (!proxyRules) throw new Error('代理配置不完整');

  await Promise.all(
    Array.from(targetSessions).map(item =>
      item.setProxy({
        proxyRules,
        proxyBypassRules: getProxyBypassRules(proxyConfig),
      })
    )
  );
};

app.on('login', (event, _webContents, _request, authInfo, callback) => {
  if (!authInfo.isProxy || !currentProxyConfig?.username || !currentProxyConfig?.password) return;

  event.preventDefault();
  callback(currentProxyConfig.username, currentProxyConfig.password);
});

// macOS：应用已运行时系统通过 open-url 事件传递自定义协议链接
// 必须在 app.whenReady() 之前注册，否则早期事件会丢失
// 广播深链接到所有已打开的 Electron 窗口（主窗口 + 所有独立子窗口）
function broadcastDeepLink(payload: { url: string; path: string; query: Record<string, string> }) {
  BrowserWindow.getAllWindows().forEach(w => {
    if (!w.isDestroyed()) w.webContents.send('deep-link', payload);
  });
}

app.on('open-url', (event, url) => {
  event.preventDefault();
  try {
    const u = new URL(url);
    if (u.protocol === 'fastops:') {
      const query: Record<string, string> = {};
      for (const [k, v] of u.searchParams.entries()) query[k] = v;
      const payload = { url, path: `${u.hostname}${u.pathname}`, query };
      // 聚焦主窗口后广播给全部窗口
      const win = mainWindow ?? BrowserWindow.getAllWindows()[0] ?? null;
      if (win && !win.isDestroyed()) {
        if (win.isMinimized()) win.restore();
        win.focus();
      }
      broadcastDeepLink(payload);
    }
  } catch (e) {
    console.warn('处理 open-url 深链接失败:', e);
  }
});

const gotEarlyLock = app.requestSingleInstanceLock();
if (!gotEarlyLock) {
  app.quit();
  // 确保第二实例立刻退出，不再注册任何事件或创建窗口
  process.exit(0);
} else {
  app.on('second-instance', (event, argv) => {
    // 若存在主窗口，聚焦主窗口；否则尝试聚焦任意已存在窗口
    const allWindows = BrowserWindow.getAllWindows();
    const targetWin = mainWindow ?? (allWindows.length > 0 ? allWindows[0] : null);
    if (targetWin) {
      if (targetWin.isMinimized()) targetWin.restore();
      targetWin.focus();

      try {
        // 提取并广播深链接（fastops://...）到所有窗口
        const linkArg = argv.find(a => typeof a === 'string' && a.startsWith('fastops://')) || null;
        if (linkArg) {
          const u = new URL(linkArg);
          const query: Record<string, string> = {};
          for (const [k, v] of u.searchParams.entries()) query[k] = v;
          const payload = { url: linkArg, path: `${u.hostname}${u.pathname}`, query };
          broadcastDeepLink(payload);
        }
      } catch (e) {
        console.warn('处理第二实例深链接失败:', e);
      }
    }
  });
}

// 主进程热重载功能
if (isDev) {
  let isRestarting = false;

  // 动态导入chokidar
  import('chokidar')
    .then(chokidar => {
      // 监听主进程源文件变化
      const watchPaths = [
        path.join(__dirname, '../../src/main/**/*.ts'),
        path.join(__dirname, '../../src/main/**/*.js'),
      ];

      const watcher = chokidar.watch(watchPaths, {
        ignored: [/node_modules/, /\.git/, /out/, /dist/],
        persistent: true,
        ignoreInitial: true,
      });

      watcher.on('change', filePath => {
        if (isRestarting) return;

        console.log('🔄 主进程文件发生变化:', path.relative(process.cwd(), filePath));
        console.log('⚡ 正在重启应用以应用更改...');

        isRestarting = true;

        // 延迟重启，确保文件写入完成
        setTimeout(() => {
          app.relaunch();
          app.exit(0);
        }, 500);
      });

      // 应用退出时清理监听器
      app.on('before-quit', () => {
        if (watcher) {
          watcher.close();
        }
      });

      console.log('🚀 主进程热重载已启用');
    })
    .catch(error => {
      console.warn('⚠️ 无法启用主进程热重载:', error.message);
    });
}
import AutoUpdaterManager from './autoUpdater';

import { HttpsProxyAgent } from 'https-proxy-agent';
import { HttpProxyAgent } from 'http-proxy-agent';
import https from 'https';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

import { Client, ClientChannel } from 'ssh2';
import type { ConnectConfig } from 'ssh2';
import SftpClient from 'ssh2-sftp-client';
import os from 'os';
import { Worker } from 'node:worker_threads';
import { ensureDevProtocolRegistration } from './utils/protocol';
// 创建自动更新管理器实例
const autoUpdaterManager = new AutoUpdaterManager();
if (!isDev && process.platform !== 'darwin') {
  autoUpdaterManager.checkForUpdates();
}
// 忽略证书错误（用于开发和测试环境）
app.commandLine.appendSwitch('--ignore-certificate-errors');
app.commandLine.appendSwitch('--ignore-ssl-errors');
app.commandLine.appendSwitch('--ignore-certificate-errors-spki-list');
app.commandLine.appendSwitch('--disable-web-security');

// GPU渲染配置 - 启用D3D11 WARP
app.commandLine.appendSwitch('use-angle', 'd3d11');
app.commandLine.appendSwitch('use-gl', 'angle');
app.commandLine.appendSwitch('disable-gpu-sandbox');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('disable-gpu-process-crash-limit');
app.commandLine.appendSwitch('disable-disk-cache');

// 处理证书错误事件
app.on('certificate-error', (event, webContents, url, error, certificate, callback) => {
  // 在生产环境中，你可能想要更严格的证书验证
  // 这里为了开发方便，忽略所有证书错误
  event.preventDefault();
  callback(true);
});
// 保持对窗口对象的全局引用（已在文件顶部进行了类型声明）

// 屏幕尺寸和窗口尺寸配置
interface WindowSizeConfig {
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
}

// 获取屏幕尺寸并计算合适的窗口尺寸
function getWindowSizes() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;

  // 根据屏幕尺寸分类
  const is2KOrHigher = screenWidth >= 2560 && screenHeight >= 1440; // 2K及以上
  const isFullHD = screenWidth >= 1920 && screenHeight >= 1080; // 1080P
  const isHD = screenWidth >= 1366 && screenHeight >= 768; // 720P及以上

  // 定义最小窗口尺寸，确保在小屏幕上也有合适的大小
  const MIN_WINDOW_WIDTH = 1200;
  const MIN_WINDOW_HEIGHT = 800;
  const MIN_SHELL_WIDTH = 1000;
  const MIN_SHELL_HEIGHT = 700;
  const MIN_DETAIL_WIDTH = 1000;
  const MIN_DETAIL_HEIGHT = 700;
  const MIN_UPDATE_WIDTH = 400;
  const MIN_UPDATE_HEIGHT = 300;

  if (is2KOrHigher) {
    // 2K及以上屏幕：使用原有的比例配置
    return {
      main: {
        width: Math.floor(screenWidth * 0.8),
        height: Math.floor(screenHeight * 0.8),
        minWidth: Math.floor(screenWidth * 0.6),
        minHeight: Math.floor(screenHeight * 0.6),
      } as WindowSizeConfig,

      shell: {
        width: Math.floor(screenWidth * 0.65),
        height: Math.floor(screenHeight * 0.7),
        minWidth: Math.floor(screenWidth * 0.5),
        minHeight: Math.floor(screenHeight * 0.5),
      } as WindowSizeConfig,

      initialization: {
        width: Math.floor(screenWidth * 0.7),
        height: Math.floor(screenHeight * 0.7),
        minWidth: Math.floor(screenWidth * 0.5),
        minHeight: Math.floor(screenHeight * 0.5),
      } as WindowSizeConfig,

      detail: {
        width: Math.floor(screenWidth * 0.7),
        height: Math.floor(screenHeight * 0.7),
        minWidth: Math.floor(screenWidth * 0.5),
        minHeight: Math.floor(screenHeight * 0.5),
      } as WindowSizeConfig,

      update: {
        width: Math.floor(screenWidth * 0.25),
        height: Math.floor(screenHeight * 0.15),
        minWidth: Math.floor(screenWidth * 0.2),
        minHeight: Math.floor(screenHeight * 0.1),
      } as WindowSizeConfig,
    };
  } else if (isFullHD) {
    // 1080P屏幕：适度减小比例，但保证最小尺寸
    return {
      main: {
        width: Math.max(Math.floor(screenWidth * 0.85), MIN_WINDOW_WIDTH),
        height: Math.max(Math.floor(screenHeight * 0.85), MIN_WINDOW_HEIGHT),
        minWidth: Math.max(Math.floor(screenWidth * 0.65), MIN_WINDOW_WIDTH),
        minHeight: Math.max(Math.floor(screenHeight * 0.65), MIN_WINDOW_HEIGHT),
      } as WindowSizeConfig,

      shell: {
        width: Math.max(Math.floor(screenWidth * 0.75), MIN_SHELL_WIDTH),
        height: Math.max(Math.floor(screenHeight * 0.75), MIN_SHELL_HEIGHT),
        minWidth: Math.max(Math.floor(screenWidth * 0.55), MIN_SHELL_WIDTH),
        minHeight: Math.max(Math.floor(screenHeight * 0.55), MIN_SHELL_HEIGHT),
      } as WindowSizeConfig,

      initialization: {
        width: Math.max(Math.floor(screenWidth * 0.75), MIN_DETAIL_WIDTH),
        height: Math.max(Math.floor(screenHeight * 0.75), MIN_DETAIL_HEIGHT),
        minWidth: Math.max(Math.floor(screenWidth * 0.55), MIN_DETAIL_WIDTH),
        minHeight: Math.max(Math.floor(screenHeight * 0.55), MIN_DETAIL_HEIGHT),
      } as WindowSizeConfig,

      detail: {
        width: Math.max(Math.floor(screenWidth * 0.75), MIN_DETAIL_WIDTH),
        height: Math.max(Math.floor(screenHeight * 0.75), MIN_DETAIL_HEIGHT),
        minWidth: Math.max(Math.floor(screenWidth * 0.55), MIN_DETAIL_WIDTH),
        minHeight: Math.max(Math.floor(screenHeight * 0.55), MIN_DETAIL_HEIGHT),
      } as WindowSizeConfig,

      update: {
        width: Math.max(Math.floor(screenWidth * 0.3), MIN_UPDATE_WIDTH),
        height: Math.max(Math.floor(screenHeight * 0.2), MIN_UPDATE_HEIGHT),
        minWidth: Math.max(Math.floor(screenWidth * 0.25), MIN_UPDATE_WIDTH),
        minHeight: Math.max(Math.floor(screenHeight * 0.15), MIN_UPDATE_HEIGHT),
      } as WindowSizeConfig,
    };
  } else if (isHD) {
    // 720P及以上屏幕：进一步优化，确保窗口不会太小
    return {
      main: {
        width: Math.max(Math.floor(screenWidth * 0.9), MIN_WINDOW_WIDTH),
        height: Math.max(Math.floor(screenHeight * 0.9), MIN_WINDOW_HEIGHT),
        minWidth: Math.max(Math.floor(screenWidth * 0.7), MIN_WINDOW_WIDTH),
        minHeight: Math.max(Math.floor(screenHeight * 0.7), MIN_WINDOW_HEIGHT),
      } as WindowSizeConfig,

      shell: {
        width: Math.max(Math.floor(screenWidth * 0.85), MIN_SHELL_WIDTH),
        height: Math.max(Math.floor(screenHeight * 0.8), MIN_SHELL_HEIGHT),
        minWidth: Math.max(Math.floor(screenWidth * 0.65), MIN_SHELL_WIDTH),
        minHeight: Math.max(Math.floor(screenHeight * 0.6), MIN_SHELL_HEIGHT),
      } as WindowSizeConfig,

      initialization: {
        width: Math.max(Math.floor(screenWidth * 0.85), MIN_DETAIL_WIDTH),
        height: Math.max(Math.floor(screenWidth * 0.8), MIN_DETAIL_HEIGHT),
        minWidth: Math.max(Math.floor(screenWidth * 0.65), MIN_DETAIL_WIDTH),
        minHeight: Math.max(Math.floor(screenHeight * 0.6), MIN_DETAIL_HEIGHT),
      } as WindowSizeConfig,

      detail: {
        width: Math.max(Math.floor(screenWidth * 0.85), MIN_DETAIL_WIDTH),
        height: Math.max(Math.floor(screenHeight * 0.8), MIN_DETAIL_HEIGHT),
        minWidth: Math.max(Math.floor(screenWidth * 0.65), MIN_DETAIL_WIDTH),
        minHeight: Math.max(Math.floor(screenHeight * 0.6), MIN_DETAIL_HEIGHT),
      } as WindowSizeConfig,

      update: {
        width: Math.max(Math.floor(screenWidth * 0.35), MIN_UPDATE_WIDTH),
        height: Math.max(Math.floor(screenHeight * 0.25), MIN_UPDATE_HEIGHT),
        minWidth: Math.max(Math.floor(screenWidth * 0.3), MIN_UPDATE_WIDTH),
        minHeight: Math.max(Math.floor(screenHeight * 0.2), MIN_UPDATE_HEIGHT),
      } as WindowSizeConfig,
    };
  } else {
    // 小屏幕：使用固定的最小尺寸，确保应用可用
    return {
      main: {
        width: Math.min(screenWidth - 100, MIN_WINDOW_WIDTH),
        height: Math.min(screenHeight - 100, MIN_WINDOW_HEIGHT),
        minWidth: Math.min(screenWidth - 200, 1000),
        minHeight: Math.min(screenHeight - 200, 700),
      } as WindowSizeConfig,

      shell: {
        width: Math.min(screenWidth - 100, MIN_SHELL_WIDTH),
        height: Math.min(screenHeight - 100, MIN_SHELL_HEIGHT),
        minWidth: Math.min(screenWidth - 200, 900),
        minHeight: Math.min(screenHeight - 200, 600),
      } as WindowSizeConfig,

      initialization: {
        width: Math.min(screenWidth - 100, MIN_DETAIL_WIDTH),
        height: Math.min(screenHeight - 100, MIN_DETAIL_HEIGHT),
        minWidth: Math.min(screenWidth - 200, 900),
        minHeight: Math.min(screenHeight - 200, 600),
      } as WindowSizeConfig,

      detail: {
        width: Math.min(screenWidth - 100, MIN_DETAIL_WIDTH),
        height: Math.min(screenHeight - 100, MIN_DETAIL_HEIGHT),
        minWidth: Math.min(screenWidth - 200, 900),
        minHeight: Math.min(screenHeight - 200, 600),
      } as WindowSizeConfig,

      update: {
        width: Math.min(screenWidth - 200, MIN_UPDATE_WIDTH),
        height: Math.min(screenHeight - 200, MIN_UPDATE_HEIGHT),
        minWidth: Math.min(screenWidth - 300, 350),
        minHeight: Math.min(screenHeight - 300, 250),
      } as WindowSizeConfig,
    };
  }
}

// 计算窗口偏移位置
function getWindowPosition() {
  const offsetStep = 40; // 每个窗口的偏移步长
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;

  let baseX = 0;
  let baseY = 0;

  // 获取基准窗口位置
  if (windowManager.windowOffset === 0) {
    // 第一个子窗口：始终以主窗口当前位置为基准
    if (windowManager.mainWindow && !windowManager.mainWindow.isDestroyed()) {
      const mainBounds = windowManager.mainWindow.getBounds();
      baseX = mainBounds.x;
      baseY = mainBounds.y;
    } else {
      // 如果主窗口不存在或已销毁，使用屏幕中心作为基准
      baseX = Math.max(0, (screenWidth - 800) / 2);
      baseY = Math.max(0, (screenHeight - 600) / 2);
    }
  } else {
    // 后续窗口：以上一个窗口为基准
    const lastPosition = windowManager.lastWindowPosition;
    if (lastPosition) {
      baseX = lastPosition.x;
      baseY = lastPosition.y;
    } else {
      // 如果没有上一个窗口位置，重新获取主窗口位置
      if (windowManager.mainWindow && !windowManager.mainWindow.isDestroyed()) {
        const mainBounds = windowManager.mainWindow.getBounds();
        baseX = mainBounds.x;
        baseY = mainBounds.y;
      }
    }
  }

  // 计算新窗口位置（向右下偏移）
  let newX = baseX + offsetStep;
  let newY = baseY + offsetStep;

  // 获取窗口尺寸（假设为shell窗口尺寸）
  const windowSizes = getWindowSizes();
  const windowWidth = windowSizes.shell.width;
  const windowHeight = windowSizes.shell.height;

  // 检查是否超出屏幕边界
  if (newX + windowWidth > screenWidth || newY + windowHeight > screenHeight) {
    // 超出屏幕，向左上偏移
    newX = baseX - offsetStep;
    newY = baseY - offsetStep;

    // 如果向左上偏移后仍然超出边界，则重置到屏幕内
    if (newX < 0) newX = 0;
    if (newY < 0) newY = 0;

    // 如果重置后仍然超出右下边界，则居中显示
    if (newX + windowWidth > screenWidth) {
      newX = Math.max(0, (screenWidth - windowWidth) / 2);
    }
    if (newY + windowHeight > screenHeight) {
      newY = Math.max(0, (screenHeight - windowHeight) / 2);
    }
  }

  // 保存当前窗口位置，供下一个窗口使用
  windowManager.lastWindowPosition = { x: newX, y: newY };

  // 增加偏移计数器
  windowManager.windowOffset++;

  return {
    x: newX,
    y: newY,
  };
}

// 管理所有打开的窗口
const windowManager = {
  mainWindow: null as Electron.BrowserWindow | null,
  aiAssistantWindow: null as Electron.BrowserWindow | null,
  shellWindows: new Map(), // 存储shell窗口，key为serverId，value为窗口对象
  detailWindows: new Map(), // 存储详情窗口，key为windowId，value为窗口对象
  initializationWindow: null as Electron.BrowserWindow | null, // 初始化窗口
  pendingCommands: new Map(), // 存储待处理命令，key为serverId，value为命令数组
  readyWindows: new Set(), // 存储已准备好的窗口，key为serverId
  windowOffset: 0, // 窗口偏移计数器
  lastWindowPosition: null as { x: number; y: number } | null, // 上一个窗口的位置
  // 添加shell窗口
  addShellWindow(serverId, window) {
    this.shellWindows.set(serverId, window);
  },

  // 移除shell窗口
  removeShellWindow(serverId) {
    this.shellWindows.delete(serverId);
  },

  // 获取shell窗口
  getShellWindow(serverId) {
    return this.shellWindows.get(serverId);
  },

  // 检查shell窗口是否存在
  hasShellWindow(serverId) {
    const window = this.shellWindows.get(serverId);
    return window && !window.isDestroyed();
  },

  // 聚焦到shell窗口
  focusShellWindow(serverId) {
    const window = this.shellWindows.get(serverId);
    if (window && !window.isDestroyed()) {
      if (window.isMinimized()) {
        window.restore();
      }
      window.focus();
      return true;
    }
    return false;
  },

  // 设置初始化窗口
  setInitializationWindow(window) {
    this.initializationWindow = window;
  },

  // 获取初始化窗口
  getInitializationWindow() {
    return this.initializationWindow;
  },

  // 检查初始化窗口是否存在
  hasInitializationWindow() {
    return this.initializationWindow && !!(this.initializationWindow as Electron.BrowserWindow).isDestroyed();
  },

  // 聚焦到初始化窗口
  focusInitializationWindow() {
    if (this.initializationWindow && !this.initializationWindow.isDestroyed()) {
      if (this.initializationWindow.isMinimized()) {
        this.initializationWindow.restore();
      }
      this.initializationWindow.focus();
      return true;
    }
    return false;
  },

  // 详情窗口管理方法
  addDetailWindow(windowId, window) {
    this.detailWindows.set(windowId, window);
  },

  removeDetailWindow(windowId) {
    this.detailWindows.delete(windowId);
  },

  getDetailWindow(windowId) {
    return this.detailWindows.get(windowId);
  },

  hasDetailWindow(windowId) {
    return this.detailWindows.has(windowId);
  },

  focusDetailWindow(windowId) {
    const window = this.getDetailWindow(windowId);
    if (window) {
      if (window.isMinimized()) {
        window.restore();
      }
      window.focus();
      window.show();
    }
  },

  setAiAssistantWindow(window) {
    this.aiAssistantWindow = window;
  },

  getAiAssistantWindow() {
    return this.aiAssistantWindow;
  },

  hasAiAssistantWindow() {
    return this.aiAssistantWindow && !this.aiAssistantWindow.isDestroyed();
  },

  focusAiAssistantWindow() {
    if (!this.aiAssistantWindow || this.aiAssistantWindow.isDestroyed()) return false;
    if (this.aiAssistantWindow.isMinimized()) this.aiAssistantWindow.restore();
    this.aiAssistantWindow.show();
    this.aiAssistantWindow.focus();
    dockAiAssistantWindow(this.aiAssistantWindow);
    return true;
  },

  // 关闭所有子窗口，只保留主窗口
  closeAllChildWindows() {
    console.log('开始关闭所有子窗口...');

    // 强制关闭所有shell窗口
    this.shellWindows.forEach((window, serverId) => {
      if (window && !window.isDestroyed()) {
        console.log(`强制关闭shell窗口: ${serverId}`);
        try {
          window.destroy(); // 使用destroy()强制关闭
        } catch (error) {
          console.error(`关闭shell窗口${serverId}失败:`, error);
        }
      }
    });
    this.shellWindows.clear();

    // 强制关闭所有详情窗口
    this.detailWindows.forEach((window, windowId) => {
      if (window && !window.isDestroyed()) {
        console.log(`强制关闭详情窗口: ${windowId}`);
        try {
          window.destroy(); // 使用destroy()强制关闭
        } catch (error) {
          console.error(`关闭详情窗口${windowId}失败:`, error);
        }
      }
    });
    this.detailWindows.clear();

    // 强制关闭初始化窗口
    if (this.initializationWindow && !this.initializationWindow.isDestroyed()) {
      console.log('强制关闭初始化窗口');
      try {
        this.initializationWindow.destroy(); // 使用destroy()强制关闭
      } catch (error) {
        console.error('关闭初始化窗口失败:', error);
      }
      this.initializationWindow = null;
    }

    if (this.aiAssistantWindow && !this.aiAssistantWindow.isDestroyed()) {
      console.log('强制关闭 AI 助手窗口');
      try {
        this.aiAssistantWindow.destroy();
      } catch (error) {
        console.error('关闭 AI 助手窗口失败:', error);
      }
      this.aiAssistantWindow = null;
    }

    // 清理相关状态
    this.pendingCommands.clear();
    this.readyWindows.clear();
    this.windowOffset = 0;
    this.lastWindowPosition = null;

    console.log('所有子窗口已强制关闭');
  },
};

function aiAssistantUrl() {
  return isDev
    ? `http://localhost:${DEV_SERVER_PORT}/#/ai-assistant-window`
    : `file://${path.join(__dirname, '../../dist/index.html')}#/ai-assistant-window`;
}

function dockAiAssistantWindow(aiWindow: Electron.BrowserWindow) {
  const mainBounds =
    windowManager.mainWindow && !windowManager.mainWindow.isDestroyed()
      ? windowManager.mainWindow.getBounds()
      : screen.getPrimaryDisplay().workArea;
  aiWindow.setBounds(
    {
      x: mainBounds.x + mainBounds.width,
      y: mainBounds.y,
      width: AI_ASSISTANT_WIDTH,
      height: mainBounds.height,
    },
    false
  );
}

function syncAiAssistantDock() {
  const aiWindow = windowManager.getAiAssistantWindow();
  if (!aiWindow || aiWindow.isDestroyed()) return;
  dockAiAssistantWindow(aiWindow);
}

function narrowMainWindowForAi() {
  const win = windowManager.mainWindow;
  if (!win || win.isDestroyed()) return;
  const display = screen.getDisplayMatching(win.getBounds());
  const workArea = display.workArea;

  if (!mainBoundsBeforeAi) {
    mainWasFullScreenBeforeAi = win.isFullScreen();
    mainWasMaximizedBeforeAi = win.isMaximized();
    mainBoundsBeforeAi = win.getBounds();
  }

  if (mainWasFullScreenBeforeAi) win.setFullScreen(false);
  if (mainWasMaximizedBeforeAi) win.unmaximize();

  const currentBounds = win.getBounds();
  const maxMainWidth = Math.max(900, workArea.width - AI_ASSISTANT_WIDTH);
  const nextWidth = Math.min(currentBounds.width, maxMainWidth);
  const maxDockedMainX = workArea.x + workArea.width - AI_ASSISTANT_WIDTH - nextWidth;
  const maxVisibleMainX = workArea.x + workArea.width - nextWidth;
  const maxMainX = Math.max(workArea.x, Math.min(maxDockedMainX, maxVisibleMainX));
  const nextX = Math.min(Math.max(currentBounds.x, workArea.x), maxMainX);

  win.setBounds(
    {
      ...currentBounds,
      x: Number.isFinite(nextX) ? nextX : currentBounds.x,
      width: nextWidth,
    },
    false
  );
}

function restoreMainWindowAfterAi() {
  const win = windowManager.mainWindow;
  if (!win || win.isDestroyed()) return;
  if (mainBoundsBeforeAi) win.setBounds(mainBoundsBeforeAi);
  if (mainWasMaximizedBeforeAi) win.maximize();
  if (mainWasFullScreenBeforeAi) win.setFullScreen(true);
  mainBoundsBeforeAi = null;
  mainWasMaximizedBeforeAi = false;
  mainWasFullScreenBeforeAi = false;
}

function attachAiAssistantDockTracking(win: Electron.BrowserWindow) {
  const dockEvents = [
    'move',
    'moved',
    'resize',
    'resized',
    'maximize',
    'unmaximize',
    'leave-full-screen',
  ];
  for (const eventName of dockEvents) {
    win.on(eventName, syncAiAssistantDock);
  }
}

function createAiAssistantWindow(): Electron.BrowserWindow | null {
  if (windowManager.hasAiAssistantWindow()) {
    windowManager.focusAiAssistantWindow();
    return windowManager.getAiAssistantWindow();
  }

  narrowMainWindowForAi();

  const aiWindow = new BrowserWindow({
    width: AI_ASSISTANT_WIDTH,
    minWidth: 360,
    maxWidth: 520,
    height: 800,
    minHeight: 520,
    frame: false,
    resizable: true,
    movable: false,
    alwaysOnTop: false,
    skipTaskbar: false,
    titleBarStyle: 'hidden',
    icon: path.join(__dirname, '../../resources/max-logo.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: true,
      webSecurity: false,
      preload: path.join(__dirname, '../preload/index.js'),
    },
    show: false,
  });

  aiWindow.windowType = 'ai-assistant';
  aiWindow.setTitle('AI 助手');
  dockAiAssistantWindow(aiWindow);
  attachWebContentsErrorHandlers(aiWindow, AI_ASSISTANT_WINDOW_ID);
  aiWindow.loadURL(aiAssistantUrl());

  aiWindow.once('ready-to-show', () => {
    dockAiAssistantWindow(aiWindow);
    aiWindow.show();
    aiWindow.focus();
  });

  aiWindow.on('closed', () => {
    windowManager.setAiAssistantWindow(null);
    restoreMainWindowAfterAi();
  });

  windowManager.setAiAssistantWindow(aiWindow);
  return aiWindow;
}

function createWindow(): void {
  // 创建浏览器窗口
  const windowSizes = getWindowSizes();
  const mainSize = windowSizes.main;

  mainWindow = new BrowserWindow({
    width: mainSize.width,
    height: mainSize.height,
    minWidth: mainSize.minWidth,
    minHeight: mainSize.minHeight,
    icon: path.join(__dirname, '../../resources/max-logo.png'),
    frame: false, // 隐藏原生标题栏，使用自定义控制栏
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: true,
      webSecurity: false, // 禁用web安全以解决HTTPS证书问题
      preload: path.join(__dirname, '../preload/index.js'),
    },
    show: false, // 先不显示窗口，等页面加载完成后再显示
    titleBarStyle: 'hidden',
  });
  // 附加 webContents 错误处理，捕获 did-fail-load 等并避免弹窗
  attachWebContentsErrorHandlers(mainWindow, 'main');
  autoUpdaterManager.setMainWindow(mainWindow);
  // 保存主窗口引用到窗口管理器
  windowManager.mainWindow = mainWindow;
  // 设置应用标题
  mainWindow.setTitle('快速运维');

  // 加载应用
  if (isDev) {
    // 开发环境加载本地服务器
    mainWindow.loadURL(`http://localhost:${DEV_SERVER_PORT}`);
  } else {
    // 生产环境加载打包后的文件
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  // 当页面加载完成后显示窗口
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();

    // 如果是开发环境，聚焦到窗口
    if (isDev) {
      mainWindow.focus();
    }
  });

  // 添加主窗口标识
  mainWindow.windowType = 'main';
  attachAiAssistantDockTracking(mainWindow);

  // 将主窗口添加到管理器
  windowManager.mainWindow = mainWindow;

  // 当主窗口即将关闭时，先关闭所有子窗口
  mainWindow.on('close', event => {
    console.log('主窗口即将关闭，开始关闭所有子窗口...');

    // 关闭所有子窗口
    windowManager.closeAllChildWindows();
  });

  // 当窗口被关闭时，取消引用 window 对象
  mainWindow.on('closed', () => {
    windowManager.mainWindow = null;
    mainWindow = null;
  });

  // 处理外部链接
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

// 检查待处理的更新
// 检查待处理的更新 - 已移除，不再使用本地更新逻辑

// Electron 会在初始化后并准备创建浏览器窗口时，调用这个函数
app.whenReady().then(async () => {
  // 检查并处理更新
  // 注册系统层协议处理程序
  try {
    if (process.defaultApp) {
      ensureDevProtocolRegistration();
    } else {
      app.setAsDefaultProtocolClient('fastops');
      console.log('[fastops] 安装版注册结果:', app.isDefaultProtocolClient('fastops'));
    }
  } catch (e) {
    console.error('注册 fastops 协议处理程序失败:', e);
  }

  createWindow();

  // 在 macOS 上，当点击 dock 图标并且没有其他窗口打开的时候，
  // 通常在应用程序中重新创建一个窗口
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// 当全部窗口关闭时退出应用
app.on('window-all-closed', async () => {
  // 检查是否还有主窗口存在
  if (!windowManager.mainWindow || windowManager.mainWindow.isDestroyed()) {
    // 退出时检查更新的逻辑已移除，不再使用本地更新逻辑

    // 在 macOS 上，除非用户用 Cmd + Q 确定地退出，
    // 否则绝大部分应用及其菜单栏会保持激活
    if (process.platform !== 'darwin') {
      app.quit();
    }
  }
  // 如果主窗口还存在，不退出应用（可能只是关闭了shell窗口）
});

// 设置应用菜单
app.whenReady().then(() => {
  // 注册自定义协议 fastops://
  protocol.handle('fastops', request => {
    // 使用 try/catch 包裹，避免 ERR_CONNECTION_CLOSED 异常冒泡为弹窗
    const handle = async () => {
      try {
        const filePath = request.url.slice('fastops://'.length);
        const fileUrl = pathToFileURL(path.join(__dirname, filePath)).toString();
        console.log(fileUrl, 'fileUrl');
        return await net.fetch(fileUrl);
      } catch (err) {
        console.error('[fastops] 资源加载失败:', err);
        return new Response('fastops resource load error', { status: 502 });
      }
    };
    return handle();
  });
  // 创建菜单模板
  const template = [
    {
      label: '文件',
      submenu: [
        {
          label: '退出',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          },
        },
      ],
    },
    {
      label: '编辑',
      submenu: [
        { label: '撤销', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
        { label: '重做', accelerator: 'Shift+CmdOrCtrl+Z', role: 'redo' },
        { type: 'separator' },
        { label: '剪切', accelerator: 'CmdOrCtrl+X', role: 'cut' },
        { label: '复制', accelerator: 'CmdOrCtrl+C', role: 'copy' },
        { label: '粘贴', accelerator: 'CmdOrCtrl+V', role: 'paste' },
      ],
    },
    {
      label: '视图',
      submenu: [
        { label: '重新加载', accelerator: 'CmdOrCtrl+R', role: 'reload' },
        { label: '强制重新加载', accelerator: 'CmdOrCtrl+Shift+R', role: 'forceReload' },
        { label: '切换开发者工具', accelerator: 'F12', role: 'toggleDevTools' },
        { type: 'separator' },
        { label: '实际大小', accelerator: 'CmdOrCtrl+0', role: 'resetZoom' },
        { label: '放大', accelerator: 'CmdOrCtrl+Plus', role: 'zoomIn' },
        { label: '缩小', accelerator: 'CmdOrCtrl+-', role: 'zoomOut' },
        { type: 'separator' },
        { label: '切换全屏', accelerator: 'F11', role: 'togglefullscreen' },
      ],
    },
    {
      label: '窗口',
      submenu: [
        { label: '最小化', accelerator: 'CmdOrCtrl+M', role: 'minimize' },
        { label: '关闭', accelerator: 'CmdOrCtrl+W', role: 'close' },
      ],
    },
  ];

  // 在 macOS 上，应用菜单的第一个项目通常是应用名称
  if (process.platform === 'darwin') {
    template.unshift({
      label: '快速运维',
      submenu: [
        { label: '关于 快速运维', accelerator: 'Command+I', click: () => app.showAboutPanel() },
        { label: '隐藏 快速运维', accelerator: 'Command+H', click: () => app.hide() },
        { label: '退出', accelerator: 'Command+Q', click: () => app.quit() },
      ],
    });
  }

  const menu = Menu.buildFromTemplate(template as Electron.MenuItemConstructorOptions[]);
  Menu.setApplicationMenu(menu);
});

// 单实例锁已在文件头部设置并处理，此处移除重复逻辑

// 设置应用名称
app.setName('快速运维');

// 全局错误处理，避免未捕获异常弹窗
attachGlobalErrorHandlers();

// IPC事件监听器 - 窗口控制
ipcMain.on('window-minimize', event => {
  const webContents = event.sender;
  const window = BrowserWindow.fromWebContents(webContents);
  if (window) {
    window.minimize();
  }
});

ipcMain.on('window-maximize', event => {
  const webContents = event.sender;
  const window = BrowserWindow.fromWebContents(webContents);
  if (window) {
    if (window.isMaximized()) {
      window.unmaximize();
    } else {
      window.maximize();
    }
  }
});

ipcMain.on('window-close', event => {
  const webContents = event.sender;
  const window = BrowserWindow.fromWebContents(webContents);
  if (window) {
    window.close();
  }
});

ipcMain.handle('get-current-window-type', event => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (!window) return 'unknown';
  return window.windowType || (window === windowManager.mainWindow ? 'main' : 'unknown');
});

// 关闭当前窗口
ipcMain.on('close-current-window', event => {
  const webContents = event.sender;
  const window = BrowserWindow.fromWebContents(webContents);

  if (window) {
    // 检查窗口类型，确保不会误关主窗口
    if (window.windowType === 'shell') {
      // 这是shell窗口，可以安全关闭
      window.close();
    } else if (window === windowManager.mainWindow) {
      // 这是主窗口，也可以关闭
      window.close();
    } else {
      // 未知窗口类型，为安全起见也关闭
      window.close();
    }
  }
});

// 窗口管理器增加命令队列
if (!windowManager.pendingCommands) {
  windowManager.pendingCommands = new Map(); // serverId -> command
}
if (!windowManager.readyWindows) {
  windowManager.readyWindows = new Set(); // 已准备好的窗口serverId集合
}

// 打开Shell窗口
ipcMain.on('open-shell-window', (event, options) => {
  const { serverId, command } = options;
  if (command) {
    windowManager.pendingCommands.set(serverId, command);
  }
  // 检查是否已经存在相同的shell窗口
  if (windowManager.hasShellWindow(serverId)) {
    // 如果存在，聚焦到该窗口
    const focused = windowManager.focusShellWindow(serverId);
    if (focused) {
      const existingWindow = windowManager.getShellWindow(serverId);

      // 如果窗口已准备好且有命令，直接发送命令
      if (windowManager.readyWindows.has(serverId) && command) {
        if (existingWindow && !existingWindow.isDestroyed()) {
          existingWindow.webContents.send('execute-command', {
            serverId,
            command,
          });
        }
        windowManager.pendingCommands.delete(serverId);
      }

      // 通知渲染进程窗口已存在并已聚焦
      event.reply('shell-window-focused', { serverId, serverName: options.serverName });
      return;
    } else {
      // 窗口已销毁但未从管理器中移除，清理后继续创建新窗口
      windowManager.removeShellWindow(serverId);
    }
  }

  // 创建新的shell窗口
  createShellWindow(options);
});

// Shell窗口准备完毕
ipcMain.on('shell-window-ready', (event, serverId) => {
  windowManager.readyWindows.add(serverId);

  // 检查是否有待发送的命令
  const pendingCommand = windowManager.pendingCommands.get(serverId);
  console.log(`pendingCommand: ${pendingCommand}`);
  if (pendingCommand) {
    const shellWindow = windowManager.getShellWindow(serverId);
    if (shellWindow && !shellWindow.isDestroyed()) {
      console.log(`发送命令到Shell窗口 ${serverId}: ${pendingCommand}`);
      shellWindow.webContents.send('execute-command', {
        serverId,
        command: pendingCommand,
      });
      windowManager.pendingCommands.delete(serverId);
    }
  }
});

ipcMain.handle('open-ai-assistant-window', async () => {
  try {
    const window = createAiAssistantWindow();
    return { success: !!window, windowId: window?.id };
  } catch (error) {
    console.error('创建 AI 助手窗口失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

ipcMain.handle('close-ai-assistant-window', async () => {
  try {
    const window = windowManager.getAiAssistantWindow();
    if (window && !window.isDestroyed()) window.close();
    return { success: true };
  } catch (error) {
    console.error('关闭 AI 助手窗口失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// 命令执行结果
ipcMain.on('command-execution-result', (event, data) => {
  const { serverId, success, error } = data;
  console.log(`服务器 ${serverId} 命令执行结果: ${success ? '成功' : '失败'}`, error || '');

  // 通知主窗口命令执行结果
  if (windowManager.mainWindow && !windowManager.mainWindow.isDestroyed()) {
    windowManager.mainWindow.webContents.executeJavaScript(`
      window.dispatchEvent(new CustomEvent('command-execution-result', {
        detail: ${JSON.stringify(data)}
      }))
    `);
  }
});

// 关闭所有子窗口
ipcMain.handle('close-all-child-windows', async () => {
  try {
    windowManager.closeAllChildWindows();
    return { success: true, message: '所有子窗口已关闭' };
  } catch (error) {
    console.error('关闭子窗口失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// 处理登录过期事件
ipcMain.on('login-expired', event => {
  console.log('收到登录过期通知，开始处理...');

  try {
    // 关闭所有子窗口
    windowManager.closeAllChildWindows();

    // 通知主窗口跳转到登录页
    if (windowManager.mainWindow && !windowManager.mainWindow.isDestroyed()) {
      windowManager.mainWindow.webContents.send('navigate-to-login');
      console.log('已通知主窗口跳转到登录页');
    }
  } catch (error) {
    console.error('处理登录过期失败:', error);
  }
});

/**
 * 创建Shell窗口
 */
function createShellWindow(options: { serverId: string; serverName: string; url: string }): Electron.BrowserWindow {
  const serverId = options.serverId;

  const windowSizes = getWindowSizes();
  const shellSize = windowSizes.shell;
  const position = getWindowPosition();

  const shellWindow = new BrowserWindow({
    width: shellSize.width,
    height: shellSize.height,
    minWidth: shellSize.minWidth,
    minHeight: shellSize.minHeight,
    x: position.x,
    y: position.y,
    icon: path.join(__dirname, '../../resources/max-logo.png'),
    frame: false, // 使用自定义标题栏
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false, // 禁用web安全以解决HTTPS证书问题
      preload: path.join(__dirname, '../preload/index.js'),
    },
    show: false,
    titleBarStyle: 'hidden',
    // 添加窗口标识，防止误关主窗口
    parent: undefined, // 不设置父窗口，避免关闭时影响主窗口
    modal: false,
  });
  // 附加 webContents 错误处理，捕获 did-fail-load 等并避免弹窗
  attachWebContentsErrorHandlers(shellWindow, `shell:${serverId}`);

  // 设置窗口标题
  shellWindow.setTitle(`SSH终端 - ${options.serverName}`);

  // 添加窗口标识
  shellWindow.shellServerId = serverId;
  shellWindow.windowType = 'shell';

  // 加载Shell页面
  if (isDev) {
    shellWindow.loadURL(`http://localhost:${DEV_SERVER_PORT}${options.url}`);
    // shellWindow.webContents.openDevTools()
  } else {
    shellWindow.loadFile(path.join(__dirname, '../../dist/index.html'), {
      hash: options.url.substring(1), // 移除开头的#
    });
  }

  // 窗口准备好后显示
  shellWindow.once('ready-to-show', () => {
    shellWindow.show();
    shellWindow.focus();
  });

  // 处理窗口关闭
  shellWindow.on('closed', () => {
    // 从窗口管理器中移除
    windowManager.removeShellWindow(serverId);
    windowManager.pendingCommands.delete(serverId);
    windowManager.readyWindows.delete(serverId);
  });

  // 添加到窗口管理器
  windowManager.addShellWindow(serverId, shellWindow);

  return shellWindow;
}

// 创建初始化窗口
function createInitializationWindow(): Electron.BrowserWindow | null {
  // 如果窗口已存在，聚焦到该窗口
  if (windowManager.hasInitializationWindow()) {
    windowManager.focusInitializationWindow();
    return windowManager.getInitializationWindow();
  }

  // 创建新的初始化窗口
  const windowSizes = getWindowSizes();
  const initSize = windowSizes.initialization;
  const position = getWindowPosition();

  const initWindow = new BrowserWindow({
    width: initSize.width,
    height: initSize.height,
    minWidth: initSize.minWidth,
    minHeight: initSize.minHeight,
    x: position.x,
    y: position.y,
    icon: path.join(__dirname, '../../resources/max-logo.png'),
    frame: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false, // 禁用web安全以解决HTTPS证书问题
      preload: path.join(__dirname, '../preload/index.js'),
    },
    show: false,
    titleBarStyle: 'hidden',
    modal: false, // 不设置为模态窗口，允许独立操作
  });
  // 附加 webContents 错误处理，捕获 did-fail-load 等并避免弹窗
  attachWebContentsErrorHandlers(initWindow, 'initialization');

  // 加载初始化页面
  if (isDev) {
    initWindow.loadURL(`http://localhost:${DEV_SERVER_PORT}/#/initialization`);
    // 开发环境下打开开发者工具
    // initWindow.webContents.openDevTools();
  } else {
    initWindow.loadFile(path.join(__dirname, '../../dist/index.html'), {
      hash: '/initialization',
    });
  }

  // 窗口准备好后显示
  initWindow.once('ready-to-show', () => {
    initWindow.show();
    initWindow.setTitle('初始化窗口');
    initWindow.focus();
  });

  // 处理窗口关闭
  initWindow.on('closed', () => {
    windowManager.setInitializationWindow(null);
  });

  // 添加到窗口管理器
  windowManager.setInitializationWindow(initWindow);

  return initWindow;
}

// 创建详情窗口
function createDetailWindow(options: {
  windowId: string;
  title: string;
  component: string;
  params: any;
}): Electron.BrowserWindow | null {
  const { windowId, title, component, params } = options;

  try {
    const windowSizes = getWindowSizes();
    const detailSize = windowSizes.detail;
    const position = getWindowPosition();

    const detailWindow = new BrowserWindow({
      width: detailSize.width,
      height: detailSize.height,
      minWidth: detailSize.minWidth,
      minHeight: detailSize.minHeight,
      x: position.x,
      y: position.y,
      frame: false, // 无边框窗口
      titleBarStyle: 'hidden',
      icon: path.join(__dirname, '../../resources/max-logo.png'),
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, '../preload/index.js'),
        webSecurity: false,
      },
      show: false,
    });
    // 附加 webContents 错误处理，捕获 did-fail-load 等并避免弹窗
    attachWebContentsErrorHandlers(detailWindow, `detail:${windowId}`);

    // 构建URL，包含组件路径和参数
    const queryParams = new URLSearchParams({
      component,
      windowId,
      title,
      ...params,
    }).toString();

    const detailUrl = isDev
      ? `http://localhost:${DEV_SERVER_PORT}/#/detail?${queryParams}`
      : `file://${path.join(__dirname, '../../dist/index.html')}#/detail?${queryParams}`;
    detailWindow.loadURL(detailUrl);

    // 窗口准备好后显示
    detailWindow.once('ready-to-show', () => {
      detailWindow.show();
      detailWindow.setTitle(title);
    });

    // 窗口关闭时清理
    detailWindow.on('closed', () => {
      windowManager.removeDetailWindow(windowId);
    });

    // 添加到窗口管理器
    windowManager.addDetailWindow(windowId, detailWindow);

    return detailWindow;
  } catch (error) {
    console.error('创建详情窗口失败:', error);
    return null;
  }
}

// 设置代理
ipcMain.handle('set-proxy', async (_event, config) => {
  try {
    currentProxyConfig = config;

    if (!config.enabled) {
      await setProxyForPrimarySessions(null);
      console.log('代理已清除');
      return { success: true };
    }

    const proxyRules = getProxyRules(config);
    await setProxyForPrimarySessions(config);
    console.log('代理已设置:', proxyRules);

    return { success: true };
  } catch (error: unknown) {
    console.error('设置代理失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// 清除代理
ipcMain.handle('clear-proxy', async () => {
  try {
    currentProxyConfig = null;
    await setProxyForPrimarySessions(null);
    console.log('代理已清除');
    return { success: true };
  } catch (error: unknown) {
    console.error('清除代理失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// 测试代理连接
ipcMain.handle('test-proxy', async (event, config) => {
  try {
    return new Promise(resolve => {
      // 构建代理URL
      let proxyUrl;
      if (config.username && config.password) {
        proxyUrl = `${config.type}://${encodeURIComponent(config.username)}:${encodeURIComponent(config.password)}@${config.host}:${config.port}`;
      } else {
        proxyUrl = `${config.type}://${config.host}:${config.port}`;
      }

      console.log('测试代理URL:', proxyUrl);

      // 创建代理agent
      let agent;
      if (config.type === 'https') {
        agent = new HttpsProxyAgent(proxyUrl);
      } else {
        agent = new HttpProxyAgent(proxyUrl);
      }

      // 使用更稳定的测试站点
      const options = {
        hostname: 'httpbin.org',
        port: 443,
        path: '/ip',
        method: 'GET',
        agent: agent,
        timeout: 15000, // 15秒超时
        headers: {
          'User-Agent': 'Electron-Proxy-Test/1.0',
        },
      };

      const req = https.request(options, res => {
        let data = '';

        res.on('data', chunk => {
          data += chunk;
        });

        res.on('end', () => {
          try {
            const result = JSON.parse(data);
            resolve({
              success: true,
              statusCode: res.statusCode,
              proxyIP: result.origin,
              message: `代理连接成功，出口IP: ${result.origin}`,
            });
          } catch {
            resolve({
              success: true,
              statusCode: res.statusCode,
              message: '代理连接成功',
            });
          }
        });
      });

      req.on('error', (error: unknown) => {
        console.error('代理测试错误:', error);
        let errorMessage = (error as Error).message;

        // 提供更友好的错误信息
        if ((error as NodeJS.ErrnoException).code === 'ECONNREFUSED') {
          errorMessage = '无法连接到代理服务器，请检查代理地址和端口';
        } else if ((error as NodeJS.ErrnoException).code === 'ENOTFOUND') {
          errorMessage = '无法解析代理服务器地址，请检查代理配置';
        } else if ((error as NodeJS.ErrnoException).code === 'ETIMEDOUT') {
          errorMessage = '连接代理服务器超时，请检查网络连接';
        } else if ((error as NodeJS.ErrnoException).message.includes('TLS')) {
          errorMessage = 'TLS连接失败，请检查代理服务器是否支持HTTPS或尝试使用HTTP协议';
        }

        resolve({
          success: false,
          error: errorMessage,
          originalError: (error as Error).message,
        });
      });

      req.on('timeout', () => {
        req.destroy();
        resolve({
          success: false,
          error: '连接超时，请检查代理设置或网络连接',
        });
      });

      req.end();
    });
  } catch (error: unknown) {
    console.error('代理测试异常:', error);
    return {
      success: false,
      error: `测试异常: ${(error as Error).message}`,
    };
  }
});

// 获取当前代理设置
ipcMain.handle('get-proxy-settings', async () => {
  return currentProxyConfig;
});

// 打开初始化窗口
ipcMain.handle('open-initialization-window', async () => {
  try {
    const initWindow = createInitializationWindow();
    return { success: true, windowId: initWindow?.id };
  } catch (error: unknown) {
    console.error('创建初始化窗口失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// 打开详情窗口
ipcMain.handle('open-detail-window', async (event, options) => {
  const { windowId, title, component, params } = options;

  // 如果窗口已存在，则聚焦
  if (windowManager.hasDetailWindow(windowId)) {
    windowManager.focusDetailWindow(windowId);
    return { success: true, message: '详情窗口已存在，已聚焦' };
  }

  try {
    const window = createDetailWindow({ windowId, title, component, params });
    return { success: !!window, message: window ? '详情窗口创建成功' : '详情窗口创建失败' };
  } catch (error: unknown) {
    console.error('创建详情窗口失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// 详情窗口间通信
ipcMain.on('detail-window-message', (event, data) => {
  const { targetWindowId, message } = data;

  // 如果是发送给主窗口
  if (targetWindowId === 'main' && windowManager.mainWindow) {
    windowManager.mainWindow.webContents.send('detail-window-message', message);
    return;
  }

  // 如果是发送给日志窗口，广播给所有日志窗口
  if (targetWindowId === 'log-window') {
    windowManager.detailWindows.forEach((window, windowId) => {
      if (windowId && typeof windowId === 'string' && windowId.includes('log-window') && !window.isDestroyed()) {
        window.webContents.send('detail-window-message', message);
      }
    });
    return;
  }

  // 如果是发送给下载窗口，广播给所有下载窗口
  if (targetWindowId === 'download-window') {
    windowManager.detailWindows.forEach((window, windowId) => {
      if (windowId && typeof windowId === 'string' && windowId.includes('download-window') && !window.isDestroyed()) {
        window.webContents.send('detail-window-message', message);
      }
    });
    return;
  }

  // 发送给其他详情窗口
  const targetWindow = windowManager.getDetailWindow(targetWindowId);
  if (targetWindow) {
    targetWindow.webContents.send('detail-window-message', message);
  }
});

// 处理日志窗口的历史数据请求
ipcMain.handle('load-log-history', async (event, logId) => {
  // 转发请求给主窗口
  if (windowManager.mainWindow && !windowManager.mainWindow.isDestroyed()) {
    return new Promise(resolve => {
      // 发送请求给主窗口
      windowManager.mainWindow.webContents.send('load-log-history-request', { logId });

      // 监听主窗口的响应
      const handleResponse = (event: any, data: any) => {
        if (data.requestId === logId) {
          ipcMain.removeListener('load-log-history-response', handleResponse);
          resolve(data.logs);
        }
      };

      ipcMain.on('load-log-history-response', handleResponse);

      // 设置超时
      setTimeout(() => {
        ipcMain.removeListener('load-log-history-response', handleResponse);
        resolve([]);
      }, 5000);
    });
  }
  return [];
});

// 处理主窗口的历史数据响应
ipcMain.on('load-log-history-response', (event, data) => {
  // 这个事件由上面的handle处理，这里只是为了完整性
});

// 处理下载窗口的历史数据请求
ipcMain.handle('load-download-history', async (event, downloadId) => {
  // 转发请求给主窗口
  if (windowManager.mainWindow && !windowManager.mainWindow.isDestroyed()) {
    return new Promise(resolve => {
      // 发送请求给主窗口
      windowManager.mainWindow.webContents.send('load-download-history-request', { downloadId });

      // 监听主窗口的响应
      const handleResponse = (event: any, data: any) => {
        if (data.requestId === downloadId) {
          ipcMain.removeListener('load-download-history-response', handleResponse);
          resolve(data.downloads);
        }
      };

      ipcMain.on('load-download-history-response', handleResponse);

      // 设置超时
      setTimeout(() => {
        ipcMain.removeListener('load-download-history-response', handleResponse);
        resolve([]);
      }, 5000);
    });
  }
  return [];
});

// 处理主窗口的下载历史数据响应
ipcMain.on('load-download-history-response', (event, data) => {
  // 这个事件由上面的handle处理，这里只是为了完整性
});

// 处理下载分片写入
ipcMain.handle('write-download-chunk', async (event, data) => {
  const { downloadId, chunkIndex, chunkData } = data;

  try {
    const tempDir = path.join(os.tmpdir(), 'fast-operations-downloads');

    // 确保临时目录存在
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const chunkPath = path.join(tempDir, `${downloadId}_chunk_${chunkIndex}`);
    const buffer = Buffer.from(chunkData);

    fs.writeFileSync(chunkPath, buffer);
    console.log(`下载分片已写入: ${chunkPath}`);

    return { success: true };
  } catch (error) {
    console.error('写入下载分片失败:', error);
    throw error;
  }
});

// 处理下载完成
ipcMain.handle('complete-download', async (event, data) => {
  const { downloadId, filename, totalSize } = data;

  try {
    const tempDir = path.join(os.tmpdir(), 'fast-operations-downloads');
    const downloadsDir = path.join(os.homedir(), 'Downloads');

    // 确保下载目录存在
    if (!fs.existsSync(downloadsDir)) {
      fs.mkdirSync(downloadsDir, { recursive: true });
    }

    // 生成唯一文件名（处理重复文件）
    let finalFilename = filename;
    let counter = 1;
    let finalPath = path.join(downloadsDir, finalFilename);

    while (fs.existsSync(finalPath)) {
      const ext = path.extname(filename);
      const name = path.basename(filename, ext);
      finalFilename = `${name}(${counter})${ext}`;
      finalPath = path.join(downloadsDir, finalFilename);
      counter++;
    }

    // 合并分片文件
    const writeStream = fs.createWriteStream(finalPath);
    let chunkIndex = 0;
    let totalWritten = 0;

    while (true) {
      const chunkPath = path.join(tempDir, `${downloadId}_chunk_${chunkIndex}`);

      if (!fs.existsSync(chunkPath)) {
        break;
      }

      const chunkData = fs.readFileSync(chunkPath);
      writeStream.write(chunkData);
      totalWritten += chunkData.length;

      // 删除临时分片文件
      fs.unlinkSync(chunkPath);
      chunkIndex++;
    }

    writeStream.end();

    console.log(`下载完成: ${finalPath}, 总大小: ${totalWritten} bytes`);

    return {
      success: true,
      filePath: finalPath,
    };
  } catch (error) {
    console.error('完成下载失败:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误',
    };
  }
});

// 处理打开文件夹
ipcMain.handle('open-file-folder', async (event, data) => {
  const { filePath } = data;

  try {
    // 在Windows上使用explorer选中文件
    if (process.platform === 'win32') {
      const { spawn } = require('child_process');
      spawn('explorer', ['/select,', filePath]);
    } else {
      // 在其他平台上打开包含文件的目录
      shell.showItemInFolder(filePath);
    }

    console.log(`已打开文件夹: ${filePath}`);
  } catch (error) {
    console.error('打开文件夹失败:', error);
    throw error;
  }
});

// 应用更新相关

// 保存更新文件

// 重启应用
ipcMain.handle('restart-app', async () => {
  try {
    app.relaunch();
    app.quit();
    return { success: true };
  } catch (error: unknown) {
    console.error('重启应用失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// 打开外部链接
ipcMain.handle('open-external', async (_event: Electron.IpcMainInvokeEvent, url: string) => {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { success: false, error: '仅允许 http/https 协议的外部链接' };
    }
    await shell.openExternal(url);
    return { success: true };
  } catch (error: unknown) {
    console.error('打开外部链接失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// 设置 Cookie（用于 iframe 自动登录）
ipcMain.handle(
  'set-cookie',
  async (
    _event,
    cookie: {
      url: string;
      name: string;
      value: string;
      domain?: string;
      path?: string;
      secure?: boolean;
      httpOnly?: boolean;
      sameSite?: 'unspecified' | 'no_restriction' | 'lax' | 'strict';
    }
  ) => {
    try {
      await session.defaultSession.cookies.set({
        url: cookie.url,
        name: cookie.name,
        value: cookie.value,
        domain: cookie.domain,
        path: cookie.path ?? '/',
        secure: cookie.secure,
        httpOnly: cookie.httpOnly,
        sameSite: cookie.sameSite,
      });
      return { success: true };
    } catch (error) {
      console.error('设置 Cookie 失败:', error);
      return { success: false, error: error instanceof Error ? error.message : '未知错误' };
    }
  }
);

// 远程页面 LocalStorage 预置：在隐藏窗口中写入指定键值
ipcMain.handle(
  'seed-localstorage',
  async (_event, params: { url: string; items: ReadonlyArray<{ key: string; value: string }> }) => {
    let tempWindow: BrowserWindow | null = null;
    try {
      console.log('[seed-localstorage] begin', params);
      tempWindow = new BrowserWindow({
        show: false,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
        },
      });
      await tempWindow.loadURL(params.url);
      const inject = `(${function (items: ReadonlyArray<{ key: string; value: string }>) {
        const details: Array<{ key: string; ok: boolean; error?: string; value?: string | null }> = [];
        let ok = true;
        try {
          const info = {
            href: location.href,
            readyState: document.readyState,
            hasLocalStorage: !!(window as any).localStorage,
            localStorageType: typeof (window as any).localStorage,
          };
          for (const it of items) {
            try {
              localStorage.setItem(it.key, it.value);
              const v = localStorage.getItem(it.key);
              details.push({ key: it.key, ok: true, value: v });
            } catch (e) {
              ok = false;
              details.push({ key: it.key, ok: false, error: (e as Error).message });
            }
          }
          return { ok, info, details };
        } catch (e) {
          return {
            ok: false,
            info: { href: location.href, readyState: document.readyState },
            details: [{ key: 'unknown', ok: false, error: (e as Error).message }],
          };
        }
      }})(${JSON.stringify(params.items)})`;
      const result = await tempWindow.webContents.executeJavaScript(inject, true);
      console.log('[seed-localstorage] inject result', result);
      const allPresent = Array.isArray(result?.details) && result.details.every((d: any) => d.ok);
      return { success: !!allPresent, values: result?.details, info: result?.info };
    } catch (error) {
      console.error('写入远程 LocalStorage 失败:', error);
      return { success: false, error: error instanceof Error ? error.message : '未知错误' };
    } finally {
      if (tempWindow && !tempWindow.isDestroyed()) {
        tempWindow.destroy();
      }
    }
  }
);

// 在主窗口的嵌入 iframe 中写入 LocalStorage（针对第三方存储分区）
ipcMain.handle(
  'seed-localstorage-in-embedded-frame',
  async (_event, params: { url: string; items: ReadonlyArray<{ key: string; value: string }>; timeoutMs?: number }) => {
    try {
      const targetOrigin = new URL(params.url).origin;
      const win = windowManager.mainWindow ?? BrowserWindow.getAllWindows()[0] ?? null;
      if (!win) {
        return { success: false, error: '主窗口不存在' };
      }
      const wc = win.webContents;
      const timeoutMs = typeof params.timeoutMs === 'number' ? params.timeoutMs : 5000;
      const deadline = Date.now() + timeoutMs;
      let targetFrame: Electron.WebFrameMain | null = null;
      let framesChecked = 0;
      while (Date.now() < deadline) {
        const frames = wc.mainFrame.frames;
        framesChecked = frames.length;
        for (const frame of frames) {
          const frameUrl = frame.url;
          if (!frameUrl) continue;
          let frameOrigin: string;
          try {
            frameOrigin = new URL(frameUrl).origin;
          } catch {
            continue;
          }
          if (frameOrigin === targetOrigin) {
            targetFrame = frame;
            break;
          }
        }
        if (targetFrame) break;
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      if (!targetFrame) {
        return { success: false, error: '未找到嵌入的目标iframe', framesChecked };
      }

      const inject = `(${function (items: ReadonlyArray<{ key: string; value: string }>) {
        const details: Array<{ key: string; ok: boolean; error?: string; value?: string | null }> = [];
        let ok = true;
        try {
          for (const it of items) {
            try {
              localStorage.setItem(it.key, it.value);
              const v = localStorage.getItem(it.key);
              details.push({ key: it.key, ok: true, value: v });
            } catch (e) {
              ok = false;
              details.push({ key: it.key, ok: false, error: (e as Error).message });
            }
          }
          return { ok, href: location.href, origin: location.origin, details };
        } catch (e) {
          return {
            ok: false,
            href: location.href,
            origin: location.origin,
            details: [{ key: 'unknown', ok: false, error: (e as Error).message }],
          };
        }
      }})(${JSON.stringify(params.items)})`;

      type FrameSeedResult = {
        ok: boolean;
        href: string;
        origin: string;
        details: ReadonlyArray<{ key: string; ok: boolean; error?: string; value?: string | null }>;
      };
      const result = (await targetFrame.executeJavaScript(inject, true)) as FrameSeedResult;
      const allPresent = Array.isArray(result.details) && result.details.every(d => d.ok);
      return {
        success: allPresent,
        values: result.details,
        info: { href: result.href, origin: result.origin },
        framesChecked,
      };
    } catch (error) {
      console.error('在嵌入的iframe写入 LocalStorage 失败:', error);
      return { success: false, error: error instanceof Error ? error.message : '未知错误' };
    }
  }
);

// 初始化窗口相关的IPC处理程序

// 选择文件
ipcMain.handle('select-file', async (event, options) => {
  try {
    const result = await dialog.showOpenDialog(windowManager.getInitializationWindow() || mainWindow, {
      title: options.title || '选择文件',
      filters: options.filters || [{ name: '所有文件', extensions: ['*'] }],
      properties: ['openFile'],
    });
    return result;
  } catch (error: unknown) {
    console.error('选择文件失败:', error);
    return { canceled: true, error: (error as Error).message };
  }
});

// 加载默认脚本
ipcMain.handle('load-default-script', async () => {
  try {
    const fs = await import('fs');
    const path = await import('path');

    // 在生产环境中使用正确的资源路径
    let scriptPath;
    if (isDev) {
      // 开发环境：从项目根目录的resources目录获取
      scriptPath = path.join(process.cwd(), 'resources/快速运维一键环境初始化.sh');
    } else {
      // 生产环境中，资源文件在resources目录下
      scriptPath = path.join(process.resourcesPath, 'app.asar.unpacked/public/快速运维一键环境初始化.sh');
      // 如果asar.unpacked不存在，尝试直接从resources目录获取
      if (!fs.existsSync(scriptPath)) {
        scriptPath = path.join(process.resourcesPath, '快速运维一键环境初始化.sh');
      }
    }

    console.log('尝试加载脚本文件:', scriptPath);
    if (fs.existsSync(scriptPath)) {
      const scriptContent = fs.readFileSync(scriptPath, 'utf8');
      return scriptContent;
    } else {
      console.warn('默认脚本文件不存在:', scriptPath);
      return null;
    }
  } catch (error) {
    console.error('加载默认脚本失败:', error);
    return null;
  }
});

// 加载更新脚本
ipcMain.handle('load-update-script', async () => {
  try {
    const fs = await import('fs');
    const path = await import('path');

    let scriptPath: string;
    if (isDev) {
      // 开发环境：项目根目录的resources目录
      scriptPath = path.join(process.cwd(), 'resources', 'ksyw_update_v1.sh');
    } else {
      // 生产环境：优先从resources根目录读取
      scriptPath = path.join(process.resourcesPath, 'ksyw_update_v1.sh');
      // 若不存在，尝试从解包的public目录读取（兼容不同打包配置）
      if (!fs.existsSync(scriptPath)) {
        scriptPath = path.join(process.resourcesPath, 'app.asar.unpacked', 'public', 'ksyw_update_v1.sh');
      }
    }

    console.log('尝试加载更新脚本文件:', scriptPath);
    if (fs.existsSync(scriptPath)) {
      const scriptContent = fs.readFileSync(scriptPath, 'utf8');
      return scriptContent;
    } else {
      console.warn('更新脚本文件不存在:', scriptPath);
      return null;
    }
  } catch (error) {
    console.error('加载更新脚本失败:', error);
    return null;
  }
});

type DockerComposeCommandResult = {
  success: boolean;
  error?: string;
};

type RemoteServerConfig = {
  host: string;
  port?: number;
  username: string;
  authType: 'password' | 'key';
  password?: string;
  keyFile?: string;
};

const DOCKER_COMPOSE_FILE_NAME = 'docker-compose.backend.yml';
const DOCKER_REGISTRY_CONFIG_FILE_NAME = 'registry_config.yml';
const DOCKER_REGISTRY_PASSWORD_FILE_NAME = 'registry-passwd';
const DOCKER_COMPOSE_SERVICE_NAME = 'fast_operations_backend';

type DockerComposeExecutionConfig = {
  server: RemoteServerConfig;
  image: string;
  registryUsername?: string;
  registryPassword?: string;
};

const resolveResourceFilePath = (fileName: string): string | null => {
  const candidates = isDev
    ? [path.join(process.cwd(), 'resources', fileName)]
    : [
        path.join(process.resourcesPath, fileName),
        path.join(process.resourcesPath, 'app.asar.unpacked', 'public', fileName),
        path.join(process.resourcesPath, 'resources', fileName),
      ];

  return candidates.find(candidate => fs.existsSync(candidate)) ?? null;
};

const readResourceTextFile = (fileName: string): string | null => {
  const filePath = resolveResourceFilePath(fileName);
  if (!filePath) {
    return null;
  }
  return fs.readFileSync(filePath, 'utf8');
};

const extractComposeServiceImage = (composeContent: string, serviceName: string): string => {
  const lines = composeContent.split(/\r?\n/);
  let inTargetService = false;

  for (const line of lines) {
    const serviceMatch = line.match(/^ {2}([A-Za-z0-9_.-]+):\s*$/);
    if (serviceMatch) {
      inTargetService = serviceMatch[1] === serviceName;
      continue;
    }

    if (!inTargetService) {
      continue;
    }

    const imageMatch = line.match(/^ {4}image:\s*(.+?)\s*$/);
    if (imageMatch) {
      return imageMatch[1].trim();
    }
  }

  return '';
};

const replaceComposeServiceImage = (composeContent: string, serviceName: string, image: string): string => {
  const lines = composeContent.split(/\r?\n/);
  let inTargetService = false;
  let replaced = false;

  const nextLines = lines.map(line => {
    const serviceMatch = line.match(/^ {2}([A-Za-z0-9_.-]+):\s*$/);
    if (serviceMatch) {
      inTargetService = serviceMatch[1] === serviceName;
      return line;
    }

    if (!inTargetService) {
      return line;
    }

    if (/^ {4}image:\s*(.+?)\s*$/.test(line)) {
      replaced = true;
      return `    image: ${image}`;
    }

    return line;
  });

  if (!replaced) {
    throw new Error(`未在 ${serviceName} 服务中找到 image 配置`);
  }

  return nextLines.join('\n');
};

const replaceComposeVolumeSource = (composeContent: string, sourcePath: string, targetPath: string): string => {
  const escapedSourcePath = sourcePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const sourcePattern = new RegExp(`^(\\s*-\\s*)${escapedSourcePath}(:.+)$`, 'm');

  if (!sourcePattern.test(composeContent)) {
    return composeContent;
  }

  return composeContent.replace(sourcePattern, `$1${targetPath}$2`);
};

const quoteShellArg = (value: string): string => {
  return `'${value.replace(/'/g, `'\\''`)}'`;
};

const resolveDockerRegistryServer = (image: string): string => {
  const normalizedImage = image.trim();
  if (!normalizedImage) {
    return '';
  }

  const firstSegment = normalizedImage.split('/')[0]?.trim() || '';
  if (!firstSegment) {
    return '';
  }

  if (firstSegment === 'localhost' || firstSegment.includes('.') || firstSegment.includes(':')) {
    return firstSegment;
  }

  return '';
};

const emitDockerComposeLogs = (
  sender: Electron.WebContents,
  chunk: Buffer,
  type: 'info' | 'warning' | 'error'
): void => {
  const messages = chunk
    .toString()
    .split(/\r?\n/)
    .map(item => item.trim())
    .filter(Boolean);

  for (const message of messages) {
    sender.send('initialization-log', { type, message });
  }
};

const sendInitializationLog = (
  sender: Electron.WebContents,
  type: 'info' | 'success' | 'error' | 'warning',
  message: string
): void => {
  sender.send('initialization-log', { type, message });
};

const createSSHConnectionConfig = (server: RemoteServerConfig): ConnectConfig => {
  const connectionConfig: ConnectConfig = {
    host: server.host,
    port: server.port || 22,
    username: server.username,
  };

  if (server.authType === 'password') {
    connectionConfig.password = server.password;
    return connectionConfig;
  }

  if (!server.keyFile) {
    throw new Error('未提供密钥文件');
  }
  if (!fs.existsSync(server.keyFile)) {
    throw new Error(`密钥文件不存在: ${server.keyFile}`);
  }

  connectionConfig.privateKey = fs.readFileSync(server.keyFile);
  return connectionConfig;
};

const connectSSHClient = async (
  conn: Client,
  sender: Electron.WebContents,
  server: RemoteServerConfig
): Promise<ConnectConfig> => {
  const connectionConfig = createSSHConnectionConfig(server);
  global.currentSSHConnection = conn;

  await new Promise<void>((resolve, reject) => {
    conn.on('ready', () => {
      sendInitializationLog(sender, 'success', 'SSH连接建立成功');

      if (global.shouldStopInitialization) {
        reject(new Error('用户停止了初始化过程'));
        return;
      }

      resolve();
    });

    conn.on('error', err => {
      reject(err);
    });

    conn.connect(connectionConfig);
  });

  return connectionConfig;
};

const connectSftpClient = async (connectionConfig: ConnectConfig): Promise<SftpClient> => {
  const sftp = new SftpClient();
  global.currentSFTPConnection = sftp;
  await sftp.connect(connectionConfig);
  return sftp;
};

const classifyRemoteLogType = (message: string): 'warning' | 'error' => {
  const normalizedMessage = message.toLowerCase();
  return normalizedMessage.includes('error') || normalizedMessage.includes('failed') ? 'error' : 'warning';
};

let currentRemoteExecutionTarget = 'init-script.sh';

const runRemoteCommandWithLogs = async (
  conn: Client,
  sender: Electron.WebContents,
  command: string
): Promise<DockerComposeCommandResult> => {
  sendInitializationLog(sender, 'info', `执行命令: ${command}`);

  return await new Promise<DockerComposeCommandResult>((resolve, reject) => {
    conn.exec(command, (err, stream) => {
      if (err) {
        reject(err);
        return;
      }

      globStream = stream;

      stream.on('close', code => {
        globStream = null;
        if (code === 0) {
          resolve({ success: true });
          return;
        }

        resolve({
          success: false,
          error: `远程命令执行失败，退出码: ${code ?? 'unknown'}`,
        });
      });

      stream.on('data', data => {
        emitDockerComposeLogs(sender, data, 'info');
      });

      stream.stderr.on('data', data => {
        const messages = data
          .toString()
          .split(/\r?\n/)
          .map(item => item.trim())
          .filter(Boolean);

        for (const message of messages) {
          sendInitializationLog(sender, classifyRemoteLogType(message), message);
        }
      });
    });
  });
};

ipcMain.handle('load-docker-compose-template', async () => {
  try {
    const composeContent = readResourceTextFile(DOCKER_COMPOSE_FILE_NAME);
    if (!composeContent) {
      console.warn('Docker Compose 模板文件不存在:', DOCKER_COMPOSE_FILE_NAME);
      return null;
    }

    return {
      content: composeContent,
      image: extractComposeServiceImage(composeContent, DOCKER_COMPOSE_SERVICE_NAME),
    };
  } catch (error) {
    console.error('加载 Docker Compose 模板失败:', error);
    return null;
  }
});

// 获取默认应用路径
ipcMain.handle('get-default-app-path', async () => {
  try {
    const path = await import('path');
    const fs = await import('fs');

    // 优先返回用户数据目录中的覆盖文件（无需管理员权限）
    const userOverridePath = path.join(app.getPath('userData'), 'dist.zip');
    if (fs.existsSync(userOverridePath)) {
      return userOverridePath;
    }

    // 在生产/开发环境中使用内置默认资源路径
    let appPath;
    if (isDev) {
      // 开发环境：从项目根目录的resources目录获取
      appPath = path.join(process.cwd(), 'resources/dist.zip');
    } else {
      // 生产环境中，资源文件在resources目录下
      appPath = path.join(process.resourcesPath, 'app.asar.unpacked/public/dist.zip');
      // 如果asar.unpacked不存在，尝试直接从resources目录获取
      if (!fs.existsSync(appPath)) {
        appPath = path.join(process.resourcesPath, 'dist.zip');
      }
    }

    console.log('尝试获取应用文件:', appPath);
    if (fs.existsSync(appPath)) {
      return appPath;
    } else {
      console.warn('默认应用文件不存在:', appPath);
      return null;
    }
  } catch (error) {
    console.error('获取默认应用路径失败:', error);
    return null;
  }
});

// 下载并替换内置应用包（将 .tar.gz 重命名为 dist.zip 并覆盖本地 dist.zip）
ipcMain.handle('download-app-package', async (event, customUrl?: string) => {
  try {
    const fs = await import('fs');
    const path = await import('path');
    // 快速运维后端产物获取令牌 有效期一年 至2026年11月12号失效
    const git_token = 'glpat-cjbT5yc3HFtYszDKA2D1';
    // 使用自定义URL或默认URL
    const downloadUrl =
      customUrl ||
      `https://team.superbullb.com/api/v4/projects/36/packages/generic/fast_operation_backend/latest/fast_operation_backend-latest.tar.gz?private_token=${git_token}`;

    // 目标路径改为用户数据目录，避免 Program Files 写入权限问题
    const targetPath: string = path.join(app.getPath('userData'), 'dist.zip');

    // 优先尝试使用打包后的 worker 文件；若不存在，则使用内联 eval Worker，避免路径问题
    const workerScript = path.join(__dirname, 'workers', 'downloadAppWorker.js');

    const result = await new Promise<{ success: boolean; path?: string; error?: string }>(async resolve => {
      const fs = await import('fs');
      if (fs.existsSync(workerScript)) {
        const worker = new Worker(workerScript, { workerData: { downloadUrl, targetPath } });
        worker.on('message', (msg: any) => {
          if (msg?.type === 'done') {
            resolve({ success: true, path: targetPath });
          } else if (msg?.type === 'error') {
            resolve({ success: false, error: msg.error });
          }
        });
        worker.on('error', err => resolve({ success: false, error: err.message }));
        worker.on('exit', code => {
          if (code !== 0) resolve({ success: false, error: `Worker exited with code ${code}` });
        });
      } else {
        // 无法找到打包后的 Worker 文件时，改为在主进程执行下载和转换逻辑，避免 eval worker 的依赖缺失问题
        (async () => {
          try {
            const path = await import('path');
            const https = await import('https');
            const os = await import('os');
            const tarMod: any = await import('tar');
            const AdmZipMod: any = await import('adm-zip');
            const AdmZipCtor = AdmZipMod.default || AdmZipMod;

            const ensureDir = (p: string) => {
              const dir = path.dirname(p);
              if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
              }
            };

            const moveFileSafe = (src: string, dest: string) => {
              try {
                fs.renameSync(src, dest);
              } catch (err: any) {
                const code = err?.code;
                if (code === 'EXDEV' || code === 'EPERM' || code === 'EACCES') {
                  // 跨设备或权限不足时，回退为复制+删除
                  fs.copyFileSync(src, dest);
                  try {
                    fs.unlinkSync(src);
                  } catch {}
                } else {
                  throw err;
                }
              }
            };

            const tmpDownloadPath = path.join(os.tmpdir(), `fast_ops_pkg_${Date.now()}.tar.gz`);
            const tmpExtractDir = path.join(os.tmpdir(), `fast_ops_extract_${Date.now()}`);
            const tmpZipPath = path.join(os.tmpdir(), `fast_ops_zip_${Date.now()}.zip`);

            ensureDir(tmpDownloadPath);
            fs.mkdirSync(tmpExtractDir, { recursive: true });

            await new Promise<void>((resolveDl, rejectDl) => {
              const fileStream = fs.createWriteStream(tmpDownloadPath);

              // 根据 URL 协议选择合适的模块
              const isHttps = downloadUrl.startsWith('https:');
              const httpModule = isHttps ? https : http;

              const handleResponse = (res: any) => {
                if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                  // 重定向时也要根据新 URL 的协议选择模块
                  const redirectIsHttps = res.headers.location.startsWith('https:');
                  const redirectModule = redirectIsHttps ? https : http;
                  redirectModule.get(res.headers.location, handleResponse).on('error', (err: any) => {
                    fileStream.close();
                    fs.unlink(tmpDownloadPath, () => rejectDl(err));
                  });
                  return;
                }
                if (res.statusCode !== 200) {
                  fileStream.close();
                  fs.unlink(tmpDownloadPath, () => rejectDl(new Error('Download failed: HTTP ' + res.statusCode)));
                  return;
                }
                res.pipe(fileStream);
                fileStream.on('finish', () => fileStream.close(() => resolveDl()));
              };
              const req = httpModule.get(downloadUrl, handleResponse);
              req.on('error', (err: any) => {
                fileStream.close();
                fs.unlink(tmpDownloadPath, () => rejectDl(err));
              });
            });

            await tarMod.x({ file: tmpDownloadPath, cwd: tmpExtractDir });

            const zip = new AdmZipCtor();
            zip.addLocalFolder(tmpExtractDir);
            zip.writeZip(tmpZipPath);

            try {
              if (fs.existsSync(targetPath)) fs.unlinkSync(targetPath);
            } catch {}
            ensureDir(targetPath);
            moveFileSafe(tmpZipPath, targetPath);

            try {
              fs.unlinkSync(tmpDownloadPath);
            } catch {}
            try {
              fs.rmSync(tmpExtractDir, { recursive: true, force: true });
            } catch {}

            resolve({ success: true, path: targetPath });
          } catch (err: any) {
            resolve({ success: false, error: err?.message || String(err) });
          }
        })();
      }
    });

    return result;
  } catch (error) {
    console.error('download-app-package error:', error);
    return { success: false, error: (error as Error).message };
  }
});

ipcMain.handle('execute-docker-compose-initialization', async (event, config) => {
  let tempComposePath = '';
  let tempRegistryConfigPath = '';
  let tempRegistryPasswordPath = '';
  let conn: Client | null = null;
  let sftp: SftpClient | null = null;
  let remoteComposePath = '';
  let remoteRegistryConfigPath = '';
  let remoteRegistryPasswordPath = '';

  try {
    global.shouldStopInitialization = false;

    const composeTemplate = readResourceTextFile(DOCKER_COMPOSE_FILE_NAME);
    if (!composeTemplate) {
      throw new Error(`未找到 ${DOCKER_COMPOSE_FILE_NAME} 模板文件`);
    }
    const registryConfigContent = readResourceTextFile(DOCKER_REGISTRY_CONFIG_FILE_NAME);
    if (!registryConfigContent) {
      throw new Error(`未找到 ${DOCKER_REGISTRY_CONFIG_FILE_NAME} 模板文件`);
    }
    const registryPasswordContent = readResourceTextFile(DOCKER_REGISTRY_PASSWORD_FILE_NAME);
    if (!registryPasswordContent) {
      throw new Error(`未找到 ${DOCKER_REGISTRY_PASSWORD_FILE_NAME} 模板文件`);
    }

    const dockerComposeConfig = config as DockerComposeExecutionConfig;
    const image = (dockerComposeConfig.image || '').trim();
    if (!image) {
      throw new Error('fast_operations_backend 镜像不能为空');
    }

    const registryUsername = (dockerComposeConfig.registryUsername || '').trim();
    const registryPassword = dockerComposeConfig.registryPassword || '';
    const registryServer = resolveDockerRegistryServer(image);

    const server = dockerComposeConfig.server;
    sendInitializationLog(
      event.sender,
      'info',
      `正在连接服务器 ${server.username}@${server.host}:${server.port || 22}`
    );

    conn = new Client();
    const connectionConfig = await connectSSHClient(conn, event.sender, server);

    remoteRegistryConfigPath = `/tmp/fastops-${DOCKER_REGISTRY_CONFIG_FILE_NAME}`;
    remoteRegistryPasswordPath = `/tmp/fastops-${DOCKER_REGISTRY_PASSWORD_FILE_NAME}`;
    const renderedCompose = replaceComposeVolumeSource(
      replaceComposeVolumeSource(
        replaceComposeServiceImage(composeTemplate, DOCKER_COMPOSE_SERVICE_NAME, image),
        `./${DOCKER_REGISTRY_CONFIG_FILE_NAME}`,
        remoteRegistryConfigPath
      ),
      `./${DOCKER_REGISTRY_PASSWORD_FILE_NAME}`,
      remoteRegistryPasswordPath
    );
    tempComposePath = path.join(os.tmpdir(), `fastops-docker-compose-${Date.now()}.yml`);
    tempRegistryConfigPath = path.join(os.tmpdir(), `fastops-${DOCKER_REGISTRY_CONFIG_FILE_NAME}`);
    tempRegistryPasswordPath = path.join(os.tmpdir(), `fastops-${DOCKER_REGISTRY_PASSWORD_FILE_NAME}`);
    fs.writeFileSync(tempComposePath, renderedCompose, 'utf8');
    fs.writeFileSync(tempRegistryConfigPath, registryConfigContent, 'utf8');
    fs.writeFileSync(tempRegistryPasswordPath, registryPasswordContent, 'utf8');
    remoteComposePath = `/tmp/${path.basename(tempComposePath)}`;
    currentRemoteExecutionTarget = path.basename(remoteComposePath);

    sendInitializationLog(event.sender, 'info', `已加载模板文件 ${DOCKER_COMPOSE_FILE_NAME}`);
    sendInitializationLog(event.sender, 'info', `已更新 ${DOCKER_COMPOSE_SERVICE_NAME} 镜像为 ${image}`);
    sendInitializationLog(event.sender, 'info', '正在上传 Docker Compose 文件、Registry 配置与账号文件...');

    sftp = await connectSftpClient(connectionConfig);
    await sftp.put(tempComposePath, remoteComposePath);
    await sftp.put(tempRegistryConfigPath, remoteRegistryConfigPath);
    await sftp.put(tempRegistryPasswordPath, remoteRegistryPasswordPath);
    await sftp.end();
    global.currentSFTPConnection = null;
    sftp = null;

    sendInitializationLog(event.sender, 'success', `Docker Compose 文件上传完成: ${remoteComposePath}`);
    sendInitializationLog(event.sender, 'success', `Registry 配置文件上传完成: ${remoteRegistryConfigPath}`);
    sendInitializationLog(event.sender, 'success', `Registry 账号文件上传完成: ${remoteRegistryPasswordPath}`);

    if (registryUsername && registryPassword) {
      const loginTarget = registryServer || 'Docker 默认仓库';
      const loginCommand = registryServer
        ? `printf %s ${quoteShellArg(registryPassword)} | docker login ${quoteShellArg(registryServer)} -u ${quoteShellArg(registryUsername)} --password-stdin`
        : `printf %s ${quoteShellArg(registryPassword)} | docker login -u ${quoteShellArg(registryUsername)} --password-stdin`;
      sendInitializationLog(event.sender, 'info', `检测到仓库账号密码，正在登录 ${loginTarget}`);
      const loginResult = await runRemoteCommandWithLogs(conn, event.sender, loginCommand);
      if (!loginResult.success) {
        throw new Error(loginResult.error || `docker login 执行失败: ${loginTarget}`);
      }
      sendInitializationLog(event.sender, 'success', `仓库登录成功: ${loginTarget}`);
    }

    const commandQueue = [
      [
        `docker compose -f ${remoteComposePath} pull`,
        `docker compose -f ${remoteComposePath} up -d --no-deps`,
      ],
      [
        `docker-compose -f ${remoteComposePath} pull`,
        `docker-compose -f ${remoteComposePath} up -d --no-deps`,
      ],
    ];

    let lastError = 'Docker Compose 执行失败';

    for (const commandGroup of commandQueue) {
      let groupSucceeded = true;

      for (const command of commandGroup) {
        const result = await runRemoteCommandWithLogs(conn, event.sender, command);
        if (result.success) {
          continue;
        }

        groupSucceeded = false;
        lastError = result.error ?? `${command} 执行失败`;
        break;
      }

      if (groupSucceeded) {
        sendInitializationLog(event.sender, 'success', 'Docker Compose 启动完成');

        await new Promise<void>(resolve => {
          conn?.exec(`rm -f ${remoteComposePath} ${remoteRegistryConfigPath} ${remoteRegistryPasswordPath}`, (_err, stream) => {
            if (!stream) {
              resolve();
              return;
            }
            stream.on('close', () => resolve());
          });
        });

        return {
          success: true,
          message: 'Docker Compose 启动完成',
        };
      }

      if (commandGroup !== commandQueue[commandQueue.length - 1]) {
        sendInitializationLog(event.sender, 'warning', `命令执行失败，尝试备用命令: ${lastError}`);
      }
    }

    throw new Error(lastError);
  } catch (error) {
    console.error('执行 Docker Compose 失败:', error);
    sendInitializationLog(event.sender, 'error', `Docker Compose 执行失败: ${(error as Error).message}`);
    return {
      success: false,
      error: (error as Error).message,
    };
  } finally {
    currentRemoteExecutionTarget = 'init-script.sh';
    global.currentSSHConnection = null;
    global.currentSFTPConnection = null;

    if (sftp) {
      try {
        await sftp.end();
      } catch (cleanupError) {
        console.warn('关闭 Docker Compose SFTP 连接失败:', cleanupError);
      }
    }
    if (conn) {
      conn.end();
    }
    if (tempComposePath && fs.existsSync(tempComposePath)) {
      try {
        fs.unlinkSync(tempComposePath);
      } catch (cleanupError) {
        console.warn('清理临时 Docker Compose 文件失败:', cleanupError);
      }
    }
    if (tempRegistryConfigPath && fs.existsSync(tempRegistryConfigPath)) {
      try {
        fs.unlinkSync(tempRegistryConfigPath);
      } catch (cleanupError) {
        console.warn('清理临时 Registry 配置文件失败:', cleanupError);
      }
    }
    if (tempRegistryPasswordPath && fs.existsSync(tempRegistryPasswordPath)) {
      try {
        fs.unlinkSync(tempRegistryPasswordPath);
      } catch (cleanupError) {
        console.warn('清理临时 Registry 账号文件失败:', cleanupError);
      }
    }
  }
});

// 保存脚本文件
ipcMain.handle('save-script-file', async (event, options) => {
  try {
    const result = await dialog.showSaveDialog(windowManager.getInitializationWindow() || mainWindow, {
      title: '保存脚本文件',
      defaultPath: options.defaultName || 'script.sh',
      filters: [
        { name: 'Shell脚本', extensions: ['sh'] },
        { name: '所有文件', extensions: ['*'] },
      ],
    });

    if (result.canceled) {
      return { success: false, canceled: true };
    }

    // 写入文件
    fs.writeFileSync(result.filePath, options.content, 'utf8');

    return {
      success: true,
      filePath: result.filePath,
    };
  } catch (error) {
    console.error('保存脚本文件失败:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
});

let globStream: ClientChannel | null = null;
// 执行服务器初始化
ipcMain.handle('execute-server-initialization', async (event, config) => {
  let conn: Client | null = null;
  let sftp: SftpClient | null = null;

  try {
    // 重置停止标志
    global.shouldStopInitialization = false;

    console.log('开始服务器初始化:', config.server.host);

    // 发送初始化开始事件
    sendInitializationLog(
      event.sender,
      'info',
      `正在连接服务器 ${config.server.username}@${config.server.host}:${config.server.port}`
    );

    // 1. 建立SSH连接
    conn = new Client();
    const connectionConfig = await connectSSHClient(conn, event.sender, config.server as RemoteServerConfig);

    // 检查是否需要停止
    if (global.shouldStopInitialization) {
      throw new Error('用户停止了初始化过程');
    }

    // 2. 上传应用程序文件（如果指定了文件）
    if (config.server.appFile && config.server.appFile !== 'dist.zip') {
      sendInitializationLog(event.sender, 'info', `正在上传应用程序文件: ${path.basename(config.server.appFile)}`);

      sftp = await connectSftpClient(connectionConfig);

      const remoteAppPath = `/home/${config.server.username}/${path.basename(config.server.appFile)}`;
      await sftp.put(config.server.appFile, remoteAppPath);

      sendInitializationLog(event.sender, 'success', `应用程序文件上传完成: ${remoteAppPath}`);

      await sftp.end();
      global.currentSFTPConnection = null;
      sftp = null;
    }

    // 3. 创建并上传脚本文件
    sendInitializationLog(event.sender, 'info', '正在上传初始化脚本...');

    const tempScriptPath = path.join(os.tmpdir(), 'init-script.sh');
    fs.writeFileSync(tempScriptPath, config.script);

    sftp = await connectSftpClient(connectionConfig);

    const remoteScriptPath = '/tmp/init-script.sh';
    currentRemoteExecutionTarget = 'init-script.sh';
    await sftp.put(tempScriptPath, remoteScriptPath);

    sendInitializationLog(event.sender, 'success', '初始化脚本上传完成');

    await sftp.end();
    global.currentSFTPConnection = null;
    sftp = null;

    // 清理临时文件
    fs.unlinkSync(tempScriptPath);

    // 4. 执行脚本
    sendInitializationLog(event.sender, 'info', '开始执行初始化脚本...');

    await new Promise((resolve, reject) => {
      conn?.exec(
        `chmod +x ${remoteScriptPath} && sed -i 's/\r$//' ${remoteScriptPath}  && ${remoteScriptPath}`,
        (err, stream) => {
          if (err) {
            reject(err);
            return;
          }

          globStream = stream;
          stream.on('close', code => {
            console.log('脚本执行完成，退出码:', code);
            if (code == 0) {
              sendInitializationLog(event.sender, 'success', '初始化脚本执行完成');
              resolve(void 0);
            } else {
              sendInitializationLog(event.sender, 'error', `脚本执行失败，退出码: ${code}`);
              reject(new Error(`脚本执行失败，退出码: ${code}`));
            }
          });

          stream.on('data', data => {
            const output = data.toString().trim();
            if (output) {
              console.log('脚本输出:', output);
              sendInitializationLog(event.sender, 'info', output);
            }
          });

          stream.stderr.on('data', data => {
            const error = data.toString().trim();
            if (error) {
              console.error('脚本错误:', error);
              // 不是所有stderr输出都是错误，有些只是警告
              if (error.toLowerCase().includes('error') || error.toLowerCase().includes('failed')) {
                sendInitializationLog(event.sender, 'error', error);
              } else {
                sendInitializationLog(event.sender, 'warning', error);
              }
            }
          });
        }
      );
    });

    // 5. 清理远程临时文件
    await new Promise(resolve => {
      conn?.exec(`rm -f ${remoteScriptPath}`, (err, stream) => {
        if (err) {
          console.warn('清理临时文件失败:', err);
        }
        stream.on('close', () => resolve(void 0));
      });
    });

    // 清理全局连接变量
    global.currentSSHConnection = null;
    global.currentSFTPConnection = null;

    sendInitializationLog(event.sender, 'success', '服务器初始化完成！');

    return {
      success: true,
      message: '服务器初始化完成',
    };
  } catch (error: unknown) {
    console.error('服务器初始化失败:', error);
    sendInitializationLog(event.sender, 'error', `初始化失败: ${(error as Error).message}`);
    return {
      success: false,
      error: (error as Error).message,
    };
  } finally {
    currentRemoteExecutionTarget = 'init-script.sh';
    // 清理全局连接变量
    global.currentSSHConnection = null;
    global.currentSFTPConnection = null;

    // 清理连接
    if (sftp) {
      try {
        await sftp.end();
      } catch (e) {
        console.warn('关闭SFTP连接失败:', e);
      }
    }
    if (conn) {
      conn.end();
    }
  }
});

// 停止服务器初始化
ipcMain.handle('stop-server-initialization', async event => {
  try {
    console.log('收到停止服务器初始化请求');

    // 停止SSH连接和清理资源
    // 设置全局停止标志
    global.shouldStopInitialization = true;

    // 终止服务器上正在执行的脚本
    if (globStream) {
      try {
        console.log('正在终止服务器上的脚本执行...');
        // 发送SIGTERM信号尝试优雅终止
        globStream.signal('SIGTERM');

        // 等待一段时间后强制终止
        setTimeout(() => {
          if (globStream && !globStream.destroyed) {
            console.log('强制终止服务器脚本执行...');
            globStream.signal('SIGKILL');
          }
        }, 3000); // 3秒后强制终止

        globStream = null;
        console.log('服务器脚本终止信号已发送');
      } catch (streamError) {
        console.error('终止服务器脚本时出错:', streamError);
      }
    }

    // 如果有SSH连接，发送终止命令
    if (global.currentSSHConnection) {
      try {
        console.log('发送脚本终止命令到服务器...');
        global.currentSSHConnection.exec(
          `pkill -f "${currentRemoteExecutionTarget}" || pkill -f "init-script.sh" || killall -9 bash`,
          (err, stream) => {
          if (err) {
            console.warn('发送终止命令失败:', err);
          } else {
            stream.on('data', data => {
              console.log('终止命令输出:', data.toString());
            });
          }
          }
        );
      } catch (execError) {
        console.error('执行终止命令时出错:', execError);
      }
    }
    // 如果有正在进行的SSH连接，尝试关闭
    if (global.currentSSHConnection) {
      try {
        console.log('正在关闭SSH连接...');
        global.currentSSHConnection.end();
        global.currentSSHConnection = null;
        console.log('SSH连接已关闭');
      } catch (sshError) {
        console.error('关闭SSH连接时出错:', sshError);
      }
    }

    // 如果有正在进行的SFTP连接，尝试关闭
    if (global.currentSFTPConnection) {
      try {
        console.log('正在关闭SFTP连接...');
        await global.currentSFTPConnection.end();
        global.currentSFTPConnection = null;
        console.log('SFTP连接已关闭');
      } catch (sftpError) {
        console.error('关闭SFTP连接时出错:', sftpError);
      }
    }

    event.sender.send('initialization-log', {
      type: 'warning',
      message: '正在停止初始化过程...',
    });

    return {
      success: true,
      message: '停止信号已发送',
    };
  } catch (error) {
    console.error('停止服务器初始化失败:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
});

// 检查文件是否存在
ipcMain.handle('check-file-exists', async (event, filePath) => {
  try {
    // 如果是相对路径，转换为绝对路径
    let absolutePath = filePath;
    if (!path.isAbsolute(filePath)) {
      absolutePath = path.join(__dirname, '../public', filePath);
    }

    // 检查文件是否存在
    const exists = fs.existsSync(absolutePath);
    console.log(`检查文件存在性: ${absolutePath} - ${exists ? '存在' : '不存在'}`);

    return exists;
  } catch (error) {
    console.error('检查文件存在性失败:', error);
    return false;
  }
});

// 终端连接管理
let terminalConnection: Client | null = null;

// 连接终端
ipcMain.handle('connect-terminal', async (event, config) => {
  try {
    console.log('开始连接终端:', config.host);

    // 如果已有连接，先彻底清理
    if (terminalConnection) {
      console.log('清理现有终端连接');

      // 清理shell流
      if (terminalConnection?.shellStream) {
        terminalConnection.shellStream.removeAllListeners();
        terminalConnection.shellStream.end();
        terminalConnection.shellStream = null;
      }

      // 清理连接的所有监听器
      terminalConnection.removeAllListeners();
      terminalConnection.end();
      terminalConnection = null;

      // 等待一小段时间确保连接完全关闭
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    terminalConnection = new Client();
    const connectionConfig = createSSHConnectionConfig(config as RemoteServerConfig);

    // 建立SSH连接
    await new Promise((resolve, reject) => {
      terminalConnection?.on('ready', () => {
        console.log('终端SSH连接建立成功');

        // 创建shell会话
        terminalConnection?.shell((err, stream) => {
          if (err) {
            reject(err);
            return;
          }

          // 监听shell输出
          stream.on('data', data => {
            event.sender.send('terminal-data', data.toString());
          });

          stream.on('close', () => {
            console.log('终端会话关闭');
            event.sender.send('terminal-disconnected');
          });

          // 保存stream引用用于发送命令
          if (terminalConnection) {
            terminalConnection.shellStream = stream;
          }
          resolve(stream);
        });
      });

      terminalConnection?.on('error', err => {
        console.error('终端SSH连接失败:', err);
        reject(err);
      });

      terminalConnection?.connect(connectionConfig);
    });

    return {
      success: true,
      message: '终端连接成功',
    };
  } catch (error) {
    console.error('连接终端失败:', error);
    return {
      success: false,
      error: (error as Error).message,
    };
  }
});

// 发送终端数据
ipcMain.handle('send-terminal-data', async (event, data) => {
  try {
    if (terminalConnection && terminalConnection.shellStream) {
      terminalConnection.shellStream.write(data);
      return { success: true };
    } else {
      return { success: false, error: '终端未连接' };
    }
  } catch (error) {
    console.error('发送终端数据失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// 调整终端窗口大小
ipcMain.handle('resize-terminal', async (_event, size) => {
  try {
    if (terminalConnection && terminalConnection.shellStream) {
      const s = size as { rows: number; cols: number; height: number; width: number };
      terminalConnection.shellStream.setWindow(s.rows, s.cols, s.height, s.width);
      return { success: true };
    } else {
      return { success: false, error: '终端未连接' };
    }
  } catch (error) {
    console.error('调整终端大小失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// 断开终端连接
ipcMain.handle('disconnect-terminal', async () => {
  try {
    if (terminalConnection) {
      console.log('断开终端连接');

      // 清理shell流
      if (terminalConnection.shellStream) {
        terminalConnection.shellStream.removeAllListeners();
        terminalConnection.shellStream.end();
        terminalConnection.shellStream = null;
      }

      // 清理连接的所有监听器
      terminalConnection.removeAllListeners();
      terminalConnection.end();
      terminalConnection = null;
    }
    return { success: true };
  } catch (error) {
    console.error('断开终端连接失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

// 应用退出前清理所有窗口
app.on('before-quit', () => {
  // 清理终端连接
  if (terminalConnection) {
    console.log('应用退出前清理终端连接');

    // 清理shell流
    if (terminalConnection.shellStream) {
      terminalConnection.shellStream.removeAllListeners();
      terminalConnection.shellStream.end();
      terminalConnection.shellStream = null;
    }

    // 清理连接的所有监听器
    terminalConnection.removeAllListeners();
    terminalConnection.end();
    terminalConnection = null;
  }

  // 使用统一的方法关闭所有子窗口
  console.log('应用退出前关闭所有子窗口');
  windowManager.closeAllChildWindows();

  // 清理主窗口引用
  if (windowManager.mainWindow && !windowManager.mainWindow.isDestroyed()) {
    windowManager.mainWindow = null;
  }
});

// 忽略证书错误（解决生产环境HTTPS证书问题）
app.commandLine.appendSwitch('--ignore-certificate-errors');
app.commandLine.appendSwitch('--ignore-ssl-errors');
app.commandLine.appendSwitch('--disable-web-security');
app.commandLine.appendSwitch('--allow-running-insecure-content');

// 在开发环境中，添加额外的调试选项
if (isDev) {
  app.commandLine.appendSwitch('--disable-features=VizDisplayCompositor');
}
// 使 fastops:// 成为受信任的标准协议，允许 renderer 使用 fetch 等 API
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'fastops',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);
