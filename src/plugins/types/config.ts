/**
 * 插件配置相关类型定义
 */

// 插件配置定义
export interface PluginConfigDefinition {
  // 基础信息
  id: string;
  pluginId: string;
  name: string;
  label: string;
  description?: string;
  icon?: string;
  version: string;

  // 配置项
  settings: PluginSetting[];
  permissions: ConfigPermissionEnum[];
  defaultConfig: Record<string, any>;

  // 高级设置
  advanced?: {
    experimentalFeatures?: boolean;
    betaFeatures?: boolean;
    developerMode?: boolean;
  };

  // 生命周期
  lifecycle?: {
    onInstall?: string;
    onUninstall?: string;
    onEnable?: string;
    onDisable?: string;
  };

  // 权限
  requiredPermissions?: ConfigPermissionEnum[];
  optionalPermissions?: ConfigPermissionEnum[];

  // 平台支持
  platforms?: string[];
  minElectronVersion?: string;
}

// 插件配置项
export interface PluginSetting {
  key: string;
  label: string;
  type: 'string' | 'number' | 'boolean' | 'select' | 'textarea' | 'array' | 'object';
  defaultValue: any;
  options?: Array<{ label: string; value: any }>;
  description?: string;
  required?: boolean;
  placeholder?: string;
  validation?: {
    pattern?: string;
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
    custom?: (value: any) => boolean | string;
  };
  group?: string;
  order?: number;
  dependencies?: {
    [key: string]: any;
  };
  visibility?: {
    show?: string;
    hide?: string;
  };
}

// 插件权限枚举
export enum ConfigPermissionEnum {
  STORAGE = 'storage',
  NETWORK = 'network',
  SHELL = 'shell',
  READ_FILE = 'read-file',
  WRITE_FILE = 'write-file',
  SYSTEM_INFO = 'system-info',
  NOTIFICATION = 'notification',
  CLIPBOARD = 'clipboard',
  AUDIO = 'audio',
  VIDEO = 'video',
  WINDOW = 'window',
  MENU = 'menu',
  IPC = 'ipc',
  ELECTRON = 'electron',
}

// 插件配置组
export interface PluginConfigGroup {
  id: string;
  label: string;
  description?: string;
  icon?: string;
  settings: string[];
  order?: number;
}

// 插件配置验证规则
export interface PluginConfigValidation {
  rules: {
    [key: string]: {
      required?: boolean;
      type?: string;
      pattern?: string;
      min?: number;
      max?: number;
      custom?: (value: any) => boolean | string;
    };
  };
}

// 插件配置迁移
export interface PluginConfigMigration {
  fromVersion: string;
  toVersion: string;
  migrate: (oldConfig: Record<string, any>) => Record<string, any>;
}

// 插件配置存储
export interface PluginConfigStorage {
  get(pluginId: string): Promise<Record<string, any>>;
  set(pluginId: string, config: Record<string, any>): Promise<void>;
  delete(pluginId: string): Promise<void>;
  exists(pluginId: string): Promise<boolean>;
  list(): Promise<string[]>;
}

// 插件配置管理器接口
export interface PluginConfigManager {
  // 基本操作
  getPluginConfig(pluginId: string): Promise<Record<string, any>>;
  setPluginConfig(pluginId: string, config: Record<string, any>): Promise<void>;
  updatePluginConfig(pluginId: string, updates: Partial<Record<string, any>>): Promise<void>;
  resetPluginConfig(pluginId: string): Promise<void>;

  // 配置验证
  validateConfig(pluginId: string, config: Record<string, any>): Promise<{ valid: boolean; errors: string[] }>;
  validateSetting(pluginId: string, settingKey: string, value: any): Promise<{ valid: boolean; error?: string }>;

  // 配置迁移
  migrateConfig(pluginId: string, fromVersion: string, toVersion: string): Promise<Record<string, any>>;

  // 配置组管理
  getGroups(pluginId: string): PluginConfigGroup[];
  getSettingsByGroup(pluginId: string, groupId: string): PluginSetting[];

  // 配置模板
  getConfigTemplate(pluginId: string): PluginConfigDefinition | null;
  getDefaultConfig(pluginId: string): Record<string, any>;

  // 事件通知
  onConfigChange(pluginId: string, callback: (config: Record<string, any>) => void): void;
  offConfigChange(pluginId: string, callback: (config: Record<string, any>) => void): void;
}