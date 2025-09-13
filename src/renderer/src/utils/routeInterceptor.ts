import axios from 'axios';
import { useRoutesStore } from '@/stores/routes';
// 路由拦截器，用于在Electron环境中动态切换API请求的baseURL
export class RouteInterceptor {
  private static instance: RouteInterceptor;
  private isElectron: boolean = false;

  private constructor() {
    this.isElectron = !!(window as any).electronAPI;
  }

  public static getInstance(): RouteInterceptor {
    if (!RouteInterceptor.instance) {
      RouteInterceptor.instance = new RouteInterceptor();
    }
    return RouteInterceptor.instance;
  }

  // 获取当前激活的路由（从localStorage获取）
  private getCurrentRoute() {
    if (!this.isElectron) return null;

    try {
      const savedRoutes = localStorage.getItem('routes');
      const savedActiveRouteId = localStorage.getItem('activeRouteId');

      if (savedRoutes && savedActiveRouteId) {
        const routes = JSON.parse(savedRoutes);
        const activeRoute = routes.find((route: any) => route.id === savedActiveRouteId);
        if (activeRoute) {
          return activeRoute;
        }
      }
    } catch (error) {
      console.error('从localStorage获取路由失败:', error);
    }

    console.log('未找到激活的路由配置');
    return null;
  }

  // 设置当前路由（通过routes store）
  public setCurrentRoute(route: any) {
    if (this.isElectron) {
      try {
        const routesStore = useRoutesStore();
        routesStore.switchRoute(route.id);
      } catch (error) {
        console.error('设置当前路由失败:', error);
      }
    }
  }

  // 获取当前应该使用的baseURL
  public getBaseURL(): string {
    // 只在Electron环境中使用自定义路由
    if (this.isElectron) {
      const currentRoute = this.getCurrentRoute();

      if (currentRoute && currentRoute.baseUrl) {
        return currentRoute.baseUrl + '/api';
      }

      // 如果没有找到路由配置，尝试使用环境变量作为默认值
      if (import.meta.env.VITE_API_BASE_URL) {
        return import.meta.env.VITE_API_BASE_URL + '/api';
      }
    }

    // 浏览器环境或没有自定义路由时使用默认配置
    if (import.meta.env.DEV) {
      return '/api';
    }
    return import.meta.env.VITE_API_BASE_URL + '/api';
  }

  // 获取当前WebSocket URL
  public getWebSocketURL(): string {
    // 只在Electron环境中使用自定义路由
    if (this.isElectron) {
      const currentRoute = this.getCurrentRoute();
      if (currentRoute && currentRoute.wsUrl) {
        return currentRoute.wsUrl;
      }
    }

    // 浏览器环境或没有自定义路由时使用默认配置
    return import.meta.env.VITE_WS_URL || 'ws://localhost:8080';
  }

  // 应用路由拦截器到axios实例
  public applyToAxios(axiosInstance: any) {
    // 请求拦截器
    axiosInstance.interceptors.request.use(
      (config: any) => {
        // 动态设置baseURL
        config.baseURL = this.getBaseURL();
        return config;
      },
      (error: any) => {
        return Promise.reject(error);
      }
    );
  }

  // 测试路由连接
  public async testConnection(baseUrl: string): Promise<number> {
    const startTime = Date.now();

    const testInstance = axios.create({
      baseURL: baseUrl,
      timeout: 5000,
    });
    try {
      // 创建一个临时的axios实例用于测试

      // 尝试发送一个简单的请求来测试连接
      await testInstance.get('/api/ping');

      return Date.now() - startTime;
    } catch  (error:any){
      if(error.response.status === 404) {
          return Date.now() - startTime;
      }else {
        return 0; // 连接失败
      }
    }
  }
}

// 导出单例实例
export const routeInterceptor = RouteInterceptor.getInstance();

// 导出测试连接的便捷函数
export const testRouteConnection = (baseUrl: string): Promise<number> => {
  return routeInterceptor.testConnection(baseUrl);
};
