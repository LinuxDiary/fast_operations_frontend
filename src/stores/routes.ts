import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { envManager } from '@/utils/envManager'

// 线路接口定义
export interface RouteItem {
  id: string
  name: string
  baseUrl: string
  wsUrl: string
  isActive: boolean
  delayTime: number
  lastChecked: number
}

export const useRoutesStore = defineStore('routes', () => {
  // 状态
  const routes = ref<RouteItem[]>([])
  const initialized = ref(false)

  // 计算属性
  const activeRoute = computed(() => routes.value.find(route => route.isActive))

  // 从环境变量生成默认线路配置
  const generateDefaultRoutes = (): RouteItem[] => {
    const defaultRoutes: RouteItem[] = []

    // 从环境变量获取默认配置
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL
    const wsUrl = import.meta.env.VITE_WS_URL

    if (apiBaseUrl) {
      defaultRoutes.push({
        id: 'default',
        name: '默认线路',
        baseUrl: apiBaseUrl,
        wsUrl: wsUrl || 'ws://localhost:8080',
        isActive: true,
        delayTime: 0,
        lastChecked: 0
      })
    }

    // 如果没有环境变量配置，创建一个示例配置
    if (defaultRoutes.length === 0) {
      defaultRoutes.push({
        id: 'example',
        name: '默认线路',
        baseUrl: apiBaseUrl || 'http://localhost:8080',
        wsUrl: wsUrl || 'ws://localhost:8080',
        isActive: true,
        delayTime: 0,
        lastChecked: 0
      })
    }

    return defaultRoutes
  }

  // 初始化线路数据
  const initRoutes = () => {
    if (initialized.value) return

    try {
      // 尝试从localStorage加载保存的线路
      const savedRoutes = localStorage.getItem('routes')
      const savedActiveRouteId = localStorage.getItem('activeRouteId')

      if (savedRoutes) {
        const parsedRoutes = JSON.parse(savedRoutes)
        if (Array.isArray(parsedRoutes) && parsedRoutes.length > 0) {
          routes.value = parsedRoutes

          // 恢复激活状态
          if (savedActiveRouteId) {
            routes.value.forEach(route => {
              route.isActive = route.id === savedActiveRouteId
            })
          }

          // 确保至少有一个激活的线路
          if (!routes.value.some(route => route.isActive)) {
            routes.value[0].isActive = true
          }

          initialized.value = true
          return
        }
      }

      // 如果没有保存的数据，使用默认配置
      routes.value = generateDefaultRoutes()
      saveToStorage()

    } catch (error) {
      console.error('初始化线路配置失败:', error)
      // 出错时使用默认配置
      routes.value = generateDefaultRoutes()
      saveToStorage()
    }

    initialized.value = true
    
    // 初始化环境变量管理器
    const currentActiveRoute = activeRoute.value
    if (currentActiveRoute) {
      const isElectron = !!(window as any).electronAPI
      if (isElectron) {
        envManager.setApiBaseUrl(currentActiveRoute.baseUrl)
        if (currentActiveRoute.wsUrl) {
          envManager.setWsUrl(currentActiveRoute.wsUrl)
        }
      }
    }
  }

  // 保存到localStorage
  const saveToStorage = () => {
    try {
      localStorage.setItem('routes', JSON.stringify(routes.value))
      const activeRouteId = activeRoute.value?.id
      if (activeRouteId) {
        localStorage.setItem('activeRouteId', activeRouteId)
      }
    } catch (error) {
      console.error('保存线路配置失败:', error)
    }
  }

  // 添加线路
  const addRoute = (routeData: Omit<RouteItem, 'id' | 'isActive' | 'delayTime' | 'lastChecked'>) => {
    const newRoute: RouteItem = {
      id: Date.now().toString(),
      ...routeData,
      isActive: false,
      delayTime: 0,
      lastChecked: 0
    }

    routes.value.push(newRoute)
    saveToStorage()
    return newRoute
  }

  // 更新线路
  const updateRoute = (id: string, updates: Partial<Omit<RouteItem, 'id'>>) => {
    const route = routes.value.find(r => r.id === id)
    if (route) {
      Object.assign(route, updates)
      saveToStorage()
      return true
    }
    return false
  }

  // 删除线路
  const removeRoute = (id: string) => {
    const index = routes.value.findIndex(r => r.id === id)
    if (index > -1) {
      const deletedRoute = routes.value[index]
      routes.value.splice(index, 1)

      // 如果删除的是激活线路，激活第一个线路
      if (deletedRoute.isActive && routes.value.length > 0) {
        routes.value[0].isActive = true
      }

      saveToStorage()
      return true
    }
    return false
  }

  // 切换激活线路
  const switchRoute = (id: string) => {
    routes.value.forEach(route => {
      route.isActive = route.id === id
    })
    saveToStorage()
    return activeRoute.value
  }

  // 更新线路延迟
  const updateRouteDelay = (id: string, delayTime: number) => {
    const route = routes.value.find(r => r.id === id)
    if (route) {
      route.delayTime = delayTime
      route.lastChecked = Date.now()
      saveToStorage()
    }
  }

  // 获取线路显示名称
  const getRouteName = (route: RouteItem) => {
    return route.name
  }

  // 重置为默认配置
  const resetToDefault = () => {
    routes.value = generateDefaultRoutes()
    saveToStorage()
  }

  return {
    // 状态
    routes,
    initialized,

    // 计算属性
    activeRoute,

    // 方法
    initRoutes,
    addRoute,
    updateRoute,
    removeRoute,
    switchRoute,
    updateRouteDelay,
    getRouteName,
    resetToDefault,
    saveToStorage
  }
})
