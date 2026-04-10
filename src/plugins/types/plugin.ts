/**
 * 插件系统类型定义
 */

import { CommandAPI, StorageAPI, NetworkAPI, EventAPI, UIAPI, ConfigAPI } from '../api';

// 插件状态枚举
export enum PluginStatus {
  INSTALLED = 'installed',
  ENABLED = 'enabled',
  DISABLED = 'disabled',
  OUTDATED = 'outdated',
  ERROR = 'error',
  DOWNLOADING = 'downloading',
  INSTALLING = 'installing',
}

// 插件操作类型
export enum PluginAction {
  INSTALL = 'install',
  UNINSTALL = 'uninstall',
  ENABLE = 'enable',
  DISABLE = 'disable',
  UPDATE = 'update',
}

// 插件权限
export enum PluginPermission {
  STORAGE = 'storage',
  NETWORK = 'network',
  SHELL = 'shell',
  READ_FILE = 'read-file',
  WRITE_FILE = 'write-file',
  SYSTEM_INFO = 'system-info',
}

// 插件分类
export interface PluginCategory {
  id: string;
  name: string;
  icon: string;
  description: string;
}

// 插件标签
export interface PluginTag {
  id: string;
  name: string;
  color: string;
}

// 插件依赖
export interface PluginDependency {
  name: string;
  version: string;
  optional?: boolean;
}

// 插件权限请求
export interface PluginPermissionRequest {
  permission: PluginPermission;
  reason: string;
  required?: boolean;
}

// 插件配置项
export interface PluginConfig {
  key: string;
  label: string;
  type: 'string' | 'number' | 'boolean' | 'select' | 'textarea';
  defaultValue: any;
  options?: Array<{ label: string; value: any }>;
  description?: string;
  required?: boolean;
}

// 插件元数据
export interface PluginMetadata {
  id: string;
  name: string;
  version: string;
  displayName: string;
  description: string;
  author: string;
  homepage?: string;
  repository?: string;
  license?: string;
  icon: string;
  categories: string[];
  tags: string[];
  platforms: string[];
  main: string;
  dependencies: Record<string, string>;
  permissions: PluginPermission[];
  permissionRequests?: PluginPermissionRequest[];
  apiVersion: string;
  keywords: string[];
  screenshots?: string[];
  changelog?: string;
  minElectronVersion?: string;
  maxElectronVersion?: string;
  fileSize?: number;
  checksum?: string;
  publishedAt: string;
  updatedAt: string;
  downloads: number;
  rating: number;
  ratingCount: number;
}

// 插件实例
export interface PluginInstance {
  id: string;
  pluginId: string;
  name: string;
  version: string;
  status: 'enabled' | 'disabled';
  installedAt: string;
  updatedAt: string;
  config: Record<string, any>;
  enabled: boolean;
  permissions: PluginPermission[];
  installedPath: string;
  metadata?: PluginMetadata;
  downloads?: number;
}

// 插件版本信息
export interface PluginVersion {
  version: string;
  changelog: string;
  downloadUrl: string;
  fileSize: number;
  checksum: string;
  publishedAt: string;
  compatible: boolean;
}

// 插件搜索参数
export interface PluginSearchParams {
  q?: string;
  categories?: string[];
  tags?: string[];
  platforms?: string[];
  permissions?: PluginPermission[];
  status?: PluginStatus;
  sortBy?: 'downloads' | 'rating' | 'publishedAt' | 'name';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

// 插件安装选项
export interface PluginInstallOptions {
  pluginId: string;
  version?: string;
  config?: Record<string, any>;
  permissions?: PluginPermission[];
  installPath?: string;
}

// 插件操作结果
export interface PluginActionResult {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
}

// 插件事件
export interface PluginEvent {
  type: string;
  pluginId: string;
  timestamp: string;
  data?: any;
}

// 插件生命周期钩子
export interface PluginLifecycle {
  onInstall?: (options: PluginInstallOptions) => Promise<void>;
  onUninstall?: () => Promise<void>;
  onEnable?: () => Promise<void>;
  onDisable?: () => Promise<void>;
  onActivate?: () => Promise<void>;
  onDeactivate?: () => Promise<void>;
  onConfigChange?: (config: Record<string, any>) => Promise<void>;
}

// 插件接口
export interface Plugin {
  // 基础信息
  id: string;
  name: string;
  version: string;
  displayName: string;
  description: string;
  author: string;
  icon: string;

  // 功能
  activate?: () => Promise<void>;
  deactivate?: () => Promise<void>;
  getConfig?: () => Record<string, any>;
  updateConfig?: (config: Record<string, any>) => Promise<void>;

  // 生命周期
  lifecycle?: PluginLifecycle;

  // 内部使用
  metadata: PluginMetadata;
  instance: PluginInstance;
}

// 插件贡献配置
export interface PluginContribution {
  commands?: Command[];
  views?: View[];
  services?: Service[];
  menus?: MenuItem[];
}

// 插件命令
export interface Command {
  id: string;
  title: string;
  category?: string;
  description?: string;
  icon?: string;
}

// 插件视图
export interface View {
  id: string;
  title: string;
  component: string;
  icon?: string;
  description?: string;
  category?: string;
}

// 插件服务
export interface Service {
  id: string;
  type: 'http' | 'websocket' | 'ipc';
  endpoints?: string[];
  description?: string;
}

// 插件菜单项
export interface MenuItem {
  id: string;
  label: string;
  icon?: string;
  action?: string;
  submenu?: MenuItem[];
}

// 插件激活事件
export interface PluginActivationEvent {
  type: 'onCommand' | 'onView' | 'onStartup' | 'onFile' | 'onConfig';
  value: string;
}

// 插件配置格式
export interface PluginConfig {
  name: string;
  version: string;
  displayName: string;
  description?: string;
  author: string;
  homepage?: string;
  repository?: string;
  license?: string;
  icon: string;
  categories: string[];
  tags: string[];
  platforms: string[];
  main: string;
  dependencies: Record<string, string>;
  permissions: PluginPermission[];
  permissionRequests?: PluginPermissionRequest[];
  apiVersion: string;
  keywords: string[];
  screenshots?: string[];
  changelog?: string;
  minElectronVersion?: string;
  maxElectronVersion?: string;
  activationEvents?: PluginActivationEvent[];
  contributes?: PluginContribution;
}

// 插件 API 接口
export interface PluginAPI {
  commands: CommandAPI;
  storage: StorageAPI;
  network: NetworkAPI;
  events: EventAPI;
  ui: UIAPI;
  config: ConfigAPI;
}

// 插件管理器接口
export interface PluginManager {
  // 插件注册
  register(plugin: Plugin): Promise<PluginActionResult>;
  unregister(pluginId: string): Promise<PluginActionResult>;

  // 插件操作
  install(options: PluginInstallOptions): Promise<PluginActionResult>;
  uninstall(pluginId: string): Promise<PluginActionResult>;
  enable(pluginId: string): Promise<PluginActionResult>;
  disable(pluginId: string): Promise<PluginActionResult>;
  update(pluginId: string, version?: string): Promise<PluginActionResult>;

  // 插件查询
  getPlugin(pluginId: string): Plugin | null;
  getAllPlugins(): Plugin[];
  getInstalledPlugins(): Plugin[];
  getEnabledPlugins(): Plugin[];
  searchPlugins(params: PluginSearchParams): Promise<{ plugins: PluginMetadata[]; total: number }>;

  // 插件配置
  getPluginConfig(pluginId: string): Record<string, any>;
  updatePluginConfig(pluginId: string, config: Record<string, any>): Promise<PluginActionResult>;

  // 事件系统
  on(event: string, listener: (event: PluginEvent) => void): void;
  off(event: string, listener: (event: PluginEvent) => void): void;
  emit(event: string, data?: any): void;

  // 状态管理
  getPluginStatus(pluginId: string): PluginStatus;
  setPluginStatus(pluginId: string, status: PluginStatus): void;
}

// 插件服务接口
export interface PluginService {
  // 插件商店
  getPlugins(params: PluginSearchParams): Promise<{ plugins: PluginMetadata[]; total: number }>;
  getPluginDetail(pluginId: string): Promise<PluginMetadata>;
  downloadPlugin(pluginId: string, version?: string): Promise<ProgressEvent>;
  uploadPlugin(file: File): Promise<PluginActionResult>;

  // 用户插件
  getUserPlugins(): Promise<PluginInstance[]>;
  installUserPlugin(
    options: PluginInstallOptions & { options?: { autoEnable?: boolean } }
  ): Promise<PluginActionResult>;
  updateUserPlugin(pluginId: string, updates: Partial<PluginInstance>): Promise<PluginActionResult>;
  uninstallUserPlugin(pluginId: string): Promise<PluginActionResult>;

  // 插件配置
  getPluginConfig(pluginId: string): Promise<Record<string, any>>;
  updatePluginConfig(pluginId: string, config: Record<string, any>): Promise<PluginActionResult>;

  // 插件状态管理
  enablePlugin(pluginId: string): Promise<PluginActionResult>;
  disablePlugin(pluginId: string): Promise<PluginActionResult>;

  // 插件权限
  getPluginPermissions(pluginId: string): Promise<PluginPermission[]>;
  requestPluginPermissions(pluginId: string, permissions: PluginPermission[]): Promise<PluginActionResult>;

  // 插件更新检查
  checkPluginUpdates(): Promise<{ pluginId: string; hasUpdate: boolean; latestVersion?: string }[]>;

  // 插件统计
  getPluginStats(): Promise<{
    totalPlugins: number;
    enabledPlugins: number;
    disabledPlugins: number;
    installedPlugins: number;
  }>;
}

// 插件配置 Schema
export interface PluginConfigSchema {
  type: 'object';
  properties: Record<
    string,
    {
      type: string;
      title?: string;
      description?: string;
      default?: any;
      enum?: any[];
      items?: {
        enum?: any[];
        type?: string;
      };
      minimum?: number;
      maximum?: number;
      step?: number;
      format?: string;
      minLength?: number;
      maxLength?: number;
      pattern?: string;
      required?: boolean;
    }
  >;
  required?: string[];
  description?: string;
}

// 配置权限
export interface ConfigPermissionInterface {
  id: string;
  name: string;
  description: string;
  type: 'read' | 'write' | 'execute' | 'network';
  required: boolean;
}

// 进度事件
export interface ProgressEvent {
  type: 'progress' | 'complete' | 'error';
  progress: number;
  total?: number;
  loaded?: number;
  speed?: number;
  error?: string;
}
