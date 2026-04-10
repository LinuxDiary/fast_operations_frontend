/**
 * 插件 UI API
 * 提供 UI 组件集成功能，用于插件注册自定义组件
 */

import { EventEmitter } from 'events';

export interface ComponentRegistration {
  name: string;
  component: any;
  props?: Record<string, any>;
  category?: string;
  icon?: string;
  description?: string;
}

export interface RouteRegistration {
  path: string;
  component: any;
  meta?: Record<string, any>;
}

export class UIAPI extends EventEmitter {
  private components = new Map<string, ComponentRegistration>();
  private routes = new Map<string, RouteRegistration>();

  /**
   * 注册 UI 组件
   */
  registerComponent(registration: ComponentRegistration): void {
    if (this.components.has(registration.name)) {
      throw new Error(`Component ${registration.name} already registered`);
    }

    this.components.set(registration.name, registration);
    this.emit('componentRegistered', registration);
  }

  /**
   * 获取组件
   */
  getComponent(name: string): ComponentRegistration | undefined {
    return this.components.get(name);
  }

  /**
   * 获取所有组件
   */
  getAllComponents(): ComponentRegistration[] {
    return Array.from(this.components.values());
  }

  /**
   * 按类别获取组件
   */
  getComponentsByCategory(category: string): ComponentRegistration[] {
    return Array.from(this.components.values()).filter(
      (comp) => comp.category === category
    );
  }

  /**
   * 注销组件
   */
  unregisterComponent(name: string): void {
    const registration = this.components.get(name);
    if (registration) {
      this.components.delete(name);
      this.emit('componentUnregistered', name);
    }
  }

  /**
   * 注册路由
   */
  registerRoute(registration: RouteRegistration): void {
    if (this.routes.has(registration.path)) {
      throw new Error(`Route ${registration.path} already registered`);
    }

    this.routes.set(registration.path, registration);
    this.emit('routeRegistered', registration);
  }

  /**
   * 获取路由
   */
  getRoute(path: string): RouteRegistration | undefined {
    return this.routes.get(path);
  }

  /**
   * 获取所有路由
   */
  getAllRoutes(): RouteRegistration[] {
    return Array.from(this.routes.values());
  }

  /**
   * 注销路由
   */
  unregisterRoute(path: string): void {
    const registration = this.routes.get(path);
    if (registration) {
      this.routes.delete(path);
      this.emit('routeUnregistered', path);
    }
  }

  /**
   * 显示通知
   */
  showNotification(options: {
    title: string;
    message: string;
    type?: 'info' | 'success' | 'warning' | 'error';
    duration?: number;
  }): void {
    this.emit('showNotification', options);
  }

  /**
   * 显示对话框
   */
  showDialog(options: {
    title: string;
    message: string;
    type?: 'info' | 'warning' | 'error';
    confirmText?: string;
    cancelText?: string;
  }): Promise<boolean> {
    return new Promise((resolve) => {
      this.emit('showDialog', options, resolve);
    });
  }

  /**
   * 打开外部链接
   */
  openExternal(url: string): void {
    this.emit('openExternal', url);
  }
}
