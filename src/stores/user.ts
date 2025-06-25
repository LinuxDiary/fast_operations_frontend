import { defineStore } from 'pinia'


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
        logout() {
            this.token = ''

        }
    },
    persist: {
        storage: localStorage,
        pick: ['token',],
    },
})