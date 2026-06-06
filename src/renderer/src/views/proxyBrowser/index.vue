<template>
  <div class="proxy-browser-page">
    <section class="proxy-browser">
      <aside class="browser-sidebar" :class="{ 'browser-sidebar--collapsed': sidebarCollapsed }">
        <div class="sidebar-head">
          <div>
            <div class="sidebar-title">代理浏览器</div>
            <div class="sidebar-subtitle">{{ proxyLabel }}</div>
          </div>
          <el-tooltip :content="sidebarCollapsed ? '展开侧栏' : '收起侧栏'">
            <el-button circle :icon="sidebarCollapsed ? Expand : Fold" @click="sidebarCollapsed = !sidebarCollapsed" />
          </el-tooltip>
        </div>

        <template v-if="!sidebarCollapsed">
          <div class="proxy-card">
            <div class="proxy-card__row">
              <span>后端代理</span>
              <el-tag size="small" :type="proxyStatus?.running ? 'success' : 'danger'">
                {{ proxyStatus?.running ? '运行中' : '未连接' }}
              </el-tag>
            </div>
            <div class="proxy-endpoint">{{ proxyEndpoint || '等待状态同步' }}</div>
            <div class="proxy-stats">
              <span>用户 {{ proxyStatus?.activeUsers ?? '-' }}</span>
              <span>连接 {{ proxyStatus?.activeConnections ?? '-' }}</span>
            </div>
            <div class="proxy-actions">
              <el-button size="small" :loading="proxyLoading" @click="setupBackendProxy">同步代理</el-button>
              <el-button size="small" @click="clearProxy">断开</el-button>
            </div>
          </div>

          <el-tabs v-model="sidebarTab" class="sidebar-tabs" stretch>
            <el-tab-pane label="收藏" name="bookmarks">
              <div class="sidebar-toolbar">
                <el-input v-model="bookmarkKeyword" size="small" placeholder="搜索收藏" clearable />
              </div>
              <el-scrollbar class="sidebar-list">
                <button
                  v-for="item in filteredBookmarks"
                  :key="item.id"
                  class="list-item"
                  @click="openUrl(item.url)"
                >
                  <span class="list-title">{{ item.title || item.url }}</span>
                  <span class="list-url">{{ item.url }}</span>
                  <el-button text size="small" :icon="Delete" @click.stop="removeBookmark(item.id)" />
                </button>
                <el-empty v-if="!filteredBookmarks.length" description="暂无收藏" :image-size="72" />
              </el-scrollbar>
            </el-tab-pane>
            <el-tab-pane label="历史" name="history">
              <div class="sidebar-toolbar">
                <el-input v-model="historyKeyword" size="small" placeholder="搜索历史" clearable />
                <el-button text size="small" @click="history = []">清空</el-button>
              </div>
              <el-scrollbar class="sidebar-list">
                <button
                  v-for="item in filteredHistory"
                  :key="item.id"
                  class="list-item"
                  @click="openUrl(item.url)"
                >
                  <span class="list-title">{{ item.title || item.url }}</span>
                  <span class="list-url">{{ item.url }}</span>
                </button>
                <el-empty v-if="!filteredHistory.length" description="暂无历史" :image-size="72" />
              </el-scrollbar>
            </el-tab-pane>
          </el-tabs>
        </template>
      </aside>

      <main class="browser-main">
        <div class="tab-strip">
          <div class="tab-list">
            <button
              v-for="tab in tabs"
              :key="tab.id"
              class="browser-tab"
              :class="{ 'browser-tab--active': tab.id === activeTabId }"
              @click="activateTab(tab.id)"
            >
              <span class="tab-dot" :class="{ 'tab-dot--loading': tab.loading }" />
              <span class="tab-title">{{ tab.title || '新标签页' }}</span>
              <el-button
                v-if="tabs.length > 1"
                text
                size="small"
                :icon="Close"
                @click.stop="closeTab(tab.id)"
              />
            </button>
          </div>
          <el-tooltip content="新建标签页">
            <el-button class="icon-button" :icon="Plus" @click="addTab()" />
          </el-tooltip>
        </div>

        <div class="nav-bar">
          <el-tooltip content="后退">
            <el-button class="icon-button" :icon="ArrowLeft" :disabled="!activeTab?.canGoBack" @click="goBack" />
          </el-tooltip>
          <el-tooltip content="前进">
            <el-button class="icon-button" :icon="ArrowRight" :disabled="!activeTab?.canGoForward" @click="goForward" />
          </el-tooltip>
          <el-tooltip :content="activeTab?.loading ? '停止' : '刷新'">
            <el-button class="icon-button" :icon="activeTab?.loading ? CircleClose : Refresh" @click="reloadOrStop" />
          </el-tooltip>
          <el-tooltip content="主页">
            <el-button class="icon-button" :icon="House" @click="openUrl(defaultUrl)" />
          </el-tooltip>

          <el-input
            v-model="addressInput"
            class="address-input"
            placeholder="输入 URL 或搜索关键词"
            clearable
            @keyup.enter="navigateFromInput"
          >
            <template #prefix>
              <el-icon><Link /></el-icon>
            </template>
          </el-input>

          <el-tooltip :content="isBookmarked ? '取消收藏' : '收藏当前页'">
            <el-button class="icon-button" :icon="isBookmarked ? StarFilled : Star" @click="toggleBookmark" />
          </el-tooltip>
          <el-tooltip content="复制地址">
            <el-button class="icon-button" :icon="DocumentCopy" @click="copyAddress" />
          </el-tooltip>
          <el-tooltip content="外部打开">
            <el-button class="icon-button" :icon="Position" @click="openExternal" />
          </el-tooltip>
        </div>

        <div v-if="!isElectron" class="browser-empty">
          <el-empty description="代理浏览器需要在 Electron 客户端中使用" />
        </div>

        <div v-else class="webview-stage">
          <webview
            v-for="tab in tabs"
            :key="tab.id"
            v-show="tab.id === activeTabId"
            :ref="el => setWebviewRef(tab.id, el)"
            class="browser-webview"
            :src="tab.url"
            partition="persist:proxy-browser"
            allowpopups
            @dom-ready="handleDomReady(tab.id)"
            @did-start-loading="handleStartLoading(tab.id)"
            @did-stop-loading="handleStopLoading(tab.id)"
            @did-navigate="event => handleNavigate(tab.id, event)"
            @did-navigate-in-page="event => handleNavigate(tab.id, event)"
            @page-title-updated="event => handleTitle(tab.id, event)"
            @did-fail-load="event => handleLoadFail(tab.id, event)"
          />
        </div>
      </main>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import {
  ArrowLeft,
  ArrowRight,
  CircleClose,
  Close,
  Delete,
  DocumentCopy,
  Expand,
  Fold,
  House,
  Link,
  Plus,
  Position,
  Refresh,
  Star,
  StarFilled,
} from '@element-plus/icons-vue';
import { forwardProxy, type ForwardProxyStatus } from '@/api';
import { useUserStore } from '@/stores/user';
import { routeInterceptor } from '@/utils/routeInterceptor';

type BrowserTab = {
  id: string;
  title: string;
  url: string;
  loading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  error?: string;
};

type StoredLink = {
  id: string;
  title: string;
  url: string;
  createdAt: number;
};

const storageKeys = {
  bookmarks: 'proxy-browser-bookmarks',
  history: 'proxy-browser-history',
  tabs: 'proxy-browser-tabs',
};

const defaultUrl = 'https://www.google.com';
const userStore = useUserStore();

const isElectron = !!window.electronAPI;
const proxyStatus = ref<ForwardProxyStatus | null>(null);
const proxyLoading = ref(false);
const proxyConnected = ref(false);
const sidebarCollapsed = ref(false);
const sidebarTab = ref<'bookmarks' | 'history'>('bookmarks');
const bookmarkKeyword = ref('');
const historyKeyword = ref('');
const addressInput = ref(defaultUrl);
const bookmarks = ref<StoredLink[]>([]);
const history = ref<StoredLink[]>([]);
const tabs = ref<BrowserTab[]>([]);
const activeTabId = ref('');
const webviewRefs = new Map<string, any>();

const activeTab = computed(() => tabs.value.find(tab => tab.id === activeTabId.value));
const proxyEndpoint = computed(() => {
  if (!proxyStatus.value) return '';
  return `${resolveProxyHost(proxyStatus.value.host)}:${proxyStatus.value.port}`;
});
const proxyLabel = computed(() => (proxyConnected.value ? `已接入 ${proxyEndpoint.value}` : '通过后端 Forward Proxy 出口'));
const isBookmarked = computed(() => {
  const url = activeTab.value?.url;
  return !!url && bookmarks.value.some(item => item.url === url);
});
const filteredBookmarks = computed(() => filterLinks(bookmarks.value, bookmarkKeyword.value));
const filteredHistory = computed(() => filterLinks(history.value, historyKeyword.value));

const createId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeUrl = (value: string) => {
  const raw = value.trim();
  if (!raw) return defaultUrl;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) return raw;
  if (/^[\w.-]+\.[a-z]{2,}(:\d+)?(\/.*)?$/i.test(raw) || raw.startsWith('localhost:')) {
    return `https://${raw}`;
  }
  return `https://www.google.com/search?q=${encodeURIComponent(raw)}`;
};

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const persistJson = (key: string, value: unknown) => {
  localStorage.setItem(key, JSON.stringify(value));
};

const filterLinks = (items: StoredLink[], keyword: string) => {
  const word = keyword.trim().toLowerCase();
  if (!word) return items;
  return items.filter(item => `${item.title} ${item.url}`.toLowerCase().includes(word));
};

const getApiHost = () => {
  try {
    return new URL(routeInterceptor.getBaseURL()).hostname;
  } catch {
    return '';
  }
};

const resolveProxyHost = (host: string) => {
  if (!host || host === '0.0.0.0' || host === '::' || host === '[::]') return getApiHost() || '127.0.0.1';
  return host;
};

const buildBypassRules = () => {
  const apiHost = getApiHost();
  return ['localhost', '127.0.0.1', '<local>', apiHost].filter(Boolean);
};

const addTab = (url = defaultUrl, makeActive = true) => {
  const tab: BrowserTab = {
    id: createId(),
    title: '新标签页',
    url: normalizeUrl(url),
    loading: false,
    canGoBack: false,
    canGoForward: false,
  };
  tabs.value.push(tab);
  if (makeActive) activateTab(tab.id);
  return tab;
};

const activateTab = (id: string) => {
  activeTabId.value = id;
  addressInput.value = activeTab.value?.url || defaultUrl;
  nextTick(updateNavigationState);
};

const closeTab = (id: string) => {
  const index = tabs.value.findIndex(tab => tab.id === id);
  if (index < 0) return;
  tabs.value.splice(index, 1);
  webviewRefs.delete(id);
  if (!tabs.value.length) {
    addTab(defaultUrl);
    return;
  }
  if (activeTabId.value === id) {
    activateTab(tabs.value[Math.max(0, index - 1)].id);
  }
};

const openUrl = (url: string) => {
  if (!activeTab.value) addTab(url);
  else navigateTo(url);
};

const navigateTo = (url: string) => {
  const tab = activeTab.value;
  if (!tab) return;
  tab.url = normalizeUrl(url);
  tab.error = '';
  tab.loading = true;
  addressInput.value = tab.url;
  nextTick(() => {
    const view = webviewRefs.get(tab.id);
    if (view?.loadURL) view.loadURL(tab.url);
  });
};

const navigateFromInput = () => {
  navigateTo(addressInput.value);
};

const getActiveWebview = () => webviewRefs.get(activeTabId.value);

const goBack = () => {
  const view = getActiveWebview();
  if (view?.canGoBack?.()) view.goBack();
};

const goForward = () => {
  const view = getActiveWebview();
  if (view?.canGoForward?.()) view.goForward();
};

const reloadOrStop = () => {
  const view = getActiveWebview();
  if (!view) return;
  if (activeTab.value?.loading) view.stop?.();
  else view.reload?.();
};

const updateNavigationState = () => {
  const tab = activeTab.value;
  const view = getActiveWebview();
  if (!tab || !view) return;
  tab.canGoBack = !!view.canGoBack?.();
  tab.canGoForward = !!view.canGoForward?.();
};

const setWebviewRef = (id: string, el: unknown) => {
  if (el) webviewRefs.set(id, el);
};

const handleDomReady = (id: string) => {
  if (id === activeTabId.value) updateNavigationState();
};

const handleStartLoading = (id: string) => {
  const tab = tabs.value.find(item => item.id === id);
  if (tab) tab.loading = true;
};

const handleStopLoading = (id: string) => {
  const tab = tabs.value.find(item => item.id === id);
  if (tab) {
    tab.loading = false;
    tab.error = '';
  }
  if (id === activeTabId.value) updateNavigationState();
};

const handleNavigate = (id: string, event: any) => {
  const tab = tabs.value.find(item => item.id === id);
  if (!tab || !event?.url) return;
  tab.url = event.url;
  if (id === activeTabId.value) addressInput.value = event.url;
  pushHistory(tab);
  updateNavigationState();
};

const handleTitle = (id: string, event: any) => {
  const tab = tabs.value.find(item => item.id === id);
  if (!tab) return;
  tab.title = event?.title || tab.url;
  pushHistory(tab);
};

const handleLoadFail = (id: string, event: any) => {
  if (event?.errorCode === -3) return;
  const tab = tabs.value.find(item => item.id === id);
  if (!tab) return;
  tab.loading = false;
  tab.error = event?.errorDescription || '页面加载失败';
  ElMessage.warning(tab.error);
};

const pushHistory = (tab: BrowserTab) => {
  if (!tab.url || tab.url === 'about:blank') return;
  const next: StoredLink = {
    id: createId(),
    title: tab.title || tab.url,
    url: tab.url,
    createdAt: Date.now(),
  };
  history.value = [next, ...history.value.filter(item => item.url !== tab.url)].slice(0, 200);
};

const toggleBookmark = () => {
  const tab = activeTab.value;
  if (!tab?.url) return;
  const found = bookmarks.value.find(item => item.url === tab.url);
  if (found) {
    removeBookmark(found.id);
    return;
  }
  bookmarks.value.unshift({
    id: createId(),
    title: tab.title || tab.url,
    url: tab.url,
    createdAt: Date.now(),
  });
  ElMessage.success('已加入收藏');
};

const removeBookmark = (id: string) => {
  bookmarks.value = bookmarks.value.filter(item => item.id !== id);
};

const copyAddress = async () => {
  const url = activeTab.value?.url;
  if (!url) return;
  await navigator.clipboard.writeText(url);
  ElMessage.success('地址已复制');
};

const openExternal = () => {
  const url = activeTab.value?.url;
  if (!url) return;
  window.electronAPI?.openExternal(url);
};

const setupBackendProxy = async () => {
  if (!window.electronAPI) return;
  proxyLoading.value = true;
  try {
    const status = await forwardProxy.getStatus();
    proxyStatus.value = status;
    if (!status.running) throw new Error('后端正向代理未运行');

    await userStore.ensureUserInfoLoaded();
    const username = userStore.username;
    const token = userStore.token;
    if (!username || !token) throw new Error('当前登录态缺少代理认证信息');

    const result = await window.electronAPI.setProxy({
      enabled: true,
      type: 'http',
      host: resolveProxyHost(status.host),
      port: status.port,
      username,
      password: token,
      bypass: buildBypassRules(),
    });

    if (!result.success) throw new Error(result.error || '代理设置失败');
    proxyConnected.value = true;
    ElMessage.success('后端代理已接入');
  } catch (error: any) {
    proxyConnected.value = false;
    ElMessage.warning(error?.message || '代理同步失败');
  } finally {
    proxyLoading.value = false;
  }
};

const clearProxy = async () => {
  if (!window.electronAPI) return;
  await window.electronAPI.clearProxy();
  proxyConnected.value = false;
  ElMessage.success('代理已断开');
};

watch(bookmarks, value => persistJson(storageKeys.bookmarks, value), { deep: true });
watch(history, value => persistJson(storageKeys.history, value), { deep: true });
watch(
  tabs,
  value => {
    persistJson(
      storageKeys.tabs,
      value.map(tab => ({ title: tab.title, url: tab.url }))
    );
  },
  { deep: true }
);

onMounted(async () => {
  bookmarks.value = readJson<StoredLink[]>(storageKeys.bookmarks, []);
  history.value = readJson<StoredLink[]>(storageKeys.history, []);
  const storedTabs = readJson<Array<{ title?: string; url?: string }>>(storageKeys.tabs, []);
  const initialTabs = storedTabs.length ? storedTabs.slice(0, 8) : [{ url: defaultUrl }];
  initialTabs.forEach((item, index) => {
    const tab = addTab(item.url || defaultUrl, index === 0);
    tab.title = item.title || tab.title;
  });
  addressInput.value = activeTab.value?.url || defaultUrl;
  await setupBackendProxy();
});

onBeforeUnmount(() => {
  webviewRefs.clear();
});
</script>

<style scoped lang="scss">
.proxy-browser-page {
  height: calc(100vh - 102px);
  min-height: 620px;
  padding: 14px;
  background: #f5f7fb;
}

.proxy-browser {
  display: flex;
  height: 100%;
  overflow: hidden;
  background: #fff;
  border: 1px solid #dce3ef;
  border-radius: 8px;
}

.browser-sidebar {
  display: flex;
  flex: 0 0 300px;
  flex-direction: column;
  min-width: 0;
  border-right: 1px solid #e1e7f0;
  background: #f8fafc;
  transition: flex-basis 0.2s ease;
}

.browser-sidebar--collapsed {
  flex-basis: 58px;
}

.sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 64px;
  padding: 12px;
  border-bottom: 1px solid #e1e7f0;
}

.sidebar-title {
  font-size: 15px;
  font-weight: 700;
  color: #1f2937;
}

.sidebar-subtitle {
  max-width: 220px;
  margin-top: 4px;
  overflow: hidden;
  color: #6b7280;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.proxy-card {
  margin: 12px;
  padding: 12px;
  border: 1px solid #dce3ef;
  border-radius: 8px;
  background: #fff;
}

.proxy-card__row,
.proxy-stats,
.proxy-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.proxy-card__row {
  color: #111827;
  font-size: 13px;
  font-weight: 600;
}

.proxy-endpoint {
  margin-top: 8px;
  overflow: hidden;
  color: #334155;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.proxy-stats {
  margin-top: 8px;
  color: #64748b;
  font-size: 12px;
}

.proxy-actions {
  justify-content: flex-start;
  margin-top: 10px;
}

.sidebar-tabs {
  display: flex;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  padding: 0 12px 12px;
}

.sidebar-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.sidebar-list {
  height: calc(100vh - 380px);
  min-height: 260px;
}

.list-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  width: 100%;
  padding: 9px 8px;
  text-align: left;
  border: 0;
  border-bottom: 1px solid #edf1f7;
  background: transparent;
  cursor: pointer;
}

.list-item:hover {
  background: #eef4ff;
}

.list-title,
.list-url {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list-title {
  color: #111827;
  font-size: 13px;
}

.list-url {
  grid-column: 1 / 2;
  margin-top: 3px;
  color: #64748b;
  font-size: 12px;
}

.browser-main {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
}

.tab-strip,
.nav-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-bottom: 1px solid #e1e7f0;
  background: #fff;
}

.tab-list {
  display: flex;
  flex: 1;
  min-width: 0;
  gap: 6px;
  overflow-x: auto;
}

.browser-tab {
  display: inline-flex;
  align-items: center;
  flex: 0 0 188px;
  max-width: 220px;
  height: 34px;
  min-width: 0;
  gap: 6px;
  padding: 0 8px;
  border: 1px solid #d7dee9;
  border-radius: 8px;
  background: #f8fafc;
  color: #334155;
  cursor: pointer;
}

.browser-tab--active {
  border-color: #409eff;
  background: #ecf5ff;
  color: #1f2937;
}

.tab-dot {
  width: 7px;
  height: 7px;
  flex: 0 0 7px;
  border-radius: 50%;
  background: #94a3b8;
}

.tab-dot--loading {
  background: #409eff;
  animation: pulse 0.9s ease-in-out infinite;
}

.tab-title {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.icon-button {
  width: 34px;
  height: 34px;
  padding: 0;
}

.address-input {
  flex: 1;
  min-width: 180px;
}

.webview-stage,
.browser-empty {
  flex: 1;
  min-height: 0;
  background: #fff;
}

.browser-webview {
  width: 100%;
  height: 100%;
}

.browser-empty {
  display: grid;
  place-items: center;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.35;
  }
  50% {
    opacity: 1;
  }
}
</style>
