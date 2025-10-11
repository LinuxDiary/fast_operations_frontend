import axios from 'axios';
import { ElLoading, ElMessage } from 'element-plus';
import type { AxiosInstance } from 'axios';
import router from '@/router/index.ts';
import { useUserStore } from '@/stores/user';
import { routeInterceptor } from '@/utils/routeInterceptor';

// 防抖变量，避免重复显示登录超时提示
let loginTimeoutMessageShown = false;
let loginTimeoutTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * 显示登录超时提示（带防抖功能）
 */
const showLoginTimeoutMessage = (error: any) => {
  // console.log(error)
  if (!loginTimeoutMessageShown) {
    loginTimeoutMessageShown = true;
    const msg =
      /Invalid .* token/.test(error.response.data.message) || /.* token expired/.test(error.response.data.message)
        ? '登录超时，请重新登录！'
        : error.response.data.message;
    // if(msg)
    ElMessage.warning(msg);
    
    // 通知主进程登录过期
    if (window.electronAPI) {
      window.electronAPI.notifyLoginExpired();
    }
    
    // 3秒后重置防抖状态
    if (loginTimeoutTimer) {
      clearTimeout(loginTimeoutTimer);
    }
    loginTimeoutTimer = setTimeout(() => {
      loginTimeoutMessageShown = false;
    }, 3000);
  }
};

// function getSimpleTimezoneOffset() {
// 	const offset = new Date().getTimezoneOffset(); // 获取时区偏移，单位是分钟
// 	const hours = Math.floor(Math.abs(offset) / 60);

// 	const sign = offset > 0 ? "-" : "+"; // 确定时区符号
// 	return sign + hours;
// }
const getBaseURL = (): string => {
  //   // 在开发环境下使用代理，生产环境使用环境变量
  // if (import.meta.env.DEV) {
  //   return '/api'
  // }
  // return import.meta.env.VITE_API_BASE_URL + '/api'
  // // // 使用路由拦截器获取baseURL，支持Electron环境下的动态路由切换
  return routeInterceptor.getBaseURL();
};
const service: AxiosInstance = axios.create({
  // baseURL: 'http://test.dev07plugin.com/api/admin',
  baseURL: getBaseURL(),
  timeout: 60 * 1000,
});

// 应用路由拦截器
routeInterceptor.applyToAxios(service);
let loading: any;
const apiUrl = ['/testSendMessage'];
service.interceptors.request.use(config => {
  // 如果是 FormData，不设置 Content-Type，让浏览器自动设置
  // console.log('config.baseURL,getBaseURL()',config.baseURL,getBaseURL())
  const store = useUserStore();
  if (!(config.data instanceof FormData)) {
    config.headers['Content-Type'] = config.headers['Content-Type'] ?? `application/json;charset=UTF-8`;
  }
  config.headers['Authorization'] = config.headers['token'] ?? store.token;
  if (config?.url && apiUrl.includes(config?.url)) {
    loading = ElLoading.service({
      lock: true,
      text: 'Loading',
      body: true,
      background: 'rgba(0, 0, 0, 0.7)',
    });
  }
  return config;
});

service.interceptors.response.use(
  (response: { config: any; data: any; headers: any }) => {
    const { data } = response;
    // if (config.responseType == 'blob') return Promise.resolve(data);
    if (loading) loading.close();
    if (data.code == 401) {
      ElMessage.warning('登录超时，请重新登录！');
      
      // 通知主进程登录过期
      if (window.electronAPI) {
        window.electronAPI.notifyLoginExpired();
      } else {
        // 如果不在Electron环境中，直接跳转
        router.push({
          path: '/login',
        });
      }
      return Promise.reject(data);
    }
    // if(response)
    if (
      response.headers['content-type'] === 'application/zip' ||
      response.headers['content-type'] === 'application/x-pem-file'
    ) {
      console.error(data);

      return Promise.resolve(data);
    }
    if (response.config.responseType == 'blob') {
      return Promise.resolve(data);
    }
    if (![1, 200, '1', '200'].includes(data.code)) {
      ElMessage.warning(data.message ?? data.msg ?? data.data.msg ?? data.data.message);
      return Promise.reject(data);
    }

    return Promise.resolve(data.data);
  },
  async error => {
    if (error.status === 401) {
      // 使用防抖机制避免重复提示
      showLoginTimeoutMessage(error);
      await useUserStore().logout();
      
      // 在Electron环境中，主进程会处理跳转，否则直接跳转
      if (!window.electronAPI) {
        router.push({
          path: '/login',
        });
      }
    } else {
      ElMessage.warning(error.response.data.message ?? error.msg ?? error.data.msg ?? error.data.message);
      return Promise.reject(error);
    }
  }
);

export default service;
