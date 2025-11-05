import axios, { AxiosInstance } from 'axios';

// 轻量级 HTTP 客户端：不使用全局拦截器，专用于外部服务（如 GitLab）
const rawRequest: AxiosInstance = axios.create({
  // 不设置 baseURL，调用端传入完整 URL
  timeout: 15000,
});

export { rawRequest };