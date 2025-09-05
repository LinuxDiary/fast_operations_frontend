const { contextBridge, ipcRenderer } = require('electron')

// 暴露受保护的方法给渲染进程
console.log('Attempting to expose electronAPI...')
try {
  contextBridge.exposeInMainWorld('electronAPI', {
  // 获取平台信息
  platform: process.platform,


  // 检查是否在Electron环境中
  isElectron: true,

  // 窗口控制
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close'),

  // 关闭当前窗口（区分主窗口和shell窗口）
  closeCurrentWindow: () => ipcRenderer.send('close-current-window'),

  // 打开Shell窗口
  openShellWindow: (options) => ipcRenderer.send('open-shell-window', options),

  // 监听Shell窗口聚焦事件
  onShellWindowFocused: (callback) => {
    ipcRenderer.on('shell-window-focused', (event, data) => callback(data))
  },

  // 移除Shell窗口聚焦事件监听
  removeShellWindowFocusedListener: () => {
    ipcRenderer.removeAllListeners('shell-window-focused')
  },

  // Shell窗口准备完毕通知主进程
  notifyShellReady: (serverId) => {
    ipcRenderer.send('shell-window-ready', serverId)
  },

  // 监听来自主进程的命令
  onReceiveCommand: (callback) => {
    ipcRenderer.on('execute-command', (event, data) => callback(data))
  },

  // 移除命令监听
  removeCommandListener: () => {
    ipcRenderer.removeAllListeners('execute-command')
  },

  // 代理设置相关
  setProxy: (config) => ipcRenderer.invoke('set-proxy', config),
  clearProxy: () => ipcRenderer.invoke('clear-proxy'),
  testProxy: (config) => ipcRenderer.invoke('test-proxy', config),

  // 获取当前代理设置
  getProxySettings: () => ipcRenderer.invoke('get-proxy-settings'),

  // 应用更新相关
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  downloadUpdate: (downloadUrl) => ipcRenderer.invoke('download-update', downloadUrl),
  onDownloadProgress: (callback) => {
    ipcRenderer.on('download-progress', (event, progress) => callback(progress))
  },
  removeDownloadProgressListener: () => {
    ipcRenderer.removeAllListeners('download-progress')
  },
  restartApp: () => ipcRenderer.send('restart-app'),

  // 通知主进程命令执行结果
  notifyCommandResult: (data) => {
    ipcRenderer.send('command-execution-result', data)
  },

  // 获取应用路径
  getAppPath: () => ipcRenderer.invoke('get-app-path'),

  // 打开外部链接
  openExternal: (url) => ipcRenderer.invoke('open-external', url)
  })
  console.log('electronAPI exposed successfully')
} catch (error) {
  console.error('Failed to expose electronAPI:', error)
}

// 监听主进程消息
window.addEventListener('DOMContentLoaded', () => {
  // 可以在这里添加一些DOM加载完成后的逻辑
  console.log('Electron preload script loaded')
  console.log('electronAPI exposed:', !!window.electronAPI)
  if (window.electronAPI) {
    console.log('electronAPI methods:', Object.keys(window.electronAPI))
  } else {
    console.error('electronAPI not found on window object')
  }
})
