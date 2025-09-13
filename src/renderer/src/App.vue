<script setup lang="ts">
import { onMounted } from 'vue';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import { RouterView } from 'vue-router';

import hotReloadDetector from '@/utils/hotReload';

// 初始化热更新检测
onMounted(() => {
  // hotReloadDetector.init(20000) // 每20秒检查一次
});
</script>

<template>
  <el-config-provider :locale="zhCn">
    <RouterView />
  </el-config-provider>
</template>
