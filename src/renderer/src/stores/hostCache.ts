import { defineStore } from 'pinia';
import { ref } from 'vue';
import { host, ec2instance } from '@/api';

export interface HostItem {
  id: string;
  name: string;
  [key: string]: any;
}

export interface CloudHostItem {
  id: string;
  name?: string;
  instance_id?: string;
  [key: string]: any;
}

export const useHostCacheStore = defineStore('hostCache', () => {
  // 缓存数据
  const hostList = ref<HostItem[]>([]);
  const cloudHostList = ref<CloudHostItem[]>([]);

  // 缓存时间戳
  const hostListTimestamp = ref<number>(0);
  const cloudHostListTimestamp = ref<number>(0);

  // 缓存有效期（20秒）
  const CACHE_DURATION = 20 * 1000;

  // 检查缓存是否有效
  const isCacheValid = (timestamp: number): boolean => {
    return Date.now() - timestamp < CACHE_DURATION;
  };

  // 获取服务器列表
  const getHostList = async (): Promise<HostItem[]> => {
    if (isCacheValid(hostListTimestamp.value) && hostList.value.length > 0) {
      return hostList.value;
    }

    try {
      const res = await host.getList({ all: false, tags: [] });

      hostList.value = res.list || res || [];
      hostListTimestamp.value = Date.now();
      return hostList.value;
    } catch (error) {
      console.error('获取服务器列表失败:', error);
      return hostList.value;
    }
  };

  // 获取云主机列表
  const getCloudHostList = async (): Promise<CloudHostItem[]> => {
    if (isCacheValid(cloudHostListTimestamp.value) && cloudHostList.value.length > 0) {
      return cloudHostList.value;
    }

    try {
      const res = await ec2instance.getList({ page: 1, size: 999 });
      cloudHostList.value = res.list || [];
      cloudHostListTimestamp.value = Date.now();
      return cloudHostList.value;
    } catch (error) {
      console.error('获取云主机列表失败:', error);
      return cloudHostList.value;
    }
  };

  // 获取所有主机数据
  const getAllHostData = async (): Promise<{ hostList: HostItem[]; cloudHostList: CloudHostItem[] }> => {
    const [hosts, cloudHosts] = await Promise.all([getHostList(), getCloudHostList()]);

    return {
      hostList: hosts,
      cloudHostList: cloudHosts,
    };
  };

  // 清除缓存
  const clearCache = () => {
    hostList.value = [];
    cloudHostList.value = [];
    hostListTimestamp.value = 0;
    cloudHostListTimestamp.value = 0;
  };

  // 强制刷新缓存
  const refreshCache = async () => {
    clearCache();
    return await getAllHostData();
  };

  return {
    hostList,
    cloudHostList,
    getHostList,
    getCloudHostList,
    getAllHostData,
    clearCache,
    refreshCache,
    isCacheValid: (type: 'host' | 'cloudHost') => {
      const timestamp = type === 'host' ? hostListTimestamp.value : cloudHostListTimestamp.value;
      return isCacheValid(timestamp);
    },
  };
});
