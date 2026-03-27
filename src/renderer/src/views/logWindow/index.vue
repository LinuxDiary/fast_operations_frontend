<template>
  <div class="log-window">
    <!-- 日志内容 -->
    <div class="log-content">
      <div class="log-header">
        <el-form inline>
          <el-form-item>
            <el-input v-model="searchText" clearable placeholder="请输入名称或ID"></el-input>
          </el-form-item>
          <el-form-item>
            <el-radio-group v-model="searchType" size="small">
              <el-radio label="">全部</el-radio>
              <el-radio label="completed">已完成</el-radio>
              <el-radio label="running">运行中</el-radio>
              <el-radio label="failed">失败</el-radio>
              <el-radio label="timeout">超时</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-form>
        <!-- <el-radio v-model=""></el-radio> -->
      </div>
      <div class="log-container">
        <!-- 日志切换标签页 -->
        <div class="log-tabs" v-if="logIds.length > 0">
          <!-- <el-tabs v-model="currentLogId" type="card" closable @tab-remove="handleTabRemove" tabPosition="left">
            <el-tab-pane v-for="logId in logIds" :key="logId" :label="getTabLabel(logId)" :name="logId"> </el-tab-pane>
          </el-tabs> -->
          <el-menu class="log-menu" :default-active="currentLogId">
            <el-menu-item v-for="logId in logTabs" :key="logId" :index="logId" @click="currentLogId = logId">
              <div class="log-menu-item">
                <div>
                  <el-tag :type="getStatusType(getLogById(logId)?.status)" size="small">
                    {{ getStatusText(getLogById(logId)?.status) }}
                  </el-tag>
                  <!-- <el-tooltip :content="getTabLabel(logId)" placement="top" show-after="300"> -->
                  {{ getTabLabel(logId) }}
                  <!-- </el-tooltip> -->
                </div>
                <div class="log-menu-item-content">时间:{{ formatTimeSimple(getLogById(logId)?.start_time) }}</div>
                <div class="log-menu-item-content">ID:{{ logId }}</div>
              </div>
            </el-menu-item>
          </el-menu>
          <!-- 日志详情 -->
          <div class="log-detail" v-show="getCurrentLog()">
            <!-- 基本信息 -->
            <el-card class="log-info-card" shadow="never">
              <template #header>
                <div class="log-header">
                  <span class="log-title">日志信息</span>
                  <el-tag :type="getStatusType(getCurrentLog()?.status)" size="small">
                    {{ getStatusText(getCurrentLog()?.status) }}
                  </el-tag>
                </div>
              </template>

              <el-descriptions :column="2" border label-width="130px">
                <el-descriptions-item label="日志ID" width="40%">
                  <el-text type="primary">{{ getCurrentLog()?.log_id }}</el-text>
                </el-descriptions-item>
                <el-descriptions-item width="40%" label="按钮名称" v-if="getCurrentLog()?.button_name">
                  <el-tag type="success">{{ getCurrentLog()?.button_name }}</el-tag>
                </el-descriptions-item>
                <el-descriptions-item width="40%" label="命令">
                  <el-tooltip
                    :content="getCurrentLog()?.cmd || '无'"
                    placement="top"
                    show-after="800"
                    :disabled="!getCurrentLog()?.cmd || getCurrentLog()?.cmd.length <= 50"
                  >
                    <el-text class="command-text">{{ getCurrentLog()?.cmd || '无' }}</el-text>
                  </el-tooltip>
                </el-descriptions-item>
                <el-descriptions-item width="40%" label="开始时间">
                  {{ formatTime(getCurrentLog()?.start_time) }}
                </el-descriptions-item>
                <el-descriptions-item width="40%" label="结束时间">
                  {{ formatTime(getCurrentLog()?.end_time) || '进行中...' }}
                </el-descriptions-item>
              </el-descriptions>
            </el-card>

            <!-- 输出内容 -->
            <div class="log-output">
              <!-- 标准输出 -->
              <el-card class="output-card" shadow="never">
                <template #header>
                  <div class="output-header">
                    <div class="header-left">
                      <el-icon>
                        <Document />
                      </el-icon>
                      <span>标准输出 (stdout)</span>
                    </div>
                    <el-tooltip content="复制全部" placement="top">
                      <el-icon class="copy-action" @click="handleCopyStdout">
                        <DocumentCopy />
                      </el-icon>
                    </el-tooltip>
                  </div>
                </template>
                <div ref="stdoutContainer" class="output-content stdout"></div>
              </el-card>

              <!-- 错误输出 -->
              <el-card class="output-card" shadow="never">
                <template #header>
                  <div class="output-header error">
                    <div class="header-left">
                      <el-icon>
                        <Warning />
                      </el-icon>
                      <span>错误输出 (stderr)</span>
                    </div>
                    <el-tooltip content="复制全部" placement="top">
                      <el-icon class="copy-action" @click="handleCopyStderr">
                        <DocumentCopy />
                      </el-icon>
                    </el-tooltip>
                  </div>
                </template>
                <div ref="stderrContainer" class="output-content stderr"></div>
              </el-card>
            </div>
          </div>
        </div>

        <!-- 无日志提示 -->
        <el-empty v-else description="暂无日志数据" :image-size="120">
          <el-button type="primary" @click="handleRefresh">刷新</el-button>
        </el-empty>
      </div>

      <!-- 底部操作栏 -->
      <div class="window-footer">
        <el-button @click="handleClearAll" :disabled="logIds.length === 0"> 清空所有日志 </el-button>
        <el-button type="primary" @click="handleClose"> 关闭窗口 </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, onUnmounted, watch, onMounted, reactive, useTemplateRef } from 'vue';
import { Document, Warning, DocumentCopy } from '@element-plus/icons-vue';
import { dayjs, ElMessage, ElMessageBox } from 'element-plus';
import { useRoute } from 'vue-router';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { WebLinksAddon } from 'xterm-addon-web-links';

import { useDebounceFn } from '@vueuse/core';
import 'xterm/css/xterm.css';
// 日志数据接口
interface LogData {
  cmd: string;
  start_time: string;
  stdout: string;
  stderr: string;
  log_id: string;
  end_time?: string;
  status?: 'running' | 'completed' | 'failed';
  button_name?: string;
  button_id?: string;
}

// 窗口间通信消息类型
interface LogWindowMessage {
  type: 'LOG_UPDATE' | 'LOG_COMPLETE' | 'LOG_DELETED' | 'LOAD_HISTORY' | 'CLEAR_ALL' | 'LOG_SWITCH';
  data?: LogData | { log_id: string } | { logIds: string[] };
}

const route = useRoute();

// 本地状态管理
const currentLogId = ref<string>('');
const logs = reactive<Map<string, LogData>>(new Map());
const logIds = ref<string[]>([]);
const loading = ref(false);

// DOM 引用
const stdoutContainer = useTemplateRef('stdoutContainer');
const stderrContainer = useTemplateRef('stderrContainer');

// 初始化日志ID
const initLogId = ref('');

/**
 * 获取当前日志数据
 */
const getCurrentLog = (): LogData | null => {
  return currentLogId.value ? logs.get(currentLogId.value) || null : null;
};

/**
 * 获取指定ID的日志数据
 */
const getLogById = (logId: string): LogData | null => {
  return logs.get(logId) || null;
};

/**
 * 添加或更新日志数据
 * @param logData 日志数据
 * @param autoSwitch 是否自动切换到新日志tab（默认false）
 */
const updateLogData = (logData: LogData, autoSwitch: boolean = false) => {
  const existingLog = logs.get(logData.log_id);

  if (existingLog) {
    // 更新现有日志
    const updatedLog = {
      ...existingLog,
      ...logData,
      stdout: logData.stdout || existingLog.stdout,
      stderr: logData.stderr || existingLog.stderr,
    };
    logs.set(logData.log_id, updatedLog);
  } else {
    // 新增日志
    logs.set(logData.log_id, logData);
    if (!logIds.value.includes(logData.log_id)) {
      logIds.value.unshift(logData.log_id);
      // 只有在autoSwitch为true时才自动切换到新创建的日志tab
      if (autoSwitch) {
        currentLogId.value = logData.log_id;
      }
    }
  }
};

/**
 * 删除日志数据
 */
const removeLogData = (logId: string) => {
  logs.delete(logId);
  const index = logIds.value.indexOf(logId);
  if (index > -1) {
    logIds.value.splice(index, 1);
  }

  // 如果删除的是当前查看的日志，切换到第一个可用日志
  if (currentLogId.value === logId) {
    currentLogId.value = logIds.value.length > 0 ? logIds.value[0] : '';
  }
};

/**
 * 清空所有日志数据
 */
const clearAllLogData = () => {
  logs.clear();
  logIds.value = [];
  currentLogId.value = '';
};

/**
 * 防抖写入终端——在外部创建唯一实例，避免每次触发都产生独立计时器
 * 同时用 pendingTimer 管理 clear→write 之间的 20ms 间隙，
 * 确保新的防抖触发能取消上一次尚未执行的 write，防止 xterm.js 追加写入导致重复内容
 */
let stdoutWriteTimer: ReturnType<typeof setTimeout> | null = null;
let stderrWriteTimer: ReturnType<typeof setTimeout> | null = null;

const debouncedWriteStdout = useDebounceFn((stdout: string) => {
  if (stdoutWriteTimer !== null) {
    clearTimeout(stdoutWriteTimer);
    stdoutWriteTimer = null;
  }
  terminal?.clear();
  stdoutWriteTimer = setTimeout(() => {
    if (stdout) terminal?.write(stdout);
    stdoutWriteTimer = null;
  }, 20);
}, 120);

const debouncedWriteStderr = useDebounceFn((stderr: string) => {
  if (stderrWriteTimer !== null) {
    clearTimeout(stderrWriteTimer);
    stderrWriteTimer = null;
  }
  stderrTerminal?.clear();
  stderrWriteTimer = setTimeout(() => {
    if (stderr) stderrTerminal?.write(stderr);
    stderrWriteTimer = null;
  }, 20);
}, 120);

/**
 * 监听当前日志数据变化，自动写入终端
 */
watch(
  () => getCurrentLog(),
  (newLog, oldLog) => {
    if (newLog && oldLog && newLog.log_id === currentLogId.value) {
      debouncedWriteStdout(newLog.stdout || '');
      debouncedWriteStderr(newLog.stderr || '');
    }
  },
  { deep: true }
);

/**
 * 监听当前日志ID变化，切换标签页时滚动到底部
 */
// watch(currentLogId, () => {
//   // 延迟执行，确保tab切换完成
//   setTimeout(() => {
//     scrollToBottom('stdout');
//     scrollToBottom('stderr');
//   }, 100);
// });

/**
 * 获取标签页标题
 * @param logId 日志ID
 */
const getTabLabel = (logId: string) => {
  const log = getLogById(logId);

  // 优先显示按钮名称
  if (log?.button_name) {
    return log.button_name;
  }

  // 其次显示命令内容（截取前20个字符）
  if (log?.cmd) {
    return log.cmd.length > 20 ? log.cmd.substring(0, 20) + '...' : log.cmd;
  }

  // 最后显示日志ID
  return `日志 ${logId.substring(0, 8)}`;
};

/**
 * 获取状态类型
 * @param status 状态
 */
const getStatusType = (status?: string) => {
  switch (status) {
    case 'completed':
      return 'success';
    case 'failed':
      return 'danger';
    case 'running':
      return 'warning';
    case 'timeout':
      return 'danger';
    default:
      return 'info';
  }
};

/**
 * 获取状态文本
 * @param status 状态
 */
const getStatusText = (status?: string) => {
  switch (status) {
    case 'completed':
      return '已完成';
    case 'failed':
      return '执行失败';
    case 'running':
      return '执行中';
    case 'timeout':
      return '超时';
    default:
      return '未知';
  }
};
const formatTimeSimple = (tiem?: string) => {
  if (!tiem) return '';
  try {
    return dayjs(tiem).format('MM/DD HH:mm');
  } catch {
    return tiem;
  }
};
/**
 * 格式化时间
 * @param time 时间字符串
 */
const formatTime = (time?: string) => {
  if (!time) return '';
  try {
    return new Date(time).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return time;
  }
};

/**
 * 处理窗口间通信消息
 */
const handleWindowMessage = (message: LogWindowMessage) => {
  console.log('日志窗口收到消息:', message);

  switch (message.type) {
    case 'LOG_UPDATE':
    case 'LOG_COMPLETE':
      if (message.data && 'log_id' in message.data) {
        // 实时消息启用自动切换功能
        updateLogData(message.data as LogData, true);
        // 触发滚动到底部
        // nextTick(() => {
        //   scrollToBottom('stdout');
        //   scrollToBottom('stderr');
        // });
      }
      break;

    case 'LOG_DELETED':
      if (message.data && 'log_id' in message.data) {
        removeLogData((message.data as { log_id: string }).log_id);
      }
      break;

    case 'LOG_SWITCH':
      if (message.data && 'log_id' in message.data) {
        currentLogId.value = (message.data as { log_id: string }).log_id;
      }
      break;
    case 'CLEAR_ALL':
      clearAllLogData();
      break;
  }
};

/**
 * 加载历史日志数据
 */
const loadHistoryLogs = async (targetLogId?: string) => {
  if (!window.electronAPI) {
    console.warn('ElectronAPI不可用，无法加载历史日志');
    return;
  }

  loading.value = true;

  try {
    // 加载所有历史日志，不限制特定ID
    const historyLogs = await window.electronAPI.loadLogHistory('');
    console.log('加载到历史日志:', historyLogs);

    // 清空现有数据
    clearAllLogData();

    // 添加历史日志数据
    historyLogs.forEach((logData: LogData) => {
      updateLogData(logData);
    });

    // 如果指定了目标日志ID，切换到该日志
    if (targetLogId && logs.has(targetLogId)) {
      currentLogId.value = targetLogId;
    } else if (logIds.value.length > 0) {
      // 默认切换到最新的日志（第一个）
      currentLogId.value = logIds.value[0];
    }
  } catch (error) {
    console.error('加载历史日志失败:', error);
    ElMessage.error('加载历史日志失败');
  } finally {
    loading.value = false;
  }
};

/**
 * 通知主窗口删除日志
 */
const notifyMainWindowDeleteLog = (logId: string) => {
  if (window.electronAPI) {
    window.electronAPI.sendDetailWindowMessage({
      targetWindowId: 'main',
      message: {
        type: 'DELETE_LOG',
        data: { log_id: logId },
      },
    });
  }
};

/**
 * 通知主窗口清空所有日志
 */
const notifyMainWindowClearAll = () => {
  if (window.electronAPI) {
    window.electronAPI.sendDetailWindowMessage({
      targetWindowId: 'main',
      message: {
        type: 'CLEAR_ALL_LOGS',
      },
    });
  }
};

/**
 * 处理标签页移除
 * @param logId 要移除的日志ID
 */
const handleTabRemove = (logId: string) => {
  ElMessageBox.confirm('确定要删除这个日志吗？', '确认删除', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      // 本地删除
      removeLogData(logId);
      // 通知主窗口删除IndexedDB中的数据
      notifyMainWindowDeleteLog(logId);
      ElMessage.success('日志已删除');
    })
    .catch(() => {
      // 用户取消删除
    });
};

/**
 * 处理清空所有日志
 */
const handleClearAll = () => {
  ElMessageBox.confirm('确定要清空所有日志吗？此操作不可恢复。', '确认清空', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      // 本地清空
      clearAllLogData();
      // 通知主窗口清空IndexedDB中的数据
      notifyMainWindowClearAll();
      ElMessage.success('所有日志已清空');
    })
    .catch(() => {
      // 用户取消清空
    });
};

/**
 * 处理刷新
 */
const handleRefresh = () => {
  // 可以在这里添加刷新逻辑
  ElMessage.info('请在项目详情页执行命令以生成日志');
};

/**
 * 处理关闭窗口
 */
const handleClose = () => {
  if (window.electronAPI) {
    window.electronAPI.closeCurrentWindow();
  }
};
const searchText = ref('');
const searchType = ref('');

const logTabs = computed(() => {
  const tabs = [...logs.values()]
    .filter(log => {
      return (
        (searchType.value === '' || log.status === searchType.value) &&
        (log.log_id.includes(searchText.value) || log.button_name.includes(searchText.value))
      );
    })
    .map(log => {
      return log.log_id;
    })
    .reverse();
  return tabs;
});
watch(logTabs, async newTabs => {
  if (newTabs.length > 0) {
    // currentLogId.value = newTabs[0];
  } else {
    currentLogId.value = '';
  }
});
// 组件挂载时初始化
onMounted(async () => {
  console.log('日志窗口组件挂载');
  console.log('路由参数:', route.query);

  // 从URL参数获取初始日志ID
  const logId = route.query.logId as string;
  if (logId) {
    initLogId.value = logId;
    // currentLogId.value = logId;
  }

  // 设置窗口间通信监听
  if (window.electronAPI) {
    window.electronAPI.onDetailWindowMessage(handleWindowMessage);
    console.log('已设置窗口间通信监听');
  }

  // 加载历史日志数据
  await loadHistoryLogs(logId);

  // 初始化终端并写入初始内容
  await initTerminal();
  const initialLog = getCurrentLog();
  if (initialLog) {
    if (initialLog.stdout) {
      terminal?.write(initialLog.stdout);
    }
    if (initialLog.stderr) {
      stderrTerminal?.write(initialLog.stderr);
    }
  }

  // 延迟滚动到底部，确保DOM已渲染
  // setTimeout(() => {
  //   scrollToBottom('stdout');
  //   scrollToBottom('stderr');
  // }, 500);
});
let terminal: Terminal | null = null;
let fitAddon: FitAddon | null = null;
let stderrFitAddon: FitAddon | null = null;
let stderrTerminal: Terminal | null = null;
let stdoutResizeObserver: ResizeObserver | null = null;
let stderrResizeObserver: ResizeObserver | null = null;
let resizeHandler: (() => void) | null = null;
let lastStdSize: { width: number; height: number } | null = null;
let lastErrSize: { width: number; height: number } | null = null;
let stdoutContextMenuHandler: ((e: MouseEvent) => void) | null = null;
let stderrContextMenuHandler: ((e: MouseEvent) => void) | null = null;
/**
 * 初始化xterm终端
 */
const initTerminal = async () => {
  await nextTick();

  if (!stdoutContainer.value) return;
  if (!stderrContainer.value) return;

  // 清理现有终端
  if (terminal) {
    terminal.dispose();
  }
  if (stderrTerminal) {
    stderrTerminal.dispose();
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
    convertEol: true,
    cols: 80,
    rows: 24,
  });
  stderrTerminal = new Terminal({
    cursorBlink: true,
    fontSize: 14,
    fontFamily: 'Consolas, "Courier New", monospace',
    theme: {
      background: '#1e1e1e',
      foreground: '#ffffff',
      cursor: '#ffffff',
    },
    convertEol: true,
    cols: 80,
    rows: 24,
  });

  // 添加插件
  fitAddon = new FitAddon();
  stderrFitAddon = new FitAddon();
  terminal.loadAddon(fitAddon);
  stderrTerminal.loadAddon(stderrFitAddon);

  terminal.loadAddon(new WebLinksAddon());
  stderrTerminal.loadAddon(new WebLinksAddon());
  // 挂载到DOM
  terminal.open(stdoutContainer.value);
  stderrTerminal.open(stderrContainer.value);
  console.log(terminal, stderrTerminal);
  if (stdoutContainer.value) {
    setupSelectionCopy(terminal, stdoutContainer.value);
  }
  if (stderrContainer.value) {
    setupSelectionCopy(stderrTerminal, stderrContainer.value);
  }
  // 延迟调用 fit() 确保容器完全渲染
  nextTick(() => {
    if (fitAddon) {
      fitAddon.fit();
    }
    if (stderrFitAddon) {
      stderrFitAddon.fit();
    }
  });

  resizeHandler = useDebounceFn(() => {
    const doFitStd = () => {
      if (!stdoutContainer.value || !fitAddon) return;
      const rect = stdoutContainer.value.getBoundingClientRect();
      const curr = { width: Math.floor(rect.width), height: Math.floor(rect.height) };
      const changed = !lastStdSize || lastStdSize.width !== curr.width || lastStdSize.height !== curr.height;
      lastStdSize = curr;
      if (changed) {
        fitAddon.fit();
      }
    };
    const doFitErr = () => {
      if (!stderrContainer.value || !stderrFitAddon) return;
      const rect = stderrContainer.value.getBoundingClientRect();
      const curr = { width: Math.floor(rect.width), height: Math.floor(rect.height) };
      const changed = !lastErrSize || lastErrSize.width !== curr.width || lastErrSize.height !== curr.height;
      lastErrSize = curr;
      if (changed) {
        stderrFitAddon.fit();
      }
    };
    doFitStd();
    doFitErr();
  }, 120);

  if (resizeHandler) {
    window.addEventListener('resize', resizeHandler);
  }

  if (stdoutContainer.value) {
    stdoutResizeObserver = new ResizeObserver(() => {
      if (resizeHandler) resizeHandler();
    });
    stdoutResizeObserver.observe(stdoutContainer.value);
  }
  if (stderrContainer.value) {
    stderrResizeObserver = new ResizeObserver(() => {
      if (resizeHandler) resizeHandler();
    });
    stderrResizeObserver.observe(stderrContainer.value);
  }
};
// 组件卸载时清理
onUnmounted(() => {
  console.log('日志窗口组件卸载');

  // 移除窗口间通信监听
  if (window.electronAPI) {
    window.electronAPI.removeDetailWindowMessageListener();
    console.log('已移除窗口间通信监听');
  }
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler);
  }
  if (stdoutResizeObserver) {
    stdoutResizeObserver.disconnect();
    stdoutResizeObserver = null;
  }
  if (stderrResizeObserver) {
    stderrResizeObserver.disconnect();
    stderrResizeObserver = null;
  }
  if (stdoutContainer.value && stdoutContextMenuHandler) {
    stdoutContainer.value.removeEventListener('contextmenu', stdoutContextMenuHandler);
    stdoutContextMenuHandler = null;
  }
  if (stderrContainer.value && stderrContextMenuHandler) {
    stderrContainer.value.removeEventListener('contextmenu', stderrContextMenuHandler);
    stderrContextMenuHandler = null;
  }
});
const copyText = async (text: string): Promise<void> => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      ElMessage.success('已复制到剪贴板');
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-999999px';
      textarea.style.top = '-999999px';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      ElMessage.success('已复制到剪贴板');
    }
  } catch (error) {
    ElMessage.error('复制失败');
  }
};
const getTerminalAllText = (term: Terminal | null): string => {
  if (!term) return '';
  term.selectAll();
  const selection = term.getSelection();
  term.clearSelection();
  return selection || '';
};
const handleCopyStdout = async (): Promise<void> => {
  const selected = getTerminalAllText(terminal);
  const fallback = getCurrentLog()?.stdout || '';
  const textToCopy = selected || fallback;
  if (textToCopy && textToCopy.length > 0) {
    await copyText(textToCopy);
  } else {
    ElMessage.info('暂无内容可复制');
  }
};
const handleCopyStderr = async (): Promise<void> => {
  const selected = getTerminalAllText(stderrTerminal);
  const fallback = getCurrentLog()?.stderr || '';
  const textToCopy = selected || fallback;
  if (textToCopy && textToCopy.length > 0) {
    await copyText(textToCopy);
  } else {
    ElMessage.info('暂无内容可复制');
  }
};
const setupSelectionCopy = (term: Terminal | null, container: HTMLElement): void => {
  if (!term) return;
  term.attachCustomKeyEventHandler(event => {
    if ((event.ctrlKey || event.metaKey) && event.code === 'KeyC' && event.type === 'keydown') {
      const selection = term.getSelection();
      if (selection) {
        copyText(selection);
        return false;
      }
    }
    return true;
  });
  const handler = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const selection = term.getSelection();
    if (selection) {
      copyText(selection);
    } else {
      ElMessage.info('请先选择需要复制的内容');
    }
  };
  container.addEventListener('contextmenu', handler);
  if (container === stdoutContainer.value) {
    stdoutContextMenuHandler = handler;
  } else if (container === stderrContainer.value) {
    stderrContextMenuHandler = handler;
  }
};
</script>

<style lang="scss" scoped>
.log-window {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f5f5f5;
}

.window-controls {
  height: 44px;
  background: #ffffff;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6px 0 16px;

  .window-title {
    font-size: 14px;
    color: #333;
    font-weight: 500;
    flex: 1;
    -webkit-app-region: drag;
  }
}

.log-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 16px;
  overflow: hidden;
}

.log-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border-radius: 8px;
  padding: 16px;
  overflow: auto;
}

.log-tabs {
  flex: 1;
  display: flex;
  flex-direction: row;
  overflow: auto;
  .log-menu {
    height: 100%;
    overflow-y: auto;
    overflow-x: hidden;
    .el-menu-item {
      width: 220px;
      display: block;
      // overflow: hidden;
      // text-overflow: ellipsis;
      // white-space: nowrap;
      line-height: 24px;
      padding-top: 8px;
      padding-bottom: 8px;
      height: auto;
    }
  }
}

.log-detail {
  padding-left: 10px;
  height: 100%;
  padding-right: 10px;
  gap: 16px;
  flex: 1;
  overflow: auto;
  // overflow: hidden;
}

.log-info-card {
  flex-shrink: 0;

  .log-header {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .log-title {
      font-weight: 600;
      font-size: 16px;
    }
  }

  .command-text {
    font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
    background-color: #f5f7fa;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 12px;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    text-overflow: ellipsis;
    word-break: break-all;
    line-height: 2;
  }
}

.log-output {
  margin-top: 12px;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  overflow: hidden;
}

.output-card {
  min-height: 400px;
  // height: 400px;
  display: flex;
  flex-direction: column;

  :deep(.el-card__body) {
    flex: 1;
    padding: 0;
    overflow: hidden;
  }

  .output-header {
    display: flex;
    align-items: center;
    // justify-content: space-between;
    font-weight: 600;

    &.error {
      color: #f56c6c;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .copy-action {
      cursor: pointer;
      margin-left: 30px;
    }
  }

  .output-content {
    // padding: 12px;
    height: 400px;
    // overflow-y: auto;
    // background-color: #1e1e1e;
    // color: #d4d4d4;
    font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
    font-size: 12px;
    line-height: 1.5;
    border-radius: 4px;

    .log-line {
      margin-bottom: 2px;
      white-space: pre-wrap;
      word-wrap: break-word;
    }

    &::-webkit-scrollbar {
      width: 6px;
    }

    &::-webkit-scrollbar-track {
      background: #2d2d2d;
    }

    &::-webkit-scrollbar-thumb {
      background: #555;
      border-radius: 3px;

      &:hover {
        background: #777;
      }
    }

    // &.stdout .log-line {
    //   color: #d4d4d4;
    // }

    // &.stderr .log-line {
    //   color: #ff6b6b;
    // }
  }
}

// :deep(.xterm) {
//   height: 100% !important;
//   width: 100% !important;
// }

// :deep(.xterm-viewport) {
//   height: 100% !important;
//   overflow-y: auto !important;
//   background-color: #1e1e1e !important;
// }

.window-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0 0 0;
  border-top: 1px solid #e0e0e0;
  margin-top: 16px;
}

// 滚动条样式
:deep(.el-tabs__content),
.output-content {
  &::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }

  &::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 3px;
  }

  &::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 3px;

    &:hover {
      background: #a8a8a8;
    }
  }
}
.log-menu-item {
  display: flex;
  flex-direction: column;
  white-space: wrap;
  word-wrap: break-word;
  word-break: break-all;
  .el-tag {
    margin-bottom: 0;
  }
  &-content {
    display: flex;
    flex-direction: row;
    align-items: center;
    // color: #606266;
  }
}
</style>
