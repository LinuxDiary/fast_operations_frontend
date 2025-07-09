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
let isSocketConnected = false // Socket连接状态
let isSSHReady = false // SSH连接就绪状态
let commandHistory: string[] = []
let historyIndex = -1
let currentLine = ''
let cursorPosition = 0
let prompt = '$ '
let hasReceivedOutput = false // SSH输出状态标记

/**
 * 初始化终端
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

    // 创建适配器
    fitAddon = new FitAddon()
    terminal.loadAddon(fitAddon)
    terminal.loadAddon(new WebLinksAddon())

    // 挂载到DOM
    terminal.open(terminalContainer.value)
    fitAddon.fit()

    // 监听键盘输入
    terminal.onKey(({ key, domEvent }) => {
        handleKeyInput(key, domEvent)
    })

    // 监听数据输入
    terminal.onData((data) => {
        handleDataInput(data)
    })

    // 监听窗口大小变化
    window.addEventListener('resize', () => {
        if (fitAddon && terminal) {
            fitAddon.fit()
        }
    })

    // 显示欢迎信息
    terminal.writeln('\x1b[32m欢迎使用SSH终端\x1b[0m')
    terminal.writeln('\x1b[36m正在连接服务器...\x1b[0m')
}

/**
 * 处理键盘输入
 * @param key 按键信息
 * @param domEvent DOM事件
 */
const handleKeyInput = (key: string, domEvent: KeyboardEvent) => {
    if (!terminal) return

    const code = key.charCodeAt(0)

    // 处理特殊按键
    if (domEvent.ctrlKey) {
        handleCtrlKey(code)
        return
    }

    // 处理方向键和其他特殊键
    if (key.startsWith('\x1b[')) {
        handleArrowKey(key)
        return
    }

    // 处理普通字符输入
    if (code >= 32 && code <= 126) {
        insertCharacter(key)
    }
}

/**
 * 处理Ctrl组合键
 * @param code 按键码
 */
const handleCtrlKey = (code: number) => {
    switch (code) {
        case 3: // Ctrl+C
            handleCtrlC()
            break
        case 4: // Ctrl+D
            handleCtrlD()
            break
        case 12: // Ctrl+L
            handleCtrlL()
            break
        case 21: // Ctrl+U
            handleCtrlU()
            break
        case 11: // Ctrl+K
            handleCtrlK()
            break
        case 1: // Ctrl+A
            handleCtrlA()
            break
        case 5: // Ctrl+E
            handleCtrlE()
            break
        case 23: // Ctrl+W
            handleCtrlW()
            break
        case 12: // Ctrl+L
            handleCtrlL()
            break
    }
}

/**
 * 处理数据输入
 * @param data 输入数据
 */
const handleDataInput = (data: string) => {
    if (!terminal) return

    const code = data.charCodeAt(0)

    switch (code) {
        case 13: // Enter
            handleEnter()
            break
        case 127: // Backspace
            handleBackspace()
            break
        case 9: // Tab
            handleTab()
            break
    }
}

/**
 * 处理方向键
 * @param key 按键序列
 */
const handleArrowKey = (key: string) => {
    if (!terminal) return

    const direction = key.slice(-1)
    switch (direction) {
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
        case 'H': // Home键
            handleHome()
            break
        case 'F': // End键
            handleEnd()
            break
    }
}

/**
 * 处理Enter键
 */
const handleEnter = () => {
    if (!terminal) return

    terminal.writeln('')

    const command = currentLine.trim()
    if (command) {
        // 添加到历史记录
        commandHistory.push(command)
        historyIndex = commandHistory.length

        // 发送命令到SSH
        sendCommand(command)
    }

    // 重置当前行
    currentLine = ''
    cursorPosition = 0
    writePrompt()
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
 * 处理Tab键（自动补全）
 */
const handleTab = () => {
    // 这里可以实现命令自动补全功能
    // 暂时不处理
}

/**
 * 插入字符
 * @param char 要插入的字符
 */
const insertCharacter = (char: string) => {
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
    if (newIndex >= 0 && newIndex <= commandHistory.length) {
        historyIndex = newIndex
        
        if (historyIndex === commandHistory.length) {
            currentLine = ''
        } else {
            currentLine = commandHistory[historyIndex]
        }
        
        cursorPosition = currentLine.length
        redrawCurrentLine()
    }
}

/**
 * 重绘当前行
 */
const redrawCurrentLine = () => {
    if (!terminal) return

    // 清除当前行
    terminal.write('\x1b[2K\r')
    
    // 写入提示符和当前行内容
    terminal.write(prompt + currentLine)
    
    // 设置光标位置
    const targetPosition = prompt.length + cursorPosition
    terminal.write(`\x1b[${targetPosition + 1}G`)
}

/**
 * 写入提示符
 */
const writePrompt = () => {
    if (!terminal) return
    terminal.write(prompt)
}

/**
 * 连接SSH
 */
const connectSSH = () => {
    if (!currentRow.value) return

    // 创建Socket连接
    socket = io(`${import.meta.env.VITE_API_BASE_URL}/host`, {
        query: {
            ec2: currentRow.value.instance_id,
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
        isSocketConnected = true
        writePrompt()
    })

    // 接收SSH输出
    socket.on('ssh_output', (data: string) => {
        terminal?.write(data)
        // 标记已收到SSH输出，表示SSH连接就绪
        if (!hasReceivedOutput) {
            hasReceivedOutput = true
            isSSHReady = true
            console.log('首次收到SSH输出，SSH连接就绪')
        }
    })

    // SSH连接成功
    socket.on('ssh_connected', () => {
        terminal?.writeln('\x1b[32m✓ SSH连接成功\x1b[0m')
        isSSHReady = true
    })

    // SSH错误
    socket.on('ssh_error', (data: any) => {
        terminal?.writeln(`\x1b[31m✗ SSH错误: ${data.message || data}\x1b[0m`)
    })

    // 连接错误
    socket.on('connect_error', (error: any) => {
        terminal?.writeln(`\x1b[31m✗ 连接失败: ${error.message}\x1b[0m`)
    })

    // 断开连接
    socket.on('disconnect', (reason: string) => {
        terminal?.writeln(`\x1b[33m⚠ 连接断开: ${reason}\x1b[0m`)
        isSocketConnected = false
        isSSHReady = false
    })

    // 重连
    socket.on('reconnect', (attemptNumber: number) => {
        terminal?.writeln(`\x1b[32m✓ 重连成功 (尝试 ${attemptNumber})\x1b[0m`)
    })

    // 重连失败
    socket.on('reconnect_failed', () => {
        terminal?.writeln('\x1b[31m✗ 重连失败\x1b[0m')
    })
}

/**
 * 等待SSH输出消息
 * @param timeout 超时时间（毫秒），默认10秒
 * @returns Promise<boolean> 是否收到输出消息
 */
const waitForSSHOutput = (timeout: number = 10000): Promise<boolean> => {
    return new Promise((resolve) => {
        if (!socket) {
            resolve(false)
            return
        }

        let hasReceived = false
        const timer = setTimeout(() => {
            if (!hasReceived) {
                console.warn('等待SSH输出超时')
                resolve(false)
            }
        }, timeout)

        // 监听ssh_output事件
        const onSSHOutput = (data: string) => {
            if (!hasReceived) {
                hasReceived = true
                clearTimeout(timer)
                socket?.off('ssh_output', onSSHOutput)
                console.log('收到SSH输出消息，可以发送命令')
                resolve(true)
            }
        }

        socket.on('ssh_output', onSSHOutput)
    })
}

/**
 * 发送命令到SSH
 * @param command 要发送的命令
 * @returns 是否发送成功
 */
const sendCommand = (command: string): boolean => {
    if (!socket || !terminal) {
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
        return true
    } catch (error) {
        console.error('发送命令失败:', error)
        terminal.writeln(`\x1b[31m✗ 发送命令失败: ${error}\x1b[0m`)
        return false
    }
}

// Ctrl组合键处理函数
const handleCtrlC = () => {
    if (!terminal) return
    terminal.writeln('')
    currentLine = ''
    cursorPosition = 0
    writePrompt()
    // 发送中断信号
    socket?.emit('ssh_input', '\x03')
}

const handleCtrlD = () => {
    if (!terminal) return
    if (currentLine.length === 0) {
        terminal.writeln('\x1b[33m退出\x1b[0m')
        socket?.emit('ssh_input', '\x04')
    }
}

const handleCtrlL = () => {
    if (!terminal) return
    terminal.clear()
    writePrompt()
}

const handleCtrlU = () => {
    if (!terminal) return
    currentLine = currentLine.slice(cursorPosition)
    cursorPosition = 0
    redrawCurrentLine()
}

const handleCtrlK = () => {
    if (!terminal) return
    currentLine = currentLine.slice(0, cursorPosition)
    redrawCurrentLine()
}

const handleCtrlA = () => {
    if (!terminal) return
    cursorPosition = 0
    redrawCurrentLine()
}

const handleCtrlE = () => {
    if (!terminal) return
    cursorPosition = currentLine.length
    redrawCurrentLine()
}

const handleCtrlW = () => {
    if (!terminal) return
    // 删除光标前的单词
    const beforeCursor = currentLine.slice(0, cursorPosition)
    const match = beforeCursor.match(/\S+\s*$/)
    if (match) {
        const deleteLength = match[0].length
        currentLine = currentLine.slice(0, cursorPosition - deleteLength) + currentLine.slice(cursorPosition)
        cursorPosition -= deleteLength
        redrawCurrentLine()
    }
}

const handleHome = () => {
    if (!terminal) return
    cursorPosition = 0
    redrawCurrentLine()
}

const handleEnd = () => {
    if (!terminal) return
    cursorPosition = currentLine.length
    redrawCurrentLine()
}

/**
 * 打开终端
 * @param row 服务器行数据
 */
const open = (row: any) => {
    currentRow.value = row
    nextTick(() => {
        initTerminal()
        connectSSH()
    })
}

/**
 * 关闭终端
 */
const close = () => {
    // 断开Socket连接
    if (socket) {
        socket.disconnect()
        socket = null
    }

    // 销毁终端
    if (terminal) {
        terminal.dispose()
        terminal = null
    }

    // 清理适配器
    if (fitAddon) {
        fitAddon = null
    }

    // 重置状态
    isSocketConnected = false
    isSSHReady = false
    commandHistory = []
    historyIndex = -1
    currentLine = ''
    cursorPosition = 0
    hasReceivedOutput = false
}

// 组件卸载时清理资源
onUnmounted(() => {
    close()
})

/**
 * 检查SSH是否已连接
 * @returns 是否已连接
 */
const isSSHConnected = (): boolean => {
  return isSocketConnected && isSSHReady
}

/**
 * 获取Socket实例
 * @returns Socket实例
 */
const getSocket = () => {
  return socket
}

/**
 * 检查是否已收到SSH输出
 * @returns 是否已收到输出
 */
const hasOutput = (): boolean => {
  return hasReceivedOutput
}

defineExpose({ open, close, sendCommand, isSSHConnected, getSocket, waitForSSHOutput, hasOutput })
</script>

<style scoped>
.terminal-container {
    width: 100%;
    height: 100%;
    background: #1e1e1e;
}

/* 终端滚动条样式 */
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