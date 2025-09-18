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
    <el-aside width="220px" class="aside">
      <CustomMenu />
    </el-aside>
    <el-container>
      <el-header height="50px" class="admin-header">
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
import { watch, onMounted, onUnmounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import CustomMenu from '@/components/menu/index.vue';
import Header from '@/components/header/index.vue';
import LogDrawer from '@/components/logDrawer/index.vue';
import { useGuide } from '@/composables/useGuide';
import router from '@/router';
import { useUserStore } from '@/stores/user';
import { useLogStore } from '@/stores/log';
import { SourceType, useDownloadStore } from '@/stores/download';
import { useMenuStore } from '@/stores/menu';
import { globalRecentItems } from '@/composables/useRecentItems';

// 初始化任务日志WebSocket连接
import { useTaskLogStore } from '@/stores/tasklog';
import socketInitializer from '@/utils/socketInit';
const taskLogStore = useTaskLogStore();
taskLogStore.initSocket();

// 初始化日志store
const logStore = useLogStore();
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
      if (window.electronAPI) {
        window.electronAPI.openDetailWindow({
          windowId: `log-window`,
          component: 'log-window',
          title: '操作日志',
          params: {
            logId: runId,
          },
        });
      }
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
}) => {
  downloadStore.startDownload(data.downloadId, data.type, data.id, data.name, data.filename, data.hostId, data.path);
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
  const componentMap: Record<string, string> = {
    '/serverManage': 'server-manage',
    '/project': 'project-manage',
    '/template': 'template-manage',
    '/cloudBuild': 'cloud-build',
    '/cloudHost': 'cloud-host',
    '/cloudeHostTemplate': 'cloud-host-template',
    '/security': 'security-manage',
    '/cloudDns': 'cloud-dns',
    '/startTask': 'start-task',
    '/awsStatement': 'aws-statement',
    '/script': 'script-manage',
    '/cron-job-management': 'cron-job-management',
    '/task': 'task-manage',
    '/account': 'account-manage',
    '/key': 'key-manage',
    '/internalNetworkManagement': 'internal-network-management',
    '/integration': 'integration-manage',
    '/workOrder': 'work-order',
    '/userManagement': 'user-management',
    '/adminManagement': 'admin-management',
    '/resource': 'resource-manage',
    '/version': 'version-manage',
    '/log': 'log-manage',
  };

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
  return {
    path: route.path,
    query: route.query,
    params: route.params,
  };
};

/**
 * 处理在新窗口打开当前页面
 */
const handleOpenCurrentPageInNewWindow = async (data: any) => {
  try {
    const result = await window?.electronAPI?.openDetailWindow({
      windowId: `page-${route.name || route.path.replace('/', '')}-${Date.now()}`,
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
    transition: width 0.3s;
    overflow-x: hidden;
    height: 100%;
    background-image: url('@/assets/home/menu-bg.png');
    background-position-y: 100%;
    background-position-x: 0;
    background-repeat: no-repeat;
    background-size: 100% auto;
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
