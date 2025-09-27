import { defineStore } from 'pinia';
import { ref } from 'vue';
import { safeSerializeParams } from '@/utils/paramSerializer';

/**
 * 窗口管理Store
 * 封装openDetailWindow方法并记录调用历史
 */
export const useWindowManagerStore = defineStore('windowManager', () => {
  // 窗口调用历史记录
  const callHistory = ref<WindowCallRecord[]>([]);

  // 最大历史记录数量
  const MAX_HISTORY_SIZE = 50;

  /**
   * 生成唯一ID
   */
  const generateId = (): string => {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  /**
   * 格式化时间
   */
  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  /**
   * 添加调用记录
   */
  const addCallRecord = (params: OpenDetailWindowParams): void => {
    const timestamp = Date.now();
    const safeParams = safeSerializeParams(params.params) as Record<string, unknown>;
    const record: WindowCallRecord = {
      id: generateId(),
      windowId: params.windowId,
      component: params.component,
      title: params.title,
      params: safeParams,
      timestamp,
      callTime: formatTime(timestamp),
    };

    // 检查是否存在重复记录（相同component和params），如果存在则移除
    const existingIndex = callHistory.value.findIndex(
      item => item.component === params.component && JSON.stringify(item.params) === JSON.stringify(safeParams)
    );

    if (existingIndex !== -1) {
      callHistory.value.splice(existingIndex, 1);
    }

    // 添加到历史记录开头
    callHistory.value.unshift(record);

    // 限制历史记录数量，当达到50条时删除最早的10条
    if (callHistory.value.length >= MAX_HISTORY_SIZE) {
      callHistory.value = callHistory.value.slice(0, MAX_HISTORY_SIZE - 10);
    }

    // 保存到localStorage
    saveHistoryToStorage();
  };

  /**
   * 保存历史记录到localStorage
   */
  const saveHistoryToStorage = (): void => {
    try {
      localStorage.setItem('windowCallHistory', JSON.stringify(callHistory.value));
    } catch (error) {
      console.error('保存窗口调用历史失败:', error);
    }
  };

  /**
   * 从localStorage加载历史记录
   */
  const loadHistoryFromStorage = (): void => {
    try {
      const stored = localStorage.getItem('windowCallHistory');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          callHistory.value = parsed;
        }
      }
    } catch (error) {
      console.error('加载窗口调用历史失败:', error);
      callHistory.value = [];
    }
  };

  /**
   * 清空历史记录
   */
  const clearHistory = (): void => {
    callHistory.value = [];
    localStorage.removeItem('windowCallHistory');
  };

  /**
   * 删除指定的历史记录
   */
  const removeCallHistory = (id: string): void => {
    callHistory.value = callHistory.value.filter(record => record.id !== id);
    saveHistoryToStorage();
  };

  /**
   * 获取最近使用的窗口记录
   */
  const getRecentWindows = (limit: number = 10): WindowCallRecord[] => {
    return callHistory.value.slice(0, limit);
  };

  /**
   * 根据组件类型获取历史记录
   */
  const getHistoryByComponent = (component: string): WindowCallRecord[] => {
    return callHistory.value.filter(record => record.component === component);
  };

  /**
   * 封装的openDetailWindow方法
   * 在调用原方法的同时记录调用历史
   */
  const openDetailWindow = async (params: OpenDetailWindowParams): Promise<OpenDetailWindowResult> => {
    try {
      // 检查electronAPI是否可用
      if (!window.electronAPI || !window.electronAPI.openDetailWindow) {
        throw new Error('electronAPI.openDetailWindow 不可用');
      }

      // 安全序列化参数
      const safeParams: OpenDetailWindowParams = {
        ...params,
        params: safeSerializeParams(params.params) as Record<string, unknown>
      };

      // 记录调用历史
      addCallRecord(safeParams);

      // 调用原方法
      const result = await window.electronAPI.openDetailWindow(safeParams);

      return result;
    } catch (error) {
      console.error('打开详情窗口失败:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误',
      };
    }
  };

  /**
   * 重新打开历史窗口
   */
  const reopenWindow = async (record: WindowCallRecord): Promise<OpenDetailWindowResult> => {
    const params: OpenDetailWindowParams = {
      windowId: record.windowId,
      component: record.component,
      title: record.title,
      params: record.params,
    };

    return await openDetailWindow(params);
  };

  // 初始化时加载历史记录
  loadHistoryFromStorage();

  return {
    // 状态
    callHistory,

    // 方法
    openDetailWindow,
    reopenWindow,
    getRecentWindows,
    getHistoryByComponent,
    clearHistory,
    removeCallHistory,
    addCallRecord,
    loadHistoryFromStorage,
  };
});
