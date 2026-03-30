import { defineStore } from 'pinia';
import { ref, reactive } from 'vue';
import { socketManager } from '@/utils/socketManager';
import { logDatabase } from '@/utils/logDatabase';
import { applyTimeoutIfNeeded, checkAndUpdateTimeoutForAll } from '@/utils/logTimeout';
import { useWindowManagerStore } from './windowManager';
import type { WorkflowRuntimeSnapshot } from '@/types/project-workflow';

// 滚动事件类型
type ScrollCallback = (logId: string) => void;

// 滚动事件管理器
class ScrollEventManager {
  private callbacks: ScrollCallback[] = [];

  /**
   * 注册滚动回调
   * @param callback 回调函数
   */
  onScroll(callback: ScrollCallback) {
    this.callbacks.push(callback);
    return () => {
      const index = this.callbacks.indexOf(callback);
      if (index > -1) {
        this.callbacks.splice(index, 1);
      }
    };
  }

  /**
   * 触发滚动事件
   * @param logId 日志ID
   */
  trigger(logId: string) {
    this.callbacks.forEach(callback => {
      try {
        callback(logId);
      } catch (error) {
        console.error('滚动回调执行失败:', error);
      }
    });
  }
}

// 全局滚动事件管理器
const scrollEventManager = new ScrollEventManager();

// 使用全局类型声明的 LogData（见 src/types/electron.d.ts）

/**
 * 窗口间通信消息类型
 */
interface LogWindowMessage {
  type: 'LOG_UPDATE' | 'LOG_COMPLETE' | 'LOG_DELETED' | 'LOAD_HISTORY' | 'CLEAR_ALL' | 'LOG_SWITCH';
  data?: LogData | { log_id: string } | { logIds: string[] };
}

/**
 * 日志存储管理
 */
export const useLogStore = defineStore('log', () => {
  const windowManagerStore = useWindowManagerStore();
  const logDrawerVisibel = ref(false);
  const currentLogId = ref<string>('');
  const logs = reactive<Map<string, LogData>>(new Map());
  const workflowStates = reactive<Map<string, WorkflowRuntimeSnapshot>>(new Map());
  const logIds = ref<string[]>([]);
  const isSocketInitialized = ref(false);
  let timeoutCheckTimer: ReturnType<typeof setInterval> | null = null;

  const NAMESPACE = '/command';
  const HANDLER_ID = 'log';

  /**
   * 初始化Socket连接
   */
  const initSocket = () => {
    // 防止重复初始化
    if (isSocketInitialized.value) {
      console.log('Socket已经初始化，跳过重复初始化');
      return;
    }

    // 先移除可能存在的旧监听器
    socketManager.off(NAMESPACE, 'logs', `${HANDLER_ID}_logs`);
    socketManager.off(NAMESPACE, 'complete', `${HANDLER_ID}_complete`);
    socketManager.off(NAMESPACE, 'workflow-state', `${HANDLER_ID}_workflow_state`);

    // 注册日志数据监听器
    socketManager.on(
      NAMESPACE,
      'logs',
      (data: LogData) => {
        updateLog(data);
      },
      `${HANDLER_ID}_logs`
    );

    // 注册日志完成事件监听器
    socketManager.on(
      NAMESPACE,
      'complete',
      (data: { log_id: string; time: string; result_status?: string }) => {
        completeLog(data.log_id, data.time, data.result_status || '');
      },
      `${HANDLER_ID}_complete`
    );

    socketManager.on(
      NAMESPACE,
      'workflow-state',
      (data: WorkflowRuntimeSnapshot) => {
        workflowStates.set(data.runId, data);
      },
      `${HANDLER_ID}_workflow_state`
    );

    isSocketInitialized.value = true;
    console.log('Socket初始化完成');
  };

  /**
   * 发送消息给日志窗口
   * @param message 消息内容
   */
  const sendMessageToLogWindow = (message: LogWindowMessage) => {
    if (window.electronAPI) {
      window.electronAPI.sendDetailWindowMessage({
        targetWindowId: 'log-window',
        message,
      });
    }
  };

  /**
   * 从IndexedDB加载历史日志数据
   */
  const loadHistoryFromDatabase = async (): Promise<LogData[]> => {
    try {
      const dbLogs = await logDatabase.getAllLogs();
      const now = Date.now();
      const results: LogData[] = [];

      for (const dbLog of dbLogs) {
        const applied = applyTimeoutIfNeeded(dbLog, now);
        results.push({
          cmd: applied.cmd,
          start_time: applied.start_time,
          stdout: applied.stdout,
          stderr: applied.stderr,
          log_id: applied.log_id,
          end_time: applied.end_time,
          status: applied.status,
          button_name: applied.button_name,
          button_id: applied.button_id,
        });

        // 如果发生状态变更为timeout，同步回写IndexedDB
        if (applied.status === 'timeout' && dbLog.status !== 'timeout') {
          try {
            await logDatabase.saveLog(applied);
          } catch (e) {
            console.error('同步超时状态到数据库失败:', e);
          }
        }
      }

      return results;
    } catch (error) {
      console.error('从数据库加载历史日志失败:', error);
      return [];
    }
  };

  /**
   * 发送添加日志请求
   * @param logId 日志ID
   * @param buttonInfo 按钮信息（可选）
   */
  const addLog = (logId: string, buttonInfo?: { name: string; id: string }) => {
    if (!socketManager.isConnected(NAMESPACE)) {
      console.warn('Socket未连接，无法发送add_log请求');
      return false;
    }

    try {
      socketManager.emit(NAMESPACE, 'add-log', { log_id: logId });
      console.log(`发送add_log请求: ${logId}`);

      // 如果提供了按钮信息，先创建一个基础日志记录
      if (buttonInfo) {
        const baseLog: LogData = {
          log_id: logId,
          cmd: '',
          start_time: new Date().toISOString(),
          stdout: '',
          stderr: '',
          status: 'running',
          button_name: buttonInfo.name,
          button_id: buttonInfo.id,
        };
        logs.set(logId, baseLog);
        updateLog(baseLog);
      }

      // 添加到日志ID列表
      if (!logIds.value.includes(logId)) {
        logIds.value.unshift(logId);
      }

      // 设置为当前查看的日志（新添加的日志总是成为活跃标签）
      currentLogId.value = logId;

      return true;
    } catch (error) {
      console.error('发送add_log失败:', error);
      return false;
    }
  };

  /**
   * 更新日志数据
   * @param data 日志数据
   */
  const updateLog = async (data: LogData) => {
    if (!data.log_id) {
      console.warn('收到无效的日志数据，缺少log_id');
      return;
    }

    // 更新或创建日志记录
    const existingLog = logs.get(data.log_id);
    let updatedLog: LogData;

    if (existingLog) {
      // 更新现有日志，累加stdout和stderr内容
      updatedLog = {
        ...existingLog,
        ...data,
        // 累加stdout内容
        stdout: (existingLog.stdout || '') + (data.stdout || ''),
        // 累加stderr内容
        stderr: (existingLog.stderr || '') + (data.stderr || ''),
        // 确保按钮信息不被覆盖
        button_name: existingLog.button_name || data.button_name,
        button_id: existingLog.button_id || data.button_id,
      };
    } else {
      // 创建新日志记录
      updatedLog = { ...data, status: 'running' };
    }

    logs.set(data.log_id, updatedLog);

    // 确保日志ID在列表中
    if (!logIds.value.includes(data.log_id)) {
      logIds.value.push(data.log_id);
    }

    // 保存到IndexedDB
    try {
      await logDatabase.saveLog(updatedLog);
    } catch (error) {
      console.error('保存日志到数据库失败:', error);
    }

    // 发送消息给日志窗口
    sendMessageToLogWindow({
      type: 'LOG_UPDATE',
      data: updatedLog,
    });

    // 触发滚动到底部事件
    triggerScrollToBottom(data.log_id);
  };
  const getLogStatus = (status: string): LogData['status'] => {
    if (status === 'success') {
      return 'completed';
    } else if (status === 'failed') {
      return 'failed';
    }
    return 'completed';
  };
  /**
   * 完成日志记录
   * @param logId 日志ID
   * @param endTime 完成时间
   */
  const completeLog = async (logId: string, endTime: string, resultStatus?: string) => {
    const existingLog = logs.get(logId);
    if (existingLog) {
      const updatedLog = {
        ...existingLog,
        end_time: endTime,
        status: getLogStatus(resultStatus || ''),
      };
      logs.set(logId, updatedLog);

      // 保存到IndexedDB
      try {
        await logDatabase.saveLog(updatedLog);
      } catch (error) {
        console.error('保存完成状态到数据库失败:', error);
      }

      // 发送消息给日志窗口
      sendMessageToLogWindow({
        type: 'LOG_COMPLETE',
        data: updatedLog,
      });

      console.log(`日志 ${logId} 已完成`);
    } else {
      console.warn(`尝试完成不存在的日志: ${logId}`);
    }
  };

  /**
   * 获取当前查看的日志数据
   */
  const getCurrentLog = () => {
    return currentLogId.value ? logs.get(currentLogId.value) : null;
  };

  /**
   * 获取指定ID的日志数据
   * @param logId 日志ID
   */
  const getLogById = (logId: string) => {
    return logs.get(logId);
  };

  const getWorkflowState = (runId: string) => workflowStates.get(runId);

  /**
   * 切换当前查看的日志
   * @param logId 日志ID
   */
  const switchToLog = (logId: string) => {
    // if (logs.has(logId)) {
    console.log(`切换到日志: ${logId}`);
    currentLogId.value = logId;
    // 发送切换消息给日志窗口
    sendMessageToLogWindow({
      type: 'LOG_SWITCH',
      data: { log_id: logId },
    });
    // }
  };

  /**
   * 清除指定日志
   * @param logId 日志ID
   */
  const removeLog = async (logId: string) => {
    logs.delete(logId);
    const index = logIds.value.indexOf(logId);
    if (index > -1) {
      logIds.value.splice(index, 1);
    }

    // 如果删除的是当前查看的日志，切换到第一个可用日志
    if (currentLogId.value === logId) {
      currentLogId.value = logIds.value.length > 0 ? logIds.value[0] : '';
    }

    // 从IndexedDB删除
    try {
      await logDatabase.deleteLog(logId);
    } catch (error) {
      console.error('从数据库删除日志失败:', error);
    }

    // 发送消息给日志窗口
    sendMessageToLogWindow({
      type: 'LOG_DELETED',
      data: { log_id: logId },
    });
  };

  /**
   * 清除所有日志
   */
  const clearAllLogs = async () => {
    const clearedLogIds = [...logIds.value];

    logs.clear();
    logIds.value = [];
    currentLogId.value = '';

    // 从IndexedDB清除所有数据
    try {
      await logDatabase.clearAllLogs();
    } catch (error) {
      console.error('清空数据库日志失败:', error);
    }

    // 发送消息给日志窗口
    sendMessageToLogWindow({
      type: 'CLEAR_ALL',
      data: { logIds: clearedLogIds },
    });
  };

  /**
   * 打开日志窗口
   * @param logId 日志ID（可选）
   * @param title 窗口标题（可选）
   */
  const openLogWindow = (logId?: string, title?: string) => {
    if (window.electronAPI) {
      const windowTitle = title || '操作日志';
      const detailParams: OpenDetailWindowParams = {
        windowId: `log-window-${logId ?? Date.now()}`,
        component: 'log-window',
        title: windowTitle,
        params: logId ? { logId } : {},
      };

      windowManagerStore.openDetailWindow(detailParams);
    }
  };

  /**
   * 打开日志抽屉（保持兼容性）
   * @deprecated 建议使用 openLogWindow
   */
  const openLogDrawer = () => {
    openLogWindow();
  };

  /**
   * 关闭日志抽屉
   */
  const closeLogDrawer = () => {
    logDrawerVisibel.value = false;
  };

  /**
   * 触发滚动到底部事件
   * @param logId 日志ID
   */
  const triggerScrollToBottom = (logId: string) => {
    scrollEventManager.trigger(logId);
  };

  /**
   * 断开Socket连接
   */
  const disconnect = () => {
    // 移除事件监听器
    socketManager.off(NAMESPACE, 'logs', `${HANDLER_ID}_logs`);
    socketManager.off(NAMESPACE, 'complete', `${HANDLER_ID}_complete`);

    // 重置初始化标志
    isSocketInitialized.value = false;
    console.log('Socket连接已断开');

    // 停止超时检查
    if (timeoutCheckTimer) {
      clearInterval(timeoutCheckTimer);
      timeoutCheckTimer = null;
    }
  };

  /**
   * 启动超时定时检查（每5分钟检查一次）
   */
  const startTimeoutWatcher = () => {
    if (timeoutCheckTimer) return;
    timeoutCheckTimer = setInterval(
      async () => {
        try {
          const timedOutIds = await checkAndUpdateTimeoutForAll();
          if (timedOutIds.length > 0) {
            // 同步更新本地Store并通知日志窗口
            for (const id of timedOutIds) {
              const local = logs.get(id);
              if (local && local.status !== 'completed' && local.status !== 'failed') {
                const updated: LogData = { ...local, status: 'timeout' };
                logs.set(id, updated);
                sendMessageToLogWindow({ type: 'LOG_UPDATE', data: updated });
              }
            }
          }
        } catch (err) {
          console.error('定时超时检查失败:', err);
        }
      },
      5 * 60 * 1000
    );
  };

  // 启动定时超时检查
  startTimeoutWatcher();

  return {
    // 响应式数据
    logDrawerVisibel,
    currentLogId,
    logs,
    workflowStates,
    logIds,

    // 方法
    initSocket,
    addLog,
    updateLog,
    completeLog,
    getCurrentLog,
    getLogById,
    getWorkflowState,
    switchToLog,
    removeLog,

    // 滚动事件管理器
    scrollEventManager,
    clearAllLogs,
    openLogDrawer,
    openLogWindow,
    closeLogDrawer,
    disconnect,

    // 新增方法
    loadHistoryFromDatabase,
    sendMessageToLogWindow,
    startTimeoutWatcher,
  };
});
