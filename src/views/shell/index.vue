<template>
  <div class="shell-page">
    <!-- 多tab模式的tab栏 -->
    <div v-if="isMultiMode" class="shell-tabs">
      <div class="tabs-container">
        <div
          v-for="tab in shellTabs"
          :key="tab.id"
          :class="['tab-item', { active: activeTabId === tab.id }]"
          @click="switchTab(tab.id)"
        >
          <el-icon><Monitor /></el-icon>
          <span class="tab-name">{{ tab.name }}</span>
          <el-icon class="close-icon" @click.stop="closeTab(tab.id)"><Close /></el-icon>
        </div>
      </div>
      <WindowControls />
    </div>

    <!-- 单tab模式的header -->
    <div v-else class="shell-header">
      <div class="server-info">
        <el-icon><Monitor /></el-icon>
        <span class="server-name">{{ currentServer.name }}</span>
        <span class="server-host">{{ currentServer.host }}:{{ currentServer.port }}</span>
      </div>
      <div class="shell-actions">
        <el-button size="small" @click="reconnect" :loading="connecting">
          <el-icon><Refresh /></el-icon>
          重连
        </el-button>
        <el-button size="small" @click="clearTerminal">
          <el-icon><Delete /></el-icon>
          清屏
        </el-button>
        <WindowControls />
      </div>
    </div>

    <div class="shell-content">
      <!-- 多tab模式：显示多个terminal -->
      <div v-if="isMultiMode" class="multi-shell-container">
        <div
          v-for="tab in shellTabs"
          :key="tab.id"
          v-show="activeTabId === tab.id"
          class="shell-tab-content"
        >
          <TerminalShell :ref="(el) => setShellRef(el, tab.id)" :standalone="true" />
        </div>
      </div>

      <!-- 单tab模式：显示单个terminal -->
       <div v-else class="single-shell-container">
         <TerminalShell ref="tableShellRef" :standalone="true" />
       </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { Monitor, Refresh, Delete, Close } from '@element-plus/icons-vue'
import TerminalShell from '@/components/TerminalShell/index.vue'
import WindowControls from '@/components/WindowControls/index.vue'
import { ElMessage } from 'element-plus'

const route = useRoute()
const tableShellRef = ref<any>(null)
const connecting = ref(false)

// 检测是否为多tab模式
const isMultiMode = ref(route.query.mode === 'multi')

// 多tab模式的状态管理
const shellTabs = ref<Array<{id: string, name: string, host: string, port: string}>>([])
const activeTabId = ref<string>('')
const shellRefs = ref<Record<string, any>>({})

// 当前服务器信息（单tab模式）
const currentServer = ref({
  id: route.query.serverId as string,
  name: decodeURIComponent(route.query.serverName as string || ''),
  host: route.query.host as string,
  port: route.query.port as string
})

// 设置shell组件的ref
const setShellRef = (el: any, tabId: string) => {
  if (el) {
    shellRefs.value[tabId] = el
  } else {
    delete shellRefs.value[tabId]
  }
}

// 初始化多tab模式
if (isMultiMode.value) {
  // 添加初始tab
  const initialTab = {
    id: currentServer.value.id,
    name: currentServer.value.name,
    host: currentServer.value.host,
    port: currentServer.value.port
  }
  shellTabs.value.push(initialTab)
  activeTabId.value = initialTab.id
  document.title = `SSH终端 - 多窗口模式`
} else {
  document.title = `SSH终端 - ${currentServer.value.name}`
}

/**
 * 切换tab
 */
const switchTab = (tabId: string) => {
  activeTabId.value = tabId
  const tab = shellTabs.value.find(t => t.id === tabId)
  if (tab) {
    document.title = `SSH终端 - ${tab.name}`
  }
}

/**
 * 关闭tab
 */
const closeTab = (tabId: string) => {
  const tabIndex = shellTabs.value.findIndex(t => t.id === tabId)
  if (tabIndex === -1) return

  // 关闭对应的shell连接
  const shellRef = shellRefs.value[tabId]
  if (shellRef && shellRef.close) {
    shellRef.close()
  }

  // 删除tab
  shellTabs.value.splice(tabIndex, 1)
  delete shellRefs.value[tabId]

  // 如果关闭的是当前活动tab，切换到其他tab
  if (activeTabId.value === tabId) {
    if (shellTabs.value.length > 0) {
      const newActiveTab = shellTabs.value[Math.max(0, tabIndex - 1)]
      switchTab(newActiveTab.id)
    } else {
      // 所有tab都关闭了，关闭窗口
      window.close()
    }
  }
}

/**
 * 添加新tab
 */
const addTab = (serverInfo: {id: string, name: string, host: string, port: string}) => {
  // 检查是否已存在相同的tab
  const existingTab = shellTabs.value.find(t => t.id === serverInfo.id)
  if (existingTab) {
    switchTab(existingTab.id)
    return
  }

  // 添加新tab
  shellTabs.value.push(serverInfo)
  switchTab(serverInfo.id)

  // 等待DOM更新后初始化shell连接
  nextTick(() => {
    const shellRef = shellRefs.value[serverInfo.id]
    if (shellRef) {
      shellRef.open(serverInfo)
    }
  })
}

/**
 * 初始化SSH连接
 */
const initShell = async () => {
  if (isMultiMode.value) {
    // 多tab模式：初始化第一个tab
    const firstTab = shellTabs.value[0]
    if (firstTab) {
      nextTick(() => {
        const shellRef = shellRefs.value[firstTab.id]
        if (shellRef) {
          shellRef.open(firstTab)
        }
      })
    }
  } else {
    // 单tab模式
    if (tableShellRef.value && currentServer.value.id) {
      // await nextTick()
      tableShellRef.value.open(currentServer.value)
    }
  }
}

/**
 * 重新连接
 */
const reconnect = async () => {
  connecting.value = true
  try {
    if (isMultiMode.value) {
      const shellRef = shellRefs.value[activeTabId.value]
      if (shellRef) {
        await shellRef.close()
        setTimeout(() => {
          const activeTab = shellTabs.value.find(t => t.id === activeTabId.value)
          if (activeTab) {
            shellRef.open(activeTab)
          }
          connecting.value = false
        }, 1000)
      }
    } else {
      if (tableShellRef.value) {
        await tableShellRef.value.close()
        setTimeout(() => {
          initShell()
          connecting.value = false
        }, 1000)
      }
    }
  } catch (error) {
    console.error('重连失败:', error)
    ElMessage.error('重连失败')
    connecting.value = false
  }
}

/**
 * 清屏
 */
const clearTerminal = () => {
  if (isMultiMode.value) {
    const shellRef = shellRefs.value[activeTabId.value]
    if (shellRef && shellRef.clearTerminal) {
      shellRef.clearTerminal()
    }
  } else {
    if (tableShellRef.value && tableShellRef.value.clearTerminal) {
      tableShellRef.value.clearTerminal()
    }
  }
}

/**
 * 处理窗口间通信
 */
const handleMessage = (event: MessageEvent) => {
  if (event.data.type === 'ADD_SHELL_TAB') {
    addTab(event.data.data)
  }
}

// 监听窗口间通信
window.addEventListener('message', handleMessage)

// 组件挂载后初始化
onMounted(() => {
  // 延迟初始化，确保组件完全加载
  setTimeout(() => {
    initShell()
  }, 500)
})

// 组件卸载时清理
onUnmounted(() => {
  // 移除窗口间通信监听
  window.removeEventListener('message', handleMessage)

  if (isMultiMode.value) {
    // 关闭所有shell连接
    Object.values(shellRefs.value).forEach((shellRef: any) => {
      if (shellRef && shellRef.close) {
        shellRef.close()
      }
    })
  } else {
    if (tableShellRef.value) {
      tableShellRef.value.close()
    }
  }
})

// 监听窗口关闭事件
window.addEventListener('beforeunload', () => {
  if (isMultiMode.value) {
    Object.values(shellRefs.value).forEach((shellRef: any) => {
      if (shellRef && shellRef.close) {
        shellRef.close()
      }
    })
  } else {
    if (tableShellRef.value) {
      tableShellRef.value.close()
    }
  }
})
</script>

<style scoped lang="scss">
.shell-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #1e1e1e;
  color: #ffffff;
}

// 多tab模式的tab栏
.shell-tabs {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #2d2d2d;
  border-bottom: 1px solid #404040;
  height: 40px;
  -webkit-app-region: drag;

  .tabs-container {
    display: flex;
    flex: 1;
    overflow-x: auto;
    -webkit-app-region: no-drag;

    .tab-item {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 12px;
      background: #404040;
      border-right: 1px solid #606060;
      cursor: pointer;
      transition: all 0.2s ease;
      white-space: nowrap;
      min-width: 120px;
      max-width: 200px;

      &:hover {
        background: #505050;
      }

      &.active {
        background: #1e1e1e;
        color: #409eff;
      }

      .tab-name {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        font-size: 13px;
      }

      .close-icon {
        opacity: 0.6;
        transition: opacity 0.2s ease;

        &:hover {
          opacity: 1;
          color: #f56c6c;
        }
      }
    }
  }
}

// 单tab模式的header
.shell-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #2d2d2d;
  border-bottom: 1px solid #404040;
  -webkit-app-region: drag;

  .server-info {
    display: flex;
    align-items: center;
    gap: 8px;

    .server-name {
      font-weight: 600;
      color: #ffffff;
    }

    .server-host {
      color: #a0a0a0;
      font-size: 14px;
    }
  }

  .shell-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    -webkit-app-region: no-drag;
  }
}

.shell-content {
  flex: 1;
  overflow: hidden;

  .multi-shell-container,
  .single-shell-container {
    height: 100%;

    .shell-tab-content {
      height: 100%;
    }
  }

  :deep(.terminal-container) {
    height: 100%;
  }

  :deep(.xterm) {
    height: 100%;
  }

  :deep(.xterm-viewport) {
    background-color: #1e1e1e !important;
  }

  :deep(.xterm-screen) {
    background-color: #1e1e1e !important;
  }
}

// 深色主题适配
:deep(.el-button) {
  background-color: #404040;
  border-color: #606060;
  color: #ffffff;

  &:hover {
    background-color: #505050;
    border-color: #707070;
  }
}

:deep(.el-icon) {
  color: #ffffff;
}

// 滚动条样式
.tabs-container::-webkit-scrollbar {
  height: 4px;
}

.tabs-container::-webkit-scrollbar-track {
  background: #2d2d2d;
}

.tabs-container::-webkit-scrollbar-thumb {
  background: #606060;
  border-radius: 2px;

  &:hover {
    background: #707070;
  }
}
</style>
