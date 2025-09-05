// 环境变量管理器，用于动态修改和获取环境变量
class EnvManager {
  private static instance: EnvManager
  private overrides: Record<string, string> = {}
  private isElectron: boolean = false

  private constructor() {
    this.isElectron = !!(window as any).electronAPI
    this.loadOverrides()
  }

  public static getInstance(): EnvManager {
    if (!EnvManager.instance) {
      EnvManager.instance = new EnvManager()
    }
    return EnvManager.instance
  }

  // 从localStorage加载覆盖的环境变量
  private loadOverrides() {
    if (this.isElectron) {
      try {
        const saved = localStorage.getItem('env_overrides')
        if (saved) {
          this.overrides = JSON.parse(saved)
        }
      } catch (error) {
        console.error('加载环境变量覆盖失败:', error)
      }
    }
  }

  // 保存覆盖的环境变量到localStorage
  private saveOverrides() {
    if (this.isElectron) {
      try {
        localStorage.setItem('env_overrides', JSON.stringify(this.overrides))
      } catch (error) {
        console.error('保存环境变量覆盖失败:', error)
      }
    }
  }

  // 设置环境变量覆盖值
  public setEnv(key: string, value: string) {
    if (this.isElectron) {
      this.overrides[key] = value
      this.saveOverrides()
      
      // 通知其他窗口环境变量已更新
      this.notifyOtherWindows(key, value)
    }
  }

  // 获取环境变量值（优先使用覆盖值）
  public getEnv(key: string): string {
    // 在Electron环境中，优先使用覆盖值
    if (this.isElectron && this.overrides[key]) {
      return this.overrides[key]
    }
    
    // 否则使用原始环境变量
    return (import.meta.env as any)[key] || ''
  }

  // 获取VITE_API_BASE_URL
  public getApiBaseUrl(): string {
    return this.getEnv('VITE_API_BASE_URL')
  }

  // 获取VITE_WS_URL
  public getWsUrl(): string {
    return this.getEnv('VITE_WS_URL')
  }

  // 设置API基础URL
  public setApiBaseUrl(url: string) {
    this.setEnv('VITE_API_BASE_URL', url)
  }

  // 设置WebSocket URL
  public setWsUrl(url: string) {
    this.setEnv('VITE_WS_URL', url)
  }

  // 通知其他窗口环境变量已更新
  private notifyOtherWindows(key: string, value: string) {
    // 通过localStorage事件通知其他窗口
    const event = new CustomEvent('env-updated', {
      detail: { key, value }
    })
    window.dispatchEvent(event)
    
    // 也可以通过localStorage事件
    localStorage.setItem('env_update_trigger', JSON.stringify({
      key,
      value,
      timestamp: Date.now()
    }))
  }

  // 监听环境变量更新
  public onEnvUpdate(callback: (key: string, value: string) => void) {
    // 监听自定义事件
    window.addEventListener('env-updated', (event: any) => {
      const { key, value } = event.detail
      callback(key, value)
    })

    // 监听localStorage变化（用于跨窗口通信）
    window.addEventListener('storage', (event) => {
      if (event.key === 'env_update_trigger' && event.newValue) {
        try {
          const { key, value } = JSON.parse(event.newValue)
          // 更新本地覆盖值
          this.overrides[key] = value
          callback(key, value)
        } catch (error) {
          console.error('处理环境变量更新事件失败:', error)
        }
      }
    })
  }

  // 重置所有覆盖
  public resetOverrides() {
    if (this.isElectron) {
      this.overrides = {}
      localStorage.removeItem('env_overrides')
      localStorage.removeItem('env_update_trigger')
    }
  }

  // 获取所有覆盖的环境变量
  public getAllOverrides(): Record<string, string> {
    return { ...this.overrides }
  }
}

// 导出单例实例
export const envManager = EnvManager.getInstance()

// 创建一个代理对象来替代import.meta.env
export const env = new Proxy(import.meta.env, {
  get(target, prop: string) {
    // 优先从envManager获取
    const value = envManager.getEnv(prop)
    return value || target[prop]
  }
})

// 便捷方法
export const getApiBaseUrl = () => envManager.getApiBaseUrl()
export const getWsUrl = () => envManager.getWsUrl()
export const setApiBaseUrl = (url: string) => envManager.setApiBaseUrl(url)
export const setWsUrl = (url: string) => envManager.setWsUrl(url)