// 初始化配置类型
interface ServerConfig {
  host: string
  port: number
  username: string
  authType: 'password' | 'key'
  password: string
  keyFile: string
  appFile: string
}

interface InitializationConfig {
  server: ServerConfig
  script: string
}

interface FileSelectOptions {
  title?: string
  filters?: Array<{ name: string; extensions: string[] }>
}

interface FileSelectResult {
  canceled: boolean
  filePaths: string[]
  error?: string
}

interface InitializationResult {
  success: boolean
  message?: string
  error?: string
}

interface LogData {
  type: 'info' | 'success' | 'error' | 'warning'
  message: string
}

interface SaveScriptOptions {
  content: string
  defaultName?: string
}

interface SaveScriptResult {
  success: boolean
  filePath?: string
  canceled?: boolean
  error?: string
}

interface TerminalConfig {
  host: string
  port: number
  username: string
  authType: 'password' | 'key'
  password: string
  keyFile: string
}

interface TerminalResult {
  success: boolean
  message?: string
  error?: string
}

// Electron API类型声明
interface ElectronAPI {
  platform: string
  isElectron: boolean
  minimize: () => Promise<void>
  maximize: () => Promise<void>
  close: () => Promise<void>
  getAppPath: () => Promise<string>
  openExternal: (url: string) => Promise<void>

  // 初始化窗口相关API
  openInitializationWindow: () => Promise<{ success: boolean; windowId?: number; error?: string }>
  selectFile: (options: FileSelectOptions) => Promise<FileSelectResult>
  loadDefaultScript: () => Promise<string | null>
  getDefaultAppPath: () => Promise<string | null>
  executeServerInitialization: (config: InitializationConfig) => Promise<InitializationResult>
  stopServerInitialization: () => Promise<{ success: boolean; message?: string; error?: string }>
  checkFileExists: (filePath: string) => Promise<boolean>
  onInitializationLog: (callback: (data: LogData) => void) => void
  removeInitializationLogListener: () => void
  saveScriptFile: (options: SaveScriptOptions) => Promise<SaveScriptResult>

  // 终端连接相关API
  connectTerminal: (config: TerminalConfig) => Promise<TerminalResult>
  sendTerminalData: (data: string) => Promise<TerminalResult>
  disconnectTerminal: () => Promise<TerminalResult>
  onTerminalData: (callback: (data: string) => void) => void
  onTerminalDisconnected: (callback: () => void) => void
  removeTerminalListeners: () => void

  // AutoUpdater 相关方法（仅本地更新）
   checkForUpdates: () => Promise<{ success: boolean; error?: string }>
   installUpdate: () => Promise<{ success: boolean; error?: string }>
   setupLocalUpdate: (updateInfo: any) => Promise<{ success: boolean; error?: string }>
   
   // 更新事件监听（本地更新）
   onUpdateAvailable: (callback: (event: any, info: any) => void) => void
   onUpdateNotAvailable: (callback: (event: any, info: any) => void) => void
   onUpdateDownloaded: (callback: (event: any, info: any) => void) => void
   onUpdateError: (callback: (event: any, error: any) => void) => void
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
