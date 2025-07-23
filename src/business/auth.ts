import { reactive } from 'vue';

/**
 * 认证信息接口
 */
export interface AuthInfo {
  token: string;
  refreshToken?: string;
  userId?: string;
  username?: string;
  email?: string;
  roles?: string[];
  permissions?: string[];
  loginTime?: number;
  expireTime?: number;
}

/**
 * 认证管理类
 * 负责用户认证信息的存储、获取、验证和持久化
 */
export class Auth {
  // 响应式状态
  private state = reactive({
    isAuthenticated: false,
    userInfo: null as AuthInfo | null,
    loading: false
  });

  // 存储键名常量
  private readonly STORAGE_KEYS = {
    TOKEN: 'auth_token',
    REFRESH_TOKEN: 'auth_refresh_token',
    USER_INFO: 'auth_user_info',
    LOGIN_TIME: 'auth_login_time',
    EXPIRE_TIME: 'auth_expire_time'
  } as const;

  constructor() {
    this.initFromStorage();
  }

  /**
   * 从本地存储初始化认证信息
   */
  private initFromStorage(): void {
    try {
      const token = this.getStorageItem(this.STORAGE_KEYS.TOKEN);
      const userInfoStr = this.getStorageItem(this.STORAGE_KEYS.USER_INFO);
      const expireTimeStr = this.getStorageItem(this.STORAGE_KEYS.EXPIRE_TIME);

      if (token && userInfoStr) {
        const userInfo = JSON.parse(userInfoStr) as AuthInfo;
        const expireTime = expireTimeStr ? parseInt(expireTimeStr) : 0;

        // 检查token是否过期
        if (expireTime === 0 || Date.now() < expireTime) {
          this.state.userInfo = userInfo;
          this.state.isAuthenticated = true;
        } else {
          // token已过期，清除存储
          this.clearAuth();
        }
      }
    } catch (error) {
      console.error('初始化认证信息失败:', error);
      this.clearAuth();
    }
  }

  /**
   * 设置认证信息
   * @param authInfo 认证信息
   * @param remember 是否持久化保存（默认true）
   */
  setAuth(authInfo: AuthInfo, remember: boolean = true): void {
    try {
      this.state.userInfo = { ...authInfo };
      this.state.isAuthenticated = true;

      if (remember) {
        // 保存到本地存储
        this.setStorageItem(this.STORAGE_KEYS.TOKEN, authInfo.token);
        
        if (authInfo.refreshToken) {
          this.setStorageItem(this.STORAGE_KEYS.REFRESH_TOKEN, authInfo.refreshToken);
        }

        this.setStorageItem(this.STORAGE_KEYS.USER_INFO, JSON.stringify(authInfo));
        
        const loginTime = authInfo.loginTime || Date.now();
        this.setStorageItem(this.STORAGE_KEYS.LOGIN_TIME, loginTime.toString());
        
        if (authInfo.expireTime) {
          this.setStorageItem(this.STORAGE_KEYS.EXPIRE_TIME, authInfo.expireTime.toString());
        }
      }
    } catch (error) {
      console.error('设置认证信息失败:', error);
      throw new Error('认证信息保存失败');
    }
  }

  /**
   * 获取当前token
   */
  getToken(): string | null {
    return this.state.userInfo?.token || null;
  }

  /**
   * 获取刷新token
   */
  getRefreshToken(): string | null {
    return this.state.userInfo?.refreshToken || this.getStorageItem(this.STORAGE_KEYS.REFRESH_TOKEN);
  }

  /**
   * 获取用户信息
   */
  getUserInfo(): AuthInfo | null {
    return this.state.userInfo ? { ...this.state.userInfo } : null;
  }

  /**
   * 检查是否已认证
   */
  isAuthenticated(): boolean {
    return this.state.isAuthenticated && !!this.state.userInfo?.token;
  }

  /**
   * 检查token是否即将过期（默认提前5分钟）
   * @param advanceMinutes 提前分钟数
   */
  isTokenExpiringSoon(advanceMinutes: number = 5): boolean {
    const expireTime = this.state.userInfo?.expireTime;
    if (!expireTime) return false;
    
    const advanceMs = advanceMinutes * 60 * 1000;
    return Date.now() + advanceMs >= expireTime;
  }

  /**
   * 检查用户是否有指定权限
   * @param permission 权限名称
   */
  hasPermission(permission: string): boolean {
    const permissions = this.state.userInfo?.permissions;
    return permissions ? permissions.includes(permission) : false;
  }

  /**
   * 检查用户是否有指定角色
   * @param role 角色名称
   */
  hasRole(role: string): boolean {
    const roles = this.state.userInfo?.roles;
    return roles ? roles.includes(role) : false;
  }

  /**
   * 更新token
   * @param newToken 新token
   * @param newExpireTime 新过期时间（可选）
   */
  updateToken(newToken: string, newExpireTime?: number): void {
    if (this.state.userInfo) {
      this.state.userInfo.token = newToken;
      
      if (newExpireTime) {
        this.state.userInfo.expireTime = newExpireTime;
      }

      // 更新存储
      this.setStorageItem(this.STORAGE_KEYS.TOKEN, newToken);
      this.setStorageItem(this.STORAGE_KEYS.USER_INFO, JSON.stringify(this.state.userInfo));
      
      if (newExpireTime) {
        this.setStorageItem(this.STORAGE_KEYS.EXPIRE_TIME, newExpireTime.toString());
      }
    }
  }

  /**
   * 清除认证信息
   */
  clearAuth(): void {
    this.state.isAuthenticated = false;
    this.state.userInfo = null;
    
    // 清除本地存储
    Object.values(this.STORAGE_KEYS).forEach(key => {
      this.removeStorageItem(key);
    });
  }

  /**
   * 登出
   */
  logout(): void {
    this.clearAuth();
  }

  /**
   * 重置状态
   */
  reset(): void {
    this.state.loading = false;
    this.clearAuth();
  }

  /**
   * 设置加载状态
   * @param loading 加载状态
   */
  setLoading(loading: boolean): void {
    this.state.loading = loading;
  }

  /**
   * 获取加载状态
   */
  isLoading(): boolean {
    return this.state.loading;
  }

  /**
   * 获取响应式状态（用于Vue组件）
   */
  getState() {
    return {
      isAuthenticated: this.state.isAuthenticated,
      userInfo: this.state.userInfo,
      loading: this.state.loading
    };
  }

  // 私有方法：存储操作
  private setStorageItem(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn('localStorage设置失败，尝试使用sessionStorage:', error);
      sessionStorage.setItem(key, value);
    }
  }

  private getStorageItem(key: string): string | null {
    try {
      return localStorage.getItem(key) || sessionStorage.getItem(key);
    } catch (error) {
      console.warn('存储读取失败:', error);
      return null;
    }
  }

  private removeStorageItem(key: string): void {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch (error) {
      console.warn('存储删除失败:', error);
    }
  }
}

// 创建全局认证实例
export const authManager = new Auth();
