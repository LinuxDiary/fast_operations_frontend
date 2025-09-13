<template>
  <div class="terminal-shell-wrapper">
    <!-- 文件管理区域 -->
    <div class="file-manager-section">
      <FileManager
        ref="fileManagerRef"
        :terminal-ref="terminalRef"
        :server-data="props.serverData"
        @server-change="handleServerChange"
        @path-change="handlePathChange"
        @file-upload="handleFileUpload"
      />
    </div>

    <!-- 终端区域 -->
    <div class="terminal-section">
      <div ref="terminalContainer" class="terminal-container"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { WebLinksAddon } from 'xterm-addon-web-links';
import { io, Socket } from 'socket.io-client';
import { useUserStore } from '@/stores/user';
import { getApiBaseUrl } from '@/utils/envManager';
import FileManager from '@/components/FileManager/index.vue';
import { ElMessage } from 'element-plus';
import 'xterm/css/xterm.css';

interface ServerInfo {
  id: string;
  name?: string;
  host?: string;
  port?: string | number;
}

interface Props {
  standalone?: boolean; // 是否为独立模式（用于shell页面）
  serverData?: any; // 服务器完整数据（包含ssh_user等信息）
}

const props = withDefaults(defineProps<Props>(), {
  standalone: false,
  serverData: null,
});

const terminalContainer = ref<HTMLElement>();
const fileManagerRef = ref();
const terminalRef = ref();
const userStore = useUserStore();

let terminal: Terminal | null = null;
let fitAddon: FitAddon | null = null;
let socket: Socket | null = null;
let currentServer: ServerInfo | null = null;
let currentLine = ''; // 当前输入行缓冲
let cursorPosition = 0; // 光标位置
let commandHistory: string[] = []; // 命令历史
let historyIndex = -1; // 历史记录索引
let isSocketConnected = false; // Socket连接状态
let isSSHReady = false; // SSH连接就绪状态
let hasReceivedOutput = false; // SSH输出状态标记
let lastOutputTime = 0; // 最后输出时间
let stabilityTimer: NodeJS.Timeout | null = null; // 稳定性定时器
let isTerminalReady = false; // 终端准备状态
let isElectron = false; // Electron环境标识

/**
 * 处理服务器选择变化
 */
const handleServerChange = (serverId: string) => {
  // 根据服务器ID构造服务器信息
  const serverInfo: ServerInfo = {
    id: serverId,
    name: serverId,
    host: serverId,
    port: 22,
  };
  open(serverInfo);
};

/**
 * 处理路径变化
 */
const handlePathChange = (path: string) => {
  if (isSSHReady && terminal) {
    // 发送cd命令切换目录
    sendCommand(`cd "${path}"\n`);
  }
};

/**
 * 处理文件上传
 */
const handleFileUpload = async (fileData: any) => {
  try {
    ElMessage.info('开始上传文件...');
    // 这里可以实现文件上传逻辑
    // 例如通过SCP或SFTP上传文件到指定路径
    console.log('文件上传数据:', fileData);
    ElMessage.success('文件上传成功');
  } catch (error) {
    console.error('文件上传失败:', error);
    ElMessage.error('文件上传失败');
  }
};

/**
 * 打开SSH终端
 * @param serverInfo 服务器信息或完整的row数据
 */
const open = async (serverInfo: ServerInfo | any) => {
  currentServer = serverInfo;
  // 检测Electron环境
  isElectron = !!(window as any).electronAPI;
  await nextTick();
  initTerminal();
  initSocket();

  // 同步服务器信息到文件管理器
  if (fileManagerRef.value) {
    console.log('传递给FileManager的数据:', serverInfo);

    // 如果传入的是完整的row数据，使用instance_id作为服务器ID
    const serverId = serverInfo.instance_id || serverInfo.id;
    fileManagerRef.value.setSelectedServer(serverId);

    // 如果有ssh_user信息，设置对应的路径
    if (serverInfo.ssh_user) {
      const defaultPath = `/home/${serverInfo.ssh_user}`;
      console.log('设置默认路径:', defaultPath);
      fileManagerRef.value.setCurrentPath(defaultPath);
    }
  }
};

/**
 * 初始化xterm终端
 */
const initTerminal = () => {
  if (!terminalContainer.value) return;

  // 清理现有终端
  if (terminal) {
    terminal.dispose();
  }

  // 创建终端实例
  terminal = new Terminal({
    cursorBlink: true,
    fontSize: 14,
    fontFamily: 'Consolas, "Courier New", monospace',
    theme: {
      background: '#1e1e1e',
      foreground: '#ffffff',
      cursor: '#ffffff',
    },
    cols: 80,
    rows: 24,
  });

  // 添加插件
  fitAddon = new FitAddon();
  terminal.loadAddon(fitAddon);
  terminal.loadAddon(new WebLinksAddon());

  // 挂载到DOM
  terminal.open(terminalContainer.value);
  fitAddon.fit();

  // 监听用户输入
  terminal.onData(data => {
    if (!isSocketConnected) return;
    handleUserInput(data);
  });

  // 显示连接状态
  terminal.writeln('\x1b[32m正在连接SSH服务器...\x1b[0m');
};

/**
 * 初始化Socket连接
 */
const initSocket = async () => {
  if (!terminal || !currentServer) return;

  // 检查token是否存在
  if (!userStore.token) {
    terminal.writeln('\x1b[31m✗ 未找到认证token\x1b[0m');
    return;
  }
  // console.log(currentServer)
  try {
    const query = {
      token: userStore.token.replace('Bearer ', ''),
    };
    if (currentServer.id.includes('server_')) {
      query.host = currentServer.id.replace('server_', '');
    }
    if (currentServer.id.includes('host_')) {
      query.ec2 = currentServer.id.replace('host_', '');
    }
    // 创建独立的socket连接

    socket = io(`${getApiBaseUrl()}/host`, {
      query: query as any,
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 3,
      reconnectionDelay: 5000,
      reconnectionDelayMax: 5000,
      timeout: 5000,
      transports: ['websocket'],
    });

    // 手动连接
    setTimeout(() => {
      socket.connect();
    }, 1000);
    console.log(socket);

    // 注册事件监听器
    registerSocketEvents();
  } catch (error) {
    console.error('Socket连接失败:', error);
    terminal.writeln('\x1b[31m✗ Socket连接失败\x1b[0m');
  }
};

/**
 * 注册Socket事件监听器
 */
const registerSocketEvents = () => {
  if (!terminal || !currentServer || !socket) return;

  // 连接成功
  socket.on('connect', () => {
    isSocketConnected = true;
    terminal!.writeln('\x1b[32m✓ Socket连接成功\x1b[0m');
    terminal!.writeln(`\x1b[36m连接ID: ${socket!.id}\x1b[0m`);
    terminal!.writeln('\x1b[33m正在建立SSH连接...\x1b[0m');
  });

  // SSH准备就绪
  socket.on('ssh_ready', (data: any) => {
    isSSHReady = true;
    terminal!.writeln('\x1b[32m✓ SSH连接已建立\x1b[0m');
    terminal!.writeln(`\x1b[36m服务器: ${currentServer!.name || currentServer!.id}\x1b[0m`);
    terminal!.writeln('\x1b[90m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\x1b[0m');

    if (data.message) {
      terminal!.write(data.message);
    } else {
      terminal!.write('$ ');
    }
  });

  // SSH输出
  socket.on('ssh_output', (data: any) => {
    if (terminal && data) {
      terminal.write(data);
      if (!hasReceivedOutput) {
        hasReceivedOutput = true;
        isSSHReady = true;
        // 开始监听输出稳定性
        startStabilityMonitoring();
      }
    }
  });

  // SSH错误
  socket.on('ssh_error', (data: any) => {
    terminal!.writeln(`\x1b[31m✗ SSH错误: ${data.msg}\x1b[0m`);
  });

  // 连接错误
  socket.on('connect_error', (error: any) => {
    terminal!.writeln(`\x1b[31m✗ 连接失败: ${error.message || error}\x1b[0m`);
  });

  // 断开连接
  socket.on('disconnect', (reason: string) => {
    isSocketConnected = false;
    isSSHReady = false;
    terminal!.writeln(`\x1b[33m⚠ 连接已断开: ${reason}\x1b[0m`);
    terminal!.write('$ ');
  });
};

/**
 * 处理用户输入
 */
const handleUserInput = (data: string) => {
  if (!terminal) return;

  const code = data.charCodeAt(0);

  // 如果SSH已连接，直接转发所有输入
  if (isSSHReady && socket) {
    socket.emit('ssh_input', data);
    return;
  }

  // SSH未连接时，本地处理命令行输入
  switch (code) {
    case 13: // 回车键
      handleEnterKey();
      break;
    case 127: // 退格键 (DEL)
    case 8: // 退格键 (BS)
      handleBackspace();
      break;
    case 27: // ESC序列（方向键等）
      handleEscapeSequence(data);
      break;
    case 3: // Ctrl+C
      handleCtrlC();
      break;
    case 4: // Ctrl+D
      handleCtrlD();
      break;
    case 12: // Ctrl+L
      handleCtrlL();
      break;
    default:
      // 普通字符输入
      if (code >= 32 && code <= 126) {
        handleCharacterInput(data);
      }
      break;
  }
};

/**
 * 处理回车键
 */
const handleEnterKey = () => {
  if (!terminal) return;

  terminal.write('\r\n');

  if (currentLine.trim()) {
    // 添加到历史记录
    commandHistory.push(currentLine);
    historyIndex = commandHistory.length;

    // 发送命令到服务器
    if (socket) {
      socket.emit('ssh_input', currentLine + '\r');
    }
  }

  // 重置输入状态
  currentLine = '';
  cursorPosition = 0;
};

/**
 * 处理退格键
 */
const handleBackspace = () => {
  if (!terminal || cursorPosition === 0) return;

  currentLine = currentLine.slice(0, cursorPosition - 1) + currentLine.slice(cursorPosition);
  cursorPosition--;
  redrawCurrentLine();
};

/**
 * 处理ESC序列（方向键等）
 */
const handleEscapeSequence = (data: string) => {
  if (!terminal) return;

  if (data.length === 3 && data[0] === '\x1b' && data[1] === '[') {
    switch (data[2]) {
      case 'A': // 上箭头
        navigateHistory(-1);
        break;
      case 'B': // 下箭头
        navigateHistory(1);
        break;
      case 'C': // 右箭头
        if (cursorPosition < currentLine.length) {
          cursorPosition++;
          terminal.write('\x1b[C');
        }
        break;
      case 'D': // 左箭头
        if (cursorPosition > 0) {
          cursorPosition--;
          terminal.write('\x1b[D');
        }
        break;
    }
  }
};

/**
 * 处理Ctrl+C
 */
const handleCtrlC = () => {
  if (!terminal) return;

  terminal.write('^C\r\n');
  currentLine = '';
  cursorPosition = 0;

  if (isSSHReady && socket) {
    socket.emit('ssh_input', '\x03');
  }
};

/**
 * 处理Ctrl+D
 */
const handleCtrlD = () => {
  if (!terminal) return;

  if (currentLine.length === 0 && socket) {
    socket.emit('ssh_input', '\x04');
  }
};

/**
 * 处理Ctrl+L（清屏）
 */
const handleCtrlL = () => {
  if (!terminal) return;

  terminal.clear();
  redrawCurrentLine();
};

/**
 * 处理普通字符输入
 */
const handleCharacterInput = (char: string) => {
  if (!terminal) return;

  currentLine = currentLine.slice(0, cursorPosition) + char + currentLine.slice(cursorPosition);
  cursorPosition++;
  redrawCurrentLine();
};

/**
 * 导航命令历史
 */
const navigateHistory = (direction: number) => {
  if (!terminal || commandHistory.length === 0) return;

  const newIndex = historyIndex + direction;

  if (newIndex >= 0 && newIndex < commandHistory.length) {
    historyIndex = newIndex;
    currentLine = commandHistory[historyIndex];
    cursorPosition = currentLine.length;
    redrawCurrentLine();
  } else if (newIndex === commandHistory.length) {
    historyIndex = commandHistory.length;
    currentLine = '';
    cursorPosition = 0;
    redrawCurrentLine();
  }
};

/**
 * 重绘当前输入行
 */
const redrawCurrentLine = () => {
  if (!terminal) return;

  terminal.write('\r\x1b[K');

  if (!isSSHReady) {
    terminal.write('$ ');
  }

  terminal.write(currentLine);

  if (cursorPosition < currentLine.length) {
    const moveLeft = currentLine.length - cursorPosition;
    terminal.write(`\x1b[${moveLeft}D`);
  }
};

/**
 * 关闭终端连接
 */
const close = () => {
  // 断开socket连接
  if (socket) {
    socket.disconnect();
    socket = null;
  }

  // 清理终端
  if (terminal) {
    terminal.dispose();
    terminal = null;
  }
  fitAddon = null;

  // 重置状态
  currentLine = '';
  cursorPosition = 0;
  commandHistory = [];
  historyIndex = -1;
  isSocketConnected = false;
  isSSHReady = false;
  hasReceivedOutput = false;
  currentServer = null;
};

/**
 * 检查SSH连接状态
 */
const isSSHConnected = (): boolean => {
  return isSocketConnected && isSSHReady && socket && socket.connected;
};

/**
 * 获取Socket实例
 */
const getSocket = () => {
  return socket;
};

/**
 * 发送命令到SSH连接
 */
const sendCommand = (command: string): boolean => {
  if (!terminal || !isSocketConnected || !isSSHReady) {
    console.warn('终端未连接，无法发送命令');
    return false;
  }

  try {
    terminal.writeln(`\x1b[36m> ${command}\x1b[0m`);

    if (socket) {
      socket.emit('ssh_input', command + '\r');
    }

    if (command.trim() && !commandHistory.includes(command.trim())) {
      commandHistory.push(command.trim());
      historyIndex = commandHistory.length;
    }

    return true;
  } catch (error) {
    console.error('发送命令失败:', error);
    return false;
  }
};

/**
 * 检查是否已收到SSH输出
 */
const hasOutput = (): boolean => {
  return hasReceivedOutput;
};

/**
 * 清屏
 */
const clearTerminal = () => {
  if (terminal) {
    terminal.clear();
  }
};

/**
 * 开始监听输出稳定性
 */
const startStabilityMonitoring = () => {
  if (!socket || !currentServer) return;

  console.log(`服务器 ${currentServer.id} 开始监听输出稳定性`);

  // 总超时时间30秒
  const totalTimeout = setTimeout(() => {
    console.warn(`服务器 ${currentServer!.id} 等待终端准备超时，强制标记为准备状态`);
    socket!.off('ssh_output', onStabilityOutput);
    if (stabilityTimer) {
      clearTimeout(stabilityTimer);
    }
    markTerminalReady();
  }, 30000);

  const onStabilityOutput = () => {
    const currentTime = Date.now();
    lastOutputTime = currentTime;

    // 清除之前的稳定性定时器
    if (stabilityTimer) {
      clearTimeout(stabilityTimer);
    }

    // 设置新的稳定性定时器
    stabilityTimer = setTimeout(() => {
      // 500ms内没有新输出，认为终端已稳定
      const timeSinceLastOutput = Date.now() - lastOutputTime;
      if (timeSinceLastOutput >= 500 && !isTerminalReady) {
        console.log(`服务器 ${currentServer!.id} 终端输出已稳定，标记为准备状态`);
        isTerminalReady = true;
        clearTimeout(totalTimeout);
        socket!.off('ssh_output', onStabilityOutput);
        markTerminalReady();
      }
    }, 500);
  };

  socket.on('ssh_output', onStabilityOutput);
};

/**
 * 标记终端为准备状态并通知
 */
const markTerminalReady = () => {
  if (!currentServer) return;

  if (isElectron) {
    // Electron环境：通知主进程终端已准备完毕
    const serverId = currentServer.id;
    (window as any).electronAPI.notifyShellReady(serverId);
    console.log(`已通知主进程：服务器 ${serverId} 终端准备完毕`);
  } else {
    // Web环境：通知父窗口终端准备完毕
    console.log(`Web环境：服务器 ${currentServer.id} 终端准备完毕`);

    // 通过窗口通信通知父窗口
    if (window.opener) {
      window.opener.postMessage(
        {
          type: 'TAB_CONNECTION_READY',
          serverId: currentServer.id,
        },
        '*'
      );
    }

    //这里会重复发送，和前面通过窗口通信的发送重复了，所以先注释掉
    // // 检查是否有待发送的命令并执行
    // checkAndExecutePendingCommand()
  }
};

/**
 * 检查并执行待发送的命令（Web环境）
 */
const checkAndExecutePendingCommand = () => {
  if (!currentServer) return;

  // 从sessionStorage获取待发送的命令
  const pendingCommandKey = `pending_command_${currentServer.id}`;
  const pendingCommand = sessionStorage.getItem(pendingCommandKey);

  if (pendingCommand) {
    console.log(`发现待发送命令: ${pendingCommand}`);

    // 延迟500ms后发送命令，确保终端完全稳定
    setTimeout(() => {
      const success = sendCommand(pendingCommand);

      // 通知父窗口命令执行结果
      if (window.opener) {
        window.opener.postMessage(
          {
            type: 'COMMAND_EXECUTION_RESULT',
            serverId: currentServer!.id,
            success,
            error: success ? undefined : '命令发送失败',
          },
          '*'
        );
      }

      // 清除已发送的命令
      sessionStorage.removeItem(pendingCommandKey);
    }, 500);
  }
};

// 组件卸载时清理资源
onUnmounted(() => {
  close();
});

// 设置终端引用
terminalRef.value = {
  sendCommand,
  isSSHConnected,
  getSocket,
  hasOutput,
  clearTerminal,
};

// 暴露方法给父组件
defineExpose({
  open,
  close,
  sendCommand,
  isSSHConnected,
  getSocket,
  hasOutput,
  clearTerminal,
  fileManagerRef,
});
</script>

<style scoped>
.terminal-shell-wrapper {
  display: flex;
  width: 100%;
  height: 100%;
  background: #1e1e1e;
  border-radius: 6px;
  overflow: hidden;
  min-height: 500px;
}

.file-manager-section {
  width: 450px;
  min-width: 450px;
  max-width: 600px;
  height: 100%;
  background: #1e1e1e;
  border-right: 1px solid #333;
  flex-shrink: 0;
  transition: width 0.3s ease;
}

.terminal-section {
  flex: 1;
  height: 100%;
  background: #1e1e1e;
  position: relative;
  min-width: 400px;
}

.terminal-container {
  width: 100%;
  height: 100%;
  background: #1e1e1e;
  padding: 10px;
  box-sizing: border-box;
  border-radius: 0 6px 6px 0;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .file-manager-section {
    width: 280px;
    min-width: 250px;
  }

  .terminal-section {
    min-width: 350px;
  }
}

@media (max-width: 768px) {
  .terminal-shell-wrapper {
    flex-direction: column;
    height: auto;
    min-height: 600px;
  }

  .file-manager-section {
    width: 100%;
    height: 300px;
    border-right: none;
    border-bottom: 1px solid #333;
  }

  .terminal-section {
    flex: 1;
    min-width: auto;
    min-height: 300px;
  }

  .terminal-container {
    border-radius: 0 0 6px 6px;
  }
}

/* xterm样式覆盖 */
:deep(.xterm-viewport) {
  background-color: #1e1e1e !important;
}

:deep(.xterm-screen) {
  background-color: #1e1e1e !important;
  width: 100% !important;
}

/* 滚动条样式 */
:deep(.xterm-viewport::-webkit-scrollbar) {
  width: 8px;
}

:deep(.xterm-viewport::-webkit-scrollbar-track) {
  background: #2d2d2d;
}

:deep(.xterm-viewport::-webkit-scrollbar-thumb) {
  background: #555;
  border-radius: 4px;
}

:deep(.xterm-viewport::-webkit-scrollbar-thumb:hover) {
  background: #777;
}

/* 文件管理器样式优化 */
:deep(.file-manager-section .el-card) {
  background: #252526 !important;
  border: 1px solid #333 !important;
  border-radius: 6px;
}

:deep(.file-manager-section .el-card__body) {
  padding: 16px !important;
}

:deep(.file-manager-section .el-form-item__label) {
  color: #cccccc !important;
}

:deep(.file-manager-section .el-input__inner) {
  background-color: #3c3c3c !important;
  border-color: #555 !important;
  color: #cccccc !important;
}

:deep(.file-manager-section .el-select .el-input__inner) {
  background-color: #3c3c3c !important;
  border-color: #555 !important;
  color: #cccccc !important;
}

:deep(.file-manager-section .el-button--primary) {
  background-color: #007acc !important;
  border-color: #007acc !important;
}

:deep(.file-manager-section .el-button--primary:hover) {
  background-color: #1177bb !important;
  border-color: #1177bb !important;
}

:deep(.file-manager-section .file-item) {
  background: #2d2d30 !important;
  border: 1px solid #3e3e42 !important;
  color: #cccccc !important;
}

:deep(.file-manager-section .file-item:hover) {
  background: #37373d !important;
  border-color: #007acc !important;
}
</style>
