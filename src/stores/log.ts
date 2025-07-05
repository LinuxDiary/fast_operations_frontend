import { defineStore } from 'pinia'
import { ref } from 'vue'
import {useWebSocket} from "@vueuse/core"
export const useLogStore = defineStore('log', () => {
    const logDrawerVisibel = ref(false)
    


    

    return {logDrawerVisibel}
})
