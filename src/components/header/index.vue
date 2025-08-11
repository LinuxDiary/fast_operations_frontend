<template>
  <div class="header-left">
    <div class="logo">
    </div>
  </div>
  <div class="header-right">
    <el-icon size="24" color="#8890A1" title="日志" style="margin-right: 12px; cursor: pointer"
      @click="handleDocumentClick">
      <img style="width: 24px;" src="@/assets/home/log.png" alt="">
    </el-icon>
    <el-icon size="24" color="#67c23a" title="下载" style="margin-right: 12px; cursor: pointer"
      @click="handleDownloadClick">
      <svg style="width: 24px; height: 24px; color: #0DC18F;" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 15L7 10H10V3H14V10H17L12 15Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M20 15V18C20 19.1046 19.1046 20 18 20H6C4.89543 20 4 19.1046 4 18V15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </svg>
    </el-icon>
    <el-divider direction="vertical" />
    <el-dropdown>
    <span class="user-info">
      <el-avatar :size="36" :src="userAvatar" />
      <span class="user-name">{{ userName }}</span>
    </span>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item @click="resetGuides" v-if="isDev">
          <el-icon><Refresh /></el-icon>
          重置指引
        </el-dropdown-item>
        <el-dropdown-item @click="handleLogout">退出登录</el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
  </div>
  <LogDrawer />
  <!-- </el-header> -->
</template>

<script setup lang="ts">
import router from '@/router'
import { useUserStore } from '@/stores/user'
import LogDrawer from '../logDrawer/index.vue'
import {useLogStore} from '@/stores/log'
import { useDownloadStore } from '@/stores/download'
import { storeToRefs } from 'pinia'
import { useGuide } from '@/composables/useGuide'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
const logStore = useLogStore()
const downloadStore = useDownloadStore()
const {logDrawerVisibel} = storeToRefs(logStore)
const { resetAllGuides } = useGuide()
const userName = 'admin'
const isDev = import.meta.env.DEV

const handleDocumentClick = () => {
  logDrawerVisibel.value=true
}

const handleDownloadClick = () => {
  downloadStore.openDownloadDrawer()
}

import userAvatar from '@/assets/home/default-avatar.png'
// const userAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'
const handleProfile = () => {
  window.location.href = '/profile'
}

const userStore = useUserStore()
const handleLogout = async () => {
  userStore.logout()
  router.push('/login')
}

/**
 * 重置所有指引状态
 */
const resetGuides = () => {
  resetAllGuides()
  ElMessage.success('指引状态已重置')
}

</script>

<style scoped lang="scss">
.header-left {
  display: flex;
  align-items: center;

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
