// 扩展Electron类型声明
declare module 'electron' {
  interface BrowserWindow {
    windowType?: 'main' | 'shell';
    shellServerId?: string;
  }
}
