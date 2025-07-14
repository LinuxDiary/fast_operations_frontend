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
    <el-divider direction="vertical" />
    <el-dropdown>
      <span class="user-info">
        <el-avatar :size="36" :src="userAvatar" />
        <span class="user-name">{{ userName }}</span>
      </span>
      <template #dropdown>
        <el-dropdown-menu>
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
import { storeToRefs } from 'pinia'
const logStore = useLogStore()
const {logDrawerVisibel} = storeToRefs(logStore)
const userName = 'admin'
const handleDocumentClick = () => {
  logDrawerVisibel.value=true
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
