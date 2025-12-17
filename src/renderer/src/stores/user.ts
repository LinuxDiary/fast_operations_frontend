import { defineStore } from 'pinia';
import { socketInitializer } from '@/utils/socketInit';

export const useUserStore = defineStore('user', {
  state: () => ({
    token: '',
    username: '',
    routeTokens: {} as Record<string, string>,
    routeAuthArtifacts: {} as Record<string, API.RouteAuthArtifacts>,
  }),
  actions: {
    setToken(token: string) {
      this.token = `Bearer ${token}`;
    },
    setTokenForRoute(routeId: string, token: string) {
      this.routeTokens[routeId] = `Bearer ${token}`;
    },
    setTokenForActiveRoute(token: string) {
      const activeRouteId = localStorage.getItem('activeRouteId');
      if (activeRouteId) {
        this.setTokenForRoute(activeRouteId, token);
        this.token = this.routeTokens[activeRouteId] ?? `Bearer ${token}`;
      } else {
        this.token = `Bearer ${token}`;
      }
    },
    useTokenForRoute(routeId: string) {
      const t = this.routeTokens[routeId];
      this.token = t ?? '';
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
      await socketInitializer.checkTokenAndInitialize();
    },
  },
  persist: {
    storage: localStorage,
    pick: ['token', 'username', 'routeTokens', 'routeAuthArtifacts'],
  },
});
