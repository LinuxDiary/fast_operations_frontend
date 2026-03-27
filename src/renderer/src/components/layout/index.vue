<template>
  <el-container
    class="layout-container"
    v-context-menu="{
      component: getCurrentComponent(),
      title: getCurrentTitle(),
      params: getCurrentParams(),
      showRefresh: true,
      onOpenNewWindow: handleOpenCurrentPageInNewWindow,
    }"
  >
    <el-aside :width="asideWidth" class="aside" :class="{ 'aside-collapsed': isCollapsed }">
      <CustomMenu :collapsed="isCollapsed" />
    </el-aside>
    <el-container>
      <el-header height="50px" class="admin-header">
        <div class="sidebar-toggle">
          <el-button type="text" @click="toggleSidebar" class="toggle-btn" :icon="isCollapsed ? Expand : Fold">
          </el-button>
          <el-popover placement="bottom-start" :width="280" trigger="click" popper-class="favorite-popover">
            <template #reference>
              <el-button type="text" class="toggle-btn favorite-toggle-btn" :icon="StarFilled" title="收藏夹" />
            </template>
            <FavoritePanel />
          </el-popover>
        </div>
        <Header />
      </el-header>
      <el-main class="main-container">
        <router-view />
      </el-main>
    </el-container>

    <!-- 日志抽屉 -->
    <LogDrawer />
  </el-container>
</template>

<script setup lang="ts">
import { watch, onMounted, onUnmounted, computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { Expand, Fold, StarFilled } from '@element-plus/icons-vue';
import CustomMenu from '@/components/menu/index.vue';
import Header from '@/components/header/index.vue';
import LogDrawer from '@/components/logDrawer/index.vue';
import FavoritePanel from '@/components/FavoritePanel/index.vue';
import { useGuide } from '@/composables/useGuide';
import router from '@/router';
import { useUserStore } from '@/stores/user';
import { useLogStore } from '@/stores/log';
import { SourceType, useDownloadStore } from '@/stores/download';
import { useMenuStore } from '@/stores/menu';
import { globalRecentItems } from '@/composables/useRecentItems';
import { useWindowManagerStore } from '@/stores/windowManager';
import { componentMap } from '@/utils/pageMapping';
import { safeSerializeParams } from '@/utils/paramSerializer';

// 初始化任务日志WebSocket连接
import { useTaskLogStore } from '@/stores/tasklog';
import socketInitializer from '@/utils/socketInit';
const taskLogStore = useTaskLogStore();
taskLogStore.initSocket();

// 侧边栏收缩状态
const isCollapsed = ref(false);
const asideWidth = computed(() => (isCollapsed.value ? '64px' : '220px'));

// 切换侧边栏状态
const toggleSidebar = () => {
  isCollapsed.value = !isCollapsed.value;
};

// 初始化日志store
const logStore = useLogStore();
const windowManagerStore = useWindowManagerStore();
// 确保Socket连接已建立
logStore.initSocket();

// 初始化下载store
const downloadStore = useDownloadStore();
// 确保Socket连接已建立
downloadStore.initSocket();

const store = useUserStore();
if (!store.token) {
  router.push('/login');
}

/**
 * 处理历史日志数据请求
 */
const handleLogHistoryRequest = async (data: { logId: string }) => {
  console.log('主窗口收到历史日志数据请求:', data);

  try {
    // 从store加载历史数据
    const historyLogs = await logStore.loadHistoryFromDatabase();
    
    // 如果指定了logId，只返回该日志的数据
    let responseData = historyLogs;
    if (data.logId) {
      const targetLog = historyLogs.find(log => log.log_id === data.logId);
      responseData = targetLog ? [targetLog] : [];
    }

    // 发送响应给主进程
    if (window.electronAPI) {
      window.electronAPI.sendLogHistoryResponse({
        requestId: data.logId,
        logs: responseData,
      });
    }

    console.log('已发送历史日志数据响应:', responseData.length, '条记录');
  } catch (error) {
    console.error('处理历史日志请求失败:', error);

    // 发送空响应
    if (window.electronAPI) {
      window.electronAPI.sendLogHistoryResponse({
        requestId: data.logId,
        logs: [],
      });
    }
  }
};

/**
 * 处理历史下载数据请求
 */
const handleDownloadHistoryRequest = async (data: { downloadId: string }) => {
  console.log('主窗口收到历史下载数据请求:', data);

  try {
    // 从store加载历史数据
    const historyDownloads = await downloadStore.loadHistoryFromDatabase();

    // 如果指定了downloadId，只返回该下载的数据
    let responseData = historyDownloads;
    if (data.downloadId) {
      const targetDownload = historyDownloads.find(download => download.download_id === data.downloadId);
      responseData = targetDownload ? [targetDownload] : [];
    }

    // 发送响应给主进程
    if (window.electronAPI) {
      window.electronAPI.sendDownloadHistoryResponse({
        requestId: data.downloadId,
        downloads: responseData,
      });
    }

    console.log('已发送历史下载数据响应:', responseData.length, '条记录');
  } catch (error) {
    console.error('处理历史下载请求失败:', error);

    // 发送空响应
    if (window.electronAPI) {
      window.electronAPI.sendDownloadHistoryResponse({
        requestId: data.downloadId,
        downloads: [],
      });
    }
  }
};

/**
 * 处理来自日志窗口的消息
 */
const handleLogWindowMessage = (message: any) => {
  console.log('主窗口收到日志窗口消息:', message);

  switch (message.type) {
    case 'DELETE_LOG':
      if (message.data?.log_id) {
        // 删除指定日志
        logStore.removeLog(message.data.log_id);
      }
      break;

    case 'CLEAR_ALL_LOGS':
      // 清空所有日志
      logStore.clearAllLogs();
      break;
  }
};

// 处理来自详情窗口的消息
const handleDetailWindowMessage = (message: any) => {
  console.log('主窗口收到详情窗口消息:', message);

  if (message.type === 'open-log' && message.data) {
    const { runId, buttonInfo } = message.data;

    // 确保Socket连接已建立
    logStore.initSocket();

    // 添加日志监听
    const success = logStore.addLog(runId, buttonInfo);
    if (success) {
      // 切换到当前日志标签页
      logStore.switchToLog(runId);
      // 打开日志独立窗口
      windowManagerStore.openDetailWindow({
        windowId: `log-window`,
        component: 'log-window',
        title: '操作日志',
        params: {
          logId: runId,
        },
      });
    }
  }

  // 处理下载相关消息
  if (message.type === 'DELETE_DOWNLOAD' && message.data?.download_id) {
    // 删除指定下载记录
    downloadStore.removeDownload(message.data.download_id);
  }

  if (message.type === 'CLEAR_ALL_DOWNLOADS') {
    // 清空所有下载记录
    downloadStore.clearAllDownloads();
  }
  switch (message.type) {
    case 'DELETE_LOG':
      if (message.data?.log_id) {
        // 删除指定日志
        logStore.removeLog(message.data.log_id);
      }
      break;

    case 'CLEAR_ALL_LOGS':
      // 清空所有日志
      logStore.clearAllLogs();
      break;
    case 'download':
      //开启下载
      handleDownloadStart(message.data);
      break;
  }
  // 处理来自日志窗口的消息
  // handleLogWindowMessage(message);
};
const handleDownloadStart = (data: {
  downloadId: string;
  type: SourceType;
  id: string;
  name: string;
  filename: string;
  hostId?: string;
  path?: string;
  cloud_host_id?: string | number;
}) => {
  downloadStore.startDownload(
    data.downloadId,
    data.type,
    JSON.stringify(data.id),
    data.name,
    data.filename,
    data.hostId,
    data.path,
    data.cloud_host_id
  );
};
// 组件挂载时添加消息监听
onMounted(() => {
  if (window.electronAPI) {
    // 监听来自详情窗口的消息
    window.electronAPI.onDetailWindowMessage(handleDetailWindowMessage);

    // 监听历史日志数据请求
    window.electronAPI.onLoadLogHistoryRequest(handleLogHistoryRequest);

    // 监听历史下载数据请求
    window.electronAPI.onLoadDownloadHistoryRequest(handleDownloadHistoryRequest);

    console.log('主窗口已设置通信监听');
  }
});

// 组件卸载时移除消息监听
onUnmounted(() => {
  if (window.electronAPI) {
    window.electronAPI.removeDetailWindowMessageListener();
    window.electronAPI.removeLogHistoryListeners();
    window.electronAPI.removeDownloadHistoryListeners();
    console.log('主窗口已移除通信监听');
  }

  // 断开日志store连接
  logStore.disconnect();

  // 断开下载store连接
  downloadStore.disconnect();
});

const route = useRoute();
const menuStore = useMenuStore();
const { checkAndStartGuide } = useGuide();

/**
 * 根据路径获取组件名称映射
 */
const getComponentNameByPath = (path: string): string => {
  return (
    componentMap[path] ||
    path
      .replace('/', '')
      .replace(/([A-Z])/g, '-$1')
      .toLowerCase()
  );
};

/**
 * 根据路径获取页面标题
 */
const getPageTitleByPath = (path: string): string => {
  // 递归查找菜单项
  const findMenuTitle = (menus: any[], targetPath: string): string => {
    for (const menu of menus) {
      if (menu.path === targetPath) {
        return menu.meta?.title || targetPath;
      }
      if (menu.children && menu.children.length > 0) {
        const childTitle = findMenuTitle(menu.children, targetPath);
        if (childTitle !== targetPath) {
          return childTitle;
        }
      }
    }
    return targetPath;
  };

  return findMenuTitle(menuStore.menus, path);
};

/**
 * 获取当前页面的组件名称
 */
const getCurrentComponent = () => {
  return getComponentNameByPath(route.path);
};

/**
 * 获取当前页面的标题
 */
const getCurrentTitle = () => {
  return getPageTitleByPath(route.path);
};

/**
 * 获取当前页面的参数
 */
const getCurrentParams = () => {
  const params = {
    path: route.path,
    query: route.query,
    params: route.params,
  };
  return safeSerializeParams(params);
};

/**
 * 处理在新窗口打开当前页面
 */
const handleOpenCurrentPageInNewWindow = async (data: any) => {
  console.log(getCurrentParams(), 'sdsdsd');
  console.log(getCurrentComponent(), 'aaaa');

  try {
    const result = await windowManagerStore.openDetailWindow({
      windowId: getCurrentComponent(),
      title: `${getCurrentTitle()} - 新窗口`,
      component: getCurrentComponent(),
      params: getCurrentParams(),
    });
    console.log('新窗口打开结果:', result);
  } catch (error) {
    console.error('打开新窗口失败:', error);
  }
};
// 延迟初始化Socket，确保应用完全启动
setTimeout(() => {
  socketInitializer.initializeAll().catch(error => {
    console.error('Socket初始化失败:', error);
  });
}, 1000);
/**
 * 监听路由变化，自动启动对应页面的指引
 */
watch(
  () => route.name,
  newRouteName => {
    if (newRouteName && typeof newRouteName === 'string') {
      checkAndStartGuide(newRouteName);
    }
  },
  { immediate: true }
);

/**
 * 监听路由变化，记录最近访问的页面
 */
watch(
  () => route.path,
  newPath => {
    if (
      newPath &&
      newPath !== '/login' &&
      newPath !== '/shell' &&
      newPath !== '/initialization' &&
      newPath !== '/detail'
    ) {
      const title = getPageTitleByPath(newPath);
      globalRecentItems.addCurrentPageToRecent(newPath, title);
    }
  },
  { immediate: false }
);
</script>

<style scoped lang="scss">
.layout-container {
  height: 100vh;
  // display: flex;
  // flex-direction: column;
  background: #f6f9fa;

  :deep(.el-container) {
    flex: 1;
    overflow: hidden;
  }

  .admin-header {
    background-color: #fff;
    // border-bottom: 1px solid #dcdfe6;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 15px;
    height: 58px;
    box-shadow: 0px 4px 8px 0px rgba(0, 0, 0, 0.08);
  }

  .aside {
    background-color: #35404f;
    transition: width 0.3s ease;
    overflow-x: hidden;
    height: 100%;
    background-image: url('@/assets/home/menu-bg.png');
    background-position-y: 100%;
    background-position-x: 0;
    background-repeat: no-repeat;
    background-size: 100% auto;

    &.aside-collapsed {
      background-image: none;
    }
  }

  .sidebar-toggle {
    display: flex;
    align-items: center;

    .toggle-btn {
      color: #606266;
      font-size: 14px;
      padding: 8px 12px;
      border-radius: 4px;
      transition: all 0.3s ease;

      &:hover {
        color: #409eff;
        background-color: #ecf5ff;
      }

      :deep(.el-icon) {
        margin-right: 4px;
      }
    }

    .favorite-toggle-btn {
      color: #f5a623;

      &:hover {
        color: #e6951a;
        background-color: #fdf6ec;
      }
    }
  }

  .main-container {
    // background: #F6F9FA;
    // background-color: #f0f2f5;
    border-radius: 8px;
    margin: 20px;
    background: #fff;
    padding: 20px;
    height: 100%;
    overflow-y: auto;
  }
}
</style>
