<template>
  <div ref="terminalContainer" class="terminal-container"></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { Terminal } from 'xterm'
import { FitAddon } from 'xterm-addon-fit'
import { WebLinksAddon } from 'xterm-addon-web-links'
import { io, Socket } from 'socket.io-client'
import { useUserStore } from '@/stores/user'
import 'xterm/css/xterm.css'

interface ServerInfo {
  id: string
  name?: string
  host?: string
  port?: string | number
}

interface Props {
  standalone?: boolean // 是否为独立模式（用于shell页面）
}

const props = withDefaults(defineProps<Props>(), {
  standalone: false
})

const terminalContainer = ref<HTMLElement>()
const userStore = useUserStore()

let terminal: Terminal | null = null
let fitAddon: FitAddon | null = null
let socket: Socket | null = null
let currentServer: ServerInfo | null = null
let currentLine = '' // 当前输入行缓冲
let cursorPosition = 0 // 光标位置
let commandHistory: string[] = [] // 命令历史
let historyIndex = -1 // 历史记录索引
let isSocketConnected = false // Socket连接状态
let isSSHReady = false // SSH连接就绪状态
let hasReceivedOutput = false // SSH输出状态标记

/**
 * 打开SSH终端
 * @param serverInfo 服务器信息
 */
const open = async (serverInfo: ServerInfo) => {
  currentServer = serverInfo
  await nextTick()
  initTerminal()
  initSocket()
}

/**
 * 初始化xterm终端
 */
const initTerminal = () => {
  if (!terminalContainer.value) return

  // 清理现有终端
  if (terminal) {
    terminal.dispose()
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
    rows: 24
  })

  // 添加插件
  fitAddon = new FitAddon()
  terminal.loadAddon(fitAddon)
  terminal.loadAddon(new WebLinksAddon())

  // 挂载到DOM
  terminal.open(terminalContainer.value)
  fitAddon.fit()

  // 监听用户输入
  terminal.onData((data) => {
    if (!isSocketConnected) return
    handleUserInput(data)
  })

  // 显示连接状态
  terminal.writeln('\x1b[32m正在连接SSH服务器...\x1b[0m')
}

/**
 * 初始化Socket连接
 */
const initSocket = async () => {
  if (!terminal || !currentServer) return

  // 检查token是否存在
  if (!userStore.token) {
    terminal.writeln('\x1b[31m✗ 未找到认证token\x1b[0m')
    return
  }
  // console.log(currentServer)
  try {
    // 创建独立的socket连接
    socket = io(`${import.meta.env.VITE_API_BASE_URL}/host`, {
      query: {
        host: currentServer.id.toString(),
        token: userStore.token.replace('Bearer ', '')
      },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 3,
      reconnectionDelay: 5000,
      reconnectionDelayMax: 5000,
      timeout: 5000,
      transports: ['websocket']
    })

    // 手动连接
    setTimeout(() => {
      socket.connect()
    }, 1000)
    console.log(socket)

    // 注册事件监听器
    registerSocketEvents()

    // terminal.writeln('\x1b[32m正在连接SSH服务器...\x1b[0m')

  } catch (error) {
    console.error('Socket连接失败:', error)
    terminal.writeln('\x1b[31m✗ Socket连接失败\x1b[0m')
  }
}

/**
 * 注册Socket事件监听器
 */
const registerSocketEvents = () => {
  if (!terminal || !currentServer || !socket) return

  // 连接成功
  socket.on('connect', () => {
    isSocketConnected = true
    terminal!.writeln('\x1b[32m✓ Socket连接成功\x1b[0m')
    terminal!.writeln(`\x1b[36m连接ID: ${socket!.id}\x1b[0m`)
    terminal!.writeln('\x1b[33m正在建立SSH连接...\x1b[0m')
  })

  // SSH准备就绪
  socket.on('ssh_ready', (data: any) => {
    isSSHReady = true
    terminal!.writeln('\x1b[32m✓ SSH连接已建立\x1b[0m')
    terminal!.writeln(`\x1b[36m服务器: ${currentServer!.name || currentServer!.id}\x1b[0m`)
    terminal!.writeln('\x1b[90m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\x1b[0m')

    if (data.message) {
      terminal!.write(data.message)
    } else {
      terminal!.write('$ ')
    }
  })

  // SSH输出
  socket.on('ssh_output', (data: any) => {
    if (terminal && data) {
      terminal.write(data)
      if (!hasReceivedOutput) {
        hasReceivedOutput = true
        isSSHReady = true
      }
    }
  })

  // SSH错误
  socket.on('ssh_error', (data: any) => {
    terminal!.writeln(`\x1b[31m✗ SSH错误: ${data.msg}\x1b[0m`)
  })

  // 连接错误
  socket.on('connect_error', (error: any) => {
    terminal!.writeln(`\x1b[31m✗ 连接失败: ${error.message || error}\x1b[0m`)
  })

  // 断开连接
  socket.on('disconnect', (reason: string) => {
    isSocketConnected = false
    isSSHReady = false
    terminal!.writeln(`\x1b[33m⚠ 连接已断开: ${reason}\x1b[0m`)
    terminal!.write('$ ')
  })
}

/**
 * 处理用户输入
 */
const handleUserInput = (data: string) => {
  if (!terminal) return

  const code = data.charCodeAt(0)

  // 如果SSH已连接，直接转发所有输入
  if (isSSHReady && socket) {
    socket.emit('ssh_input', data)
    return
  }

  // SSH未连接时，本地处理命令行输入
  switch (code) {
    case 13: // 回车键
      handleEnterKey()
      break
    case 127: // 退格键 (DEL)
    case 8:   // 退格键 (BS)
      handleBackspace()
      break
    case 27: // ESC序列（方向键等）
      handleEscapeSequence(data)
      break
    case 3: // Ctrl+C
      handleCtrlC()
      break
    case 4: // Ctrl+D
      handleCtrlD()
      break
    case 12: // Ctrl+L
      handleCtrlL()
      break
    default:
      // 普通字符输入
      if (code >= 32 && code <= 126) {
        handleCharacterInput(data)
      }
      break
  }
}

/**
 * 处理回车键
 */
const handleEnterKey = () => {
  if (!terminal) return

  terminal.write('\r\n')

  if (currentLine.trim()) {
    // 添加到历史记录
    commandHistory.push(currentLine)
    historyIndex = commandHistory.length

    // 发送命令到服务器
    if (socket) {
      socket.emit('ssh_input', currentLine + '\r')
    }
  }

  // 重置输入状态
  currentLine = ''
  cursorPosition = 0
}

/**
 * 处理退格键
 */
const handleBackspace = () => {
  if (!terminal || cursorPosition === 0) return

  currentLine = currentLine.slice(0, cursorPosition - 1) + currentLine.slice(cursorPosition)
  cursorPosition--
  redrawCurrentLine()
}

/**
 * 处理ESC序列（方向键等）
 */
const handleEscapeSequence = (data: string) => {
  if (!terminal) return

  if (data.length === 3 && data[0] === '\x1b' && data[1] === '[') {
    switch (data[2]) {
      case 'A': // 上箭头
        navigateHistory(-1)
        break
      case 'B': // 下箭头
        navigateHistory(1)
        break
      case 'C': // 右箭头
        if (cursorPosition < currentLine.length) {
          cursorPosition++
          terminal.write('\x1b[C')
        }
        break
      case 'D': // 左箭头
        if (cursorPosition > 0) {
          cursorPosition--
          terminal.write('\x1b[D')
        }
        break
    }
  }
}

/**
 * 处理Ctrl+C
 */
const handleCtrlC = () => {
  if (!terminal) return

  terminal.write('^C\r\n')
  currentLine = ''
  cursorPosition = 0

  if (isSSHReady && socket) {
    socket.emit('ssh_input', '\x03')
  }
}

/**
 * 处理Ctrl+D
 */
const handleCtrlD = () => {
  if (!terminal) return

  if (currentLine.length === 0 && socket) {
    socket.emit('ssh_input', '\x04')
  }
}

/**
 * 处理Ctrl+L（清屏）
 */
const handleCtrlL = () => {
  if (!terminal) return

  terminal.clear()
  redrawCurrentLine()
}

/**
 * 处理普通字符输入
 */
const handleCharacterInput = (char: string) => {
  if (!terminal) return

  currentLine = currentLine.slice(0, cursorPosition) + char + currentLine.slice(cursorPosition)
  cursorPosition++
  redrawCurrentLine()
}

/**
 * 导航命令历史
 */
const navigateHistory = (direction: number) => {
  if (!terminal || commandHistory.length === 0) return

  const newIndex = historyIndex + direction

  if (newIndex >= 0 && newIndex < commandHistory.length) {
    historyIndex = newIndex
    currentLine = commandHistory[historyIndex]
    cursorPosition = currentLine.length
    redrawCurrentLine()
  } else if (newIndex === commandHistory.length) {
    historyIndex = commandHistory.length
    currentLine = ''
    cursorPosition = 0
    redrawCurrentLine()
  }
}

/**
 * 重绘当前输入行
 */
const redrawCurrentLine = () => {
  if (!terminal) return

  terminal.write('\r\x1b[K')

  if (!isSSHReady) {
    terminal.write('$ ')
  }

  terminal.write(currentLine)

  if (cursorPosition < currentLine.length) {
    const moveLeft = currentLine.length - cursorPosition
    terminal.write(`\x1b[${moveLeft}D`)
  }
}

/**
 * 关闭终端连接
 */
const close = () => {
  // 断开socket连接
  if (socket) {
    socket.disconnect()
    socket = null
  }

  // 清理终端
  if (terminal) {
    terminal.dispose()
    terminal = null
  }
  fitAddon = null

  // 重置状态
  currentLine = ''
  cursorPosition = 0
  commandHistory = []
  historyIndex = -1
  isSocketConnected = false
  isSSHReady = false
  hasReceivedOutput = false
  currentServer = null
}

/**
 * 检查SSH连接状态
 */
const isSSHConnected = (): boolean => {
  return isSocketConnected && isSSHReady && socket && socket.connected
}

/**
 * 获取Socket实例
 */
const getSocket = () => {
  return socket
}

/**
 * 发送命令到SSH连接
 */
const sendCommand = (command: string): boolean => {
  if (!terminal || !isSocketConnected || !isSSHReady) {
    console.warn('终端未连接，无法发送命令')
    return false
  }

  try {
    terminal.writeln(`\x1b[36m> ${command}\x1b[0m`)

    if (socket) {
      socket.emit('ssh_input', command + '\r')
    }

    if (command.trim() && !commandHistory.includes(command.trim())) {
      commandHistory.push(command.trim())
      historyIndex = commandHistory.length
    }

    return true
  } catch (error) {
    console.error('发送命令失败:', error)
    return false
  }
}

/**
 * 检查是否已收到SSH输出
 */
const hasOutput = (): boolean => {
  return hasReceivedOutput
}

/**
 * 清屏
 */
const clearTerminal = () => {
  if (terminal) {
    terminal.clear()
  }
}

// 组件卸载时清理资源
onUnmounted(() => {
  close()
})

// 暴露方法给父组件
defineExpose({
  open,
  close,
  sendCommand,
  isSSHConnected,
  getSocket,
  hasOutput,
  clearTerminal
})
</script>

<style scoped>
.terminal-container {
  width: 100%;
  height: 100%;
  background-color: #1e1e1e;
  padding: 10px;
  box-sizing: border-box;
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
</style>
