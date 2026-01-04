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
import { attachTerminalNavigationKeys } from '@/utils/terminalKeys';
import type {
  TerminalSize,
  HTMLElementWithResizeObserver,
  ServerData,
  SSHReadyData,
  SSHErrorData,
  FileUploadData,
} from '@/types/typeTeam/sshTermain';
import 'xterm/css/xterm.css';

interface ServerInfo {
  id: string;
  name?: string;
  host?: string;
  port?: string | number;
  // 云主机/服务器字段（历史逻辑）
  ssh_user?: string;
  username?: string;
  instance_id?: string;
  cloud_host_id?: string;
  // K8s 字段
  type?: 'k8s';
  clusterId?: string;
  namespace?: string;
  podName?: string;
  containerName?: string;
}

interface Props {
  standalone?: boolean; // 是否为独立模式（用于shell页面）
  serverData?: ServerData | null; // 服务器完整数据（包含ssh_user等信息）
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
let stabilityTimer: ReturnType<typeof setTimeout> | null = null; // 稳定性定时器
let isTerminalReady = false; // 终端准备状态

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
  console.log(path);

  // if (isSSHReady && terminal) {
  //   // 清空当前输入行
  //   currentLine = '';
  //   cursorPosition = 0;
  //   redrawCurrentLine();
  //   // 发送cd命令切换目录
  //   sendCommand(`cd "${path}"\n`);
  // }
};

/**
 * 处理文件上传
 */
const handleFileUpload = async (fileData: FileUploadData) => {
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
const open = async (serverInfo: ServerInfo) => {
  currentServer = serverInfo;
  // 检测Electron环境
  initTerminal();
  initSocket();

  // 同步服务器信息到文件管理器
  if (fileManagerRef.value) {
    console.log('传递给FileManager的数据:', serverInfo);

    // 如果传入的是完整的row数据，使用instance_id作为服务器ID
    // const serverId = serverInfo.instance_id || serverInfo.id;
    // fileManagerRef.value.setSelectedServer(serverId);

    // 如果有ssh_user信息，设置对应的路径
    if (serverInfo.ssh_user) {
      const defaultPath = `/home/${serverInfo.ssh_user}`;
      console.log('设置默认路径:', defaultPath);
      fileManagerRef.value.setCurrentPath(defaultPath);
    }
  }
};

/**
 * 设置复制粘贴功能
 */
const setupCopyPaste = () => {
  if (!terminal) return;

  // 拦截键盘事件处理复制粘贴
  terminal.attachCustomKeyEventHandler(event => {
    // 检查是否是复制操作 (Ctrl+C 或 Cmd+C)
    if ((event.ctrlKey || event.metaKey) && event.code === 'KeyC' && event.type === 'keydown') {
      const selection = terminal?.getSelection() || '';
      if (selection) {
        copyToClipboard(selection);
        return false; // 阻止默认行为
      }
    }

    // 检查是否是粘贴操作 (Ctrl+V 或 Cmd+V)
    if ((event.ctrlKey || event.metaKey) && event.code === 'KeyV' && event.type === 'keydown') {
      pasteFromClipboard();
      return false; // 阻止默认行为
    }

    return true; // 允许其他键盘事件正常处理
  });
};

/**
 * 复制文本到剪贴板
 */
const copyToClipboard = async (text: string) => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      // 使用现代 Clipboard API
      await navigator.clipboard.writeText(text);
    } else {
      // 降级方案：使用 execCommand
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      textArea.remove();
    }
    console.log('文本已复制到剪贴板');
  } catch (error) {
    console.error('复制到剪贴板失败:', error);
  }
};

/**
 * 从剪贴板粘贴文本
 */
const pasteFromClipboard = async () => {
  try {
    let text = '';

    if (navigator.clipboard && window.isSecureContext) {
      // 使用现代 Clipboard API
      text = await navigator.clipboard.readText();
    } else {
      // 降级方案：提示用户手动粘贴
      ElMessage.info('请使用右键菜单粘贴或按 Ctrl+Shift+V');
      return;
    }

    if (text && terminal) {
      // 如果SSH已连接，直接发送到服务器
      if (isSSHReady && socket) {
        socket.emit('ssh_input', text);
      } else {
        // 本地输入模式：将粘贴内容插入当前行的光标位置并重绘
        currentLine = currentLine.slice(0, cursorPosition) + text + currentLine.slice(cursorPosition);
        cursorPosition += text.length;
        redrawCurrentLine();
      }
      terminal.focus();
    }
  } catch (error) {
    console.error('从剪贴板粘贴失败:', error);
    ElMessage.error('粘贴失败，请检查剪贴板权限');
  }
};

/**
 * 设置右键菜单
 */
const setupContextMenu = () => {
  if (!terminalContainer.value) return;

  // 阻止默认右键菜单
  terminalContainer.value.addEventListener('contextmenu', event => {
    event.preventDefault();
    event.stopPropagation();
    showContextMenu(event);
  });
};

/**
 * 显示自定义右键菜单
 */
const showContextMenu = (event: MouseEvent) => {
  if (!terminal) return;

  const selection = terminal.getSelection();
  const hasSelection = selection && selection.length > 0;

  // 保证同时只显示一个菜单
  const removeExistingMenus = () => {
    const existing = document.querySelectorAll('.terminal-context-menu');
    existing.forEach(el => el.parentElement?.removeChild(el));
  };
  removeExistingMenus();

  // 创建菜单元素
  const menu = document.createElement('div');
  menu.className = 'terminal-context-menu';
  menu.style.cssText = `
    position: fixed;
    left: ${event.clientX}px;
    top: ${event.clientY}px;
    background: #2d2d30;
    border: 1px solid #3e3e42;
    border-radius: 4px;
    padding: 4px 0;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
    z-index: 9999;
    min-width: 120px;
    font-size: 13px;
    color: #cccccc;
  `;

  // 复制选项
  if (hasSelection) {
    const copyItem = document.createElement('div');
    copyItem.className = 'menu-item';
    copyItem.textContent = '复制';
    copyItem.style.cssText = `
      padding: 6px 12px;
      cursor: pointer;
      transition: background-color 0.2s;
    `;
    copyItem.addEventListener('mouseenter', () => {
      copyItem.style.backgroundColor = '#37373d';
    });
    copyItem.addEventListener('mouseleave', () => {
      copyItem.style.backgroundColor = 'transparent';
    });
    copyItem.addEventListener('click', () => {
      copyToClipboard(selection);
      removeContextMenu();
      if (terminal) {
        terminal.focus();
      }
    });
    menu.appendChild(copyItem);
  }

  // 粘贴选项
  const pasteItem = document.createElement('div');
  pasteItem.className = 'menu-item';
  pasteItem.textContent = '粘贴';
  pasteItem.style.cssText = `
    padding: 6px 12px;
    cursor: pointer;
    transition: background-color 0.2s;
  `;
  pasteItem.addEventListener('mouseenter', () => {
    pasteItem.style.backgroundColor = '#37373d';
  });
  pasteItem.addEventListener('mouseleave', () => {
    pasteItem.style.backgroundColor = 'transparent';
  });
  pasteItem.addEventListener('click', () => {
    pasteFromClipboard();
    removeContextMenu();
    if (terminal) {
      terminal.focus();
    }
  });
  menu.appendChild(pasteItem);

  // 分隔线
  if (hasSelection) {
    const separator = document.createElement('div');
    separator.style.cssText = `
      height: 1px;
      background: #3e3e42;
      margin: 4px 0;
    `;
    menu.appendChild(separator);
  }

  // 全选选项
  const selectAllItem = document.createElement('div');
  selectAllItem.className = 'menu-item';
  selectAllItem.textContent = '全选';
  selectAllItem.style.cssText = `
    padding: 6px 12px;
    cursor: pointer;
    transition: background-color 0.2s;
  `;
  selectAllItem.addEventListener('mouseenter', () => {
    selectAllItem.style.backgroundColor = '#37373d';
  });
  selectAllItem.addEventListener('mouseleave', () => {
    selectAllItem.style.backgroundColor = 'transparent';
  });
  selectAllItem.addEventListener('click', () => {
    terminal?.selectAll();
    removeContextMenu();
  });
  menu.appendChild(selectAllItem);

  // 清屏选项
  const clearItem = document.createElement('div');
  clearItem.className = 'menu-item';
  clearItem.textContent = '清屏';
  clearItem.style.cssText = `
    padding: 6px 12px;
    cursor: pointer;
    transition: background-color 0.2s;
  `;
  clearItem.addEventListener('mouseenter', () => {
    clearItem.style.backgroundColor = '#37373d';
  });
  clearItem.addEventListener('mouseleave', () => {
    clearItem.style.backgroundColor = 'transparent';
  });
  clearItem.addEventListener('click', () => {
    clearTerminal();
    removeContextMenu();
  });
  menu.appendChild(clearItem);

  // 添加到页面
  document.body.appendChild(menu);

  // 防止屏幕边缘遮挡：若靠近底部/右侧则向上/左侧偏移
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const rect = menu.getBoundingClientRect();
  const margin = 8; // 与边缘的最小间距

  let top = event.clientY;
  let left = event.clientX;

  if (rect.bottom > viewportHeight - margin) {
    top = Math.max(event.clientY - rect.height - margin, margin);
  }
  if (rect.right > viewportWidth - margin) {
    left = Math.max(event.clientX - rect.width - margin, margin);
  }

  menu.style.top = `${top}px`;
  menu.style.left = `${left}px`;

  // 点击其他地方关闭菜单
  const closeMenu = (e: MouseEvent) => {
    if (!menu.contains(e.target as Node)) {
      removeContextMenu();
    }
  };

  setTimeout(() => {
    document.addEventListener('click', closeMenu);
  }, 0);

  // 移除菜单函数
  const removeContextMenu = () => {
    if (menu.parentNode) {
      menu.parentNode.removeChild(menu);
    }
    document.removeEventListener('click', closeMenu);
  };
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

  // 延迟调用 fit() 确保容器完全渲染
  nextTick(() => {
    if (fitAddon) {
      fitAddon.fit();
    }
  });

  // 添加复制粘贴功能
  setupCopyPaste();

  // 绑定 Home/End/PageUp/PageDown/Delete 快捷键，确保在 vim 中生效
  attachTerminalNavigationKeys({
    terminal: terminal,
    getSocket: () => socket,
    isConnected: () => isSSHReady,
  });

  // 监听用户输入
  terminal.onData(data => {
    if (!isSocketConnected) return;
    handleUserInput(data);
  });

  // 监听选择变化（可选：自动复制功能，如果不需要可以注释掉）
  // terminal.onSelectionChange(() => {
  //   const selection = terminal.getSelection();
  //   if (selection) {
  //     copyToClipboard(selection);
  //   }
  // });

  // 添加右键菜单
  setupContextMenu();

  // 显示连接状态
  terminal.writeln('\x1b[32m正在连接SSH服务器...\x1b[0m');
};

/**
 * 初始化Socket连接
 */
const initSocket = async () => {
  if (!terminal || !currentServer) return;
  console.log('------------currentServer', currentServer);
  // 检查token是否存在
  if (!userStore.token) {
    terminal.writeln('\x1b[31m✗ 未找到认证token\x1b[0m');
    return;
  }
  interface SocketQuery {
    token: string;
    host?: string;
    ec2?: string;
    // k8s
    clusterId?: string;
    namespace?: string;
    podName?: string;
    containerName?: string;
  }
  // console.log(currentServer)
  try {
    const query: SocketQuery = {
      token: userStore.token.replace('Bearer ', ''),
    };
    if (currentServer.id.includes('server_')) {
      query.host = currentServer.id.replace('server_', '');
    }
    if (currentServer.id.includes('host_')) {
      query.ec2 = currentServer.id.replace('host_', '');
    }

    const isK8s =
      (currentServer as any)?.type === 'k8s' ||
      String(currentServer.id || '').startsWith('k8s_') ||
      !!(currentServer as any)?.clusterId;

    if (isK8s) {
      query.clusterId = String((currentServer as any).serverData.clusterId || '').trim();
      query.namespace = String((currentServer as any).serverData.namespace || '').trim();
      query.podName = String((currentServer as any).serverData.podName || '').trim();
      query.containerName = String((currentServer as any).serverData.containerName || '').trim();
    }
    // 创建独立的socket连接
    console.log('------------isK8s', query);
    socket = io(`${getApiBaseUrl()}${isK8s ? '/k8s' : '/host'}`, {
      query: query,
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
      socket?.connect();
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
  socket.on('ssh_ready', (data: SSHReadyData) => {
    isSSHReady = true;
    terminal!.writeln('\x1b[32m✓ SSH连接已建立\x1b[0m');
    terminal!.writeln(`\x1b[36m服务器: ${currentServer!.name || currentServer!.id}\x1b[0m`);
    terminal!.writeln('\x1b[90m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\x1b[0m');

    // 发送初始终端尺寸信息
    nextTick(() => {
      const terminalSize = getTerminalSize();
      if (terminalSize) {
        sendTerminalSize(terminalSize);
      }
    });

    if (data.message) {
      terminal!.write(data.message);
    } else {
      terminal!.write('$ ');
    }

    if (socket) {
      socket.emit('ssh_input', 'export TERM=xterm-256color\r');
    }
  });

  // SSH输出
  socket.on('ssh_output', (data: string) => {
    if (terminal && data) {
      terminal.write(data);

      // 检测是否包含新的提示符，如果是则重置整行颜色
      const lines = data.split('\n');
      const lastLine = lines[lines.length - 1] || lines[lines.length - 2] || '';
      const hasPrompt =
        /[\w\-/]*[$#>]\s*$/.test(lastLine.trim()) ||
        /\w+@\w+.*[$#>]\s*$/.test(lastLine.trim()) ||
        lastLine.includes('$ ') ||
        lastLine.includes('# ');

      // 如果检测到新的提示符，重置整行的颜色状态
      if (hasPrompt) {
        // 保存当前光标位置
        terminal.write('\x1b[s');
        // 移动到行首并重置颜色
        terminal.write('\r\x1b[0m');
        // 重新写入最后一行内容（已重置颜色）
        terminal.write(lastLine);
        // 恢复到行尾位置并确保后续输入区域颜色也被重置
        terminal.write('\x1b[u\x1b[0m');
      }

      if (!hasReceivedOutput) {
        hasReceivedOutput = true;
        isSSHReady = true;
        // 开始监听输出稳定性
        startStabilityMonitoring();
      }
    }
  });

  // SSH错误
  socket.on('ssh_error', (data: SSHErrorData) => {
    terminal!.writeln(`\x1b[31m✗ SSH错误: ${data.msg}\x1b[0m`);
  });

  // 连接错误
  socket.on('connect_error', (err: any) => {
    const msg = err?.message || err?.msg || String(err || '');
    terminal!.writeln(`\x1b[31m✗ 连接失败: ${msg}\x1b[0m`);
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
    case 127:
      handleDelete();
      break;
    case 8:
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
      // 在发送命令后重置颜色状态，防止颜色污染
      setTimeout(() => {
        if (terminal) {
          terminal.write('\x1b[0m'); // 重置所有ANSI属性
        }
      }, 100);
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

const handleDelete = () => {
  if (!terminal || cursorPosition >= currentLine.length) return;

  currentLine = currentLine.slice(0, cursorPosition) + currentLine.slice(cursorPosition + 1);
  redrawCurrentLine();
};

/**
 * 处理ESC序列（方向键等）
 */
const handleEscapeSequence = (data: string) => {
  if (!terminal) return;

  if (data === '\x1b[3~') {
    handleDelete();
    return;
  }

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
    // 中断命令后重置颜色状态
    setTimeout(() => {
      if (terminal) {
        terminal.write('\x1b[0m'); // 重置所有ANSI属性
      }
    }, 50);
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
  return isSocketConnected && isSSHReady && !!socket && socket.connected;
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

  // Electron环境：通知主进程终端已准备完毕
  const serverId = currentServer.id;
  window.electronAPI?.notifyShellReady(serverId);
  console.log(`已通知主进程：服务器 ${serverId} 终端准备完毕`);
  // } else {
  //   // Web环境：通知父窗口终端准备完毕
  //   console.log(`Web环境：服务器 ${currentServer.id} 终端准备完毕`);

  //   // 通过窗口通信通知父窗口
  //   if (window.opener) {
  //     window.opener.postMessage(
  //       {
  //         type: 'TAB_CONNECTION_READY',
  //         serverId: currentServer.id,
  //       },
  //       '*'
  //     );
  //   }

  //   //这里会重复发送，和前面通过窗口通信的发送重复了，所以先注释掉
  //   // // 检查是否有待发送的命令并执行
  //   // checkAndExecutePendingCommand()
  // }
};

/**
 * 获取终端尺寸信息
 */
const getTerminalSize = (): TerminalSize | null => {
  if (!terminal || !terminalContainer.value) return null;

  const containerRect = terminalContainer.value.getBoundingClientRect();

  return {
    rows: terminal.rows,
    cols: terminal.cols,
    height: Math.floor(containerRect.height),
    width: Math.floor(containerRect.width),
  };
};

/**
 * 发送终端尺寸信息到后端
 */
const sendTerminalSize = (size: TerminalSize) => {
  if (socket && isSocketConnected) {
    socket.emit('size', size);
    console.log('发送终端尺寸:', size);
  }
};

// 窗口大小变化处理函数
const handleResize = () => {
  if (fitAddon && terminal) {
    // 使用 nextTick 确保 DOM 更新完成后再调整大小
    nextTick(() => {
      try {
        fitAddon?.fit();

        // 获取调整后的终端尺寸并发送给后端
        const terminalSize = getTerminalSize();
        if (terminalSize) {
          sendTerminalSize(terminalSize);
        }
      } catch (error) {
        console.warn('Terminal resize failed:', error);
      }
    });
  }
};

// 组件挂载时添加事件监听
onMounted(() => {
  // 监听窗口大小变化
  window.addEventListener('resize', handleResize);

  // 使用 ResizeObserver 监听容器大小变化
  if (terminalContainer.value) {
    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(terminalContainer.value);

    // 保存 observer 引用以便清理
    (terminalContainer.value as HTMLElementWithResizeObserver)._resizeObserver = resizeObserver;
  }
});

// 组件卸载时清理资源
onUnmounted(() => {
  // 清理窗口大小变化监听
  window.removeEventListener('resize', handleResize);

  // 清理 ResizeObserver
  if (terminalContainer.value) {
    (terminalContainer.value as HTMLElementWithResizeObserver)._resizeObserver?.disconnect();
  }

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
  width: 550px;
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
  overflow: hidden;
  display: flex;
  flex-direction: column;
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
:deep(.xterm) {
  height: 100% !important;
  width: 100% !important;
  padding-bottom: 10px;
}

:deep(.xterm-viewport) {
  background-color: #1e1e1e !important;
  height: 100% !important;
  overflow-y: auto !important;
}

:deep(.xterm-screen) {
  background-color: #1e1e1e !important;
  width: 100% !important;
  height: 100% !important;
}

:deep(.xterm-helper-textarea) {
  z-index: -1 !important;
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

/* :deep(.file-manager-section .el-button--primary:hover) {
  background-color: #1177bb !important;
  border-color: #1177bb !important;
} */

:deep(.file-manager-section .file-item) {
  background: #2d2d30 !important;
  border: 1px solid #3e3e42 !important;
  color: #cccccc !important;
}

:deep(.file-manager-section .file-item:hover) {
  background: #37373d !important;
}
</style>
