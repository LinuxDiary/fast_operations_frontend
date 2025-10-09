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
          <el-icon>
            <Monitor />
          </el-icon>
          <span class="tab-name">{{ tab.name }}</span>
          <el-icon class="close-icon" @click.stop="closeTab(tab.id)">
            <Close />
          </el-icon>
        </div>
      </div>
      <div class="shell-actions">
        <el-button size="small" @click="reconnect" :loading="connecting">
          <el-icon>
            <Refresh />
          </el-icon>
          重连
        </el-button>
        <el-button size="small" @click="clearTerminal">
          <el-icon>
            <Delete />
          </el-icon>
          清屏
        </el-button>
        <WindowControls :showSettingButton="false" />
      </div>
    </div>

    <!-- 单tab模式的header -->
    <div v-else class="shell-header">
      <div class="server-info">
        <el-icon>
          <Monitor />
        </el-icon>
        <span class="server-name">{{ currentServer.name }}</span>
        <span class="server-host">{{ currentServer.host }}:{{ currentServer.port }}</span>
      </div>
      <div class="shell-actions">
        <el-button size="small" @click="reconnect" :loading="connecting">
          <el-icon>
            <Refresh />
          </el-icon>
          重连
        </el-button>
        <el-button size="small" @click="clearTerminal">
          <el-icon>
            <Delete />
          </el-icon>
          清屏
        </el-button>
        <WindowControls :showSettingButton="false" />
      </div>
    </div>

    <div class="shell-content">
      <!-- 多tab模式：显示多个terminal -->
      <div v-if="isMultiMode" class="multi-shell-container">
        <div v-for="tab in shellTabs" :key="tab.id" v-show="activeTabId === tab.id" class="shell-tab-content">
          <TerminalShell :ref="el => setShellRef(el, tab.id)" :standalone="true" :server-data="tab.serverData" />
        </div>
      </div>

      <!-- 单tab模式：显示单个terminal -->
      <div v-else class="single-shell-container">
        <TerminalShell ref="tableShellRef" :standalone="true" :server-data="currentServer.serverData" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import { Monitor, Refresh, Delete, Close } from '@element-plus/icons-vue';
import TerminalShell from '@/components/TerminalShell/index.vue';
import WindowControls from '@/components/WindowControls/index.vue';
import { ElMessage } from 'element-plus';

const route = useRoute();
const tableShellRef = ref<HTMLElement | null>(null);
const connecting = ref(false);

// 检测是否为多tab模式
const isMultiMode = ref(route.query.mode === 'multi');

// 多tab模式的状态管理
const shellTabs = ref<ShellTab[]>([]);
const activeTabId = ref<number>(-1);
const shellRefs = ref<Record<string, HTMLElement | null>>({});

// 解析完整的服务器数据
const parseServerData = (): ServerInfo | null => {
  console.log('route.query', route.query);
  try {
    if (route.query.serverData) {
      const parsed = JSON.parse(decodeURIComponent(route.query.serverData as string));
      console.log('解析到的完整服务器数据:', parsed);
      return parsed as ServerInfo;
    } else {
      // 如果没有完整的serverData，从URL参数构建基本的ServerInfo
      const serverInfo: any = {
        id: route.query.serverId as string,
        name: decodeURIComponent((route.query.serverName as string) || ''),
        host: route.query.host as string,
        port: parseInt(route.query.port as string) || 22,
      };

      // 添加instance_id、ssh_user和username参数
      if (route.query.instance_id) {
        serverInfo.instance_id = route.query.instance_id as string;
      }
      if (route.query.ssh_user) {
        serverInfo.ssh_user = route.query.ssh_user as string;
      }
      if (route.query.username) {
        serverInfo.username = route.query.username as string;
      }
      if (route.query.cloud_host_id) {
        serverInfo.cloud_host_id = route.query.cloud_host_id as string;
      }

      console.log('URL参数中的instance_id:', route.query.instance_id);
      console.log('URL参数中的ssh_user:', route.query.ssh_user);
      console.log('URL参数中的username:', route.query.username);
      console.log('从URL参数构建的服务器数据:', serverInfo);
      return serverInfo as ServerInfo;
    }
  } catch (error) {
    console.warn('解析serverData失败:', error);
  }
  return null;
};

// 当前服务器信息（单tab模式）
const currentServer = ref({
  id: route.query.serverId as string,
  name: decodeURIComponent((route.query.serverName as string) || ''),
  host: route.query.host as string,
  port: route.query.port as string,
  serverData: parseServerData(), // 添加完整的服务器数据
});

// 待发送的命令
const pendingCommand = ref('');
const pendingCommands = ref<Record<string, string>>({});

// 设置shell组件的ref
const setShellRef = (el: HTMLElement | null, tabId: number): void => {
  if (el) {
    shellRefs.value[tabId] = el;
  } else {
    delete shellRefs.value[tabId];
  }
};

// 初始化多tab模式
if (isMultiMode.value) {
  // 添加初始tab，包含serverData
  const initialTab: ShellTab = {
    id: parseInt(currentServer.value.id),
    name: currentServer.value.name,
    host: currentServer.value.host,
    port: currentServer.value.port,
    serverData: currentServer.value.serverData, // 添加完整的服务器数据
  };
  shellTabs.value.push(initialTab);
  activeTabId.value = initialTab.id;
  document.title = `SSH终端 - 多窗口模式`;
} else {
  document.title = `SSH终端 - ${currentServer.value.name}`;
}

// Electron环境下的主进程通信
// 监听来自主进程的命令
if (window.electronAPI) {
  window.electronAPI.onReceiveCommand((data: { serverId: string; command: string }) => {
    console.log('收到主进程命令:', data);
    const { serverId, command } = data;

    if (isMultiMode.value) {
      // 多tab模式，为指定服务器发送命令
      const shellRef = shellRefs.value[serverId] as any;
      if (shellRef && shellRef.isSSHConnected && shellRef.isSSHConnected()) {
        console.log(`多tab模式：向服务器 ${serverId} 发送命令: ${command}`);
        const success = shellRef.sendCommand(command);
        // 通知主进程命令执行结果
        window.electronAPI!.notifyCommandResult({
          serverId,
          success,
          error: success ? undefined : '命令发送失败',
        });
      } else {
        console.warn(`服务器 ${serverId} 的shell未连接，无法发送命令`);
        window.electronAPI!.notifyCommandResult({
          serverId,
          success: false,
          error: 'Shell未连接',
        });
      }
    } else {
      // 单tab模式
      if (currentServer.value.id.toString() === serverId) {
        const shellRef = tableShellRef.value as any;
        if (shellRef && shellRef.isSSHConnected && shellRef.isSSHConnected()) {
          console.log(`单tab模式：向服务器 ${serverId} 发送命令: ${command}`);
          const success = shellRef.sendCommand(command);
          // 通知主进程命令执行结果
          window.electronAPI!.notifyCommandResult({
            serverId,
            success,
            error: success ? undefined : '命令发送失败',
          });
        } else {
          console.warn(`服务器 ${serverId} 的shell未连接，无法发送命令`);
          window.electronAPI!.notifyCommandResult({
            serverId,
            success: false,
            error: 'Shell未连接',
          });
        }
      }
    }
  });
}

/**
 * 切换tab
 */
const switchTab = (tabId: number): void => {
  activeTabId.value = tabId;
  const tab = shellTabs.value.find(t => t.id === tabId);
  if (tab) {
    document.title = `SSH终端 - ${tab.name}`;
  }
};

/**
 * 关闭tab
 */
const closeTab = (tabId: number): void => {
  const tabIndex = shellTabs.value.findIndex(t => t.id === tabId);
  if (tabIndex === -1) return;

  // 关闭对应的shell连接
  const shellRef = shellRefs.value[tabId] as any;
  if (shellRef && shellRef.close) {
    shellRef.close();
  }

  // 删除tab
  shellTabs.value.splice(tabIndex, 1);
  delete shellRefs.value[tabId];

  // 如果关闭的是当前活动tab，切换到其他tab
  if (activeTabId.value === tabId) {
    if (shellTabs.value.length > 0) {
      const newActiveTab = shellTabs.value[Math.max(0, tabIndex - 1)];
      switchTab(newActiveTab.id);
    } else {
      // 所有tab都关闭了，关闭窗口
      window.close();
    }
  }
};

/**
 * 添加新tab
 */
const addTab = (
  serverInfo: { id: string; name: string; host: string; port: string; serverData?: ServerInfo },
  command?: string
): void => {
  console.log('添加新tab:', serverInfo, shellTabs.value, command);
  // 检查是否已存在相同的tab
  const existingTab = shellTabs.value.find(t => t.id == parseInt(serverInfo.id));
  if (existingTab) {
    switchTab(existingTab.id);
    // 如果有命令，直接发送到现有tab
    if (command) {
      sendCommandToTab(serverInfo.id, command);
    }
    return;
  }

  // 添加新tab，包含serverData
  const newTab: ShellTab = {
    id: parseInt(serverInfo.id),
    name: serverInfo.name,
    host: serverInfo.host,
    port: serverInfo.port,
    serverData: serverInfo.serverData, // 保存完整的服务器数据
  };
  shellTabs.value.push(newTab);
  switchTab(newTab.id);

  // 如果有命令，保存到sessionStorage和pendingCommands
  if (command) {
    // 保存到sessionStorage供TerminalShell组件使用
    sessionStorage.setItem(`pending_command_${serverInfo.id}`, command);
    // 同时保存到pendingCommands作为备用
    pendingCommands.value[serverInfo.id] = command;
  }

  // 等待DOM更新后初始化shell连接
  nextTick(() => {
    const shellRef = shellRefs.value[serverInfo.id];
    if (shellRef) {
      // 传递完整的服务器数据给TerminalShell
      shellRef.open(serverInfo.serverData || serverInfo);
      // 开始检查连接状态
      // setTimeout(() => {
      //   checkConnectionAndSendCommand(serverInfo.id)
      // }, 500)
    }
  });
};

/**
 * 初始化SSH连接
 */
const initShell = async () => {
  if (isMultiMode.value) {
    // 多tab模式：初始化第一个tab
    const firstTab = shellTabs.value[0];
    if (firstTab) {
      nextTick(() => {
        const shellRef = shellRefs.value[firstTab.id];
        if (shellRef) {
          shellRef.open(firstTab);
          // setTimeout(() => {
          //   reconnect()
          // }, 0);
          // setTimeout(() => {
          //   // 开始检查连接状态
          //   checkConnectionAndSendCommand(firstTab.id)
          // }, 100)
        }
      });
    }
  } else {
    // 单tab模式
    if (tableShellRef.value && currentServer.value.id) {
      await nextTick();
      // setTimeout(() => {

      tableShellRef.value.open(currentServer.value);
      // }, 500);
      // tableShellRef.value.close()
      // tableShellRef.value.open(currentServer.value)

      // setTimeout(() => {
      //   // 开始检查连接状态
      //   checkConnectionAndSendCommand(currentServer.value.id)
      // }, 100)
    }
  }
};

/**
 * 重新连接
 */
const reconnect = async () => {
  connecting.value = true;
  try {
    if (isMultiMode.value) {
      const shellRef = shellRefs.value[activeTabId.value];
      if (shellRef) {
        await shellRef.close();
        setTimeout(() => {
          const activeTab = shellTabs.value.find(t => t.id === activeTabId.value);
          if (activeTab) {
            shellRef.open(activeTab);
          }
          connecting.value = false;
        }, 0);
      }
    } else {
      if (tableShellRef.value) {
        await tableShellRef.value.close();
        setTimeout(() => {
          initShell();
          connecting.value = false;
        }, 1000);
      }
    }
  } catch (error) {
    console.error('重连失败:', error);
    ElMessage.error('重连失败');
    connecting.value = false;
  }
};

/**
 * 清屏
 */
const clearTerminal = () => {
  if (isMultiMode.value) {
    const shellRef = shellRefs.value[activeTabId.value];
    if (shellRef && shellRef.clearTerminal) {
      shellRef.clearTerminal();
    }
  } else {
    if (tableShellRef.value && tableShellRef.value.clearTerminal) {
      tableShellRef.value.clearTerminal();
    }
  }
};

// 窗口通信处理
const handleMessage = (event: MessageEvent) => {
  console.log('收到窗口消息:', event.data);

  switch (event.data.type) {
    case 'ADD_SHELL_TAB':
      // 添加新的shell tab
      const { id, name, host, port, command, serverData } = event.data.data;

      addTab({ id, name, host, port, serverData }, command);
      break;

    case 'SET_INITIAL_COMMAND':
      // 设置初始命令（用于第一个tab）
      pendingCommand.value = event.data.data.command;
      break;

    case 'SEND_COMMAND_TO_TAB':
      // 向指定tab发送命令
      const { serverId, command: cmd } = event.data.data;
      sendCommandToTab(serverId, cmd);
      break;

    // case 'TAB_CONNECTION_READY':
    //   // tab连接已建立，检查是否有待发送的命令
    //   const { serverId: readyServerId } = event.data
    //   console.log(`收到tab连接就绪通知: ${readyServerId}`)

    //   // 检查是否有待发送的命令
    //   const pendingCmd = pendingCommands.value[readyServerId]
    //   if (pendingCmd) {
    //     console.log(`发送待发送命令到 ${readyServerId}: ${pendingCmd}`)
    //     sendCommandToTab(readyServerId, pendingCmd)
    //     // 发送后清除待发送命令
    //     delete pendingCommands.value[readyServerId]
    //   }

    //   // 通知父窗口tab连接已建立
    //   notifyTabConnectionReady(readyServerId)
    //   break
  }
};

// 监听窗口消息
window.addEventListener('message', handleMessage);

// 发送窗口准备完成消息
const notifyWindowReady = () => {
  if (window.opener) {
    window.opener.postMessage(
      {
        type: 'SHELL_WINDOW_READY',
      },
      '*'
    );
  }
};

// 通知tab连接已建立
const notifyTabConnectionReady = (serverId: string) => {
  if (window.opener) {
    window.opener.postMessage(
      {
        type: 'TAB_CONNECTION_READY',
        serverId,
      },
      '*'
    );
  }
};

// 通知命令执行结果
const notifyCommandResult = (serverId: string, success: boolean, error?: string) => {
  if (window.opener) {
    window.opener.postMessage(
      {
        type: 'COMMAND_EXECUTION_RESULT',
        serverId,
        success,
        error,
      },
      '*'
    );
  }
};

// 向指定tab发送命令
const sendCommandToTab = (serverId: string, command: string) => {
  const shellRef = isMultiMode.value ? shellRefs.value[serverId] : tableShellRef.value;

  if (shellRef && shellRef.isSSHConnected && shellRef.isSSHConnected()) {
    const success = shellRef.sendCommand(command);
    notifyCommandResult(serverId, success, success ? undefined : '命令发送失败');

    // 命令发送后清除待发送状态
    if (success) {
      delete pendingCommands.value[serverId];
      sessionStorage.removeItem(`pending_command_${serverId}`);
    }
  } else {
    // 连接未建立，等待连接后再发送
    console.log(`服务器 ${serverId} 连接未建立，等待连接后发送命令`);
    pendingCommands.value[serverId] = command;
    sessionStorage.setItem(`pending_command_${serverId}`, command);
  }
};

// 监听SSH连接状态变化
const checkConnectionAndSendCommand = (serverId: string) => {
  const shellRef = isMultiMode.value ? shellRefs.value[serverId] : tableShellRef.value;

  if (shellRef && shellRef.isSSHConnected && shellRef.isSSHConnected()) {
    // SSH连接已建立，TerminalShell组件会自动监听输出稳定性并通知准备状态
    console.log(`服务器 ${serverId} SSH连接已建立，等待终端准备完毕`);
  } else {
    // 继续检查连接状态
    setTimeout(() => checkConnectionAndSendCommand(serverId), 500);
  }
};

// 等待收到第一条输出消息后发送命令
const waitForFirstOutputAndSendCommand = (shellRef: any, serverId: string, command: string) => {
  const socket = shellRef.getSocket();
  if (!socket) {
    console.error(`服务器 ${serverId} 无法获取Socket实例`);
    notifyCommandResult(serverId, false, '无法获取Socket实例');
    return;
  }

  let hasReceivedFirstOutput = false;
  let lastOutputTime = 0;
  let delayTimer: number | null = null;

  // 总超时时间30秒
  const totalTimeout = setTimeout(() => {
    console.warn(`服务器 ${serverId} 总等待时间超时，强制发送命令`);
    socket.off('ssh_output', onOutput);
    if (delayTimer) {
      clearTimeout(delayTimer);
    }
    sendCommandAfterDelay(shellRef, serverId, command);
  }, 30000);

  const onOutput = () => {
    const currentTime = Date.now();
    lastOutputTime = currentTime;

    if (!hasReceivedFirstOutput) {
      hasReceivedFirstOutput = true;
      console.log(`服务器 ${serverId} 收到首次输出，开始动态延迟发送`);
    }

    // 清除之前的延迟定时器
    if (delayTimer) {
      clearTimeout(delayTimer);
    }

    // 设置新的延迟定时器
    delayTimer = setTimeout(() => {
      // 500ms后检查是否还有新的输出
      const timeSinceLastOutput = Date.now() - lastOutputTime;
      if (timeSinceLastOutput >= 500) {
        console.log(`服务器 ${serverId} 输出已稳定500ms，发送命令`);
        clearTimeout(totalTimeout);
        socket.off('ssh_output', onOutput);
        sendCommandAfterDelay(shellRef, serverId, command);
      } else {
        // 如果在这500ms内又有新输出，重新设置定时器
        console.log(`服务器 ${serverId} 在延迟期间收到新输出，重新延迟`);
        delayTimer = setTimeout(() => {
          console.log(`服务器 ${serverId} 输出已稳定500ms，发送命令`);
          clearTimeout(totalTimeout);
          socket.off('ssh_output', onOutput);
          sendCommandAfterDelay(shellRef, serverId, command);
        }, 500 - timeSinceLastOutput);
      }
    }, 500);
  };

  socket.on('ssh_output', onOutput);
};

// 发送命令并处理结果
const sendCommandAfterDelay = (shellRef: any, serverId: string, command: string) => {
  const success = shellRef.sendCommand(command);

  // if (isElectron) {
  // Electron环境：通知主进程命令执行结果
  (window as any).electronAPI.notifyCommandResult({
    serverId: serverId.toString(),
    success,
    error: success ? undefined : '命令发送失败',
  });
  // } else {
  //   // Web环境：通知父窗口
  //   notifyCommandResult(serverId, success, success ? undefined : '命令发送失败');
  // }

  // 清除待发送命令
  delete pendingCommands.value[serverId];
  if (!isMultiMode.value) {
    pendingCommand.value = '';
  }
};

// 组件挂载后初始化
onMounted(() => {
  setTimeout(() => {
    initShell();
  }, 500);

  // 页面加载完成后的处理
  nextTick(() => {
    setTimeout(() => {
      // if (isElectron) {
      // Electron环境：等待终端准备完毕后再通知主进程
      console.log('Electron环境：开始等待终端准备完毕');
      // 不在这里立即通知，而是等待终端稳定后通知
      // } else {
      //   // Web环境：通知父窗口
      //   notifyWindowReady();
      // }
    }, 1000); // 延迟1秒确保页面完全加载
  });
});

// 组件卸载时清理
onUnmounted(() => {
  // 移除窗口间通信监听
  window.removeEventListener('message', handleMessage);

  if (isMultiMode.value) {
    // 关闭所有shell连接
    Object.values(shellRefs.value).forEach((shellRef: any) => {
      if (shellRef && shellRef.close) {
        shellRef.close();
      }
    });
  } else {
    if (tableShellRef.value) {
      tableShellRef.value.close();
    }
  }
});

// 监听窗口关闭事件
window.addEventListener('beforeunload', () => {
  if (isMultiMode.value) {
    Object.values(shellRefs.value).forEach((shellRef: any) => {
      if (shellRef && shellRef.close) {
        shellRef.close();
      }
    });
  } else {
    if (tableShellRef.value) {
      tableShellRef.value.close();
    }
  }
});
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
