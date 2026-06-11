<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import { RouterView, useRoute } from 'vue-router';
import { ElMessageBox } from 'element-plus';
import { useUserStore } from '@renderer/stores/user';
import AiAssistant from '@/components/AiAssistant/index.vue';
import { useAiAssistantStore } from '@/stores/aiAssistant';
const userStore = useUserStore();
const aiStore = useAiAssistantStore();
const route = useRoute();
const isAiAssistantWindow = computed(() => route.path === '/ai-assistant-window');
const currentWindowType = ref<'main' | 'shell' | 'ai-assistant' | 'unknown'>('unknown');
const shouldMountAiAssistant = computed(() => isAiAssistantWindow.value || currentWindowType.value === 'main');

// 初始化热更新检测
onMounted(() => {
  // hotReloadDetector.init(20000) // 每20秒检查一次
  userStore.ensureUserInfoLoaded();
  resolveCurrentWindowType();
  // 在Electron环境中设置更新弹窗监听器
  setupUpdateDialogListener();
});

const resolveCurrentWindowType = async () => {
  try {
    currentWindowType.value = (await window.electronAPI?.getCurrentWindowType?.()) || 'main';
  } catch {
    currentWindowType.value = 'main';
  }
};

// 设置更新弹窗监听器
const setupUpdateDialogListener = () => {
  if ((window as any).electronAPI && (window as any).electronAPI.onUpdateReadyDialog) {
    console.log('设置更新弹窗监听器');
    (window as any).electronAPI.onUpdateReadyDialog((_event: any, data: { version: string; message: string }) => {
      console.log('收到更新准备就绪通知:', data);

      // 确保在下一个事件循环中显示弹窗
      setTimeout(() => {
        ElMessageBox.confirm(data.message, '更新提示', {
          confirmButtonText: '立即更新',
          cancelButtonText: '稍后更新',
          type: 'info',
          closeOnClickModal: false,
          closeOnPressEscape: false,
        })
          .then(() => {
            // 用户选择立即更新
            console.log('用户选择立即更新');
            (window as any).electronAPI.toInstall();
          })
          .catch(() => {
            // 用户选择稍后更新，不做任何处理
            console.log('用户选择稍后更新');
          });
      }, 100);
    });
  }
};
</script>

<template>
  <el-config-provider :locale="zhCn">
    <div
      class="app-shell"
      :class="{
        'ai-open': shouldMountAiAssistant && aiStore.visible && !isAiAssistantWindow,
        'ai-window-shell': isAiAssistantWindow,
      }"
      :style="{ '--ai-panel-width': `${aiStore.panelWidth}px` }"
    >
      <main v-if="!isAiAssistantWindow" class="app-main">
        <RouterView />
      </main>
      <AiAssistant v-if="shouldMountAiAssistant" :window-mode="isAiAssistantWindow" />
    </div>
  </el-config-provider>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 0;
  transition: grid-template-columns 0.22s ease;
}

.app-shell.ai-open {
  grid-template-columns: minmax(0, 1fr) var(--ai-panel-width);
}

.app-main {
  min-width: 0;
  min-height: 100vh;
  overflow: hidden;
}

.app-shell.ai-window-shell {
  display: block;
  min-height: 100vh;
}
</style>
