import type { DeepLinkPayload } from '@/types/deeplink';
// 初始化配置类型
interface ServerConfig {
  host: string;
  port: number;
  username: string;
  authType: 'password' | 'key';
  password: string;
  keyFile: string;
  appFile: string;
}

interface InitializationConfig {
  server: ServerConfig;
  script: string;
}

interface DockerComposeTemplateResult {
  content: string;
  image: string;
}

interface DockerComposeExecutionConfig {
  server: ServerConfig;
  image: string;
  registryUsername?: string;
  registryPassword?: string;
}

interface FileSelectOptions {
  title?: string;
  filters?: Array<{ name: string; extensions: string[] }>;
}

interface FileSelectResult {
  canceled: boolean;
  filePaths: string[];
  error?: string;
}

interface InitializationResult {
  success: boolean;
  message?: string;
  error?: string;
}

interface LogData {
  type: 'info' | 'success' | 'error' | 'warning';
  message: string;
}

interface SaveScriptOptions {
  content: string;
  defaultName?: string;
}

interface SaveScriptResult {
  success: boolean;
  filePath?: string;
  canceled?: boolean;
  error?: string;
}

interface TerminalConfig {
  host: string;
  port: number;
  username: string;
  authType: 'password' | 'key';
  password: string;
  keyFile: string;
}

interface TerminalSize {
  rows: number;
  cols: number;
  height: number;
  width: number;
}

interface TerminalResult {
  success: boolean;
  message?: string;
  error?: string;
}

// Shell窗口配置类型
interface ShellWindowOptions {
  serverId: string;
  serverName: string;
  host: string;
  port: number;
  username: string;
  authType: 'password' | 'key';
  password?: string;
  keyFile?: string;
}

// 命令执行数据类型
interface CommandData {
  serverId: string;
  command: string;
}

// 命令执行结果类型
interface CommandResult {
  serverId: string;
  success: boolean;
  output?: string;
  error?: string;
}

// 代理配置类型
interface ProxyConfig {
  enabled: boolean;
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  type?: 'http' | 'https' | 'socks5';
  bypass?: string[];
}

// 更新状态类型
interface UpdateStatus {
  available: boolean;
  version?: string;
  downloaded?: boolean;
  error?: string;
}

// Shell窗口聚焦数据类型
interface ShellWindowFocusData {
  serverId: string;
  serverName?: string;
  focused: boolean;
  timestamp?: string;
}

// 代理操作结果类型
interface ProxyResult {
  success: boolean;
  message?: string;
  error?: string;
}

// 代理测试结果类型
interface ProxyTestResult extends ProxyResult {
  responseTime?: number;
  statusCode?: number;
}

// 更新检查结果类型
interface UpdateCheckResult {
  success: boolean;
  available: boolean;
  version?: string;
  releaseNotes?: string;
  downloadUrl?: string;
  error?: string;
}

// 文件保存结果类型
interface SaveFileResult {
  success: boolean;
  filePath?: string;
  size?: number;
  error?: string;
}

// 更新安装结果类型
interface UpdateInstallResult {
  success: boolean;
  message?: string;
  error?: string;
}

// 更新信息类型
interface UpdateInfo {
  version: string;
  releaseNotes?: string;
  downloadUrl?: string;
  size?: number;
  checksum?: string;
  publishedAt?: string;
}

// 更新设置结果类型
interface UpdateSetupResult {
  success: boolean;
  downloadPath?: string;
  message?: string;
  error?: string;
}

// 更新处理结果类型
interface UpdateProcessResult {
  success: boolean;
  extractedPath?: string;
  message?: string;
  error?: string;
}

// 更新事件类型
interface UpdateEvent {
  type: string;
  timestamp: string;
  source?: string;
}

// 更新错误类型
interface UpdateError {
  code: string;
  message: string;
  details?: string;
  stack?: string;
}

// 初始化窗口结果类型
interface InitializationWindowResult {
  success: boolean;
  windowId?: number;
  error?: string;
}

// Electron API类型声明
interface ElectronAPI {
  // 基础属性
  platform: string;
  isElectron: boolean;

  // 窗口控制
  minimize: () => void;
  maximize: () => void;
  close: () => void;
  closeCurrentWindow: () => void;
  getCurrentWindowType: () => Promise<'main' | 'shell' | 'ai-assistant' | 'unknown'>;
  openAiAssistantWindow: () => Promise<{ success: boolean; windowId?: number; error?: string }>;
  closeAiAssistantWindow: () => Promise<{ success: boolean; error?: string }>;
  getAppPath: () => Promise<string>;
  openExternal: (url: string) => Promise<void>;

  // Shell窗口相关API
  openShellWindow: (options: ShellWindowOptions) => void;
  onShellWindowFocused: (callback: (data: ShellWindowFocusData) => void) => void;
  removeShellWindowFocusedListener: () => void;
  notifyShellReady: (serverId: string) => void;

  // 命令执行相关API
  onReceiveCommand: (callback: (data: CommandData) => void) => void;
  removeCommandListener: () => void;
  notifyCommandResult: (data: CommandResult) => void;

  // 代理设置相关API
  setProxy: (config: ProxyConfig) => Promise<ProxyResult>;
  clearProxy: () => Promise<ProxyResult>;
  testProxy: (config: ProxyConfig) => Promise<ProxyTestResult>;
  getProxySettings: () => Promise<ProxyConfig | null>;

  // 应用更新相关API
  checkForUpdates: () => Promise<UpdateCheckResult>;
  downloadUpdate: () => Promise<{ success: boolean; error?: string }>;
  saveUpdateFile: (fileData: ArrayBuffer | Uint8Array, fileName: string) => Promise<SaveFileResult>;
  restartApp: () => Promise<void>;
  getVersion: () => Promise<string>;
  installUpdate: () => Promise<UpdateInstallResult>;
  getAutoUpdateEnabled: () => Promise<{ success: boolean; enabled: boolean; error?: string }>;
  setAutoUpdateEnabled: (enabled: boolean) => Promise<{ success: boolean; enabled: boolean; error?: string }>;
  setupLocalUpdate: (updateInfo: UpdateInfo) => Promise<UpdateSetupResult>;
  processUpdatePackage: (zipFilePath: string, version: string) => Promise<UpdateProcessResult>;
  getUpdateStatus?: () => Promise<UpdateStatus>;
  clearUpdateStatus?: () => Promise<void>;

  // 更新事件监听
  onUpdateAvailable: (callback: (event: UpdateEvent, info: UpdateInfo) => void) => void;
  onUpdateNotAvailable: (callback: (event: UpdateEvent, info: UpdateInfo) => void) => void;
  onUpdateDownloaded: (callback: (event?: UpdateEvent, info?: UpdateInfo) => void) => void;
  onUpdateError: (callback: (event: UpdateEvent, error: UpdateError) => void) => void;
  onDownloadProgress: (callback: (event: any, progress: any) => void) => void;
  onUpdateReadyDialog?: (callback: (event: any, data: { version: string; message: string }) => void) => void;
  onUpdateInstalling?: (callback: (event: any, data: { message?: string }) => void) => void;

  // 初始化窗口相关API
  openInitializationWindow: () => Promise<InitializationWindowResult>;
  selectFile: (options: FileSelectOptions) => Promise<FileSelectResult>;
  loadDefaultScript: () => Promise<string | null>;
  loadUpdateScript: () => Promise<string | null>;
  loadDockerComposeTemplate: () => Promise<DockerComposeTemplateResult | null>;
  getDefaultAppPath: () => Promise<string | null>;
  // 下载并替换内置应用包（.tar.gz -> dist.zip）
  downloadAppPackage: (url?: string) => Promise<{ success: boolean; path?: string; error?: string }>;
  executeServerInitialization: (config: InitializationConfig) => Promise<InitializationResult>;
  executeDockerComposeInitialization: (config: DockerComposeExecutionConfig) => Promise<InitializationResult>;
  stopServerInitialization: () => Promise<{ success: boolean; message?: string; error?: string }>;
  checkFileExists: (filePath: string) => Promise<boolean>;
  onInitializationLog: (callback: (data: LogData) => void) => void;
  removeInitializationLogListener: () => void;
  saveScriptFile: (options: SaveScriptOptions) => Promise<SaveScriptResult>;

  // 终端连接相关API
  connectTerminal: (config: TerminalConfig) => Promise<TerminalResult>;
  sendTerminalData: (data: string) => Promise<TerminalResult>;
  resizeTerminal: (size: TerminalSize) => Promise<TerminalResult>;
  disconnectTerminal: () => Promise<TerminalResult>;
  onTerminalData: (callback: (data: string) => void) => void;
  onTerminalDisconnected: (callback: () => void) => void;
  removeTerminalListeners: () => void;
  // 详情窗口相关API
  openDetailWindow: (options: DetailWindowOptions) => Promise<DetailWindowResult>;
  sendDetailWindowMessage: (data: DetailWindowMessage) => void;
  onDetailWindowMessage: (callback: (message: any) => void) => void;
  removeDetailWindowMessageListener: () => void;

  // 窗口管理相关API
  closeAllChildWindows: () => Promise<CloseWindowsResult>;
  toInstall: () => void;

  // Deep Link 监听
  onDeepLink: (callback: (payload: DeepLinkPayload) => void) => void;
  removeDeepLinkListener: () => void;
}
// 详情窗口配置类型
interface DetailWindowOptions {
  windowId: string;
  title: string;
  component: string;
  params: Record<string, any>;
}

// 详情窗口结果类型
interface DetailWindowResult {
  success: boolean;
  message?: string;
  error?: string;
}

// 详情窗口消息类型
interface DetailWindowMessage {
  targetWindowId: string;
  message: any;
}

// 扩展Electron类型声明
declare module 'electron' {
  interface BrowserWindow {
    windowType?: 'main' | 'shell' | 'ai-assistant';
    shellServerId?: string;
  }
}
// 全局变量类型声明
declare global {
  interface Window {
    electronAPI: ElectronAPI;
    __IS_ELECTRON__?: boolean;
    __DEEPLINK_LAST__?: DeepLinkPayload;
  }

  // Vite环境变量
  const __BUILD_TIME__: string;
  const __IS_ELECTRON__: string;
}

export {};
