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
    windowType?: 'main' | 'shell';
    shellServerId?: string;
  }
}

// ElectronAPI接口
interface ElectronAPI {
  // 详情窗口相关API
  openDetailWindow: (options: DetailWindowOptions) => Promise<DetailWindowResult>;
  sendDetailWindowMessage: (data: DetailWindowMessage) => void;
  onDetailWindowMessage: (callback: (message: any) => void) => void;
  removeDetailWindowMessageListener: () => void;
}
