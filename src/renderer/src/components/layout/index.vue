<template>
  <el-container class="layout-container">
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
import { watch, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import CustomMenu from '@/components/menu/index.vue';
import Header from '@/components/header/index.vue';
import LogDrawer from '@/components/logDrawer/index.vue';
import { useGuide } from '@/composables/useGuide';
import router from '@/router';
import { useUserStore } from '@/stores/user';
import { useLogStore } from '@/stores/log';

// 初始化任务日志WebSocket连接
import { useTaskLogStore } from '@/stores/tasklog';
import socketInitializer from '@/utils/socketInit';
const taskLogStore = useTaskLogStore();
taskLogStore.initSocket();

// 初始化日志store
const logStore = useLogStore();

const store = useUserStore();
if (!store.token) {
  router.push('/login');
}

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
      // 打开日志抽屉
      logStore.openLogDrawer();
    }
  }
};

// 组件挂载时添加消息监听
onMounted(() => {
  if (window.electronAPI) {
    window.electronAPI.onDetailWindowMessage(handleDetailWindowMessage);
  }
});

// 组件卸载时移除消息监听
onUnmounted(() => {
  if (window.electronAPI) {
    window.electronAPI.removeDetailWindowMessageListener();
  }
});

const route = useRoute();
const { checkAndStartGuide } = useGuide();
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
