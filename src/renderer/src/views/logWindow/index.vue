<template>
  <div class="log-window">
    <!-- 日志内容 -->
    <div class="log-content">
      <div class="log-container">
        <!-- 日志切换标签页 -->
        <div class="log-tabs" v-if="logIds.length > 0">
          <el-tabs v-model="currentLogId" type="card" closable @tab-remove="handleTabRemove">
            <el-tab-pane v-for="logId in logIds" :key="logId" :label="getTabLabel(logId)" :name="logId"> </el-tab-pane>
          </el-tabs>
          <!-- 日志详情 -->
          <div class="log-detail" v-if="getCurrentLog()">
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
                    <el-icon>
                      <Document />
                    </el-icon>
                    <span>标准输出 (stdout)</span>
                  </div>
                </template>
                <div ref="stdoutContainer" class="output-content stdout">
                  <div
                    v-for="(line, index) in getStdoutLines()"
                    :key="`stdout-${index}`"
                    class="log-line"
                    v-html="ansiToHtml(line)"
                  ></div>
                </div>
              </el-card>

              <!-- 错误输出 -->
              <el-card class="output-card" shadow="never" v-if="getCurrentLog()?.stderr">
                <template #header>
                  <div class="output-header error">
                    <el-icon>
                      <Warning />
                    </el-icon>
                    <span>错误输出 (stderr)</span>
                  </div>
                </template>
                <div ref="stderrContainer" class="output-content stderr">
                  <div
                    v-for="(line, index) in getStderrLines()"
                    :key="`stderr-${index}`"
                    class="log-line"
                    v-html="ansiToHtml(line)"
                  ></div>
                </div>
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
import { computed, nextTick, ref, onUnmounted, watch, onMounted, reactive } from 'vue';
import { Document, Warning } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRoute } from 'vue-router';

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
  type: 'LOG_UPDATE' | 'LOG_COMPLETE' | 'LOG_DELETED' | 'LOAD_HISTORY' | 'CLEAR_ALL';
  data?: LogData | { log_id: string } | { logIds: string[] };
}

const route = useRoute();

// 本地状态管理
const currentLogId = ref<string>('');
const logs = reactive<Map<string, LogData>>(new Map());
const logIds = ref<string[]>([]);
const loading = ref(false);

// DOM 引用
const stdoutContainer = ref();
const stderrContainer = ref();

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
      // 直接使用新的stdout和stderr，因为从主窗口发送的数据已经是完整的累加结果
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
 * 获取 stdout 日志行数组（从上到下输出）
 */
const getStdoutLines = () => {
  const stdout = getCurrentLog()?.stdout || '';
  if (!stdout) return [];
  const lines = stdout.split('\n');
  // 移除最后的空行（如果存在）
  if (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines;
};

/**
 * 获取 stderr 日志行数组（从上到下输出）
 */
const getStderrLines = () => {
  const stderr = getCurrentLog()?.stderr || '';
  if (!stderr) return [];
  const lines = stderr.split('\n');
  // 移除最后的空行（如果存在）
  if (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines;
};

/**
 * 将包含 ANSI 转义序列的文本转换为带样式的 HTML
 */
const ansiToHtml = (input: string): string => {
  if (!input) return '';

  // 预处理：移除常见的字符集控制序列，如 ESC(B
  // 这些不是样式码，直接忽略即可
  input = input.replace(/\x1b\(B/g, '');

  const escapeHtml = (str: string) =>
    str.replace(
      /[&<>"']/g,
      ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] as string
    );

  // 标准 ANSI 16 色映射（更贴近终端默认配色）
  const fgMap: Record<number, string> = {
    // 普通色 30-37
    30: '#000000', // black
    31: '#aa0000', // red
    32: '#00aa00', // green
    33: '#aa5500', // yellow
    34: '#0000aa', // blue
    35: '#aa00aa', // magenta
    36: '#00aaaa', // cyan
    37: '#aaaaaa', // white (light gray)
    // 亮色 90-97
    90: '#555555', // bright black (gray)
    91: '#ff5555', // bright red
    92: '#55ff55', // bright green
    93: '#ffff55', // bright yellow
    94: '#5555ff', // bright blue
    95: '#ff55ff', // bright magenta
    96: '#55ffff', // bright cyan
    97: '#ffffff', // bright white
  };
  const bgMap: Record<number, string> = {
    40: '#000000',
    41: '#aa0000',
    42: '#00aa00',
    43: '#aa5500',
    44: '#0000aa',
    45: '#aa00aa',
    46: '#00aaaa',
    47: '#aaaaaa',
    100: '#555555',
    101: '#ff5555',
    102: '#55ff55',
    103: '#ffff55',
    104: '#5555ff',
    105: '#ff55ff',
    106: '#55ffff',
    107: '#ffffff',
  };

  // 支持空参数的重置码 ESC[m（等价于 ESC[0m）
  const ESC_REGEX = /\x1b\[([0-9;]*)m/g;
  let result = '';
  let lastIndex = 0;
  let state: { color: string | null; background: string | null; bold: boolean; underline: boolean } = {
    color: null,
    background: null,
    bold: false,
    underline: false,
  };

  const styleString = () => {
    const styles: string[] = [];
    if (state.color) styles.push(`color: ${state.color}`);
    if (state.background) styles.push(`background-color: ${state.background}`);
    if (state.bold) styles.push('font-weight: 600');
    if (state.underline) styles.push('text-decoration: underline');
    return styles.join('; ');
  };

  const wrap = (text: string) => {
    const escaped = escapeHtml(text);
    const styles = styleString();
    if (!styles) return escaped;
    return `<span style="${styles}">${escaped}</span>`;
  };

  let match: RegExpExecArray | null;
  while ((match = ESC_REGEX.exec(input)) !== null) {
    const index = match.index;
    const codes = match[1].split(';').map(n => parseInt(n, 10));

    // 输出前一段文本
    if (index > lastIndex) {
      result += wrap(input.slice(lastIndex, index));
    }

    // 更新样式状态
    for (const code of codes) {
      if (code === 0) {
        state = { color: null, background: null, bold: false, underline: false };
      } else if (code === 1) {
        state.bold = true;
      } else if (code === 4) {
        state.underline = true;
      } else if (code === 22) {
        state.bold = false;
      } else if (code === 24) {
        state.underline = false;
      } else if (code === 39) {
        state.color = null;
      } else if (code === 49) {
        state.background = null;
      } else if ((code >= 30 && code <= 37) || (code >= 90 && code <= 97)) {
        state.color = fgMap[code] || state.color;
      } else if ((code >= 40 && code <= 47) || (code >= 100 && code <= 107)) {
        state.background = bgMap[code] || state.background;
      }
      // 简化：忽略 38/48 扩展色，必要时可加
    }

    lastIndex = ESC_REGEX.lastIndex;
  }

  // 追加最后一段文本
  if (lastIndex < input.length) {
    result += wrap(input.slice(lastIndex));
  }

  return result;
};

/**
 * 自动滚动到容器底部
 * @param containerType 容器类型：'stdout' 或 'stderr'
 */
const scrollToBottom = (containerType: 'stdout' | 'stderr') => {
  nextTick(() => {
    // Element Plus tabs 生成的DOM结构中，活跃的tab面板有 el-tab-pane 类
    // 并且当前显示的tab面板不会有 display: none 样式
    if (containerType === 'stdout') {
      const container = stdoutContainer.value;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    } else {
      const container = stderrContainer.value;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }
    // const activeTabPane = document.querySelector('.el-tab-pane:not([style*="display: none"])');
    // if (activeTabPane) {
    //   const container = activeTabPane.querySelector(`.output-content.${containerType}`);
    //   if (container) {
    //     container.scrollTop = container.scrollHeight;
    //   }
    // }
  });
};

/**
 * 监听当前日志数据变化，自动滚动到最新内容
 */
watch(
  () => getCurrentLog(),
  (newLog, oldLog) => {
    if (newLog && oldLog && newLog.log_id === currentLogId.value) {
      // 检查 stdout 是否有新内容
      if (newLog.stdout !== oldLog.stdout) {
        scrollToBottom('stdout');
      }
      // 检查 stderr 是否有新内容
      if (newLog.stderr !== oldLog.stderr) {
        scrollToBottom('stderr');
      }
    }
  },
  { deep: true }
);

/**
 * 监听当前日志ID变化，切换标签页时滚动到底部
 */
watch(currentLogId, () => {
  // 延迟执行，确保tab切换完成
  setTimeout(() => {
    scrollToBottom('stdout');
    scrollToBottom('stderr');
  }, 100);
});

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
    default:
      return '未知';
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
        nextTick(() => {
          scrollToBottom('stdout');
          scrollToBottom('stderr');
        });
      }
      break;

    case 'LOG_DELETED':
      if (message.data && 'log_id' in message.data) {
        removeLogData((message.data as { log_id: string }).log_id);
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

// 组件挂载时初始化
onMounted(async () => {
  console.log('日志窗口组件挂载');

  // 从URL参数获取初始日志ID
  const logId = route.query.logId as string;
  if (logId) {
    initLogId.value = logId;
  }

  // 设置窗口间通信监听
  if (window.electronAPI) {
    window.electronAPI.onDetailWindowMessage(handleWindowMessage);
    console.log('已设置窗口间通信监听');
  }

  // 加载历史日志数据
  await loadHistoryLogs(logId);

  // 延迟滚动到底部，确保DOM已渲染
  setTimeout(() => {
    scrollToBottom('stdout');
    scrollToBottom('stderr');
  }, 500);
});

// 组件卸载时清理
onUnmounted(() => {
  console.log('日志窗口组件卸载');

  // 移除窗口间通信监听
  if (window.electronAPI) {
    window.electronAPI.removeDetailWindowMessageListener();
    console.log('已移除窗口间通信监听');
  }
});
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
  flex-direction: column;

  :deep(.el-tabs__content) {
    flex: 1;
    overflow: hidden;
  }

  :deep(.el-tab-pane) {
    height: 100%;
    overflow: hidden;
  }
}

.log-detail {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow: hidden;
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
    gap: 8px;
    font-weight: 600;

    &.error {
      color: #f56c6c;
    }
  }

  .output-content {
    padding: 12px;
    height: 400px;
    overflow-y: auto;
    background-color: #1e1e1e;
    color: #d4d4d4;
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

    &.stdout .log-line {
      color: #d4d4d4;
    }

    &.stderr .log-line {
      color: #ff6b6b;
    }
  }
}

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
</style>
