<template>
    <el-drawer title="SSH终端" v-model="dialogVisible" size="60%" class="shell-drawer" @close="handleClose">
        <div class="terminal-container-box">
            <tableShell ref="tableShellRef"></tableShell>
        </div>
    </el-drawer>
</template>
<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, watch } from "vue";
import { useUserStore } from '@/stores/user';
import { io } from 'socket.io-client'
import { Terminal } from 'xterm'
import { FitAddon } from 'xterm-addon-fit'
import tableShell from './tableShell.vue'
import { WebLinksAddon } from 'xterm-addon-web-links'
import 'xterm/css/xterm.css'
const currentRow = ref<any>()
const dialogVisible = ref(false)
const terminalContainer = ref<HTMLElement>()
const userStore = useUserStore()

const tableShellRef = ref()
/**
 * 打开SSH终端对话框
 * @param row 服务器行数据
 */
const open = (row: any) => {
    currentRow.value = row
    dialogVisible.value = true
    nextTick(() => {
        tableShellRef.value.open(row)
    })
}



/**
 * 处理对话框关闭
 */
const handleClose = () => {
    if (tableShellRef.value) {

        tableShellRef.value.close()
    }
    dialogVisible.value = false
}

// 组件卸载时清理资源
onUnmounted(() => {
    handleClose()
})
defineExpose({ open })
</script>

<style scoped>
.shell-drawer {
    :deep(.el-drawer__body) {
        padding: 0;
        background-color: #1e1e1e;
    }

    :deep(.el-drawer__header) {
        background-color: #2d2d2d;
        color: #ffffff;
        border-bottom: 1px solid #404040;
        margin-bottom: 0;
        padding: 16px 20px;
    }
}

.terminal-container-box {
    width: 100%;
    height: calc(100vh - 156px);
    /* background-color: #1e1e1e; */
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

<style lang="scss">
/* 设置抽屉组件的黑色背景样式 - 使用全局样式确保生效 */

.shell-drawer .el-drawer__body {
    background-color: #000000 !important;
    margin: 6px !important;
    padding: 0 !important;
}
</style>
