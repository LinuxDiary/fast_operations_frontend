
// 日志数据类型
interface LogData {
  cmd: string;
  start_time: string;
  stdout: string;
  stderr: string;
  log_id: string;
  end_time?: string;
  status?: 'running' | 'completed' | 'failed' | 'timeout';
  button_name?: string;
  button_id?: string;
  // 以下为IndexedDB使用的时间戳（渲染进程可选）
  created_at?: number;
  updated_at?: number;
}

// 下载数据类型
interface DownloadData {
  id: string;
  filename: string;
  size: number;
  downloadedSize: number;
  status: 'downloading' | 'completed' | 'failed' | 'paused';
  url: string;
  savePath: string;
  createdAt: number;
  completedAt?: number;
}

interface DownloadChunkData {
  downloadId: string;
  chunkIndex: number;
  chunkData: number[];
}

interface CompleteDownloadData {
  downloadId: string;
  filename: string;
  totalSize: number;
}

interface CompleteDownloadResult {
  success: boolean;
  filePath?: string;
  error?: string;
}

interface OpenFolderData {
  filePath: string;
}

// 关闭窗口结果类型
interface CloseWindowsResult {
  success: boolean;
  message?: string;
  error?: string;
}

// 扩展的Item类型，包含可能的额外参数
interface ExtendedRecentItem {
  id: string;
  title: string;
  description: string;
  path: string;
  type: string;
  lastVisited: number;
  component?: string;
  source?: 'recent' | 'window';
  isProject?: boolean;
  params?: Record<string, unknown>;
}

interface ExtendedShortcutItem {
  id: string;
  title: string;
  description: string;
  path: string;
  type: string;
  component?: string;
  isProject?: boolean;
  params?: Record<string, unknown>;
}

// 打开详情窗口参数类型
interface OpenDetailWindowParams {
  windowId: string;
  component: string;
  title: string;
  params: Record<string, unknown>;
}

// 打开详情窗口结果类型
interface OpenDetailWindowResult {
  success: boolean;
  message?: string;
  error?: string;
}

// 窗口调用记录类型
interface WindowCallRecord {
  id: string;
  windowId: string;
  component: string;
  title: string;
  params: Record<string, unknown>;
  timestamp: number;
  callTime: string;
}

// ElectronAPI接口
interface ElectronAPI {
  // 窗口管理相关API
  closeAllChildWindows: () => Promise<CloseWindowsResult>;
  openDetailWindow: (params: OpenDetailWindowParams) => Promise<OpenDetailWindowResult>;

  // 日志相关API
    loadLogHistory: (logId: string) => Promise<LogData[]>;
    onLoadLogHistoryRequest: (callback: (data: { logId: string }) => void) => void;
    sendLogHistoryResponse: (data: { requestId: string; logs: LogData[] }) => void;
    removeLogHistoryListeners: () => void;

    // 下载相关API
    writeDownloadChunk: (data: DownloadChunkData) => Promise<void>;
    completeDownload: (data: CompleteDownloadData) => Promise<CompleteDownloadResult>;
    openFileFolder: (data: OpenFolderData) => Promise<void>;
    loadDownloadHistory: (downloadId: string) => Promise<DownloadData[]>;
    onLoadDownloadHistoryRequest: (callback: (data: { downloadId: string }) => void) => void;
    sendDownloadHistoryResponse: (data: { requestId: string; downloads: DownloadData[] }) => void;
    removeDownloadHistoryListeners: () => void;

    // 登录过期相关API
    notifyLoginExpired: () => void;
    onNavigateToLogin: (callback: () => void) => void;
    removeNavigateToLoginListener: () => void;

    // 应用更新相关API
    checkForUpdates: () => Promise<{ success: boolean; updateInfo?: unknown }>;
    restartApp: () => Promise<void>;
    getVersion: () => Promise<string>;
    checkUpdateStatus: () => Promise<unknown>;
    toInstall: () => Promise<void>;
    onUpdateAvailable: (callback: (event: unknown, info: unknown) => void) => void;
    onUpdateNotAvailable: (callback: (event: unknown, info: unknown) => void) => void;
    onUpdateDownloaded: (callback: (event: unknown, info: unknown) => void) => void;
    onUpdateError: (callback: (event: unknown, error: unknown) => void) => void;
    onDownloadProgress: (callback: (event: unknown, progress: unknown) => void) => void;
    onUpdateReadyDialog?: (callback: (event: unknown, data: { version: string; message: string }) => void) => void;

    // 打开外部链接
    openExternal: (url: string) => Promise<void>;
}

declare global {
  interface Window {
    // 通过preload暴露的API
    electronAPI: ElectronAPI;
  }
}
