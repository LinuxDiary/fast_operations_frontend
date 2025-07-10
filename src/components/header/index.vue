<template>
  <!-- <el-header height="50px" class="admin-header"> -->
  <div class="header-left">
    <div class="logo">
      <!-- <img src="@/assets/image/login/login-logo.png" alt="Logo" /> -->
    </div>
  </div>
  <div class="header-right">
    <el-icon size="24" color="#8890A1" title="日志" style="margin-right: 20px; cursor: pointer" @click="handleDocumentClick">
      <!-- <Document /> -->
       <img style="width: 24px;" src="@/assets/home/log.png" alt="">
    </el-icon>
    <!-- <el-icon size="24" color="#8890A1" style="margin-right: 40px; cursor: pointer">
      <Bell />
    </el-icon> -->
    <el-dropdown>
      <span class="user-info">
        <el-avatar :size="32" :src="userAvatar" />
        <span>{{ userName }}</span>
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
const userAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'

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
    display: flex;
    align-items: center;
    cursor: pointer;

    span {
      margin-left: 8px;
    }
  }
}
</style>
