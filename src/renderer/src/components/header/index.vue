<template>
  <div class="header-container">
    <div class="header-left">
      <div class="logo"></div>
    </div>
    <div class="header-right">
      <el-icon
        size="24"
        color="#8890A1"
        title="日志"
        style="margin-right: 24px; cursor: pointer"
        @click="handleDocumentClick"
      >
        <img style="width: 36px" :src="home_log" alt="" />
      </el-icon>
      <el-icon
        size="24"
        color="#67c23a"
        title="下载"
        style="margin-right: 24px; cursor: pointer"
        @click="handleDownloadClick"
      >
        <img style="width: 36px" :src="home_download" alt="" />
      </el-icon>
      <el-icon size="24" color="#67c23a" title="设置" style="margin-right: 12px; cursor: pointer" @click="openSettings">
        <img style="width: 36px" :src="home_set" alt="" />
      </el-icon>

      <el-divider direction="vertical" />
      <el-dropdown>
        <span class="user-info">
          <el-avatar :size="36" :src="userAvatar" />
          <span class="user-name">{{ userName }}</span>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <!-- <el-dropdown-item @click="resetGuides" v-if="isDev">
            <el-icon><Refresh /></el-icon>
            重置指引
          </el-dropdown-item> -->
            <el-dropdown-item @click="handleLogout">退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
    <!-- 线路管理组件 - 仅在Electron环境中显示 -->
    <RouteManager />
    <WindowControls />
  </div>
  <LogDrawer />
  <!-- 全局下载抽屉 -->
  <DownloadDrawer />
  <!-- </el-header> -->
  <!-- 设置窗口 -->
  <SettingsWindow v-model:visible="showSettings" />
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import DownloadDrawer from '@/components/downloadDrawer/index.vue';
import RouteManager from '@/components/RouteManager/index.vue';
import router from '@/router';
import { useUserStore } from '@/stores/user';
import LogDrawer from '../logDrawer/index.vue';
import WindowControls from '../WindowControls/index.vue';
import { useLogStore } from '@/stores/log';
import { useDownloadStore } from '@/stores/download';
import { useWindowManagerStore } from '@/stores/windowManager';
import { storeToRefs } from 'pinia';
import { useGuide } from '@/composables/useGuide';
import { ElMessage } from 'element-plus';
import SettingsWindow from '@/components/SettingsWindow/index.vue';
import home_download from '@/assets/home/home_download.png';
// import home_download_select from '@/assets/home/home_download_select.png';
import home_log from '@/assets/home/home_log.png';
// import home_log_select from '@/assets/home/home_log_select.png';
import home_set from '@/assets/home/home_set.png';
// import home_set_select from '@/assets/home/home_set_select.png';

// 设置窗口显示状态
const showSettings = ref(false);
// 打开设置窗口
const openSettings = () => {
  showSettings.value = true;
};
const logStore = useLogStore();
const downloadStore = useDownloadStore();
const windowManagerStore = useWindowManagerStore();
const { logDrawerVisibel } = storeToRefs(logStore);
const { resetAllGuides } = useGuide();
const userStore = useUserStore();
// 注意：切换线路后 username/pages 会异步刷新，必须用 computed 保持响应式
const userName = computed(() => userStore.username || '');

const handleDocumentClick = () => {
  // logDrawerVisibel.value = true;
  windowManagerStore.openDetailWindow({
    windowId: `log-window`,
    component: 'log-window',
    title: `操作日志`,
    params: {},
  });
};

const handleDownloadClick = () => {
  downloadStore.openDownloadDrawer();
};

import userAvatar from '@/assets/home/default-avatar.png';
// const userAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'
const handleProfile = () => {
  window.location.href = '/profile';
};

const handleLogout = async () => {
  userStore.logout();
  router.push('/login');
};

/**
 * 重置所有指引状态
 */
const resetGuides = () => {
  resetAllGuides();
  ElMessage.success('指引状态已重置');
};
</script>

<style scoped lang="scss">
.header-container {
  display: flex;
  align-items: center;
  justify-content: end;
  width: 100%;
  height: 100%;
  -webkit-app-region: drag;
}

.header-left {
  display: flex;
  align-items: center;
  -webkit-app-region: no-drag;

  .logo {
    height: 50px;
    display: flex;
    align-items: center;
    padding: 10px;

    img {
      height: 40px;
    }
  }
}

.header-right {
  display: flex;
  align-items: center;
  -webkit-app-region: no-drag;
  gap: 12px;

  .user-language {
    margin-right: 40px;
  }

  .time-zone {
    margin-right: 20px;
  }

  .user-info {
    margin-left: 12px;
    display: flex;
    align-items: center;
    cursor: pointer;

    .user-name {
      margin-left: 8px;
    }
  }
}
</style>
