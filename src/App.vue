<script setup lang="ts">
import zhCn from "element-plus/es/locale/lang/zh-cn";
import { RouterView } from 'vue-router'
import DownloadDrawer from '@/components/downloadDrawer/index.vue'
</script>

<template>
  <el-config-provider :locale="zhCn">
    <RouterView />
    <!-- 全局下载抽屉 -->
    <DownloadDrawer />
  </el-config-provider>

</template>
