/**
 * 演示插件主文件
 * 展示如何使用新的插件 API
 */

class DemoPlugin {
  constructor(context) {
    this.context = context;
    this.enabled = false;
    this.api = context.api;
  }

  /**
   * 插件激活
   */
  async activate() {
    console.log('[Demo Plugin] Activating...');
    console.log('[Demo Plugin] Metadata:', this.context.metadata);

    // 注册命令
    this.api.commands.register('demo.hello', this.handleHello.bind(this));
    this.api.commands.register('demo.getTime', this.handleGetTime.bind(this));

    // 存储一些初始数据
    await this.api.storage.set('initializedAt', new Date().toISOString());
    await this.api.storage.set('counter', 0);

    this.enabled = true;
    console.log('[Demo Plugin] Activated successfully');
  }

  /**
   * 插件停用
   */
  async deactivate() {
    console.log('[Demo Plugin] Deactivating...');

    // 注销命令
    this.api.commands.unregister('demo.hello');
    this.api.commands.unregister('demo.getTime');

    this.enabled = false;
    console.log('[Demo Plugin] Deactivated successfully');
  }

  /**
   * 处理 hello 命令
   */
  async handleHello(name = 'World') {
    const counter = await this.api.storage.get('counter');
    await this.api.storage.set('counter', counter + 1);

    console.log(`[Demo Plugin] Hello ${name}! (Call #${counter + 1})`);
    return {
      message: `Hello ${name}!`,
      callCount: counter + 1,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * 处理获取时间命令
   */
  async handleGetTime() {
    const time = new Date().toISOString();
    console.log(`[Demo Plugin] Current time: ${time}`);
    return {
      time,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
  }

  /**
   * 获取插件配置
   */
  async getConfig() {
    return await this.api.config.get();
  }

  /**
   * 更新插件配置
   */
  async updateConfig(config) {
    await this.api.config.set(config);
  }

  /**
   * 获取插件信息
   */
  getInfo() {
    return {
      ...this.context.metadata,
      enabled: this.enabled,
    };
  }
}

// 导出插件类
module.exports = DemoPlugin;
