const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('path');
const isDev = process.env.NODE_ENV === 'development';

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

// 管理所有打开的窗口
const windowManager = {
  mainWindow: null,
  shellWindows: new Map(), // 存储shell窗口，key为serverId，value为窗口对象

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
};

function createWindow() {
  // 创建浏览器窗口
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 1000,
    minWidth: 1200,
    minHeight: 800,
    icon: path.join(__dirname, '../public/max-logo.png'),
    frame: false, // 隐藏原生标题栏，使用自定义控制栏
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      webSecurity: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
    show: false, // 先不显示窗口，等页面加载完成后再显示
    titleBarStyle: 'hidden',
  });

  // 设置应用标题
  mainWindow.setTitle('快速运维');

  // 加载应用
  if (isDev) {
    // 开发环境加载本地服务器
    mainWindow.loadURL('http://localhost:8089');
    // 打开开发者工具
    // mainWindow.webContents.openDevTools()
  } else {
    // 生产环境加载打包后的文件
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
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
    require('electron').shell.openExternal(url);
    return { action: 'deny' };
  });
}

// 检查待处理的更新
const checkPendingUpdate = async () => {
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
        const updateWindow = new BrowserWindow({
          width: 400,
          height: 200,
          frame: false,
          alwaysOnTop: true,
          center: true,
          resizable: false,
          webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
          }
        });

        // 显示更新进度页面
        updateWindow.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`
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
        `));

        try {
          const { spawn } = require('child_process');

          // 验证更新文件是否存在
          if (!fs.existsSync(updateInfo.updateFilePath)) {
            console.error('更新文件不存在:', updateInfo.updateFilePath);
            fs.unlinkSync(updateInfoPath);
            if (updateWindow && !updateWindow.isDestroyed()) {
              updateWindow.close();
            }
            return false;
          }

          // 获取当前应用的可执行文件路径
          const appPath = process.execPath;

          // 启动安装程序 - 使用静默安装参数，并在安装完成后启动应用
          const child = spawn(updateInfo.updateFilePath, ['/S', '/RESTARTAPPLICATIONS'], {
            detached: true,
            stdio: 'ignore',
            windowsHide: true
          });

          // 分离子进程，避免父进程等待
          child.unref();

          // 监听更新程序完成
          setTimeout(() => {
            console.log('更新程序已启动，应用即将退出');
            // 关闭更新窗口
            if (updateWindow && !updateWindow.isDestroyed()) {
              updateWindow.close();
            }
            // 退出应用，让更新程序接管
            app.quit();
          }, 2000);

          child.on('error', (error) => {
            console.error('启动更新程序失败:', error);
            // 关闭更新窗口
            if (updateWindow && !updateWindow.isDestroyed()) {
              updateWindow.close();
            }
            return false;
          });

          // 删除更新信息文件
          fs.unlinkSync(updateInfoPath);

          return true; // 表示正在更新，不继续启动
        } catch (error) {
          console.error('执行更新失败:', error);
          // 关闭更新窗口
          if (updateWindow && !updateWindow.isDestroyed()) {
            updateWindow.close();
          }
          return false;
        }
      } else {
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
  // 检查待处理的更新
  const isUpdating = await checkPendingUpdate();

  if (!isUpdating) {
    createWindow();

    // 在 macOS 上，当点击 dock 图标并且没有其他窗口打开的时候，
    // 通常在应用程序中重新创建一个窗口
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  }
});

// 当全部窗口关闭时退出应用
app.on('window-all-closed', () => {
  // 检查是否还有主窗口存在
  if (!windowManager.mainWindow || windowManager.mainWindow.isDestroyed()) {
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
        { label: '关于 快速运维', role: 'about' },
        { type: 'separator' },
        { label: '服务', role: 'services', submenu: [] },
        { type: 'separator' },
        { label: '隐藏 快速运维', accelerator: 'Command+H', role: 'hide' },
        { label: '隐藏其他', accelerator: 'Command+Shift+H', role: 'hideothers' },
        { label: '显示全部', role: 'unhide' },
        { type: 'separator' },
        { label: '退出', accelerator: 'Command+Q', click: () => app.quit() },
      ],
    });
  }

  const menu = Menu.buildFromTemplate(template);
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
  const { serverId, serverName, host, port, url, command } = options;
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

/**
 * 创建Shell窗口
 */
function createShellWindow(options) {
  const serverId = options.serverId;

  const shellWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    icon: path.join(__dirname, '../public/max-logo.png'),
    frame: false, // 使用自定义标题栏
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      webSecurity: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
    show: false,
    titleBarStyle: 'hidden',
    // 添加窗口标识，防止误关主窗口
    parent: null, // 不设置父窗口，避免关闭时影响主窗口
    modal: false,
  });

  // 设置窗口标题
  shellWindow.setTitle(`SSH终端 - ${options.serverName}`);

  // 添加窗口标识
  shellWindow.shellServerId = serverId;
  shellWindow.windowType = 'shell';

  // 加载Shell页面
  if (isDev) {
    shellWindow.loadURL(`http://localhost:8089${options.url}`);
    // shellWindow.webContents.openDevTools()
  } else {
    shellWindow.loadFile(path.join(__dirname, '../dist/index.html'), {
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
        proxyBypassRules: config.bypass ? config.bypass.join(',') : 'localhost,127.0.0.1'
      });

      console.log('代理已设置:', proxyRules);
    } else {
      // 清除代理
      await mainWindow.webContents.session.setProxy({});
      console.log('代理已清除');
    }

    return { success: true };
  } catch (error) {
    console.error('设置代理失败:', error);
    return { success: false, error: error.message };
  }
});

// 清除代理
ipcMain.handle('clear-proxy', async (event) => {
  try {
    currentProxyConfig = null;
    await mainWindow.webContents.session.setProxy({});
    console.log('代理已清除');
    return { success: true };
  } catch (error) {
    console.error('清除代理失败:', error);
    return { success: false, error: error.message };
  }
});

// 测试代理连接
ipcMain.handle('test-proxy', async (event, config) => {
  try {
    const { HttpsProxyAgent } = require('https-proxy-agent');
    const { HttpProxyAgent } = require('http-proxy-agent');
    const https = require('https');
    const http = require('http');

    return new Promise((resolve) => {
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
          'User-Agent': 'Electron-Proxy-Test/1.0'
        }
      };

      const req = https.request(options, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          try {
            const result = JSON.parse(data);
            resolve({
              success: true,
              statusCode: res.statusCode,
              proxyIP: result.origin,
              message: `代理连接成功，出口IP: ${result.origin}`
            });
          } catch (parseError) {
            resolve({
              success: true,
              statusCode: res.statusCode,
              message: '代理连接成功'
            });
          }
        });
      });

      req.on('error', (error) => {
        console.error('代理测试错误:', error);
        let errorMessage = error.message;

        // 提供更友好的错误信息
        if (error.code === 'ECONNREFUSED') {
          errorMessage = '无法连接到代理服务器，请检查代理地址和端口';
        } else if (error.code === 'ENOTFOUND') {
          errorMessage = '无法解析代理服务器地址，请检查代理配置';
        } else if (error.code === 'ETIMEDOUT') {
          errorMessage = '连接代理服务器超时，请检查网络连接';
        } else if (error.message.includes('TLS')) {
          errorMessage = 'TLS连接失败，请检查代理服务器是否支持HTTPS或尝试使用HTTP协议';
        }

        resolve({
          success: false,
          error: errorMessage,
          originalError: error.message
        });
      });

      req.on('timeout', () => {
        req.destroy();
        resolve({
          success: false,
          error: '连接超时，请检查代理设置或网络连接'
        });
      });

      req.end();
    });
  } catch (error) {
    console.error('代理测试异常:', error);
    return {
      success: false,
      error: `测试异常: ${error.message}`
    };
  }
});

// 获取当前代理设置
ipcMain.handle('get-proxy-settings', async (event) => {
  return currentProxyConfig;
});

// 应用更新相关

// 保存更新文件
ipcMain.handle('save-update-file', async (event, fileData, fileName) => {
  try {
    const fs = await import('fs');
    const path = await import('path');
    const os = await import('os');

    // 创建下载目录
    const downloadDir = path.join(os.tmpdir(), 'app-updates');
    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, { recursive: true });
    }

    // 生成文件路径
    const filePath = path.join(downloadDir, fileName);

    // 将Uint8Array写入文件
    fs.writeFileSync(filePath, Buffer.from(fileData));

    // 验证文件是否为有效的可执行文件
    const buffer = fs.readFileSync(filePath, { start: 0, end: 2 });
    const isExecutable = buffer[0] === 0x4D && buffer[1] === 0x5A; // MZ header

    if (!isExecutable && !fileName.endsWith('.exe')) {
      // 删除无效文件
      fs.unlinkSync(filePath);
      return { success: false, error: '文件不是有效的Windows可执行文件' };
    }

    // 保存更新信息到用户数据目录
    const userDataPath = app.getPath('userData');
    const updateInfoPath = path.join(userDataPath, 'pending-update.json');

    fs.writeFileSync(updateInfoPath, JSON.stringify({
      updateFilePath: filePath,
      downloadTime: new Date().toISOString()
    }));

    return { success: true, filePath };
  } catch (error) {
    console.error('保存更新文件失败:', error);
    return { success: false, error: error.message };
  }
});

// 重启应用
ipcMain.handle('restart-app', async () => {
  try {
    const fs = await import('fs');
    const path = await import('path');

    // 检查是否有待处理的更新
    const userDataPath = app.getPath('userData');
    const updateInfoPath = path.join(userDataPath, 'pending-update.json');

    if (fs.existsSync(updateInfoPath)) {
      const updateInfo = JSON.parse(fs.readFileSync(updateInfoPath, 'utf8'));

      console.log('检测到待处理更新:', updateInfo);

      if (fs.existsSync(updateInfo.updateFilePath)) {
        console.log('更新文件存在，准备启动更新程序:', updateInfo.updateFilePath);

        // 创建更新进度窗口
        const updateWindow = new BrowserWindow({
          width: 400,
          height: 200,
          frame: false,
          alwaysOnTop: true,
          center: true,
          resizable: false,
          webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
          }
        });

        // 显示更新进度页面
        updateWindow.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`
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
                color: #333;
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
        `));

        // 启动更新程序
        const { spawn } = require('child_process');

        try {
          const child = spawn(updateInfo.updateFilePath, ['/S'], {
            detached: true,
            stdio: 'ignore',
            windowsHide: true
          });

          child.unref();

          child.on('error', (error) => {
            console.error('启动更新程序失败:', error);
            return { success: false, error: `启动更新程序失败: ${error.message}` };
          });

          console.log('更新程序已启动，准备退出应用');

          // 删除更新信息文件
          fs.unlinkSync(updateInfoPath);

          // 延迟退出，确保更新程序启动
          setTimeout(() => {
            console.log('应用即将退出以进行更新');
            // 关闭更新窗口
            if (updateWindow && !updateWindow.isDestroyed()) {
              updateWindow.close();
            }
            // 更新完成后自动重启应用
            app.relaunch();
            app.quit();
          }, 1000);

          return { success: true };
        } catch (error) {
          console.error('spawn更新程序异常:', error);
          return { success: false, error: `spawn异常: ${error.message}` };
        }
      } else {
        console.log('更新文件不存在，清理更新信息');
        // 更新文件不存在，删除信息文件
        fs.unlinkSync(updateInfoPath);
        return { success: false, error: '更新文件不存在' };
      }
    } else {
      console.log('没有待处理的更新，直接重启应用');
      // 没有待处理的更新，直接重启应用
      app.relaunch();
      app.quit();
      return { success: true };
    }
  } catch (error) {
    console.error('重启应用失败:', error);
    return { success: false, error: error.message };
  }
});




// 应用退出前清理所有窗口
app.on('before-quit', () => {
  // 关闭所有shell窗口
  windowManager.shellWindows.forEach((window, serverId) => {
    if (window && !window.isDestroyed()) {
      window.destroy();
    }
  });
  windowManager.shellWindows.clear();

  // 清理主窗口引用
  if (windowManager.mainWindow && !windowManager.mainWindow.isDestroyed()) {
    windowManager.mainWindow = null;
  }
});

// 在开发环境中，忽略证书错误
if (isDev) {
  app.commandLine.appendSwitch('--ignore-certificate-errors');
  app.commandLine.appendSwitch('--ignore-ssl-errors');
}
