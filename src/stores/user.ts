import { defineStore } from 'pinia'
import { socketInitializer } from '@/utils/socketInit'

export const useUserStore = defineStore('user', {
    state: () => ({
        token: ''
    }),
    actions: {
        setToken(token: string) {
            this.token = `Bearer ${token}`
        },
        getToken() {
            return this.token
        },
        async logout() {
            this.token = ''
            // 断开Socket连接
            await socketInitializer.checkTokenAndInitialize()
        }
    },
    persist: {
        storage: localStorage,
        pick: ['token',],
    },
})