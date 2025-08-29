<template>
        <div ref="terminalContainer" class="terminal-container"></div>
</template>
<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, watch } from "vue";
import { useUserStore } from '@/stores/user';
import { io } from 'socket.io-client'
import { Terminal } from 'xterm'
import { FitAddon } from 'xterm-addon-fit'
import { WebLinksAddon } from 'xterm-addon-web-links'
import 'xterm/css/xterm.css'
const currentRow = ref<any>()
const dialogVisible = ref(false)
const terminalContainer = ref<HTMLElement>()
const userStore = useUserStore()

let socket: any = null
let terminal: Terminal | null = null
let fitAddon: FitAddon | null = null
let currentLine = '' // 当前输入行缓冲
let cursorPosition = 0 // 光标位置
let commandHistory: string[] = [] // 命令历史
let historyIndex = -1 // 历史记录索引
let isSocketConnected = false // Socket连接状态
let isSSHReady = false // SSH连接就绪状态
let hasReceivedOutput = false // SSH输出状态标记

/**
 * 打开SSH终端对话框
 * @param row 服务器行数据
 */
const open = (row: any) => {
    currentRow.value = row
    nextTick(() => {
        initTerminal()
        initSocket()
    })
}

watch(() => dialogVisible.value, (newVal, oldVal) => {
    if (!newVal && oldVal) {
        // initTerminal()
        // initSocket()
        if (socket)
            socket.disconnect()
    }
})
/**
 * 初始化xterm终端
 */
const initTerminal = () => {
    if (!terminalContainer.value) return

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
        if (!socket || !socket.connected) return

        handleUserInput(data)
    })

    // 显示连接状态
    terminal.writeln('\x1b[32m正在连接SSH服务器...\x1b[0m')
}

/**
 * 处理用户输入
 * @param data 输入数据
 */
const handleUserInput = (data: string) => {
    if (!terminal) return

    const code = data.charCodeAt(0)

    // 如果SSH已连接，直接转发所有输入
    if (isSSHReady) {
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
        socket.emit('ssh_input', currentLine + '\r')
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

    // 删除光标前的字符
    currentLine = currentLine.slice(0, cursorPosition - 1) + currentLine.slice(cursorPosition)
    cursorPosition--

    // 重绘当前行
    redrawCurrentLine()
}

/**
 * 处理ESC序列（方向键等）
 */
const handleEscapeSequence = (data: string) => {
    if (!terminal) return

    // 检查是否是方向键序列
    if (data.length === 3 && data[0] === '\x1b' && data[1] === '[') {
        switch (data[2]) {
            case 'A': // 上箭头 - 历史记录向上
                navigateHistory(-1)
                break
            case 'B': // 下箭头 - 历史记录向下
                navigateHistory(1)
                break
            case 'C': // 右箭头 - 光标右移
                if (cursorPosition < currentLine.length) {
                    cursorPosition++
                    terminal.write('\x1b[C')
                }
                break
            case 'D': // 左箭头 - 光标左移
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

    if (isSSHReady) {
        socket.emit('ssh_input', '\x03') // 发送Ctrl+C信号
    }
}

/**
 * 处理Ctrl+D
 */
const handleCtrlD = () => {
    if (!terminal) return

    if (currentLine.length === 0) {
        // 空行时发送EOF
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
 * @param char 输入字符
 */
const handleCharacterInput = (char: string) => {
    if (!terminal) return

    // 在光标位置插入字符
    currentLine = currentLine.slice(0, cursorPosition) + char + currentLine.slice(cursorPosition)
    cursorPosition++

    // 重绘当前行
    redrawCurrentLine()
}

/**
 * 导航命令历史
 * @param direction 方向 (-1向上, 1向下)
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
        // 回到空行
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

    // 清除当前行
    terminal.write('\r\x1b[K')

    // 显示提示符（如果未连接SSH）
    if (!isConnected) {
        terminal.write('$ ')
    }

    // 显示当前输入
    terminal.write(currentLine)

    // 设置光标位置
    if (cursorPosition < currentLine.length) {
        const moveLeft = currentLine.length - cursorPosition
        terminal.write(`\x1b[${moveLeft}D`)
    }
}

/**
 * 初始化Socket.IO连接
 */
const initSocket = () => {
    if (!terminal) return

    socket = io(`${import.meta.env.VITE_API_BASE_URL}/host`, {
        query: {
            host: currentRow.value.id,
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

    // 连接成功
    socket.on('connect', () => {
        terminal?.writeln('\x1b[32m✓ Socket连接成功\x1b[0m')
        terminal?.writeln(`\x1b[36m连接ID: ${socket.id}\x1b[0m`)
        terminal?.writeln('\x1b[33m正在建立SSH连接...\x1b[0m')
        isSocketConnected = true
    })
    // socket.on('connected', (data:any) => {
    //     terminal?.writeln(`\x1b[32m ${data.msg}x1b[0m`)

    // })
    // SSH准备就绪
    socket.on('ssh_ready', (data: any) => {
        isSSHReady = true
        terminal?.writeln('\x1b[32m✓ SSH连接已建立\x1b[0m')
        terminal?.writeln(`\x1b[36m服务器: ${currentRow.value.name || currentRow.value.id}\x1b[0m`)
        terminal?.writeln('\x1b[90m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\x1b[0m')
        if (data.message) {
            terminal?.write(data.message)
        } else {
            // 显示初始提示符
            terminal?.write('$ ')
        }
    })

    // SSH输出
    socket.on('ssh_output', (data: any) => {
        if (terminal && data) {
            terminal.write(data)
            // 标记已收到SSH输出，表示SSH连接就绪
            if (!hasReceivedOutput) {
                hasReceivedOutput = true
                isSSHReady = true
                console.log('首次收到SSH输出，SSH连接就绪')
            }
        }
    })

    // SSH错误
    socket.on('ssh_error', (data: any) => {
        terminal?.writeln(`\x1b[31m✗ SSH错误: ${data.msg }\x1b[0m`)
    })

    // 连接错误
    socket.on('connect_error', (error: any) => {
        terminal?.writeln(`\x1b[31m✗ 连接失败: ${error.msg}\x1b[0m`)
    })

    // 断开连接
    socket.on('disconnect', (reason: string) => {
        isSocketConnected = false
        isSSHReady = false
        terminal?.writeln(`\x1b[33m⚠ 连接已断开: ${reason}\x1b[0m`)
        terminal?.write('$ ') // 显示本地提示符
    })
}

/**
 * 处理对话框关闭
 */
const handleClose = () => {
    if (socket) {
        socket.disconnect()
        socket = null
    }
    if (terminal) {
        terminal.dispose()
        terminal = null
    }
    fitAddon = null

    // 重置所有状态变量
    currentLine = ''
    cursorPosition = 0
    commandHistory = []
    historyIndex = -1
    isSocketConnected = false
    isSSHReady = false
    hasReceivedOutput = false

    dialogVisible.value = false
}

/**
 * 检查SSH连接状态
 * @returns SSH是否已连接
 */
const isSSHConnected = () => {
    return isSocketConnected && isSSHReady && socket && socket.connected
}

/**
 * 获取Socket实例
 * @returns Socket.IO实例
 */
const getSocket = () => {
    return socket
}

/**
 * 发送命令到SSH连接
 * @param command 要发送的命令
 * @returns 是否发送成功
 */
const sendCommand = (command: string) => {
    if (!terminal || !socket || !socket.connected) {
        console.warn('终端未连接，无法发送命令')
        return false
    }

    if (!isSocketConnected) {
        console.warn('Socket未连接，无法发送命令')
        return false
    }

    if (!isSSHReady) {
        console.warn('SSH未就绪，无法发送命令')
        return false
    }

    try {
        // 在终端显示命令
        terminal.writeln(`\x1b[36m> ${command}\x1b[0m`)

        // 发送命令到SSH
        socket.emit('ssh_input', command + '\r')

        // 添加到命令历史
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
 * @returns 是否已收到输出
 */
const hasOutput = (): boolean => {
    return hasReceivedOutput
}

// 组件卸载时清理资源
onUnmounted(() => {
    handleClose()
})
defineExpose({ open, close: handleClose, sendCommand, isSSHConnected, getSocket, hasOutput })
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
:deep(.xterm) {
    /* height: 100% !important; */
}

:deep(.xterm-viewport) {
    background-color: #1e1e1e !important;
}

:deep(.xterm-screen) {
    background-color: #1e1e1e !important;
    width: 100%!important;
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
