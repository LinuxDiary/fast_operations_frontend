/**
 * 插件沙箱环境
 * 提供插件运行时隔离，防止插件互相影响
 */

import { Worker } from 'worker_threads';
import path from 'path';
import { EventEmitter } from 'events';

export interface SandboxContext {
  pluginId: string;
  pluginPath: string;
  metadata: any;
}

export interface SandboxOptions {
  timeout?: number;
  memoryLimit?: number;
  allowedModules?: string[];
}

export class PluginSandbox extends EventEmitter {
  private worker: Worker | null = null;
  private context: SandboxContext;
  private options: SandboxOptions;
  private isRunning = false;

  constructor(context: SandboxContext, options: SandboxOptions = {}) {
    super();
    this.context = context;
    this.options = {
      timeout: 30000,
      memoryLimit: 512 * 1024 * 1024, // 512MB
      allowedModules: ['path', 'fs', 'util', 'crypto', 'events'],
      ...options,
    };
  }

  /**
   * 启动沙箱
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      throw new Error('Sandbox is already running');
    }

    try {
      // 创建 Worker 线程
      const workerScript = path.join(__dirname, 'pluginWorker.js');
      this.worker = new Worker(workerScript, {
        workerData: {
          pluginId: this.context.pluginId,
          pluginPath: this.context.pluginPath,
          metadata: this.context.metadata,
          allowedModules: this.options.allowedModules,
        },
      });

      // 设置消息监听
      this.worker.on('message', (data) => {
        this.handleMessage(data);
      });

      this.worker.on('error', (error) => {
        this.emit('error', error);
      });

      this.worker.on('exit', (code) => {
        this.isRunning = false;
        this.emit('exit', code);
      });

      this.isRunning = true;
      this.emit('started');
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  /**
   * 停止沙箱
   */
  async stop(): Promise<void> {
    if (!this.isRunning || !this.worker) {
      return;
    }

    try {
      await this.worker.terminate();
      this.worker = null;
      this.isRunning = false;
      this.emit('stopped');
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  /**
   * 向沙箱发送消息
   */
  send(data: any): void {
    if (!this.isRunning || !this.worker) {
      throw new Error('Sandbox is not running');
    }

    this.worker?.postMessage(data);
  }

  /**
   * 调用沙箱中的方法
   */
  async invoke(method: string, ...args: any[]): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.isRunning || !this.worker) {
        reject(new Error('Sandbox is not running'));
        return;
      }

      const requestId = `${method}_${Date.now()}_${Math.random()}`;

      const timeout = setTimeout(() => {
        reject(new Error(`Method ${method} invocation timeout`));
      }, this.options.timeout);

      const handler = (data: any) => {
        if (data.requestId === requestId) {
          clearTimeout(timeout);
          if (data.error) {
            reject(new Error(data.error));
          } else {
            resolve(data.result);
          }
        }
      };

      this.once('message', handler);

      this.worker.postMessage({
        type: 'invoke',
        requestId,
        method,
        args,
      });
    });
  }

  /**
   * 处理来自沙箱的消息
   */
  private handleMessage(data: any): void {
    this.emit('message', data);
  }

  /**
   * 检查沙箱是否在运行
   */
  isActive(): boolean {
    return this.isRunning && this.worker !== null;
  }
}

/**
 * 简单的沙箱实现（不使用 Worker）
 * 用于开发环境或简单插件
 */
export class SimpleSandbox {
  private context: SandboxContext;
  private sandbox: any;
  private allowedModules: Set<string>;

  constructor(context: SandboxContext, allowedModules: string[] = []) {
    this.context = context;
    this.allowedModules = new Set(allowedModules);
    this.sandbox = this.createSandbox();
  }

  /**
   * 创建沙箱环境
   */
  private createSandbox(): any {
    const sandbox = {
      console,
      setTimeout,
      clearTimeout,
      setInterval,
      clearInterval,
      process: {
        env: {
          NODE_ENV: process.env.NODE_ENV || 'production',
        },
        platform: process.platform,
        versions: {
          electron: process.versions.electron,
          node: process.versions.node,
        },
      },
      require: (module: string) => {
        if (this.allowedModules.has(module)) {
          return require(module);
        }
        throw new Error(`Module ${module} is not allowed in sandbox`);
      },
      __pluginMetadata: this.context.metadata,
      __pluginPath: this.context.pluginPath,
    };

    return sandbox;
  }

  /**
   * 在沙箱中执行代码
   */
  execute(code: string): any {
    try {
      // 使用 Function 构造函数执行代码，传入沙箱变量
      const fn = new Function(
        'sandbox',
        `
          with (sandbox) {
            ${code}
            return typeof Plugin === 'function' ? Plugin : null;
          }
        `
      );

      return fn(this.sandbox);
    } catch (error) {
      console.error('Sandbox execution error:', error);
      throw error;
    }
  }

  /**
   * 获取沙箱上下文
   */
  getContext(): any {
    return this.sandbox;
  }
}
