// 终端尺寸数据类型
export interface TerminalSize {
  rows: number;
  cols: number;
  height: number;
  width: number;
}

// 扩展HTMLElement类型以支持ResizeObserver
export interface HTMLElementWithResizeObserver extends HTMLElement {
  _resizeObserver?: ResizeObserver;
}

// 服务器数据类型
export interface ServerData {
  id: string;
  instance_id?: string;
  name?: string;
  host?: string;
  port?: string | number;
  ssh_user?: string;
  [key: string]: unknown;
}

// SSH事件数据类型
export interface SSHReadyData {
  message?: string;
}

export interface SSHErrorData {
  msg: string;
}

// 文件上传数据类型
export interface FileUploadData {
  file: File;
  path: string;
  [key: string]: unknown;
}
