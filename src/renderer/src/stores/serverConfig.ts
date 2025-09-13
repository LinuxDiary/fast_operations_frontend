import { defineStore } from 'pinia';
import { ref } from 'vue';

export interface ServerConfig {
  host: string;
  port: number;
  username: string;
  authType: 'password' | 'key';
  password: string;
  keyFile: string;
  appFile: string;
  savePassword: boolean;
}

const DEFAULT_CONFIG: ServerConfig = {
  host: '',
  port: 22,
  username: 'root',
  authType: 'password',
  password: '',
  keyFile: '',
  appFile: '',
  savePassword: false,
};

const STORAGE_KEY = 'server-config';

export const useServerConfigStore = defineStore('serverConfig', () => {
  const config = ref<ServerConfig>({ ...DEFAULT_CONFIG });

  // 从localStorage加载配置
  const loadConfig = () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsedConfig = JSON.parse(stored);
        // 合并配置，确保所有字段都存在
        config.value = { ...DEFAULT_CONFIG, ...parsedConfig };
      }
    } catch (error) {
      console.error('加载服务器配置失败:', error);
      config.value = { ...DEFAULT_CONFIG };
    }
  };

  // 保存配置到localStorage
  const saveConfig = () => {
    try {
      // 根据savePassword选项决定是否保存密码
      const configToSave = {
        ...config.value,
        password: config.value.savePassword ? config.value.password : '', // 根据选项决定是否保存密码
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(configToSave));
    } catch (error) {
      console.error('保存服务器配置失败:', error);
    }
  };

  // 更新配置
  const updateConfig = (newConfig: Partial<ServerConfig>) => {
    config.value = { ...config.value, ...newConfig };
    saveConfig();
  };

  // 重置配置
  const resetConfig = () => {
    config.value = { ...DEFAULT_CONFIG };
    localStorage.removeItem(STORAGE_KEY);
  };

  // 获取配置的副本
  const getConfig = (): ServerConfig => {
    return { ...config.value };
  };

  // 初始化时加载配置
  loadConfig();

  return {
    config,
    loadConfig,
    saveConfig,
    updateConfig,
    resetConfig,
    getConfig,
  };
});
