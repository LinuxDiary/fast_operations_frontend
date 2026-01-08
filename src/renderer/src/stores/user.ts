import { defineStore } from 'pinia';
import { socketInitializer } from '@/utils/socketInit';
import { userInfo } from '@renderer/api';

export const useUserStore = defineStore('user', {
  state: () => ({
    token: '',
    username: '',
    pages: [] as string[],
    is_super: false,
    userInfoLoaded: false,
    routeTokens: {} as Record<string, string>,
    routeAuthArtifacts: {} as Record<string, API.RouteAuthArtifacts>,
  }),
  actions: {
    setToken(token: string) {
      this.token = `Bearer ${token}`;
      // token 变化后需要重新拉取用户信息
      this.userInfoLoaded = false;
      this.pages = [];
    },
    setTokenForRoute(routeId: string, token: string) {
      this.routeTokens[routeId] = `Bearer ${token}`;
      // token 变更后，下次需要重新拉取用户信息（保留 pages 缓存，等 info 返回后再更新）
      this.userInfoLoaded = false;
      this.is_super = false;
    },
    setTokenForActiveRoute(token: string) {
      const activeRouteId = localStorage.getItem('activeRouteId');
      if (activeRouteId) {
        this.setTokenForRoute(activeRouteId, token);
        this.token = this.routeTokens[activeRouteId] ?? `Bearer ${token}`;
      } else {
        this.token = `Bearer ${token}`;
      }
      this.userInfoLoaded = false;
      this.is_super = false;
    },
    useTokenForRoute(routeId: string) {
      const t = this.routeTokens[routeId];
      this.token = t ?? '';
      this.userInfoLoaded = false;
      this.is_super = false;
    },
    getRouteToken(routeId: string): string | undefined {
      return this.routeTokens[routeId];
    },
    setAuthArtifactsForRoute(routeId: string, artifacts: API.RouteAuthArtifacts) {
      const current = this.routeAuthArtifacts[routeId] ?? {
        openObserveAuthToken: '',
        rainbondToken: '',
        userInfo: '',
      };
      if (artifacts.openObserveAuthToken) {
        current.openObserveAuthToken = artifacts.openObserveAuthToken;
      }
      if (artifacts.rainbondToken) {
        current.rainbondToken = artifacts.rainbondToken;
      }
      if (artifacts.userInfo) {
        current.userInfo = artifacts.userInfo;
      }
      this.routeAuthArtifacts[routeId] = current;
    },
    updateAuthArtifactsForRoute(routeId: string, artifacts: Partial<API.RouteAuthArtifacts>) {
      const current = this.routeAuthArtifacts[routeId] ?? {
        openObserveAuthToken: '',
        rainbondToken: '',
        userInfo: '',
      };
      if (artifacts.openObserveAuthToken) {
        current.openObserveAuthToken = artifacts.openObserveAuthToken;
      }
      if (artifacts.rainbondToken) {
        current.rainbondToken = artifacts.rainbondToken;
      }
      if (artifacts.userInfo) {
        current.userInfo = artifacts.userInfo;
      }
      this.routeAuthArtifacts[routeId] = current;
    },
    getAuthArtifactsForRoute(routeId: string): API.RouteAuthArtifacts | undefined {
      return this.routeAuthArtifacts[routeId];
    },
    async getUserInfo(){
      // return this.routeAuthArtifacts[routeId]?.userInfo;
      const res = await userInfo();
      const data = res as any;
      if (data?.username) this.username = String(data.username);
      this.pages = Array.isArray(data?.pages) ? data.pages.map((p: any) => String(p)) : [];
      this.is_super = !!data?.is_super;
      this.userInfoLoaded = true;
      return data;
    },

    /**
     * 确保用户信息只请求一次（首屏/多次路由守卫/多组件并发时去重）
     * - 允许 pages 为空（表示无权限），但不会因此重复请求
     */
    async ensureUserInfoLoaded() {
      // 已加载过就不再请求（即使 pages 为空也视为已加载）
      if (this.userInfoLoaded) return { username: this.username, pages: this.pages, is_super: this.is_super };

      // 没 token 时不请求
      const token = this.token;
      if (!token || token === 'Bearer ' || token === '') {
        return { username: this.username, pages: this.pages, is_super: this.is_super };
      }

      // 用一个全局（store 实例级）in-flight promise 去重
      const self = this as any;
      if (self.__userInfoPromise) return self.__userInfoPromise;

      self.__userInfoPromise = this.getUserInfo()
        .catch((e: unknown) => {
          // 请求失败不标记 loaded，允许后续重试
          this.userInfoLoaded = false;
          throw e;
        })
        .finally(() => {
          self.__userInfoPromise = null;
        });

      return self.__userInfoPromise;
    },
    setUsername(username: string) {
      this.username = username;
    },
    getToken() {
      return this.token;
    },
    getUsername() {
      return this.username;
    },
    async logout() {
      this.token = '';
      this.pages = [];
      this.is_super = false;
      this.userInfoLoaded = false;
      await socketInitializer.checkTokenAndInitialize();
    },
  },
  persist: {
    storage: localStorage,
    // userInfoLoaded 不持久化：确保每次应用启动/刷新时（有 token）都会重新拉取一次 /admins/info
    pick: ['token', 'username', 'pages', 'is_super', 'routeTokens', 'routeAuthArtifacts'],
  },
});
