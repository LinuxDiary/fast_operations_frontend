import { app, BrowserWindow, WebContents } from 'electron';

export function attachGlobalErrorHandlers(): void {
  // 捕获主进程未捕获异常，避免弹窗
  process.on('uncaughtException', (error: Error) => {
    console.error('[Main] Uncaught exception:', error);
  });

  // 捕获未处理的 Promise 拒绝
  process.on('unhandledRejection', (reason: unknown) => {
    console.error('[Main] Unhandled rejection:', reason);
  });

  // 监控渲染进程退出（崩溃或被杀死）
  app.on('render-process-gone', (_event, _webContents, details) => {
    console.warn('[Main] Renderer process gone:', details);
  });

  // 监控子进程退出
  app.on('child-process-gone', (_event, details) => {
    console.warn('[Main] Child process gone:', details);
  });
}

export function attachWebContentsErrorHandlers(win: BrowserWindow, context: string): void {
  const wc: WebContents = win.webContents;

  // 捕获页面加载失败（包括 net::ERR_CONNECTION_CLOSED）
  wc.on(
    'did-fail-load',
    (_event, errorCode: number, errorDescription: string, validatedURL: string, isMainFrame: boolean) => {
      console.warn(
        `[${context}] did-fail-load: code=${errorCode}, desc=${errorDescription}, url=${validatedURL}, mainFrame=${isMainFrame}`
      );
    }
  );

  // 渲染进程异常退出
  wc.on('render-process-gone', (_event, details) => {
    console.warn(`[${context}] render-process-gone: ${details.reason}`);
  });

  // 页面无响应
  wc.on('unresponsive', () => {
    console.warn(`[${context}] webContents unresponsive`);
  });
}