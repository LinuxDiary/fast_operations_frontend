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
  onInitializationLog: (callback: (data: LogData) => void) => void
  removeInitializationLogListener: () => void
  saveScriptFile: (options: SaveScriptOptions) => Promise<SaveScriptResult>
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
