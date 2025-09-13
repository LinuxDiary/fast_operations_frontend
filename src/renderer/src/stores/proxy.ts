import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

// 代理配置接口
export interface ProxyConfig {
  enabled: boolean;
  type: 'http' | 'https' | 'socks5';
  host: string;
  port: number;
  username?: string;
  password?: string;
  bypass: string[];
}

// 默认代理配置
const defaultProxyConfig: ProxyConfig = {
  enabled: false,
  type: 'http',
  host: '',
  port: 8080,
  username: '',
  password: '',
  bypass: ['localhost', '127.0.0.1', '*.local'],
};

export const useProxyStore = defineStore(
  'proxy',
  () => {
    // 代理配置状态
    const proxyConfig = ref<ProxyConfig>({ ...defaultProxyConfig });

    // 计算属性：是否启用代理
    const isProxyEnabled = computed(() => proxyConfig.value.enabled);

    // 计算属性：代理URL
    const proxyUrl = computed(() => {
      if (!proxyConfig.value.enabled || !proxyConfig.value.host || !proxyConfig.value.port) {
        return null;
      }

      const { type, host, port, username, password } = proxyConfig.value;
      if (username && password) {
        return `${type}://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}:${port}`;
      }
      return `${type}://${host}:${port}`;
    });

    // 从localStorage加载配置
    const loadProxyConfig = () => {
      try {
        const saved = localStorage.getItem('proxySettings');
        if (saved) {
          const config = JSON.parse(saved);
          // 合并配置，确保所有字段都存在
          proxyConfig.value = {
            ...defaultProxyConfig,
            ...config,
            bypass: Array.isArray(config.bypass) ? config.bypass : defaultProxyConfig.bypass,
          };
          console.log('代理配置已从localStorage加载:', proxyConfig.value);
        }
      } catch (error) {
        console.error('加载代理配置失败:', error);
        proxyConfig.value = { ...defaultProxyConfig };
      }
    };

    // 保存配置到localStorage
    const saveProxyConfig = () => {
      try {
        localStorage.setItem('proxySettings', JSON.stringify(proxyConfig.value));
        console.log('代理配置已保存到localStorage:', proxyConfig.value);
      } catch (error) {
        console.error('保存代理配置失败:', error);
        throw error;
      }
    };

    // 更新代理配置
    const updateProxyConfig = (newConfig: Partial<ProxyConfig>) => {
      const oldConfig = { ...proxyConfig.value };
      proxyConfig.value = { ...proxyConfig.value, ...newConfig };

      // 自动保存
      saveProxyConfig();

      // 返回是否发生变化
      return JSON.stringify(oldConfig) !== JSON.stringify(proxyConfig.value);
    };

    // 启用代理
    const enableProxy = () => {
      return updateProxyConfig({ enabled: true });
    };

    // 禁用代理
    const disableProxy = () => {
      return updateProxyConfig({ enabled: false });
    };

    // 重置配置
    const resetProxyConfig = () => {
      proxyConfig.value = { ...defaultProxyConfig };
      saveProxyConfig();
    };

    // 验证配置
    const validateProxyConfig = () => {
      const { host, port } = proxyConfig.value;

      if (!host || !host.trim()) {
        return { valid: false, message: '代理地址不能为空' };
      }

      if (!port || port < 1 || port > 65535) {
        return { valid: false, message: '端口号必须在1-65535之间' };
      }

      return { valid: true, message: '配置验证通过' };
    };

    // 获取用于Electron的配置格式
    const getElectronConfig = () => {
      if (!proxyConfig.value.enabled) {
        return { enabled: false };
      }

      return {
        enabled: true,
        type: proxyConfig.value.type,
        host: proxyConfig.value.host,
        port: proxyConfig.value.port,
        username: proxyConfig.value.username || undefined,
        password: proxyConfig.value.password || undefined,
        bypass: proxyConfig.value.bypass.filter(item => item.trim()),
      };
    };

    // 获取用于测试的配置格式
    const getTestConfig = () => {
      return {
        type: proxyConfig.value.type,
        host: proxyConfig.value.host,
        port: proxyConfig.value.port,
        username: proxyConfig.value.username || undefined,
        password: proxyConfig.value.password || undefined,
      };
    };

    return {
      // 状态
      proxyConfig,

      // 计算属性
      isProxyEnabled,
      proxyUrl,

      // 方法
      loadProxyConfig,
      saveProxyConfig,
      updateProxyConfig,
      enableProxy,
      disableProxy,
      resetProxyConfig,
      validateProxyConfig,
      getElectronConfig,
      getTestConfig,
    };
  },
  {
    persist: {
      key: 'proxy-store',
      storage: localStorage,
      paths: ['proxyConfig'],
    },
  }
);
