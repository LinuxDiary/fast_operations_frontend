// 终端尺寸接口
export interface TerminalSize {
  rows: number;
  cols: number;
  height: number;
  width: number;
}

// 扩展HTMLElement以支持ResizeObserver
export interface HTMLElementWithResizeObserver extends HTMLElement {
  _resizeObserver?: ResizeObserver;
}

// 服务器数据接口
export interface ServerData {
  id: string;
  name?: string;
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  [key: string]: unknown;
}

// SSH就绪数据接口
export interface SSHReadyData {
  message?: string;
  [key: string]: unknown;
}

// SSH错误数据接口
export interface SSHErrorData {
  msg: string;
  [key: string]: unknown;
}

// 文件上传数据接口
export interface FileUploadData {
  fileName: string;
  fileSize: number;
  filePath: string;
  [key: string]: unknown;
}
