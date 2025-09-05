<template>
  <div v-if="isElectron" class="window-controls">
    <!-- 设置按钮 -->

    <!-- 窗口控制按钮 -->
    <div class="window-actions">
      <button class="control-btn settings-btn" @click="openSettings" title="设置">
        <!-- <svg width="12" height="12" viewBox="0 0 12 12">
          <path d="M6 1.5a4.5 4.5 0 100 9 4.5 4.5 0 000-9zM6 0a6 6 0 110 12A6 6 0 016 0z" fill="currentColor"/>
          <path d="M6 3.75a2.25 2.25 0 100 4.5 2.25 2.25 0 000-4.5zM6 2.25a3.75 3.75 0 110 7.5 3.75 3.75 0 010-7.5z" fill="currentColor"/>
          <path d="M5.25 1.5h1.5v1.5h-1.5V1.5zM5.25 9h1.5v1.5h-1.5V9zM1.5 5.25h1.5v1.5H1.5v-1.5zM9 5.25h1.5v1.5H9v-1.5z" fill="currentColor"/>
        </svg> -->
        <el-icon siz="12">
          <setting />
        </el-icon>
      </button>
      <button class="control-btn minimize-btn" @click="minimizeWindow" title="最小化">
        <svg width="12" height="12" viewBox="0 0 12 12">
          <rect x="2" y="5" width="8" height="2" fill="currentColor"/>
        </svg>
      </button>
      <button class="control-btn maximize-btn" @click="maximizeWindow" title="最大化">
        <svg width="12" height="12" viewBox="0 0 12 12">
          <rect x="2" y="2" width="8" height="8" stroke="currentColor" stroke-width="1.5" fill="none"/>
        </svg>
      </button>
      <button class="control-btn close-btn" @click="closeWindow" title="关闭">
        <svg width="12" height="12" viewBox="0 0 12 12">
          <path d="M2 2 L10 10 M10 2 L2 10" stroke="currentColor" stroke-width="1.5"/>
        </svg>
      </button>
    </div>

    <!-- 设置窗口 -->
    <SettingsWindow v-model:visible="showSettings" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import SettingsWindow from '@/components/SettingsWindow/index.vue'

// 检测是否在Electron环境
const isElectron = ref(false)

// 设置窗口显示状态
const showSettings = ref(false)

// 打开设置窗口
const openSettings = () => {
  showSettings.value = true
}

// 窗口控制函数
const minimizeWindow = () => {
  if ((window as any).electronAPI) {
    (window as any).electronAPI.minimize()
  }
}

const maximizeWindow = () => {
  if ((window as any).electronAPI) {
    (window as any).electronAPI.maximize()
  }
}

const closeWindow = () => {
  if ((window as any).electronAPI) {
    // 使用closeCurrentWindow方法，确保只关闭当前窗口
    if ((window as any).electronAPI.closeCurrentWindow) {
      (window as any).electronAPI.closeCurrentWindow()
    } else {
      // 兼容旧版本
      (window as any).electronAPI.close()
    }
  }
}

// 初始化
onMounted(() => {
  // 检测Electron环境
  isElectron.value = !!(window as any).electronAPI
})
</script>

<style scoped lang="scss">
.window-controls {
  margin-left: 10px;
  display: flex;
  align-items: center;
  justify-content: end;
  height: 100%;
  background: transparent;
  -webkit-app-region: no-drag;
  // width: 100%;

  .settings-btn {
    width: 32px;
    height: 32px;
    border: none;
    background: transparent;
    color: var(--el-text-color-regular);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
    border-radius: 4px;
    margin-right: auto;

    &:hover {
      background-color: var(--el-fill-color-light);
      color: var(--el-color-primary);
    }

    &:active {
      background-color: var(--el-fill-color);
    }

    svg {
      pointer-events: none;
    }
  }

  .window-actions {
    display: flex;
    align-items: center;
  }

  .control-btn {
    width: 46px;
    height: 32px;
    border: none;
    background: transparent;
    color: var(--el-text-color-regular);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
    border-radius: 0;

    &:hover {
      background-color: var(--el-fill-color-light);
      color: var(--el-color-primary);
    }

    &:active {
      background-color: var(--el-fill-color);
    }

    svg {
      pointer-events: none;
    }
  }

  .close-btn {
    &:hover {
      background-color: var(--el-color-danger);
      color: var(--el-color-white);
    }

    &:active {
      background-color: var(--el-color-danger-dark-2);
    }
  }

  .minimize-btn:hover,
  .maximize-btn:hover {
    background-color: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
  }

  .minimize-btn:active,
  .maximize-btn:active {
    background-color: var(--el-color-primary-light-8);
  }
}

// 深色主题适配
@media (prefers-color-scheme: dark) {
  .window-controls {
    .control-btn {
      color: var(--el-text-color-regular);

      &:hover {
        background-color: var(--el-fill-color-dark);
        color: var(--el-color-primary);
      }

      &:active {
        background-color: var(--el-fill-color-darker);
      }
    }

    .minimize-btn:hover,
    .maximize-btn:hover {
      background-color: var(--el-color-primary-light-7);
    }
  }
}
</style>
