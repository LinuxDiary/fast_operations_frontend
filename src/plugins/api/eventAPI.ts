/**
 * 插件事件 API
 * 提供事件系统，用于插件间通信和事件监听
 */

import { EventEmitter } from 'events';

export class EventAPI extends EventEmitter {
  private eventListeners = new Map<string, Set<Function>>();

  /**
   * 监听事件
   */
  on(event: string, listener: Function): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    this.eventListeners.get(event)!.add(listener);
    super.on(event, listener);
  }

  /**
   * 监听一次性事件
   */
  once(event: string, listener: Function): void {
    super.once(event, listener);
  }

  /**
   * 移除事件监听器
   */
  off(event: string, listener: Function): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.delete(listener);
      super.off(event, listener);
    }
  }

  /**
   * 移除事件的所有监听器
   */
  removeAllListeners(event?: string): void {
    if (event) {
      this.eventListeners.delete(event);
    } else {
      this.eventListeners.clear();
    }
    super.removeAllListeners(event);
  }

  /**
   * 触发事件
   */
  emit(event: string, ...args: any[]): boolean {
    return super.emit(event, ...args);
  }

  /**
   * 获取事件的监听器数量
   */
  listenerCount(event: string): number {
    const listeners = this.eventListeners.get(event);
    return listeners ? listeners.size : 0;
  }

  /**
   * 获取所有事件名称
   */
  eventNames(): string[] {
    return Array.from(this.eventListeners.keys());
  }
}
