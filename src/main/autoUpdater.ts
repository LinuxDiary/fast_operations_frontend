/**
 * 自动更新管理器
 * 使用 electron-updater 实现专业的自动更新功能
 */

import { app, BrowserWindow, ipcMain } from 'electron';
import { autoUpdater } from 'electron-updater';
import path from 'path';
import fs from 'fs';
import { ChildProcess, spawn } from 'child_process';
import AdmZip from 'adm-zip';

class AutoUpdaterManager {
  private updateWindow: BrowserWindow | null = null;
  private userDataPath: string = app.getPath('userData');
  private updateServerPath: string = path.join(this.userDataPath, 'update-server');
  private updateInfoPath: string = path.join(this.userDataPath, 'update-info.json');
  private serverProcess: ChildProcess | null = null;
  private serverPort: number = 8765;

  constructor() {
    this.userDataPath = app.getPath('userData');
    this.updateServerPath = path.join(this.userDataPath, 'update-server');
    this.updateInfoPath = path.join(this.userDataPath, 'update-info.json');
    this.serverProcess = null;
    this.serverPort = 8765;

    // 配置 autoUpdater
    this.setupAutoUpdater();

    // 绑定IPC处理程序
    this.setupIPC();
  }

  /**
   * 配置 autoUpdater
   */
  setupAutoUpdater(): void {
    // 配置更新服务器URL（本地服务器）- 直接指向dev-app-update.yml
    autoUpdater.setFeedURL({
      provider: 'generic',
      url: `http://localhost:${this.serverPort}/updates`,
    });

    // 配置 autoUpdater 选项
    autoUpdater.autoDownload = true; // 自动下载更新
    autoUpdater.autoInstallOnAppQuit = true; // 应用退出时自动安装

    // 开发环境配置 - 禁用forceDevUpdateConfig以使用HTTP请求
    if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
      autoUpdater.forceDevUpdateConfig = true; // 使用HTTP请求而不是本地文件
    }

    // 监听更新事件
    this.setupAutoUpdaterEvents();
  }

  /**
   * 设置 autoUpdater 事件监听
   */
  setupAutoUpdaterEvents(): void {
    // 检查更新开始
    autoUpdater.on('checking-for-update', () => {
      console.log('正在检查更新...');
    });

    // 检查更新可用
    autoUpdater.on('update-available', info => {
      console.log('发现新版本:', info.version);
    });

    // 没有可用更新
    autoUpdater.on('update-not-available', () => {
      console.log('当前已是最新版本');
    });

    // 更新下载进度
    autoUpdater.on('download-progress', progressObj => {
      console.log(`下载进度: ${progressObj.percent}%`);
    });

    // 更新下载完成
    autoUpdater.on('update-downloaded', info => {
      console.log('更新下载完成:', info.version);

      // 保存下载状态
      this.saveDownloadStatus({
        version: info.version,
        downloadedAt: new Date().toISOString(),
        ready: true,
      });

      // 设置应用退出时自动安装
      autoUpdater.autoInstallOnAppQuit = true;
      console.log('已设置应用退出时自动安装更新');
    });

    // 更新错误
    autoUpdater.on('error', error => {
      console.error('更新错误:', error);
    });
  }

  /**
   * 设置IPC处理程序
   */
  setupIPC(): void {
    // 检查更新
    ipcMain.handle('check-for-updates', async () => {
      try {
        await this.checkForUpdates();
        return { success: true };
      } catch (error) {
        console.error('检查更新失败:', error);
        return { success: false, error: error.message };
      }
    });

    // 移除了远程下载更新功能，只支持本地更新

    // 安装更新并重启
    ipcMain.handle('install-update', async () => {
      try {
        autoUpdater.quitAndInstall();
        return { success: true };
      } catch (error) {
        console.error('安装更新失败:', error);
        return { success: false, error: (error as Error).message };
      }
    });

    // 处理更新包
    ipcMain.handle('process-update-package', async (event, zipFilePath, version) => {
      try {
        const result = await this.processUpdatePackage(zipFilePath, version);
        return { success: true, ...result };
      } catch (error) {
        console.error('处理更新包失败:', error);
        return { success: false, error: (error as Error).message };
      }
    });

    // 下载并设置更新包（保持兼容性）
    ipcMain.handle('download-and-setup-update', async (event, updateInfo) => {
      try {
        const { downloadUrl, latestVersion } = updateInfo;
        const result = await this.processUpdatePackage(downloadUrl, latestVersion);
        return { success: true, ...result };
      } catch (error) {
        console.error('下载并设置更新包失败:', error);
        return { success: false, error: (error as Error).message };
      }
    });

    // 立即重启并安装更新
    ipcMain.handle('quit-and-install', async () => {
      try {
        const downloadStatus = this.getDownloadStatus();
        if (downloadStatus && downloadStatus.ready) {
          console.log('执行立即重启安装更新');
          autoUpdater.quitAndInstall();
          return { success: true };
        } else {
          return { success: false, error: '没有可用的更新' };
        }
      } catch (error) {
        console.error('立即重启安装失败:', error);
        return { success: false, error: (error as Error).message };
      }
    });

    // 检查下载状态
    ipcMain.handle('check-download-status', async () => {
      try {
        const status = this.getDownloadStatus();
        return { success: true, status };
      } catch (error) {
        console.error('检查下载状态失败:', error);
        return { success: false, error: (error as Error).message };
      }
    });
  }

  /**
   * 检查更新
   */
  async checkForUpdates(): Promise<{ success: boolean; error?: string }> {
    console.log('开始检查更新...');

    // 检查更新信息文件是否存在
    if (!fs.existsSync(this.updateInfoPath)) {
      console.log('没有找到更新信息文件，请先下载更新');
      return { success: false, error: '没有可用的更新文件，请先下载更新' };
    }

    // 确保本地更新服务器运行
    await this.ensureUpdateServer();

    // 检查更新
    try {
      await autoUpdater.checkForUpdates();
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * 应用启动前检查更新
   */
  async checkForUpdatesOnStartup(): Promise<boolean> {
    console.log('应用启动前检查更新...');

    try {
      // 检查是否有已下载的更新
      const downloadStatus = this.getDownloadStatus();
      if (downloadStatus && downloadStatus.ready) {
        console.log('发现已下载的更新:', downloadStatus);
        console.log('执行启动前自动安装更新');

        // 设置autoInstallOnAppQuit
        autoUpdater.autoInstallOnAppQuit = true;

        // 立即执行安装
        autoUpdater.quitAndInstall();
        return true; // 表示正在更新，不继续启动应用
      }

      // 检查是否有本地更新信息需要处理
      if (fs.existsSync(this.updateInfoPath)) {
        const updateInfo = JSON.parse(fs.readFileSync(this.updateInfoPath, 'utf8'));
        console.log('发现本地更新信息:', updateInfo);

        // 启动更新服务器
        await this.ensureUpdateServer();

        // 检查更新
        await autoUpdater.checkForUpdates();
        return false; // 继续启动应用
      } else {
        console.log('没有本地更新信息，跳过更新检查');
        return false;
      }
    } catch (error) {
      console.error('启动前检查更新失败:', error);
      return false; // 继续启动应用
    }
  }

  /**
   * 应用退出前检查更新
   */
  async checkForUpdatesOnExit(): Promise<any> {
    console.log('应用退出前检查更新...');

    try {
      // 检查是否有已下载的更新
      const downloadStatus = this.getDownloadStatus();
      if (downloadStatus && downloadStatus.ready) {
        console.log('发现已下载的更新，应用退出时将自动安装');
        // autoInstallOnAppQuit已在update-downloaded事件中设置
        return Promise.resolve();
      }

      // 检查是否有本地更新信息
      if (fs.existsSync(this.updateInfoPath)) {
        const updateInfo = JSON.parse(fs.readFileSync(this.updateInfoPath, 'utf8'));
        console.log('发现本地更新信息:', updateInfo);

        // 启动更新服务器
        await this.ensureUpdateServer();

        // 检查更新
        return autoUpdater.checkForUpdates();
      } else {
        console.log('没有本地更新信息，跳过更新检查');
        return Promise.resolve();
      }
    } catch (error) {
      console.error('退出前检查更新失败:', error);
      return Promise.resolve(); // 不阻止应用退出
    }
  }

  /**
   * 处理更新包 - 清晰的步骤流程
   * @param {string} zipFilePath ZIP文件路径
   * @param {string} version 版本号
   */
  async processUpdatePackage(zipFilePath: string, version: string): Promise<any> {
    console.log('=== 开始处理更新包 ===');
    console.log('ZIP文件路径:', zipFilePath);
    console.log('版本号:', version);

    try {
      // 步骤1: 解压ZIP文件到固定目录
      console.log('步骤1: 解压ZIP文件');
      const extractPath = await this.extractUpdatePackage(zipFilePath, version);
      console.log('解压完成，路径:', extractPath);

      // 步骤2: 将latest.yml改名为dev-app-update.yml
      console.log('步骤2: 创建开发环境配置文件');
      await this.createDevUpdateConfig(extractPath);

      // 步骤3: 启动本地服务器指向解压目录
      console.log('步骤3: 启动本地更新服务器');
      await this.startUpdateServer();

      // 步骤4: 配置autoUpdater
      console.log('步骤4: 配置autoUpdater');
      this.setupAutoUpdater();

      // 步骤5: 开始autoUpdater下载流程
      console.log('步骤5: 启动autoUpdater下载');
      await autoUpdater.checkForUpdates();

      console.log('=== 更新包处理流程启动完成 ===');
      return {
        success: true,
        extractPath: extractPath,
        version: version,
      };
    } catch (error) {
      console.error('处理更新包失败:', error);
      throw error;
    }
  }

  /**
   * 创建开发环境配置文件 - 放在update-server目录中
   */
  async createDevUpdateConfig(extractPath: string): Promise<void> {
    const latestYmlPath = path.join(extractPath, 'latest.yml');
    const devUpdateYmlPath = path.join(extractPath, 'dev-app-update.yml');

    if (fs.existsSync(latestYmlPath)) {
      try {
        const ymlContent = fs.readFileSync(latestYmlPath, 'utf8');
        fs.writeFileSync(devUpdateYmlPath, ymlContent);
        console.log('已在update-server目录创建dev-app-update.yml文件:', devUpdateYmlPath);
      } catch (error) {
        console.warn('创建dev-app-update.yml失败:', (error as Error).message);
      }
    } else {
      console.warn('未找到latest.yml文件，跳过dev-app-update.yml创建');
    }
  }

  /**
   * 本地更新文件处理（移除了远程下载功能）
   * 现在只处理本地文件
   */

  /**
   * 解压更新包
   * @param {string} zipFilePath 压缩包路径
   * @param {string} version 版本号
   * @returns {string} 解压路径
   */
  /**
   * 解压更新包 - 直接解压到update-server目录
   * 包含: latest.yml + exe文件
   */
  async extractUpdatePackage(zipFilePath: string, version: string): Promise<string> {
    console.log('开始解压更新包到update-server目录:', zipFilePath);

    const extractPath = this.updateServerPath;

    // 清理现有的update-server目录
    if (fs.existsSync(this.updateServerPath)) {
      console.log('清理现有的update-server目录:', this.updateServerPath);
      try {
        fs.rmSync(this.updateServerPath, { recursive: true, force: true });
      } catch (cleanError) {
        console.warn('清理目录失败，尝试继续:', (cleanError as Error).message);
      }
    }

    // 确保目录存在
    if (!fs.existsSync(extractPath)) {
      fs.mkdirSync(extractPath, { recursive: true });
    }

    try {
      // 基本文件验证
      const zipStats = fs.statSync(zipFilePath);
      console.log(`ZIP文件大小: ${zipStats.size} bytes`);

      if (zipStats.size < 100) {
        // 最小合理大小
        throw new Error(`ZIP文件太小 (${zipStats.size} bytes)`);
      }

      // 解压ZIP文件
      const zip = new AdmZip(zipFilePath);
      const entries = zip.getEntries();

      console.log(`ZIP文件包含 ${entries.length} 个文件`);

      // 验证标准格式：应包含latest.yml和exe文件
      let hasYmlFile = false;
      let hasExeFile = false;

      entries.forEach(entry => {
        const fileName = entry.entryName;
        console.log(`文件: ${fileName}`);

        if (fileName.endsWith('.yml') || fileName.endsWith('.yaml')) {
          hasYmlFile = true;
        }
        if (fileName.endsWith('.exe')) {
          hasExeFile = true;
        }
      });

      if (!hasYmlFile) {
        console.warn('警告: 未找到latest.yml文件');
      }
      if (!hasExeFile) {
        console.warn('警告: 未找到exe安装文件');
      }

      // 执行解压
      console.log('开始解压到update-server目录:', extractPath);
      zip.extractAllTo(extractPath, true);

      // 验证解压结果
      const extractedFiles = fs.readdirSync(extractPath);
      console.log('解压完成，文件列表:', extractedFiles);

      if (extractedFiles.length === 0) {
        throw new Error('解压后目录为空');
      }

      // 删除原始ZIP文件
      fs.unlinkSync(zipFilePath);
      console.log('已删除原始ZIP文件');

      return extractPath;
    } catch (error) {
      console.error('解压更新包失败:', error);
      throw error;
    }
  }

  /**
   * 在解压路径中查找安装程序文件
   * @param {string} extractPath 解压路径
   * @param {string} version 版本号
   * @returns {string} 安装程序文件路径
   */
  findInstallerInExtractPath(extractPath: string, version: string): string {
    try {
      const files = fs.readdirSync(extractPath);
      console.log('解压目录中的所有文件:', files);

      // 首先查找包含Setup的exe文件
      let installerFile = files.find(file => {
        return file.endsWith('.exe') && (file.includes('Setup') || file.includes('setup') || file.includes('SETUP'));
      });

      // 如果没找到Setup文件，查找任何exe文件
      if (!installerFile) {
        installerFile = files.find(file => file.endsWith('.exe'));
        if (installerFile) {
          console.log('未找到Setup文件，使用找到的exe文件:', installerFile);
        }
      }

      // 如果找到了exe文件
      if (installerFile) {
        const installerPath = path.join(extractPath, installerFile);
        console.log('找到安装程序文件:', installerPath);

        // 验证文件是否真的存在
        if (fs.existsSync(installerPath)) {
          return installerPath;
        } else {
          console.error('安装程序文件路径存在但文件不存在:', installerPath);
        }
      }

      // 如果没有找到任何exe文件，列出所有文件并抛出错误
      console.error('未找到任何安装程序文件');
      console.error('解压目录:', extractPath);
      console.error('目录中的文件:', files);

      throw new Error(`未找到安装程序文件。解压目录: ${extractPath}，文件列表: ${files.join(', ')}`);
    } catch (error) {
      console.error('查找安装程序文件失败:', error);
      // 返回默认路径
      return path.join(extractPath, `快速运维-Setup-${version}.exe`);
    }
  }

  /**
   * 确保更新服务器运行
   */
  async ensureUpdateServer(): Promise<void> {
    if (!this.serverProcess || this.serverProcess.killed) {
      await this.startUpdateServer();
    }
  }

  /**
   * 启动本地更新服务器
   */
  async startUpdateServer(): Promise<void> {
    return new Promise((resolve, reject) => {
      // 如果已有服务器进程在运行，先关闭它
      if (this.serverProcess && !this.serverProcess.killed) {
        console.log('关闭现有的更新服务器进程');
        this.serverProcess.kill('SIGTERM');
        this.serverProcess = null;
      }

      // 创建简单的HTTP服务器脚本
      const serverScript = this.createServerScript();
      const serverScriptPath = path.join(this.userDataPath, 'update-server.js');

      fs.writeFileSync(serverScriptPath, serverScript);

      // 启动服务器
      this.serverProcess = spawn('node', [serverScriptPath], {
        stdio: 'pipe',
        cwd: this.userDataPath,
      });

      this.serverProcess?.stdout?.on('data', data => {
        console.log('更新服务器:', data.toString());
      });

      this.serverProcess?.stderr?.on('data', data => {
        console.error('更新服务器错误:', data.toString());
      });

      this.serverProcess?.on('error', error => {
        console.error('启动更新服务器失败:', (error as Error).message);
        reject(error);
      });

      // 等待服务器启动
      setTimeout(() => {
        console.log('更新服务器已启动');
        resolve();
      }, 2000);
    });
  }

  /**
   * 创建更新服务器脚本
   */
  createServerScript(): string {
    return `
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = ${this.serverPort};
const UPDATE_SERVER_PATH = '${this.updateServerPath.replace(/\\/g, '\\\\')}';

const server = http.createServer((req, res) => {
  console.log('请求:', req.method, req.url);

  // 设置CORS头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // 解析URL，忽略查询参数
  const urlPath = req.url.split('?')[0];

  if (urlPath.startsWith('/updates')) {
    // 统一处理/updates下的所有文件访问请求
    let fileName = '';


      // 直接访问指定文件
      fileName = urlPath.replace('/updates/', '');


    const fullPath = path.join(UPDATE_SERVER_PATH, fileName);
    console.log('请求文件:', fullPath);

    if (fs.existsSync(fullPath)) {
      const stat = fs.statSync(fullPath);
      const fileStream = fs.createReadStream(fullPath);

      // 根据文件类型设置Content-Type
      let contentType = 'application/octet-stream';
      if (fileName.endsWith('.yml') || fileName.endsWith('.yaml')) {
        contentType = 'text/yaml';
      }

      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': stat.size
      });

      fileStream.pipe(res);
    } else {
      console.error('文件不存在:', fullPath);
      res.writeHead(404);
      res.end('File not found');
    }
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, () => {
  console.log('更新服务器运行在端口 ' + PORT);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error('端口 ' + PORT + ' 已被占用，尝试关闭现有服务器');
    // 延迟重试
    setTimeout(() => {
      server.close();
      server.listen(PORT, () => {
        console.log('更新服务器重新运行在端口 ' + PORT);
      });
    }, 1000);
  } else {
    console.error('服务器错误:', err);
    process.exit(1);
  }
});

process.on('SIGTERM', () => {
  server.close(() => {
    console.log('更新服务器已关闭');
    process.exit(0);
  });
});
`;
  }

  /**
   * 保存更新信息
   * @param {Object} info 更新信息
   */
  saveUpdateInfo(info: any): void {
    try {
      fs.writeFileSync(this.updateInfoPath, JSON.stringify(info, null, 2));
    } catch (error) {
      console.error('保存更新信息失败:', error);
    }
  }

  /**
   * 保存下载状态
   * @param {Object} status 下载状态
   */
  saveDownloadStatus(status: any): void {
    try {
      const downloadStatusPath = path.join(this.userDataPath, 'download-status.json');
      fs.writeFileSync(downloadStatusPath, JSON.stringify(status, null, 2));
      console.log('下载状态已保存:', status);
    } catch (error) {
      console.error('保存下载状态失败:', error);
    }
  }

  /**
   * 获取下载状态
   * @returns {Object|null} 下载状态
   */
  getDownloadStatus(): any {
    try {
      const downloadStatusPath = path.join(this.userDataPath, 'download-status.json');
      if (fs.existsSync(downloadStatusPath)) {
        const status = JSON.parse(fs.readFileSync(downloadStatusPath, 'utf8'));
        return status;
      }
      return null;
    } catch (error) {
      console.error('获取下载状态失败:', error);
      return null;
    }
  }

  /**
   * 清除下载状态
   */
  clearDownloadStatus(): void {
    try {
      const downloadStatusPath = path.join(this.userDataPath, 'download-status.json');
      if (fs.existsSync(downloadStatusPath)) {
        fs.unlinkSync(downloadStatusPath);
        console.log('下载状态已清除');
      }
    } catch (error) {
      console.error('清除下载状态失败:', error);
    }
  }

  /**
   * 清理资源
   */
  cleanup(): void {
    if (this.serverProcess && !this.serverProcess.killed) {
      this.serverProcess.kill();
    }

    if (this.updateWindow && !this.updateWindow.isDestroyed()) {
      this.updateWindow.close();
    }
  }
}

export default AutoUpdaterManager;
