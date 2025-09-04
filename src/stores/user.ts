import { defineStore } from 'pinia';
import { socketInitializer } from '@/utils/socketInit';

export const useUserStore = defineStore('user', {
  state: () => ({
    token: '',
    username: '',
  }),
  actions: {
    setToken(token: string) {
      this.token = `Bearer ${token}`;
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
      // 断开Socket连接
      await socketInitializer.checkTokenAndInitialize();
    },
  },
  persist: {
    storage: localStorage,
    pick: ['token', 'username'],
  },
});
