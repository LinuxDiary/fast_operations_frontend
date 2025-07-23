import { GlobalStateManager, type StateManagerConfig } from './base/globalStateManager';

/**
 * 用户配置信息接口
 */
export interface UserConfigInfo {
  userId?: string;
  username?: string;
  email?: string;
  avatar?: string;
  theme: 'light' | 'dark' | 'auto';
  language: string;
  timezone: string;
  notifications: {
    email: boolean;
    push: boolean;
    desktop: boolean;
  };
  preferences: {
    sidebarCollapsed: boolean;
    autoSave: boolean;
    showTips: boolean;
    pageSize: number;
  };
  lastLoginTime?: number;
  lastActiveTime?: number;
}

/**
 * 用户配置状态管理类
 * 负责用户配置信息的存储、获取和持久化
 */
export class UserConfigStateManager extends GlobalStateManager<{
  userConfig: UserConfigInfo | null;
  isLoaded: boolean;
  lastSyncTime: number | null;
}> {
  protected readonly name = 'user_config';

  // 存储键名常量
  protected readonly STORAGE_KEYS = {
    USER_CONFIG: 'user_config_info',
    THEME: 'user_theme',
    LANGUAGE: 'user_language',
    PREFERENCES: 'user_preferences',
    NOTIFICATIONS: 'user_notifications',
    LAST_SYNC: 'user_config_last_sync'
  } as const;

  constructor(config?: StateManagerConfig) {
    const initialState = {
      userConfig: null,
      isLoaded: false,
      lastSyncTime: null
    };

    super(initialState, {
      storagePrefix: 'app_user_config',
      enablePersistence: true,
      storageType: 'localStorage',
      ...config
    });
  }

  /**
   * 从本地存储初始化用户配置
   */
  protected initFromStorage(): void {
    try {
      const userConfigStr = this.getStorageItem(this.STORAGE_KEYS.USER_CONFIG);
      const lastSyncStr = this.getStorageItem(this.STORAGE_KEYS.LAST_SYNC);

      if (userConfigStr) {
        const userConfig = JSON.parse(userConfigStr) as UserConfigInfo;
        const lastSyncTime = lastSyncStr ? parseInt(lastSyncStr) : null;

        this._state.userConfig = userConfig;
        this._state.isLoaded = true;
        this._state.lastSyncTime = lastSyncTime;
      } else {
        // 如果没有完整配置，尝试从分散的存储中恢复
        this.initFromLegacyStorage();
      }
    } catch (error) {
      console.error('初始化用户配置失败:', error);
      this.setDefaultConfig();
    }
  }

  /**
   * 从分散的存储中恢复配置（兼容旧版本）
   */
  private initFromLegacyStorage(): void {
    try {
      const theme = this.getStorageItem(this.STORAGE_KEYS.THEME) as UserConfigInfo['theme'] || 'light';
      const language = this.getStorageItem(this.STORAGE_KEYS.LANGUAGE) || 'zh-CN';
      const preferencesStr = this.getStorageItem(this.STORAGE_KEYS.PREFERENCES);
      const notificationsStr = this.getStorageItem(this.STORAGE_KEYS.NOTIFICATIONS);

      const preferences = preferencesStr ? JSON.parse(preferencesStr) : this.getDefaultPreferences();
      const notifications = notificationsStr ? JSON.parse(notificationsStr) : this.getDefaultNotifications();

      const userConfig: UserConfigInfo = {
        theme,
        language,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        preferences,
        notifications
      };

      this._state.userConfig = userConfig;
      this._state.isLoaded = true;

      // 迁移到新的存储格式
      this.persistToStorage();
    } catch (error) {
      console.error('从旧存储格式恢复配置失败:', error);
      this.setDefaultConfig();
    }
  }

  /**
   * 设置默认配置
   */
  private setDefaultConfig(): void {
    const defaultConfig: UserConfigInfo = {
      theme: 'light',
      language: 'zh-CN',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      notifications: this.getDefaultNotifications(),
      preferences: this.getDefaultPreferences()
    };

    this._state.userConfig = defaultConfig;
    this._state.isLoaded = true;
    this._state.lastSyncTime = Date.now();
  }

  /**
   * 获取默认通知设置
   */
  private getDefaultNotifications(): UserConfigInfo['notifications'] {
    return {
      email: true,
      push: true,
      desktop: false
    };
  }

  /**
   * 获取默认偏好设置
   */
  private getDefaultPreferences(): UserConfigInfo['preferences'] {
    return {
      sidebarCollapsed: false,
      autoSave: true,
      showTips: true,
      pageSize: 20
    };
  }

  /**
   * 设置用户配置
   * @param userConfig 用户配置信息
   * @param persist 是否持久化保存（默认true）
   */
  setUserConfig(userConfig: UserConfigInfo, persist: boolean = true): void {
    try {
      this._state.userConfig = { ...userConfig };
      this._state.isLoaded = true;
      this._state.lastSyncTime = Date.now();

      if (persist && this.config.enablePersistence) {
        this.persistToStorage();
      }
    } catch (error) {
      console.error('设置用户配置失败:', error);
      throw new Error('用户配置保存失败');
    }
  }

  /**
   * 更新用户配置（部分更新）
   * @param updates 配置更新对象
   */
  updateUserConfig(updates: Partial<UserConfigInfo>): void {
    if (!this._state.userConfig) {
      this.setDefaultConfig();
    }

    this._state.userConfig = {
      ...this._state.userConfig!,
      ...updates,
      lastActiveTime: Date.now()
    };

    this._state.lastSyncTime = Date.now();

    if (this.config.enablePersistence) {
      this.persistToStorage();
    }
  }

  /**
   * 获取用户配置
   */
  getUserConfig(): UserConfigInfo | null {
    return this._state.userConfig ? { ...this._state.userConfig } : null;
  }

  /**
   * 获取主题设置
   */
  getTheme(): UserConfigInfo['theme'] {
    return this._state.userConfig?.theme || 'light';
  }

  /**
   * 设置主题
   * @param theme 主题名称
   */
  setTheme(theme: UserConfigInfo['theme']): void {
    this.updateUserConfig({ theme });
  }

  /**
   * 获取语言设置
   */
  getLanguage(): string {
    return this._state.userConfig?.language || 'zh-CN';
  }

  /**
   * 设置语言
   * @param language 语言代码
   */
  setLanguage(language: string): void {
    this.updateUserConfig({ language });
  }

  /**
   * 获取通知设置
   */
  getNotifications(): UserConfigInfo['notifications'] {
    return this._state.userConfig?.notifications || this.getDefaultNotifications();
  }

  /**
   * 更新通知设置
   * @param notifications 通知设置
   */
  updateNotifications(notifications: Partial<UserConfigInfo['notifications']>): void {
    const currentNotifications = this.getNotifications();
    this.updateUserConfig({
      notifications: {
        ...currentNotifications,
        ...notifications
      }
    });
  }

  /**
   * 获取偏好设置
   */
  getPreferences(): UserConfigInfo['preferences'] {
    return this._state.userConfig?.preferences || this.getDefaultPreferences();
  }

  /**
   * 更新偏好设置
   * @param preferences 偏好设置
   */
  updatePreferences(preferences: Partial<UserConfigInfo['preferences']>): void {
    const currentPreferences = this.getPreferences();
    this.updateUserConfig({
      preferences: {
        ...currentPreferences,
        ...preferences
      }
    });
  }

  /**
   * 切换主题
   */
  toggleTheme(): void {
    const currentTheme = this.getTheme();
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    this.setTheme(newTheme);
  }

  /**
   * 切换侧边栏折叠状态
   */
  toggleSidebar(): void {
    const preferences = this.getPreferences();
    this.updatePreferences({
      sidebarCollapsed: !preferences.sidebarCollapsed
    });
  }

  /**
   * 检查配置是否已加载
   */
  isConfigLoaded(): boolean {
    return this._state.isLoaded;
  }

  /**
   * 获取最后同步时间
   */
  getLastSyncTime(): number | null {
    return this._state.lastSyncTime;
  }

  /**
   * 重置配置到默认值
   */
  reset(): void {
    this.setDefaultConfig();
    if (this.config.enablePersistence) {
      this.persistToStorage();
    }
  }

  /**
   * 清除所有配置
   */
  clear(): void {
    this._state.userConfig = null;
    this._state.isLoaded = false;
    this._state.lastSyncTime = null;
    this.clearStorage();
  }

  /**
   * 验证从存储恢复的状态
   * @param state 恢复的状态
   */
  protected validateRestoredState(state: any): boolean {
    return (
      state &&
      typeof state === 'object' &&
      (state.userConfig === null || (
        typeof state.userConfig === 'object' &&
        typeof state.userConfig.theme === 'string' &&
        typeof state.userConfig.language === 'string'
      ))
    );
  }

  /**
   * 导出配置（用于备份）
   */
  exportConfig(): string {
    const config = {
      userConfig: this._state.userConfig,
      exportTime: Date.now(),
      version: '1.0.0'
    };
    return JSON.stringify(config, null, 2);
  }

  /**
   * 导入配置（用于恢复）
   * @param configJson 配置JSON字符串
   */
  importConfig(configJson: string): void {
    try {
      const config = JSON.parse(configJson);

      if (config.userConfig && this.validateUserConfig(config.userConfig)) {
        this.setUserConfig(config.userConfig);
      } else {
        throw new Error('无效的配置格式');
      }
    } catch (error) {
      console.error('导入配置失败:', error);
      throw new Error('配置导入失败');
    }
  }

  /**
   * 验证用户配置格式
   * @param config 用户配置
   */
  private validateUserConfig(config: any): boolean {
    return (
      config &&
      typeof config === 'object' &&
      typeof config.theme === 'string' &&
      typeof config.language === 'string' &&
      typeof config.notifications === 'object' &&
      typeof config.preferences === 'object'
    );
  }
}

// 创建全局用户配置状态管理器实例
export const userConfigStateManager = new UserConfigStateManager({
  enablePersistence: true,
  debug: import.meta.env.DEV
});
