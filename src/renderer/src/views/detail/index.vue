<template>
  <div class="detail-window">
    <!-- 窗口控制栏 -->
    <div class="window-controls">
      <div class="window-title">{{ windowTitle }}</div>
      <WindowControls />
    </div>

    <!-- 动态组件内容 -->
    <div class="detail-content">
      <component
        :is="currentComponent"
        v-if="currentComponent"
        :project-id="projectId"
        :script-id="scriptId"
        :window-id="windowId"
        :use-dialog="false"
        @send-message="handleSendMessage"
      />
      <div v-else class="loading">
        <el-loading-spinner />
        <p>加载中...</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, defineAsyncComponent } from 'vue';
import { useRoute } from 'vue-router';
import WindowControls from '@/components/WindowControls/index.vue';
import { globalRecentItems } from '@/composables/useRecentItems';

const route = useRoute();
const currentComponent = ref(null);
const windowTitle = ref('详情窗口');
const projectId = ref('');
const scriptId = ref('');
const windowId = ref('');

// 组件映射
const componentMap = {
  'project-detail': () => import('@/views/project/detail.vue'),
  'script-create': () => import('@/views/scriptManagement/edit.vue'),
  'script-edit': () => import('@/views/scriptManagement/edit.vue'),
  // 菜单页面组件映射
  'server-manage': () => import('@/views/server/index.vue'),
  'project-manage': () => import('@/views/project/index.vue'),
  'template-manage': () => import('@/views/templateManagement/index.vue'),
  'cloud-build': () => import('@/views/cloud/build/index.vue'),
  'cloud-host': () => import('@/views/cloud/host/index.vue'),
  'cloud-host-template': () => import('@/views/cloud/hostTemplate/index.vue'),
  'security-manage': () => import('@/views/securityGroupManagement/index.vue'),
  'cloud-dns': () => import('@/views/cloud/dns/index.vue'),
  'start-task': () => import('@/views/startTaskManagement/index.vue'),
  'aws-statement': () => import('@/views/awsStatement/index.vue'),
  'script-manage': () => import('@/views/scriptManagement/index.vue'),
  'cron-job-management': () => import('@/views/cronJobManagement/index.vue'),
  'task-manage': () => import('@/views/taskManagement/index.vue'),
  'account-manage': () => import('@/views/accountManagement/index.vue'),
  'key-manage': () => import('@/views/keyManagement/index.vue'),
  'internal-network-management': () => import('@/views/internalNetworkManagement/index.vue'),
  'integration-manage': () => import('@/views/integrationManagement/index.vue'),
  'work-order': () => import('@/views/workOrder/index.vue'),
  'user-management': () => import('@/views/userManagement/index.vue'),
  'admin-management': () => import('@/views/adminManagement/index.vue'),
  'resource-manage': () => import('@/views/resourceManagement/index.vue'),
  'version-manage': () => import('@/views/versionManagement/index.vue'),
  'log-manage': () => import('@/views/logList/index.vue'),
  'project-create': () => import('@/views/templateManagement/editTemplate.vue'),
  'cloud-host-create': () => import('@/views/cloud/host/edit.vue'),
  'log-drawer': () => import('@/components/logDrawer/index.vue'),
  'log-window': () => import('@/views/logWindow/index.vue'),
  'download-window': () => import('@/views/downloadWindow/index.vue'),
  // 可以添加更多组件映射
};

// 处理窗口间通信
const handleSendMessage = (message: any) => {
  if (window.electronAPI) {
    window.electronAPI.sendDetailWindowMessage({
      targetWindowId: 'main',
      message,
    });
  }
};

// 监听来自其他窗口的消息
const handleReceiveMessage = (message: any) => {
  console.log('收到消息:', message);
  // 可以根据消息类型处理不同的逻辑
};

onMounted(async () => {
  // 从URL参数获取配置
  const component = route.query.component as string;
  const title = route.query.title as string;
  const id = route.query.id as string;
  const wId = route.query.windowId as string;

  windowTitle.value = title || '详情窗口';

  // 根据组件类型设置对应的ID
  if (component === 'project-detail') {
    projectId.value = id || '';
  } else if (component === 'script-edit') {
    scriptId.value = id || '';
  }

  windowId.value = wId || '';

  // 动态加载组件
  if (component && componentMap[component]) {
    try {
      const componentModule = await componentMap[component]();
      currentComponent.value = componentModule.default || componentModule;

      // 记录到最近访问（新窗口打开）
      const path = route.query.path as string;
      if (path && windowTitle.value) {
        globalRecentItems.addToRecentItems(windowTitle.value, path, component);
      }
    } catch (error) {
      console.error('加载组件失败:', error);
    }
  }

  // 监听窗口间消息
  if (window.electronAPI) {
    window.electronAPI.onDetailWindowMessage(handleReceiveMessage);
  }
});

// 组件卸载时清理监听
import { onUnmounted } from 'vue';
onUnmounted(() => {
  if (window.electronAPI) {
    window.electronAPI.removeDetailWindowMessageListener();
  }
});
</script>

<style lang="scss" scoped>
.detail-window {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

.window-controls {
  height: 44px;
  background: #ffffff;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6px 0 16px;

  .window-title {
    font-size: 14px;
    color: #333;
    font-weight: 500;
    flex: 1;
    -webkit-app-region: drag;
  }
}

.detail-content {
  padding: 10px;
  flex: 1;
  overflow: auto;
  background: #ffffff;
}

.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;

  p {
    margin-top: 16px;
    color: #666;
  }
}
</style>
