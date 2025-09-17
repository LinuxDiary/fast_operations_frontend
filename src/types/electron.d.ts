

```

// 日志数据类型
interface LogData {
  cmd: string;
  start_time: string;
  stdout: string;
  stderr: string;
  log_id: string;
  end_time?: string;
  status?: 'running' | 'completed' | 'failed';
  button_name?: string;
  button_id?: string;
}

// 关闭窗口结果类型
interface CloseWindowsResult {
  success: boolean;
  message?: string;
  error?: string;
}

// ElectronAPI接口
interface ElectronAPI {
  // 窗口管理相关API
  closeAllChildWindows: () => Promise<CloseWindowsResult>;
  
  // 日志相关API
  loadLogHistory: (logId: string) => Promise<LogData[]>;
  onLoadLogHistoryRequest: (callback: (data: { logId: string }) => void) => void;
  sendLogHistoryResponse: (data: { requestId: string; logs: LogData[] }) => void;
  removeLogHistoryListeners: () => void;
}
