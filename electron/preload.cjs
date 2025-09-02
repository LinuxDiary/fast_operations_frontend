const { contextBridge, ipcRenderer } = require('electron')

// 暴露受保护的方法给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  // 获取平台信息
  platform: process.platform,

  // 获取应用版本
  getVersion: () => {
    return process.env.npm_package_version || '1.0.0'
  },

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

  // 获取应用路径
  getAppPath: () => ipcRenderer.invoke('get-app-path'),

  // 打开外部链接
  openExternal: (url) => ipcRenderer.invoke('open-external', url)
})

// 监听主进程消息
window.addEventListener('DOMContentLoaded', () => {
  // 可以在这里添加一些DOM加载完成后的逻辑
  console.log('Electron preload script loaded')
})
