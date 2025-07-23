import axios,  {type AxiosInstance,type AxiosRequestConfig,type AxiosResponse, AxiosError, type InternalAxiosRequestConfig } from 'axios';

/**
 * HTTP响应数据接口
 */
export interface ApiResponse<T = any> {
  code: number | string;
  message?: string;
  msg?: string;
  data: T;
}

/**
 * HTTP客户端配置接口
 */
export interface HttpClientConfig {
  baseURL: string;
  timeout?: number;
  headers?: Record<string, string>;
  withCredentials?: boolean;
}

/**
 * 请求拦截器配置
 */
export interface RequestInterceptorConfig {
  onFulfilled?: (config: InternalAxiosRequestConfig) => InternalAxiosRequestConfig | Promise<InternalAxiosRequestConfig>;
  onRejected?: (error: any) => any;
}

/**
 * 响应拦截器配置
 */
export interface ResponseInterceptorConfig {
  onFulfilled?: (response: AxiosResponse) => any;
  onRejected?: (error: AxiosError) => any;
}

/**
 * 抽象HTTP客户端基类
 */
export abstract class BaseHttpClient {
  protected axiosInstance: AxiosInstance;
  protected config: HttpClientConfig;

  constructor(config: HttpClientConfig) {
    this.config = config;
    this.axiosInstance = axios.create({
      baseURL: config.baseURL,
      timeout: config.timeout || 60000,
      headers: config.headers || {},
      withCredentials: config.withCredentials || false,
    });

    this.setupInterceptors();
  }

  /**
   * 设置拦截器（抽象方法，由子类实现）
   */
  protected abstract setupInterceptors(): void;

  /**
   * 获取基础URL（抽象方法，由子类实现）
   */
  protected abstract getBaseURL(): string;

  /**
   * 处理请求错误（抽象方法，由子类实现）
   */
  protected abstract handleRequestError(error: any): void;

  /**
   * 处理响应错误（抽象方法，由子类实现）
   */
  protected abstract handleResponseError(error: AxiosError): void;

  /**
   * 处理认证失败（抽象方法，由子类实现）
   */
  protected abstract handleAuthenticationFailure(error: AxiosError): void;

  /**
   * 获取请求头（抽象方法，由子类实现）
   */
  protected abstract getRequestHeaders(config: InternalAxiosRequestConfig): Record<string, string>;

  /**
   * 验证响应数据（抽象方法，由子类实现）
   */
  protected abstract validateResponse(response: AxiosResponse): boolean;

  /**
   * 处理响应数据（抽象方法，由子类实现）
   */
  protected abstract processResponseData(response: AxiosResponse): any;

  /**
   * GET请求
   */
  public get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return this.axiosInstance.get(url, config);
  }

  /**
   * POST请求
   */
  public post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    return this.axiosInstance.post(url, data, config);
  }

  /**
   * PUT请求
   */
  public put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    return this.axiosInstance.put(url, data, config);
  }

  /**
   * DELETE请求
   */
  public delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return this.axiosInstance.delete(url, config);
  }

  /**
   * PATCH请求
   */
  public patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    return this.axiosInstance.patch(url, data, config);
  }

  /**
   * 通用请求方法
   */
  public request<T = any>(config: AxiosRequestConfig): Promise<T> {
    return this.axiosInstance.request(config);
  }

  /**
   * 添加请求拦截器
   */
  public addRequestInterceptor(config: RequestInterceptorConfig): number {
    return this.axiosInstance.interceptors.request.use(
      config.onFulfilled,
      config.onRejected
    );
  }

  /**
   * 添加响应拦截器
   */
  public addResponseInterceptor(config: ResponseInterceptorConfig): number {
    return this.axiosInstance.interceptors.response.use(
      config.onFulfilled,
      config.onRejected
    );
  }

  /**
   * 移除请求拦截器
   */
  public removeRequestInterceptor(id: number): void {
    this.axiosInstance.interceptors.request.eject(id);
  }

  /**
   * 移除响应拦截器
   */
  public removeResponseInterceptor(id: number): void {
    this.axiosInstance.interceptors.response.eject(id);
  }

  /**
   * 更新配置
   */
  public updateConfig(config: Partial<HttpClientConfig>): void {
    this.config = { ...this.config, ...config };
    
    // 更新axios实例配置
    if (config.baseURL) {
      this.axiosInstance.defaults.baseURL = config.baseURL;
    }
    if (config.timeout) {
      this.axiosInstance.defaults.timeout = config.timeout;
    }
    if (config.headers) {
      this.axiosInstance.defaults.headers = {
        ...this.axiosInstance.defaults.headers,
        ...config.headers
      };
    }
  }

  /**
   * 获取当前配置
   */
  public getConfig(): HttpClientConfig {
    return { ...this.config };
  }

  /**
   * 获取axios实例
   */
  public getAxiosInstance(): AxiosInstance {
    return this.axiosInstance;
  }

  /**
   * 取消请求
   */
  public createCancelToken(): {
    token: any;
    cancel: (message?: string) => void;
  } {
    const source = axios.CancelToken.source();
    return {
      token: source.token,
      cancel: source.cancel
    };
  }

  /**
   * 检查是否为取消请求错误
   */
  public isCancel(error: any): boolean {
    return axios.isCancel(error);
  }
}

/**
 * HTTP客户端工厂函数
 */
export function createHttpClient<T extends BaseHttpClient>(
  ClientClass: new (config: HttpClientConfig) => T,
  config: HttpClientConfig
): T {
  return new ClientClass(config);
}