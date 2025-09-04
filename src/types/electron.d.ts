// Electron API类型声明
interface ElectronAPI {
  platform: string
  getVersion: () => string
  isElectron: boolean
  minimize: () => Promise<void>
  maximize: () => Promise<void>
  close: () => Promise<void>
  getAppPath: () => Promise<string>
  openExternal: (url: string) => Promise<void>
}

// 全局变量类型声明
declare global {
  interface Window {
    electronAPI?: ElectronAPI
    __IS_ELECTRON__?: boolean
  }

  // Vite环境变量
  const __BUILD_TIME__: string
  const __IS_ELECTRON__: string
}

export {}
