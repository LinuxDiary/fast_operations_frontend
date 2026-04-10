/**
 * 插件命令 API
 * 提供命令注册和执行功能，类似 VSCode 的命令系统
 */

import { EventEmitter } from 'events';

export interface CommandHandler {
  (...args: any[]): any;
}

export interface Command {
  id: string;
  title: string;
  category?: string;
  handler: CommandHandler;
  description?: string;
}

export class CommandAPI extends EventEmitter {
  private commands = new Map<string, Command>();

  /**
   * 注册命令
   */
  register(command: Command): void {
    if (this.commands.has(command.id)) {
      throw new Error(`Command ${command.id} already registered`);
    }

    this.commands.set(command.id, command);
    this.emit('commandRegistered', command);
  }

  /**
   * 执行命令
   */
  async execute(commandId: string, ...args: any[]): Promise<any> {
    const command = this.commands.get(commandId);
    if (!command) {
      throw new Error(`Command ${commandId} not found`);
    }

    try {
      this.emit('beforeExecute', commandId, args);
      const result = await command.handler(...args);
      this.emit('afterExecute', commandId, args, result);
      return result;
    } catch (error) {
      this.emit('commandError', commandId, error);
      throw error;
    }
  }

  /**
   * 注销命令
   */
  unregister(commandId: string): void {
    const command = this.commands.get(commandId);
    if (!command) {
      throw new Error(`Command ${commandId} not found`);
    }

    this.commands.delete(commandId);
    this.emit('commandUnregistered', commandId);
  }

  /**
   * 获取命令
   */
  getCommand(commandId: string): Command | undefined {
    return this.commands.get(commandId);
  }

  /**
   * 获取所有命令
   */
  getAllCommands(): Command[] {
    return Array.from(this.commands.values());
  }

  /**
   * 获取指定类别的命令
   */
  getCommandsByCategory(category: string): Command[] {
    return Array.from(this.commands.values()).filter(
      (cmd) => cmd.category === category
    );
  }

  /**
   * 检查命令是否存在
   */
  hasCommand(commandId: string): boolean {
    return this.commands.has(commandId);
  }
}
