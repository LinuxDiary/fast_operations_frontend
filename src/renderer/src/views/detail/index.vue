<template>
  <div class="detail-window">
    <!-- 窗口控制栏 -->
    <div class="window-controls">
      <div class="window-title">
        <span class="title-text">{{ windowTitle }}</span>
        <div class="title-tags" v-if="tags.length > 0">
          <el-tag v-for="t in tags" :key="t" class="title-tag" size="small" type="success" effect="light" round>
            {{ t }}
          </el-tag>
        </div>
      </div>
      <WindowControls :showSettingButton="false" />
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
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import WindowControls from '@/components/WindowControls/index.vue';
import { globalRecentItems } from '@/composables/useRecentItems';
import { dynamicComponentMap } from '@/utils/pageMapping';

const route = useRoute();
const currentComponent = ref(null);
const windowTitle = ref('详情窗口');
const projectId = ref('');
const scriptId = ref('');
const windowId = ref('');
const tags = ref<string[]>([]);

// 使用统一的动态组件映射
const componentMap = dynamicComponentMap;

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
  console.log('wid:', route.query);
  windowId.value = wId || '';

  const tp = route.query.tags as unknown;
  if (Array.isArray(tp)) {
    tags.value = tp.filter(t => typeof t === 'string') as string[];
  } else if (typeof tp === 'string') {
    tags.value = tp
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);
  }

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
  height: 58px;
  background: #ffffff;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6px 0 16px;

  .window-title {
    height: 58px;
    line-height: 58px;
    font-size: 14px;
    color: #333;
    font-weight: 500;
    flex: 1;
    -webkit-app-region: drag;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .title-text {
    white-space: nowrap;
  }
  .title-tags {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-left: 8px;
  }
  .title-tags .el-tag {
    margin-bottom: 0;
  }
  .title-tags .title-tag {
    color: #03bf8a !important;
    background-color: rgba(3, 191, 138, 0.12) !important;
    border-color: rgba(3, 191, 138, 0.25) !important;
    border-radius: 4px;
    padding: 0 8px;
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
