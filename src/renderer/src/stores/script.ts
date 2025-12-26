import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { script } from '@/api';
import { ElMessage } from 'element-plus';
import { debounce } from 'lodash-es';
import { Param } from '@/types/indexApi';

interface ScriptItem {
  id: string;
  name: string;
  remark?: string;
  cfid?: string;
  create_time?: string;
  update_time?: string;
  tags?: string[];
  description?: string;
  script_type?: string;
  form_str?: string;
}

interface ScriptState {
  scriptList: ScriptItem[];
  loading: boolean;
  hasMore: boolean;
  total: number;
  pagination: {
    page: number;
    size: number;
  };
  searchKeyword: string;
  lastFetchTime: number;
  cacheExpireTime: number; // 缓存过期时间（毫秒）
}

export const useScriptStore = defineStore('script', () => {
  const CACHE_KEY = 'fastops.scriptListCache.v1';
  const REFRESH_THROTTLE_MS = 10 * 1000; // 多组件并发触发时的去重窗口

  type ScriptCachePayload = {
    list: ScriptItem[];
    lastFetchTime: number;
    lastSelectedScriptId: string;
  };

  const safeLocalStorageGet = (key: string): string | null => {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  const safeLocalStorageSet = (key: string, value: string): void => {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(key, value);
    } catch {
      // ignore
    }
  };

  // 状态
  const scriptList = ref<ScriptItem[]>([]);
  const loading = ref(false);
  const hasMore = ref(true);
  const total = ref(0);
  const searchKeyword = ref('');
  const lastFetchTime = ref(0);
  const lastRequestTime = ref(0); // 用于组件级别的刷新检查
  const lastSelectedScriptId = ref<string>(''); // 记录最近选中的脚本ID
  const cacheExpireTime = 5 * 60 * 1000; // 5分钟缓存

  let cacheHydrated = false;
  let autoRefreshTimer: ReturnType<typeof setInterval> | null = null;

  const hydrateFromCache = () => {
    if (cacheHydrated) return;
    cacheHydrated = true;
    const raw = safeLocalStorageGet(CACHE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as Partial<ScriptCachePayload>;
      if (Array.isArray(parsed.list) && parsed.list.length) {
        scriptList.value = parsed.list as ScriptItem[];
        // 缓存只用于快速展示，total/hasMore 以接口返回为准
        total.value = parsed.list.length;
        hasMore.value = false;
      }
      if (typeof parsed.lastFetchTime === 'number') lastFetchTime.value = parsed.lastFetchTime;
      if (typeof parsed.lastSelectedScriptId === 'string') lastSelectedScriptId.value = parsed.lastSelectedScriptId;
    } catch {
      // ignore
    }
  };

  const persistCache = () => {
    const payload: ScriptCachePayload = {
      list: scriptList.value,
      lastFetchTime: lastFetchTime.value,
      lastSelectedScriptId: lastSelectedScriptId.value,
    };
    safeLocalStorageSet(CACHE_KEY, JSON.stringify(payload));
  };

  const pagination = ref({
    page: 1,
    size: 999, // 增加每页数量，减少请求次数
  });

  // 计算属性
  const isDataFresh = computed(() => {
    return Date.now() - lastFetchTime.value < cacheExpireTime;
  });

  // 当前是否在搜索状态
  const isSearching = computed(() => {
    return !!searchKeyword.value;
  });

  // 获取脚本列表
  const getScriptList = async (reset = false, forceRefresh = false, keyword = '') => {
    hydrateFromCache();

    // 如果有搜索关键词，总是发送请求
    // 如果没有关键词且数据是新鲜的且不是强制刷新，直接返回
    if (!keyword && !forceRefresh && !reset && scriptList.value.length > 0 && isDataFresh.value) {
      return;
    }

    if (loading.value) return;

    try {
      loading.value = true;

      if (reset) {
        pagination.value.page = 1;
      }

      const params: Param.scriptGetListReq = {
        page: pagination.value.page,
        size: pagination.value.size,
      };

      // 如果有搜索关键词，添加到请求参数中
      if (keyword) {
        params.name = keyword;
        params.remark = keyword;
      }

      const res = await script.getList(params);

      if (reset || pagination.value.page === 1) {
        scriptList.value = res.list || [];
      } else {
        scriptList.value.push(...(res.list || []));
      }

      total.value = res.total || 0;
      hasMore.value = scriptList.value.length < total.value;

      // 如果有最近选中的脚本，重新排序到顶部
      if (lastSelectedScriptId.value && (reset || pagination.value.page === 1)) {
        const index = scriptList.value.findIndex(item => item.id === lastSelectedScriptId.value);
        if (index > 0) {
          const selectedScript = scriptList.value.splice(index, 1)[0];
          scriptList.value.unshift(selectedScript);
        }
      }

      // 只有在非搜索状态下才更新缓存时间
      if (!keyword) {
        lastFetchTime.value = Date.now();
        persistCache();
      }
    } catch (error) {
      console.error('获取脚本列表失败:', error);
      ElMessage.error('获取脚本列表失败');
    } finally {
      loading.value = false;
    }
  };

  // 加载更多数据
  const loadMore = async () => {
    if (!hasMore.value || loading.value) return;

    pagination.value.page++;
    await getScriptList(false, false, searchKeyword.value);
  };

  // 搜索脚本（远程搜索）
  const searchScripts = debounce(async (keyword: string) => {
    searchKeyword.value = keyword;
    if (keyword.trim()) {
      // 有搜索关键词时，发送远程请求
      await getScriptList(true, false, keyword.trim());
    } else {
      // 清空搜索时，恢复原始数据
      await getScriptList(true, false);
    }
  }, 300);

  // 刷新数据
  const refreshData = async () => {
    searchKeyword.value = '';
    await getScriptList(true, true);
  };

  // 根据ID查找脚本
  const findScriptById = (id: string): ScriptItem | undefined => {
    return scriptList.value.find(item => item.id == id);
  };

  // 将选中的脚本移到列表顶部
  const moveSelectedToTop = (id: string) => {
    // 记录最近选中的脚本ID
    lastSelectedScriptId.value = id;

    const index = scriptList.value.findIndex(item => item.id === id);
    if (index > 0) {
      const selectedScript = scriptList.value.splice(index, 1)[0];
      scriptList.value.unshift(selectedScript);
    }
    persistCache();
  };

  // 清除缓存
  const clearCache = () => {
    scriptList.value = [];
    lastFetchTime.value = 0;
    searchKeyword.value = '';
    pagination.value.page = 1;
    hasMore.value = true;
    total.value = 0;
  };

  // 初始化数据（如果需要）
  const refreshFromServerOnce = async () => {
    // 搜索状态不做自动刷新，避免覆盖搜索结果
    if (searchKeyword.value.trim()) return;
    // 多组件同时触发：节流去重
    const now = Date.now();
    if (now - lastRequestTime.value < REFRESH_THROTTLE_MS) return;
    lastRequestTime.value = now;
    await getScriptList(true, true);
  };

  /**
   * 初始化：先从本地缓存快速展示，再后台拉接口更新本地数据（多组件并发会自动去重）
   */
  const initializeData = async (opts?: { backgroundRefresh?: boolean }) => {
    hydrateFromCache();
    const bg = opts?.backgroundRefresh ?? true;

    // 没有任何数据时：必须等待拉取一次
    if (scriptList.value.length === 0) {
      await refreshFromServerOnce();
      return;
    }

    // 有缓存时：后台拉新一次
    if (bg) {
      void refreshFromServerOnce();
    }
  };

  /**
   * 定时更新：只会启动一次（适用于同时渲染很多个选择组件）
   */
  const startAutoRefresh = (intervalMs = cacheExpireTime) => {
    if (autoRefreshTimer) return;
    autoRefreshTimer = setInterval(() => {
      void refreshFromServerOnce();
    }, intervalMs);
  };

  const stopAutoRefresh = () => {
    if (autoRefreshTimer) {
      clearInterval(autoRefreshTimer);
      autoRefreshTimer = null;
    }
  };

  return {
    // 状态
    scriptList,
    loading,
    hasMore,
    total,
    searchKeyword,
    pagination,
    lastFetchTime,
    lastRequestTime,
    lastSelectedScriptId,
    cacheExpireTime,

    // 计算属性
    isDataFresh,
    isSearching,

    // 方法
    getScriptList,
    loadMore,
    searchScripts,
    refreshData,
    findScriptById,
    moveSelectedToTop,
    clearCache,
    initializeData,
    startAutoRefresh,
    stopAutoRefresh,
  };
});
