<template>
  <div v-if="isElectron" class="window-controls">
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
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

// 检测是否在Electron环境
const isElectron = ref(false)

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
  height: 100%;
  background: transparent;
  -webkit-app-region: no-drag;
  // z-index: 1000;
  // min-width: 138px; /* 确保有足够的宽度显示三个按钮 */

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
