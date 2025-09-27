import { app, BrowserWindow, Menu, ipcMain, shell, dialog, screen } from 'electron';

// 判断是否为开发环境
const isDev = process.env.NODE_ENV === 'development';

// 开发服务器端口配置
const DEV_SERVER_PORT = process.env.VITE_DEV_SERVER_PORT || 8089;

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
import packageJson from '../../package.json';
// 使用electron-updater检查并下载更新
import { autoUpdater } from 'electron-updater';

import { HttpsProxyAgent } from 'https-proxy-agent';
import { HttpProxyAgent } from 'http-proxy-agent';
import https from 'https';
import fs from 'fs';
import path from 'path';

import { Client, ClientChannel } from 'ssh2';
import SftpClient from 'ssh2-sftp-client';
import os from 'os';
// 创建自动更新管理器实例
const autoUpdaterManager = new AutoUpdaterManager();

// 忽略证书错误（用于开发和测试环境）
app.commandLine.appendSwitch('--ignore-certificate-errors');
app.commandLine.appendSwitch('--ignore-ssl-errors');
app.commandLine.appendSwitch('--ignore-certificate-errors-spki-list');
app.commandLine.appendSwitch('--disable-web-security');

// 处理证书错误事件
app.on('certificate-error', (event, webContents, url, error, certificate, callback) => {
  // 在生产环境中，你可能想要更严格的证书验证
  // 这里为了开发方便，忽略所有证书错误
  event.preventDefault();
  callback(true);
});
// 保持对窗口对象的全局引用，如果不这么做的话，当JavaScript对象被
// 垃圾回收的时候，窗口会被自动地关闭
let mainWindow;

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
  const maxOffset = 200; // 最大偏移量，避免窗口跑到屏幕外

  // 计算当前偏移量
  const currentOffset = (windowManager.windowOffset * offsetStep) % maxOffset;

  // 增加偏移计数器
  windowManager.windowOffset++;

  return {
    x: currentOffset,
    y: currentOffset,
  };
}

// 管理所有打开的窗口
const windowManager = {
  mainWindow: null as Electron.BrowserWindow | null,
  shellWindows: new Map(), // 存储shell窗口，key为serverId，value为窗口对象
  detailWindows: new Map(), // 存储详情窗口，key为windowId，value为窗口对象
  initializationWindow: null as Electron.BrowserWindow | null, // 初始化窗口
  pendingCommands: new Map(), // 存储待处理命令，key为serverId，value为命令数组
  readyWindows: new Set(), // 存储已准备好的窗口，key为serverId
  windowOffset: 0, // 窗口偏移计数器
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

  // 关闭所有子窗口，只保留主窗口
  closeAllChildWindows() {
    console.log('开始关闭所有子窗口...');

    // 关闭所有shell窗口
    this.shellWindows.forEach((window, serverId) => {
      if (window && !window.isDestroyed()) {
        console.log(`关闭shell窗口: ${serverId}`);
        window.close();
      }
    });
    this.shellWindows.clear();

    // 关闭所有详情窗口
    this.detailWindows.forEach((window, windowId) => {
      if (window && !window.isDestroyed()) {
        console.log(`关闭详情窗口: ${windowId}`);
        window.close();
      }
    });
    this.detailWindows.clear();

    // 关闭初始化窗口
    if (this.initializationWindow && !this.initializationWindow.isDestroyed()) {
      console.log('关闭初始化窗口');
      this.initializationWindow.close();
      this.initializationWindow = null;
    }

    // 清理相关状态
    this.pendingCommands.clear();
    this.readyWindows.clear();
    this.windowOffset = 0;

    console.log('所有子窗口已关闭');
  },
};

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
      webSecurity: false, // 禁用web安全以解决HTTPS证书问题
      preload: path.join(__dirname, '../preload/index.js'),
    },
    show: false, // 先不显示窗口，等页面加载完成后再显示
    titleBarStyle: 'hidden',
  });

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

  // 将主窗口添加到管理器
  windowManager.mainWindow = mainWindow;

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
// 检查待处理的更新
export const checkPendingUpdate = async (): Promise<boolean> => {
  try {
    const path = await import('path');
    const fs = await import('fs');

    const userDataPath = app.getPath('userData');
    const updateInfoPath = path.join(userDataPath, 'pending-update.json');

    if (fs.existsSync(updateInfoPath)) {
      const updateInfo = JSON.parse(fs.readFileSync(updateInfoPath, 'utf8'));

      // 检查更新文件是否仍然存在
      if (fs.existsSync(updateInfo.updateFilePath)) {
        console.log('检测到待处理的更新，开始自动更新...');

        // 创建更新进度窗口
        const windowSizes = getWindowSizes();
        const updateSize = windowSizes.update;

        const updateWindow = new BrowserWindow({
          width: updateSize.width,
          height: updateSize.height,
          frame: false,
          alwaysOnTop: true,
          center: true,
          resizable: false,
          webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            webSecurity: false, // 禁用web安全以解决HTTPS证书问题
          },
          icon: path.join(__dirname, '../../resources/max-logo.png'),
        });

        // 显示更新进度页面
        updateWindow.loadURL(
          'data:text/html;charset=utf-8,' +
            encodeURIComponent(`
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="UTF-8">
            <title>更新中</title>
            <style>
              body {
                margin: 0;
                padding: 20px;
                font-family: 'Microsoft YaHei', sans-serif;
                background: linear-gradient(135deg, #fff 0%, #03bf8a 100%);
                color: white;
                display: flex;
                flex-direction: column;
                justify-content: center;
                align-items: center;
                height: 160px;
              }
              .title {
                font-size: 18px;
                margin-bottom: 20px;
                font-weight: bold;
              }
              .progress {
                width: 300px;
                height: 6px;
                background: rgba(255,255,255,0.3);
                border-radius: 3px;
                overflow: hidden;
              }
              .progress-bar {
                height: 100%;
                background: white;
                border-radius: 3px;
                animation: progress 2s ease-in-out infinite;
              }
              @keyframes progress {
                0% { width: 0%; }
                50% { width: 70%; }
                100% { width: 100%; }
              }
              .message {
                margin-top: 15px;
                font-size: 14px;
                opacity: 0.9;
              }
            </style>
          </head>
          <body>
            <div class="title">快速运维正在更新</div>
            <div class="progress">
              <div class="progress-bar"></div>
            </div>
            <div class="message">请稍候，更新完成后将自动重启...</div>
          </body>
          </html>
        `)
        );

        try {
          console.log('检测到待处理更新，使用electron-updater执行更新');

          // 将pending-update.json转换为update-info.json格式
          const updateInfoForAutoUpdater = {
            version: updateInfo.version || '1.0.0',
            downloadUrl: updateInfo.updateFilePath,
            isLocalFile: true,
          };

          const autoUpdaterInfoPath = path.join(userDataPath, 'update-info.json');
          fs.writeFileSync(autoUpdaterInfoPath, JSON.stringify(updateInfoForAutoUpdater, null, 2));

          console.log('已创建AutoUpdater更新信息文件');

          try {
            // 确保本地更新服务器运行
            await autoUpdaterManager.ensureUpdateServer();
            console.log('本地更新服务器已启动');

            // 监听更新下载完成事件
            autoUpdater.once('update-downloaded', () => {
              console.log('更新下载完成，执行quitAndInstall');
              // 关闭更新窗口
              if (updateWindow && !updateWindow.isDestroyed()) {
                updateWindow.close();
              }
              // 删除pending-update.json文件
              if (fs.existsSync(updateInfoPath)) {
                fs.unlinkSync(updateInfoPath);
              }
              // 使用electron-updater的标准方法安装更新
              autoUpdater.quitAndInstall(false, true);
            });

            // 监听更新错误事件
            autoUpdater.once('error', error => {
              console.error('electron-updater更新失败:', error);
              // 关闭更新窗口
              if (updateWindow && !updateWindow.isDestroyed()) {
                updateWindow.close();
              }
              // 清理文件
              if (fs.existsSync(updateInfoPath)) {
                fs.unlinkSync(updateInfoPath);
              }
              return false;
            });

            // 监听没有可用更新事件
            autoUpdater.once('update-not-available', () => {
              console.log('没有可用更新');
              // 关闭更新窗口
              if (updateWindow && !updateWindow.isDestroyed()) {
                updateWindow.close();
              }
              // 清理文件
              if (fs.existsSync(updateInfoPath)) {
                fs.unlinkSync(updateInfoPath);
              }
              return false;
            });

            // 开始检查更新
            console.log('开始检查更新...');
            await autoUpdater.checkForUpdates();

            return true; // 表示正在更新，不继续启动
          } catch (autoUpdaterError) {
            console.error('AutoUpdater更新流程失败:', autoUpdaterError);
            // 关闭更新窗口
            if (updateWindow && !updateWindow.isDestroyed()) {
              updateWindow.close();
            }
            return false;
          }
        } catch (error) {
          console.error('执行更新失败:', error);
          // 关闭更新窗口
          if (updateWindow && !updateWindow.isDestroyed()) {
            updateWindow.close();
          }
          return false;
        }
      } else {
        console.log('原始更新文件不存在，尝试查找解压后的安装程序文件');

        // 尝试从文件名中提取版本信息
        let version = null as string | null;
        const originalFileName = path.basename(updateInfo.updateFilePath);
        const versionMatch = originalFileName.match(/update-([\d\.]+)\.zip/);

        if (versionMatch) {
          version = versionMatch[1];
        } else {
          // 如果无法从文件名提取版本，尝试使用当前应用版本
          try {
            version = packageJson.version;
          } catch (error) {
            console.error('无法获取版本信息:', error);
          }
        }

        if (version) {
          // 构造解压后的安装程序文件路径
          const extractedInstallerPath = path.join(
            userDataPath,
            'update-server',
            version,
            `快速运维-Setup-${version}.exe`
          );
          console.log('尝试使用解压后的安装程序:', extractedInstallerPath);

          if (fs.existsSync(extractedInstallerPath)) {
            console.log('找到解压后的安装程序文件:', extractedInstallerPath);

            // 更新updateInfo中的文件路径
            updateInfo.updateFilePath = extractedInstallerPath;

            // 重新保存更新信息
            fs.writeFileSync(updateInfoPath, JSON.stringify(updateInfo));

            // 重新调用检查逻辑
            return await checkPendingUpdate();
          } else {
            console.log('解压后的安装程序文件也不存在:', extractedInstallerPath);
          }
        }

        // 更新文件不存在，删除信息文件
        console.log('更新文件不存在，清理更新信息');
        fs.unlinkSync(updateInfoPath);
      }
    }
  } catch (error) {
    console.error('检查待处理更新失败:', error);
  }

  return false; // 继续正常启动
};

// Electron 会在初始化后并准备创建浏览器窗口时，调用这个函数
app.whenReady().then(async () => {
  // 检查并处理更新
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
    // 在退出前检查是否有待处理的更新
    try {
      await autoUpdaterManager.checkForUpdatesOnExit();
    } catch (error) {
      console.log('退出前检查更新失败:', error);
    }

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

// 防止应用被多次启动
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    // 当运行第二个实例时，将会聚焦到 mainWindow 这个窗口
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

// 设置应用名称
app.setName('快速运维');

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
        existingWindow.webContents.send('execute-command', {
          serverId,
          command,
        });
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

// 代理设置管理
let currentProxyConfig = null;

// 设置代理
ipcMain.handle('set-proxy', async (event, config) => {
  try {
    currentProxyConfig = config;

    if (config.enabled) {
      const proxyRules = `${config.type}://${config.host}:${config.port}`;

      // 设置会话代理
      await mainWindow.webContents.session.setProxy({
        proxyRules: proxyRules,
        proxyBypassRules: config.bypass ? config.bypass.join(',') : 'localhost,127.0.0.1',
      });

      console.log('代理已设置:', proxyRules);
    } else {
      // 清除代理
      await mainWindow.webContents.session.setProxy({});
      console.log('代理已清除');
    }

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
    await mainWindow.webContents.session.setProxy({});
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
ipcMain.handle('save-update-file', async (event, fileData, fileName) => {
  try {
    const fs = await import('fs');
    const path = await import('path');

    // 创建固定的更新目录
    const userDataPath = app.getPath('userData');
    const updateDir = path.join(userDataPath, 'pending-updates');
    if (!fs.existsSync(updateDir)) {
      fs.mkdirSync(updateDir, { recursive: true });
    }

    // 生成文件路径
    const filePath = path.join(updateDir, fileName);

    // 将Uint8Array写入文件
    fs.writeFileSync(filePath, Buffer.from(fileData));

    // 验证文件是否成功写入
    if (!fs.existsSync(filePath)) {
      return { success: false, error: '文件写入失败' };
    }

    // 基本文件类型验证
    // 使用Buffer.alloc创建一个4字节的缓冲区来存储文件头
    const buffer = Buffer.alloc(4);
    // 打开文件并读取前4个字节
    const fd = fs.openSync(filePath, 'r');
    fs.readSync(fd, buffer, 0, 4, 0);
    fs.closeSync(fd);
    const isZipFile = buffer[0] === 0x50 && buffer[1] === 0x4b; // PK header for zip

    if (!isZipFile || !fileName.endsWith('.zip')) {
      // 删除无效文件
      fs.unlinkSync(filePath);
      return { success: false, error: '只支持ZIP压缩包格式' };
    }

    console.log('ZIP文件保存成功:', filePath);

    // 从文件名中提取版本信息
    const versionMatch = fileName.match(/update-([\d\.]+)\.zip/);
    const version = versionMatch ? versionMatch[1] : '1.0.0';

    return {
      success: true,
      filePath: filePath,
      version: version,
    };
  } catch (error: unknown) {
    return { success: false, error: (error as Error).message };
  }
});

// 重启应用
ipcMain.handle('restart-app', async () => {
  try {
    console.log('开始重启更新流程');

    // 首先检查是否有已下载的更新
    if (autoUpdaterManager) {
      try {
        const downloadStatus = autoUpdaterManager.getDownloadStatus();
        if (downloadStatus && downloadStatus.ready) {
          console.log('发现已下载的更新，执行立即重启安装');
          // 直接使用autoUpdater.quitAndInstall
          autoUpdater.quitAndInstall();
          return { success: true };
        }
      } catch (error) {
        console.error('检查下载状态失败:', error);
      }
    }

    // 检查是否有本地更新信息需要处理

    const userDataPath = app.getPath('userData');
    const updateInfoPath = path.join(userDataPath, 'update-info.json');

    if (fs.existsSync(updateInfoPath)) {
      console.log('发现本地更新信息，启动更新流程');

      try {
        // 确保本地更新服务器运行并检查更新
        await autoUpdaterManager.ensureUpdateServer();
        console.log('本地更新服务器已启动，等待更新下载完成');

        // 等待一段时间让更新下载完成，然后检查状态
        setTimeout(async () => {
          try {
            const downloadStatus = autoUpdaterManager.getDownloadStatus();
            if (downloadStatus && downloadStatus.ready) {
              console.log('更新下载完成，执行立即重启安装');
              autoUpdater.quitAndInstall();
            } else {
              console.log('更新未完成，执行普通重启');
              app.relaunch();
              app.quit();
            }
          } catch (error) {
            console.error('延迟检查更新状态失败:', error);
            app.relaunch();
            app.quit();
          }
        }, 3000); // 等待3秒

        return { success: true };
      } catch (error) {
        console.error('更新流程失败:', error);
        console.log('更新流程失败，执行普通重启');
        app.relaunch();
        app.quit();
        return { success: true };
      }
    } else {
      console.log('没有本地更新信息，执行普通重启');
      app.relaunch();
      app.quit();
      return { success: true };
    }
  } catch (error: unknown) {
    console.error('重启应用失败:', error);
    return { success: false, error: (error as Error).message };
  }
});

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

// 获取默认应用路径
ipcMain.handle('get-default-app-path', async () => {
  try {
    const path = await import('path');
    const fs = await import('fs');

    // 在生产环境中使用正确的资源路径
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
    event.sender.send('initialization-log', {
      type: 'info',
      message: `正在连接服务器 ${config.server.username}@${config.server.host}:${config.server.port}`,
    });

    // 1. 建立SSH连接
    conn = new Client();
    const connectionConfig = {
      host: config.server.host,
      port: config.server.port || 22,
      username: config.server.username,
      password: config.server.password,
      privateKey: config.server.privateKey,
    };

    // 根据认证方式设置连接配置
    if (config.server.authType === 'password') {
      connectionConfig.password = config.server.password;
    } else if (config.server.authType === 'key') {
      if (fs.existsSync(config.server.keyFile)) {
        connectionConfig.privateKey = fs.readFileSync(config.server.keyFile);
      } else {
        throw new Error(`密钥文件不存在: ${config.server.keyFile}`);
      }
    }

    // 将连接保存到全局变量以便停止时清理
    global.currentSSHConnection = conn;

    // 连接SSH
    await new Promise((resolve, reject) => {
      conn?.on('ready', () => {
        console.log('SSH连接建立成功');
        event.sender.send('initialization-log', {
          type: 'success',
          message: 'SSH连接建立成功',
        });

        // 检查是否需要停止
        if (global.shouldStopInitialization) {
          reject(new Error('用户停止了初始化过程'));
          return;
        }

        resolve(void 0);
      });

      conn?.on('error', err => {
        console.error('SSH连接失败:', err);
        reject(err);
      });

      conn?.connect(connectionConfig);
    });

    // 检查是否需要停止
    if (global.shouldStopInitialization) {
      throw new Error('用户停止了初始化过程');
    }

    // 2. 上传应用程序文件（如果指定了文件）
    if (config.server.appFile && config.server.appFile !== 'dist.zip') {
      event.sender.send('initialization-log', {
        type: 'info',
        message: `正在上传应用程序文件: ${path.basename(config.server.appFile)}`,
      });

      sftp = new SftpClient();
      global.currentSFTPConnection = sftp;
      await sftp.connect(connectionConfig);

      const remoteAppPath = `/home/${config.server.username}/${path.basename(config.server.appFile)}`;
      await sftp.put(config.server.appFile, remoteAppPath);

      event.sender.send('initialization-log', {
        type: 'success',
        message: `应用程序文件上传完成: ${remoteAppPath}`,
      });

      await sftp.end();
    }

    // 3. 创建并上传脚本文件
    event.sender.send('initialization-log', {
      type: 'info',
      message: '正在上传初始化脚本...',
    });

    const tempScriptPath = path.join(os.tmpdir(), 'init-script.sh');
    fs.writeFileSync(tempScriptPath, config.script);

    sftp = new SftpClient();
    global.currentSFTPConnection = sftp;
    await sftp.connect(connectionConfig);

    const remoteScriptPath = '/tmp/init-script.sh';
    await sftp.put(tempScriptPath, remoteScriptPath);

    event.sender.send('initialization-log', {
      type: 'success',
      message: '初始化脚本上传完成',
    });

    await sftp.end();

    // 清理临时文件
    fs.unlinkSync(tempScriptPath);

    // 4. 执行脚本
    event.sender.send('initialization-log', {
      type: 'info',
      message: '开始执行初始化脚本...',
    });

    await new Promise((resolve, reject) => {
      conn?.exec(
        `chmod +x ${remoteScriptPath} && sed -i 's/\r$//' ${remoteScriptPath}  && ${remoteScriptPath}`,
        (err, stream) => {
          if (err) {
            reject(err);
            return;
          }

          let hasError = false;
          globStream = stream;
          stream.on('close', code => {
            console.log('脚本执行完成，退出码:', code);
            if (code === 0 && !hasError) {
              event.sender.send('initialization-log', {
                type: 'success',
                message: '初始化脚本执行完成',
              });
              resolve(void 0);
            } else {
              event.sender.send('initialization-log', {
                type: 'error',
                message: `脚本执行失败，退出码: ${code}`,
              });
              reject(new Error(`脚本执行失败，退出码: ${code}`));
            }
          });

          stream.on('data', data => {
            const output = data.toString().trim();
            if (output) {
              console.log('脚本输出:', output);
              event.sender.send('initialization-log', {
                type: 'info',
                message: output,
              });
            }
          });

          stream.stderr.on('data', data => {
            const error = data.toString().trim();
            if (error) {
              console.error('脚本错误:', error);
              // 不是所有stderr输出都是错误，有些只是警告
              if (error.toLowerCase().includes('error') || error.toLowerCase().includes('failed')) {
                hasError = true;
                event.sender.send('initialization-log', {
                  type: 'error',
                  message: error,
                });
              } else {
                event.sender.send('initialization-log', {
                  type: 'warning',
                  message: error,
                });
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

    event.sender.send('initialization-log', {
      type: 'success',
      message: '服务器初始化完成！',
    });

    return {
      success: true,
      message: '服务器初始化完成',
    };
  } catch (error: unknown) {
    console.error('服务器初始化失败:', error);
    event.sender.send('initialization-log', {
      type: 'error',
      message: `初始化失败: ${(error as Error).message}`,
    });
    return {
      success: false,
      error: (error as Error).message,
    };
  } finally {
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
        global.currentSSHConnection.exec('pkill -f "init-script.sh" || killall -9 bash', (err, stream) => {
          if (err) {
            console.warn('发送终止命令失败:', err);
          } else {
            stream.on('data', data => {
              console.log('终止命令输出:', data.toString());
            });
          }
        });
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

    const connectionConfig = {
      host: config.host,
      port: config.port || 22,
      username: config.username,
      password: config.password,
      privateKey: config.privateKey,
    };

    // 根据认证方式设置连接配置
    if (config.authType === 'password') {
      connectionConfig.password = config.password;
    } else if (config.authType === 'key') {
      if (fs.existsSync(config.keyFile)) {
        connectionConfig.privateKey = fs.readFileSync(config.keyFile);
      } else {
        throw new Error(`密钥文件不存在: ${config.keyFile}`);
      }
    }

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

  // 关闭所有shell窗口
  windowManager.shellWindows.forEach(window => {
    if (window && !window.isDestroyed()) {
      window.destroy();
    }
  });
  windowManager.shellWindows.clear();

  // 关闭初始化窗口
  if (windowManager.hasInitializationWindow()) {
    windowManager.getInitializationWindow()?.destroy();
    windowManager.setInitializationWindow(null);
  }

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
