/// <reference path='../../../types/electron.d.ts' />
/**
 * 日志超时相关工具方法（通用可复用逻辑）
 */
import { logDatabase } from '@/utils/logDatabase';

export const LOG_TIMEOUT_MS = 60 * 60 * 1000; // 1小时

/**
 * 判断日志是否超时（仅针对运行中或未完成的日志）
 */
export const isLogTimeout = (log: LogData, nowMs: number = Date.now()): boolean => {
  const status = log.status ?? 'running';
  if (status === 'completed' || status === 'failed') return false;
  // 使用最近更新时间作为最后消息时间
  const lastTs = typeof log.updated_at === 'number'
    ? log.updated_at
    : (log.end_time ? Date.parse(log.end_time) : Date.parse(log.start_time));
  if (Number.isNaN(lastTs)) return false;
  return (nowMs - lastTs) >= LOG_TIMEOUT_MS;
};

/**
 * 如果需要则应用超时状态（返回新对象，不修改入参）
 */
export const applyTimeoutIfNeeded = (log: LogData, nowMs: number = Date.now()): LogData => {
  if (isLogTimeout(log, nowMs)) {
    return { ...log, status: 'timeout' } as LogData;
  }
  return log;
};

/**
 * 将日志状态更新为超时并同步到IndexedDB
 */
export const updateTimeoutStatus = async (log: LogData): Promise<void> => {
  const updated: LogData = { ...log, status: 'timeout' };
  await logDatabase.saveLog(updated);
};

/**
 * 检查指定日志ID是否超时并更新（返回是否发生超时更新）
 */
export const checkAndUpdateTimeoutById = async (logId: string): Promise<boolean> => {
  const dbLog = await logDatabase.getLog(logId);
  if (!dbLog) return false;
  if (isLogTimeout(dbLog)) {
    await updateTimeoutStatus(dbLog);
    return true;
  }
  return false;
};

/**
 * 批量检查所有运行中日志并更新为超时（返回超时的log_id列表）
 */
export const checkAndUpdateTimeoutForAll = async (): Promise<string[]> => {
  const logs = await logDatabase.getAllLogs();
  const timedOutIds: string[] = [];
  for (const l of logs) {
    if (isLogTimeout(l)) {
      await updateTimeoutStatus(l);
      timedOutIds.push(l.log_id);
    }
  }
  return timedOutIds;
};