import { contextBridge, ipcRenderer } from 'electron';

// 暴露受保护的方法给渲染进程
try {
  contextBridge.exposeInMainWorld('electronAPI', {
    // 获取平台信息
    platform: process.platform,

    // 窗口控制
    minimize: () => ipcRenderer.send('window-minimize'),
    maximize: () => ipcRenderer.send('window-maximize'),
    close: () => ipcRenderer.send('window-close'),

    // 关闭当前窗口（区分主窗口和shell窗口）
    closeCurrentWindow: () => ipcRenderer.send('close-current-window'),

    // 打开Shell窗口
    openShellWindow: options => ipcRenderer.send('open-shell-window', options),

    // 监听Shell窗口聚焦事件
    onShellWindowFocused: callback => {
      ipcRenderer.on('shell-window-focused', (event, data) => callback(data));
    },

    // 移除Shell窗口聚焦事件监听
    removeShellWindowFocusedListener: () => {
      ipcRenderer.removeAllListeners('shell-window-focused');
    },

    // Shell窗口准备完毕通知主进程
    notifyShellReady: serverId => {
      ipcRenderer.send('shell-window-ready', serverId);
    },

    // 监听来自主进程的命令
    onReceiveCommand: callback => {
      ipcRenderer.on('execute-command', (event, data) => callback(data));
    },

    // 移除命令监听
    removeCommandListener: () => {
      ipcRenderer.removeAllListeners('execute-command');
    },

    // 代理设置相关
    setProxy: config => ipcRenderer.invoke('set-proxy', config),
    clearProxy: () => ipcRenderer.invoke('clear-proxy'),
    testProxy: config => ipcRenderer.invoke('test-proxy', config),

    // 获取当前代理设置
    getProxySettings: () => ipcRenderer.invoke('get-proxy-settings'),

    // 应用更新相关
    checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
    downloadUpdate: () => ipcRenderer.invoke('download-update'),
    restartApp: () => ipcRenderer.invoke('restart-app'),
    getVersion: () => ipcRenderer.invoke('get-version'),
    checkUpdateStatus: () => ipcRenderer.invoke('check-update-status'),
    toInstall: (opts?: { forceRunAfterInstall?: boolean }) => ipcRenderer.invoke('to-install-update', opts),
    getAutoUpdateEnabled: () => ipcRenderer.invoke('get-auto-update-enabled'),
    setAutoUpdateEnabled: (enabled: boolean) => ipcRenderer.invoke('set-auto-update-enabled', enabled),
    // 监听更新事件
    onUpdateAvailable: callback => ipcRenderer.on('update-available', callback),
    onUpdateNotAvailable: callback => ipcRenderer.on('update-not-available', callback),
    onUpdateDownloaded: callback => ipcRenderer.on('update-downloaded', callback),
    onUpdateError: callback => ipcRenderer.on('update-error', callback),
    onDownloadProgress: callback => ipcRenderer.on('download-progress', callback),
    onUpdateReadyDialog: callback => ipcRenderer.on('show-update-ready-dialog', callback),
    onUpdateInstalling: callback => ipcRenderer.on('update-installing', callback),

    // 通知主进程命令执行结果
    notifyCommandResult: data => {
      ipcRenderer.send('command-execution-result', data);
    },

    // 获取应用路径
    getAppPath: () => ipcRenderer.invoke('get-app-path'),

    // 打开外部链接
    openExternal: url => ipcRenderer.invoke('open-external', url),

    // 设置 Cookie
    setCookie: (cookie: CookieParams) => ipcRenderer.invoke('set-cookie', cookie),

    // 远程页面 LocalStorage 预置
    seedLocalStorage: (params: SeedLocalStorageParams) => ipcRenderer.invoke('seed-localstorage', params),

    // 在嵌入的 iframe 中预置 LocalStorage（第三方分区）
    seedLocalStorageInEmbeddedFrame: (params: SeedLocalStorageParams & { timeoutMs?: number }) =>
      ipcRenderer.invoke('seed-localstorage-in-embedded-frame', params),

    // 打开初始化窗口
    openInitializationWindow: () => ipcRenderer.invoke('open-initialization-window'),

    // 初始化窗口相关API
    selectFile: options => ipcRenderer.invoke('select-file', options),
    loadDefaultScript: () => ipcRenderer.invoke('load-default-script'),
    loadUpdateScript: () => ipcRenderer.invoke('load-update-script'),
    getDefaultAppPath: () => ipcRenderer.invoke('get-default-app-path'),
    // 下载并替换内置应用包
    downloadAppPackage: (url?: string) => ipcRenderer.invoke('download-app-package', url),

    // 执行服务器初始化
    executeServerInitialization: config => ipcRenderer.invoke('execute-server-initialization', config),

    // 停止服务器初始化
    stopServerInitialization: () => ipcRenderer.invoke('stop-server-initialization'),

    // 检查文件是否存在
    checkFileExists: filePath => ipcRenderer.invoke('check-file-exists', filePath),

    // 监听初始化日志
    onInitializationLog: callback => {
      ipcRenderer.on('initialization-log', (event, data) => callback(data));
    },

    // 移除初始化日志监听
    removeInitializationLogListener: () => {
      ipcRenderer.removeAllListeners('initialization-log');
    },

    // 保存脚本文件
    saveScriptFile: options => ipcRenderer.invoke('save-script-file', options),

    // 终端连接相关API
    connectTerminal: config => ipcRenderer.invoke('connect-terminal', config),
    sendTerminalData: data => ipcRenderer.invoke('send-terminal-data', data),
    resizeTerminal: size => ipcRenderer.invoke('resize-terminal', size),
    disconnectTerminal: () => ipcRenderer.invoke('disconnect-terminal'),

    // 监听终端数据
    onTerminalData: callback => {
      ipcRenderer.on('terminal-data', (event, data) => callback(data));
    },

    // 监听终端断开
    onTerminalDisconnected: callback => {
      ipcRenderer.on('terminal-disconnected', callback);
    },

    // 移除终端事件监听
    removeTerminalListeners: () => {
      ipcRenderer.removeAllListeners('terminal-data');
      ipcRenderer.removeAllListeners('terminal-disconnected');
    },

    // 详情窗口相关API
    openDetailWindow: options => ipcRenderer.invoke('open-detail-window', options),

    // 详情窗口间通信
    sendDetailWindowMessage: data => ipcRenderer.send('detail-window-message', data),

    // 监听详情窗口消息
    onDetailWindowMessage: callback => {
      ipcRenderer.on('detail-window-message', (event, data) => callback(data));
    },

    // 移除详情窗口消息监听
    removeDetailWindowMessageListener: () => {
      ipcRenderer.removeAllListeners('detail-window-message');
    },

    // 窗口管理相关API
    closeAllChildWindows: () => ipcRenderer.invoke('close-all-child-windows'),

    // 日志相关API
    loadLogHistory: (logId: string) => ipcRenderer.invoke('load-log-history', logId),
    onLoadLogHistoryRequest: (callback: (data: { logId: string }) => void) => {
      ipcRenderer.on('load-log-history-request', (_, data) => callback(data));
    },
    sendLogHistoryResponse: (data: { requestId: string; logs: LogData[] }) => {
      ipcRenderer.send('load-log-history-response', data);
    },
    removeLogHistoryListeners: () => {
      ipcRenderer.removeAllListeners('load-log-history-request');
    },

    // 下载相关API
    writeDownloadChunk: (data: DownloadChunkData) => ipcRenderer.invoke('write-download-chunk', data),
    completeDownload: (data: CompleteDownloadData) => ipcRenderer.invoke('complete-download', data),
    openFileFolder: (data: OpenFolderData) => ipcRenderer.invoke('open-file-folder', data),
    loadDownloadHistory: (downloadId: string) => ipcRenderer.invoke('load-download-history', downloadId),
    onLoadDownloadHistoryRequest: (callback: (data: { downloadId: string }) => void) => {
      ipcRenderer.on('load-download-history-request', (_, data) => callback(data));
    },
    sendDownloadHistoryResponse: (data: { requestId: string; downloads: DownloadData[] }) => {
      ipcRenderer.send('load-download-history-response', data);
    },
    removeDownloadHistoryListeners: () => {
      ipcRenderer.removeAllListeners('load-download-history-request');
    },

    // 登录过期相关API
    notifyLoginExpired: () => ipcRenderer.send('login-expired'),

    // 监听主窗口导航到登录页的事件
    onNavigateToLogin: callback => {
      ipcRenderer.on('navigate-to-login', callback);
    },

    // 移除登录导航监听
    removeNavigateToLoginListener: () => {
      ipcRenderer.removeAllListeners('navigate-to-login');
    },

    // Deep Link 相关API：监听与移除
    onDeepLink: (callback: (payload: any) => void) => {
      ipcRenderer.on('deep-link', (_event, data: any) => callback(data));
    },
    removeDeepLinkListener: () => {
      ipcRenderer.removeAllListeners('deep-link');
    },

    // 插件相关API
    plugin: {
      // 插件管理
      list: () => ipcRenderer.invoke('plugin:list'),
      activate: (pluginId: string) => ipcRenderer.invoke('plugin:activate', pluginId),
      deactivate: (pluginId: string) => ipcRenderer.invoke('plugin:deactivate', pluginId),
      getConfig: (pluginId: string) => ipcRenderer.invoke('plugin:get-config', pluginId),
      setConfig: (pluginId: string, config: any) => ipcRenderer.invoke('plugin:set-config', pluginId, config),

      // 插件通信
      invoke: (pluginId: string, method: string, ...args: any[]) => ipcRenderer.invoke('plugin:invoke', pluginId, method, ...args),
      send: (pluginId: string, data: any) => ipcRenderer.send('plugin:send', pluginId, data),
      on: (pluginId: string, event: string, callback: Function) => {
        ipcRenderer.on(`plugin:${pluginId}:${event}`, (_event, data) => callback(data));
      },
      off: (pluginId: string, event: string) => {
        ipcRenderer.removeAllListeners(`plugin:${pluginId}:${event}`);
      },

      // UI 组件
      registerComponent: (name: string, component: any) => ipcRenderer.invoke('plugin:register-component', name, component),
      getComponents: () => ipcRenderer.invoke('plugin:get-components'),
    },
  });
  console.log('electronAPI exposed successfully');
} catch (error) {
  console.error('Failed to expose electronAPI:', error);
}
