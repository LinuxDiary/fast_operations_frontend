import { AxiosError } from 'axios'
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { ElLoading, ElMessage } from 'element-plus'
import { BaseHttpClient } from '../base/httpClient'
import type { HttpClientConfig } from '../base/httpClient'
import router from '@/router/index'
import { useUserStore } from '@/stores/user'

/**
 * API客户端配置接口
 */
export interface ApiClientConfig extends HttpClientConfig {
  loadingUrls?: string[] // 需要显示loading的URL列表
  enableLoading?: boolean // 是否启用loading
  enableAuth?: boolean // 是否启用认证
}

/**
 * 具体的API客户端实现
 */
export class ApiClient extends BaseHttpClient {
  private loading: any
  private loginTimeoutMessageShown = false
  private loginTimeoutTimer: ReturnType<typeof setTimeout> | null = null
  private apiClientConfig: ApiClientConfig

  constructor(config: ApiClientConfig) {
    super(config)
    this.apiClientConfig = {
      loadingUrls: ['/testSendMessage'],
      enableLoading: true,
      enableAuth: true,
      ...config,
    }
  }

  /**
   * 获取基础URL
   */
  protected getBaseURL(): string {
    // 在开发环境下使用代理，生产环境使用环境变量
    if (import.meta.env.DEV) {
      return '/api'
    }
    return import.meta.env.VITE_API_BASE_URL + '/api'
  }

  /**
   * 设置拦截器
   */
  protected setupInterceptors(): void {
    this.setupRequestInterceptor()
    this.setupResponseInterceptor()
  }

  /**
   * 设置请求拦截器
   */
  private setupRequestInterceptor(): void {
    this.axiosInstance.interceptors.request.use(
      (config) => {
        // 设置请求头
        const headers = this.getRequestHeaders(config)
        Object.assign(config.headers || {}, headers)

        // 显示loading
        this.showLoadingIfNeeded(config)

        return config
      },
      (error) => {
        this.handleRequestError(error)
        return Promise.reject(error)
      },
    )
  }

  /**
   * 设置响应拦截器
   */
  private setupResponseInterceptor(): void {
    this.axiosInstance.interceptors.response.use(
      (response) => {
        // 关闭loading
        this.hideLoading()

        // 验证响应
        if (!this.validateResponse(response)) {
          return Promise.reject(response.data)
        }

        // 处理响应数据
        return this.processResponseData(response)
      },
      (error) => {
        // 关闭loading
        this.hideLoading()

        this.handleResponseError(error)
        return Promise.reject(error)
      },
    )
  }

  /**
   * 获取请求头
   */
  protected getRequestHeaders(config: InternalAxiosRequestConfig): Record<string, string> {
    const headers: Record<string, string> = {}

    // 如果是 FormData，不设置 Content-Type，让浏览器自动设置
    if (!(config.data instanceof FormData)) {
      headers['Content-Type'] = (config.headers?.['Content-Type'] ??
        'application/json;charset=UTF-8') as string
    }

    // 添加认证头
    if (this.apiClientConfig.enableAuth) {
      const store = useUserStore()
      headers['Authorization'] = config.headers?.['token'] ?? store.token
    }

    return headers
  }

  /**
   * 验证响应数据
   */
  protected validateResponse(response: AxiosResponse): boolean {
    const { data } = response

    // 处理特殊响应类型
    if (
      response.headers['content-type'] === 'application/zip' ||
      response.config.responseType === 'blob'
    ) {
      return true
    }

    // 验证业务状态码
    if (![1, 200, '1', '200'].includes(data.code)) {
      const message = data.message ?? data.msg ?? data.data?.msg ?? data.data?.message
      ElMessage.warning(message)
      return false
    }

    return true
  }

  /**
   * 处理响应数据
   */
  protected processResponseData(response: AxiosResponse): any {
    const { data } = response

    // 处理特殊响应类型
    if (
      response.headers['content-type'] === 'application/zip' ||
      response.config.responseType === 'blob'
    ) {
      return Promise.resolve(data)
    }

    // 返回业务数据
    return Promise.resolve(data.data)
  }

  /**
   * 处理请求错误
   */
  protected handleRequestError(error: any): void {
    console.error('Request Error:', error)
    ElMessage.error('请求发送失败')
  }

  /**
   * 处理响应错误
   */
  protected handleResponseError(error: AxiosError): void {
    if (error.response?.status === 401) {
      this.handleAuthenticationFailure(error)
    } else {
      const message =
        (error.response?.data as any)?.message ??
        error.message ??
        (error as any).msg ??
        (error as any).data?.msg ??
        (error as any).data?.message ??
        '请求失败'
      ElMessage.warning(message)
    }
  }

  /**
   * 处理认证失败
   */
  protected handleAuthenticationFailure(error: AxiosError): void {
    // 使用防抖机制避免重复提示
    this.showLoginTimeoutMessage(error)

    // 清除用户信息并跳转到登录页
    useUserStore().logout()
    router.push({ path: '/login' })
  }

  /**
   * 显示登录超时提示（带防抖功能）
   */
  private showLoginTimeoutMessage(error: AxiosError): void {
    if (!this.loginTimeoutMessageShown) {
      this.loginTimeoutMessageShown = true

      const responseData = error.response?.data as any
      const msg =
        responseData?.message === 'Invalid user token'
          ? '登录超时，请重新登录！'
          : responseData?.message || '认证失败'

      ElMessage.warning(msg)

      // 3秒后重置防抖状态
      if (this.loginTimeoutTimer) {
        clearTimeout(this.loginTimeoutTimer)
      }
      this.loginTimeoutTimer = setTimeout(() => {
        this.loginTimeoutMessageShown = false
      }, 3000)
    }
  }

  /**
   * 显示loading（如果需要）
   */
  private showLoadingIfNeeded(config: InternalAxiosRequestConfig): void {
    if (!this.apiClientConfig.enableLoading) {
      return
    }

    const url = config.url
    if (url && this.apiClientConfig.loadingUrls?.includes(url)) {
      this.loading = ElLoading.service({
        lock: true,
        text: 'Loading',
        body: true,
        background: 'rgba(0, 0, 0, 0.7)',
      })
    }
  }

  /**
   * 隐藏loading
   */
  private hideLoading(): void {
    if (this.loading) {
      this.loading.close()
      this.loading = null
    }
  }

  /**
   * 更新loading URL列表
   */
  public updateLoadingUrls(urls: string[]): void {
    this.apiClientConfig.loadingUrls = urls
  }

  /**
   * 添加loading URL
   */
  public addLoadingUrl(url: string): void {
    if (!this.apiClientConfig.loadingUrls?.includes(url)) {
      this.apiClientConfig.loadingUrls?.push(url)
    }
  }

  /**
   * 移除loading URL
   */
  public removeLoadingUrl(url: string): void {
    const index = this.apiClientConfig.loadingUrls?.indexOf(url)
    if (index !== undefined && index > -1) {
      this.apiClientConfig.loadingUrls?.splice(index, 1)
    }
  }

  /**
   * 启用/禁用loading
   */
  public setLoadingEnabled(enabled: boolean): void {
    this.apiClientConfig.enableLoading = enabled
  }

  /**
   * 启用/禁用认证
   */
  public setAuthEnabled(enabled: boolean): void {
    this.apiClientConfig.enableAuth = enabled
  }

  /**
   * 获取API客户端配置
   */
  public getApiClientConfig(): ApiClientConfig {
    return { ...this.apiClientConfig }
  }
}

/**
 * 创建默认的API客户端实例
 */
function createDefaultApiClient(): ApiClient {
  const config: ApiClientConfig = {
    baseURL: import.meta.env.DEV ? '/api' : import.meta.env.VITE_API_BASE_URL + '/api',
    timeout: 60 * 1000,
    loadingUrls: ['/testSendMessage'],
    enableLoading: true,
    enableAuth: true,
  }

  return new ApiClient(config)
}

// 导出默认实例
export const apiClient = createDefaultApiClient()

// 导出创建函数
export { createDefaultApiClient }
