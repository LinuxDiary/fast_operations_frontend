/**
 * 自动更新管理器
 * 使用 electron-updater 实现专业的自动更新功能
 */

import { app, BrowserWindow, ipcMain } from 'electron';
import { autoUpdater } from 'electron-updater';
import { is } from '@electron-toolkit/utils'
import { resolveReachableUrl } from './utils/network'
import { readUpdatePreferences, setAutoUpdateEnabled, type UpdatePreferences } from './updatePreferences'

class AutoUpdaterManager {
  private mainWindow: BrowserWindow | null = null;
  private updateCheckTimer: NodeJS.Timeout | null = null;
  private readonly CHECK_INTERVAL = 4 * 60 * 60 * 1000; // 4小时 = 4 * 60 * 60 * 1000 毫秒
  private hasShownUpdateDialog = false;
  // 注意：generic provider 的 url 必须是“目录”，而不是某个文件地址，也不要用 query 拼 token（否则 /latest.yml 拼接会丢 query）
  private readonly INTERNAL_FEED_BASE_URL = 'http://192.168.3.37/api/v4/projects/37/packages/generic/fast_operation/latest/';
  private readonly PUBLIC_FEED_BASE_URL = 'https://team.superbullb.com/api/v4/projects/37/packages/generic/fast_operation/latest/';
  // GitLab API Token：建议后续改为从环境变量/配置读取
  private readonly INTERNAL_PRIVATE_TOKEN = 'glpat-N6Jcw3t9er86BsxfQwBN';
  private readonly PUBLIC_PRIVATE_TOKEN = 'glpat-UAzVnsm7bnwrLGhPV-mj';
  private currentFeedBaseUrl: string | null = null;
  private prefs: UpdatePreferences = { autoUpdateEnabled: false };

  constructor() {
    // 注意：务必在 main/index.ts 统一 userData 路径之后再读取
    //（避免读取到默认 userData 路径下的配置）
    this.prefs = readUpdatePreferences();

    // 配置 autoUpdater
    this.setupAutoUpdater();

    // 绑定IPC处理程序
    this.setupIPC();

    // 启动定时检测
    this.startPeriodicUpdateCheck();
  }

  /**
   * 设置主窗口引用
   */
  setMainWindow(window: BrowserWindow): void {
    this.mainWindow = window;
  }

  /**
   * 启动定时检测更新
   */
  private startPeriodicUpdateCheck(): void {
    if(is.dev) return;
    // 立即执行一次检测
    this.silentCheckForUpdates();

    // 设置定时器，每4小时检测一次
    this.updateCheckTimer = setInterval(() => {
      this.silentCheckForUpdates();
    }, this.CHECK_INTERVAL);

    console.log('已启动定时更新检测，间隔：4小时');
  }

  /**
   * 静默检测更新（不显示检测中的提示）
   */
  private async silentCheckForUpdates(): Promise<void> {
    try {
      console.log('开始静默检测更新...');
      await this.resolveAndSetFeedUrl();
      await autoUpdater.checkForUpdates();
    } catch (error) {
      console.error('静默检测更新失败:', error);
    }
  }

  /**
   * 配置 autoUpdater
   */
  setupAutoUpdater(): void {
    void this.resolveAndSetFeedUrl();
    // https://team.superbullb.com/api/v4/projects/36/packages/generic/fast_operation_backend/latest/fast_operation_backend-latest.tar.gz?private_token=glpat-abyUA59nVRURTNxi_xcX
    //`https://team.superbullb.com/api/v4/projects/37/packages/generic/fast_operation/latest?private_token=glpat-dXwsKG4BpNHGgDWEg4Bb
    // 配置 autoUpdater 选项
    // 默认：不自动下载/不自动安装，只有用户主动点击或开启“自动更新”才会下载并在退出时安装
    autoUpdater.autoDownload = !!this.prefs.autoUpdateEnabled;
    autoUpdater.autoInstallOnAppQuit = !!this.prefs.autoUpdateEnabled; // 仅开启自动更新时，退出自动安装
    // 默认：仅“静默安装”，不自动拉起（满足：用户正常关闭应用后更新完成不做任何操作）
    // 只有用户点了“立即更新”才 forceRunAfter
    autoUpdater.autoRunAppAfterInstall = false;
    // autoUpdater.allowPrerelease=true //
    // 开发环境配置
    if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
      autoUpdater.forceDevUpdateConfig = true;
    }

    // 监听更新事件
    this.setupAutoUpdaterEvents();
  }

  private async resolveAndSetFeedUrl(): Promise<void> {
    try {
      const feedBaseUrl = await resolveReachableUrl(this.INTERNAL_FEED_BASE_URL, this.PUBLIC_FEED_BASE_URL, 3000);
      if (feedBaseUrl !== this.currentFeedBaseUrl) {
        const useInternal = feedBaseUrl === this.INTERNAL_FEED_BASE_URL;
        autoUpdater.requestHeaders = useInternal
          ? { 'PRIVATE-TOKEN': this.INTERNAL_PRIVATE_TOKEN }
          : { 'PRIVATE-TOKEN': this.PUBLIC_PRIVATE_TOKEN };
        autoUpdater.setFeedURL({ provider: 'generic', url: feedBaseUrl });
        this.currentFeedBaseUrl = feedBaseUrl;
        console.log('已切换更新源:', feedBaseUrl, useInternal ? '(内网)' : '(公网)');
      }
    } catch {
      autoUpdater.requestHeaders = { 'PRIVATE-TOKEN': this.PUBLIC_PRIVATE_TOKEN };
      autoUpdater.setFeedURL({ provider: 'generic', url: this.PUBLIC_FEED_BASE_URL });
      this.currentFeedBaseUrl = this.PUBLIC_FEED_BASE_URL;
    }
  }

  /**
   * 设置 autoUpdater 事件监听
   */
  setupAutoUpdaterEvents(): void {
    // 检查更新开始
    autoUpdater.on('checking-for-update', () => {
      console.log('正在检查更新...');
      this.sendToRenderer('update-checking');
    });

    // 检查更新可用
    autoUpdater.on('update-available', info => {
      console.log('发现新版本:', info.version);
      this.sendToRenderer('update-available', {
        version: info.version,
        releaseDate: info.releaseDate,
        releaseName: info.releaseName,
        releaseNotes: info.releaseNotes,
      });
    });

    // 没有可用更新
    autoUpdater.on('update-not-available', info => {
      console.log('当前已是最新版本');
      this.sendToRenderer('update-not-available', {
        version: info.version,
      });
    });

    // 更新下载进度
    autoUpdater.on('download-progress', progressObj => {
      console.log(`下载进度: ${progressObj.percent}%`);
      this.sendToRenderer('download-progress', {
        percent: Math.round(progressObj.percent),
        bytesPerSecond: progressObj.bytesPerSecond,
        total: progressObj.total,
        transferred: progressObj.transferred,
      });
    });

    // 更新下载完成
    autoUpdater.on('update-downloaded', info => {
      console.log('更新下载完成:', info.version);

      this.sendToRenderer('update-downloaded', {
        version: info.version,
        releaseDate: info.releaseDate,
      });

      // 是否在退出时自动安装：仅由“自动更新”开关决定
      autoUpdater.autoInstallOnAppQuit = !!this.prefs.autoUpdateEnabled;
      console.log('退出时自动安装更新:', autoUpdater.autoInstallOnAppQuit ? '开启' : '关闭');

      // 显示更新准备就绪的弹窗提示
      this.showUpdateReadyDialog(info.version);
    });

    // 更新错误
    autoUpdater.on('error', error => {
      console.error('更新错误:', error);
      this.sendToRenderer('update-error', {
        message: error.message,
        stack: error.stack,
      });
    });
  }

  /**
   * 发送消息到渲染进程
   */
  private sendToRenderer(channel: string, data?: any): void {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send(channel, data);
    }
  }

  /**
   * 显示更新准备就绪的弹窗
   */
  private showUpdateReadyDialog(version: string): void {
    // 防止重复弹窗
    if (this.hasShownUpdateDialog) {
      console.log('更新弹窗已显示过，跳过重复显示');
      return;
    }

    this.hasShownUpdateDialog = true;

    console.log('更新下载完成，将在10秒后显示更新弹窗');

    // 延迟10秒发送消息，确保页面完全加载
    setTimeout(() => {
      console.log('发送更新弹窗消息');

      // 直接发送消息到渲染进程显示弹窗，不使用重试机制
      this.sendToRenderer('show-update-ready-dialog', {
        version: version,
        message: this.prefs.autoUpdateEnabled
          ? `最新版本 ${version} 已下载完成，关闭应用后将自动安装更新。是否立即更新？`
          : `最新版本 ${version} 已下载完成。是否立即更新？（不更新的话，下次可在设置中点击“立即更新”安装）`
      });
    }, 10000); // 延迟10秒
  }

  /**
   * 设置IPC处理程序
   */
  setupIPC(): void {
    // 检查更新
    ipcMain.handle('check-for-updates', async () => {
      try {
        await this.resolveAndSetFeedUrl();
        const result = await autoUpdater.checkForUpdates();
        return { success: true, updateInfo: result?.updateInfo };
      } catch (error) {
        console.error('检查更新失败:', error);
        return { success: false, error: (error as Error).message };
      }
    });

    // 获取/设置“自动更新”开关（持久化到 userData）
    ipcMain.handle('get-auto-update-enabled', async () => {
      try {
        this.prefs = readUpdatePreferences();
        return { success: true, enabled: !!this.prefs.autoUpdateEnabled };
      } catch (error) {
        return { success: false, enabled: false, error: (error as Error).message };
      }
    });

    ipcMain.handle('set-auto-update-enabled', async (_event, enabled: boolean) => {
      try {
        this.prefs = setAutoUpdateEnabled(!!enabled);
        // 动态同步到 autoUpdater（影响后续 checkForUpdates 的自动下载、以及退出时是否自动安装）
        autoUpdater.autoDownload = !!this.prefs.autoUpdateEnabled;
        autoUpdater.autoInstallOnAppQuit = !!this.prefs.autoUpdateEnabled;
        return { success: true, enabled: !!this.prefs.autoUpdateEnabled };
      } catch (error) {
        return { success: false, enabled: !!this.prefs.autoUpdateEnabled, error: (error as Error).message };
      }
    });
    ipcMain.handle('to-install-update', async (_event, opts?: { forceRunAfterInstall?: boolean }) => {
      try {
        // 发事件给渲染进程显示“安装中”右下角小框（VSCode风格）
        this.sendToRenderer('update-installing', {
          message: '正在安装更新...',
        });

        // 给渲染进程一点时间渲染提示（否则立刻退出用户看不到）
        await new Promise<void>(resolve => setTimeout(resolve, 600));

        // Windows: 使用 /S 静默安装
        const isSilent = process.platform === 'win32';
        const forceRunAfter = !!opts?.forceRunAfterInstall;
        autoUpdater.quitAndInstall(isSilent, forceRunAfter);
      } catch (error) {
        console.error('安装更新失败:', error);
      }
    });
    // 开始下载更新
    ipcMain.handle('download-update', async () => {
      try {
        await autoUpdater.downloadUpdate();
        return { success: true };
      } catch (error) {
        console.error('下载更新失败:', error);
        return { success: false, error: (error as Error).message };
      }
    });

    // 安装更新并重启
    ipcMain.handle('install-update', async () => {
      try {
        const isSilent = process.platform === 'win32';
        autoUpdater.quitAndInstall(isSilent, true);
        return { success: true };
      } catch (error) {
        console.error('安装更新失败:', error);
        return { success: false, error: (error as Error).message };
      }
    });

    // 检查更新状态
    ipcMain.handle('check-update-status', async () => {
      try {
        await this.resolveAndSetFeedUrl();
        const result = await autoUpdater.checkForUpdates();
        if (result) {
          console.log('检查更新结果:', result.updateInfo);
          return { success: true, ...result.updateInfo };
        }
        return { success: false, error: '无法获取更新信息' };
      } catch (error) {
        console.error('检查更新失败:', error);
        return { success: false, error: (error as Error).message };
      }
    });
  }

  /**
   * 检查更新
   */
  async checkForUpdates(): Promise<{ success: boolean; error?: string }> {
    console.log('开始检查更新...');

    try {
      await this.resolveAndSetFeedUrl();
      await autoUpdater.checkForUpdates();
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * 清理资源
   */
  cleanup(): void {
    // 清理定时器
    if (this.updateCheckTimer) {
      clearInterval(this.updateCheckTimer);
      this.updateCheckTimer = null;
    }

    // 清理事件监听器
    autoUpdater.removeAllListeners();
  }
}

export default AutoUpdaterManager;
