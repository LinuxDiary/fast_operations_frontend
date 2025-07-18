import { defineStore } from 'pinia'

/**
 * 指引管理Store
 * 用于控制全局指引功能的开启和关闭
 */
export const useGuideStore = defineStore('guide', {
    state: () => ({
        // 指引功能是否启用
        isGuideEnabled: false
    }),
    actions: {
        /**
         * 设置指引功能开关状态
         * @param enabled 是否启用指引
         */
        setGuideEnabled(enabled: boolean) {
            this.isGuideEnabled = enabled
        },
        
        /**
         * 获取指引功能开关状态
         * @returns 指引是否启用
         */
        getGuideEnabled(): boolean {
            return this.isGuideEnabled
        },
        
        /**
         * 切换指引功能开关状态
         */
        toggleGuideEnabled() {
            this.isGuideEnabled = !this.isGuideEnabled
        }
    },
    persist: {
        storage: localStorage,
        pick: ['isGuideEnabled']
    }
})