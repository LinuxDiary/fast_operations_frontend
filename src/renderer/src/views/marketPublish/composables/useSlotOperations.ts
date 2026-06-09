import { ref } from 'vue';
import type { ActivityStatus, AppSlotKey, SlotOperationState, SlotOperationStatus } from '../types';

const createEmptySlotOperation = (): SlotOperationState => ({
  visible: false,
  title: '',
  stage: '',
  detail: '',
  status: 'idle',
  progress: 0,
  messages: [],
});

const inferActivityStatus = (event: unknown): ActivityStatus => {
  if (event && typeof event === 'object' && !Array.isArray(event)) {
    const eventObj = event as Record<string, unknown>;
    const type = String(eventObj.type || eventObj.status || '').toLowerCase();
    if (type === 'error') return 'error';
    if (type === 'done' || type === 'success') return 'success';
    if (type === 'log' || type === 'domain-detail') return 'info';
  }
  const raw = typeof event === 'string' ? event : JSON.stringify(event || {});
  const lower = raw.toLowerCase();
  if (lower.includes('error') || lower.includes('fail') || lower.includes('失败')) return 'error';
  if (lower.includes('warn') || lower.includes('等待')) return 'warning';
  if (lower.includes('success') || lower.includes('done') || lower.includes('完成') || lower.includes('成功'))
    return 'success';
  return 'info';
};

const getStreamMessage = (event: unknown): string => {
  if (!event) return '';
  if (typeof event === 'string') return event;
  const eventObj = event as Record<string, unknown>;
  return String(
    eventObj.message ||
      eventObj.msg ||
      (eventObj.data as Record<string, unknown>)?.message ||
      (eventObj.data as Record<string, unknown>)?.msg ||
      eventObj.step ||
      eventObj.status ||
      JSON.stringify(event)
  );
};

const normalizeProgress = (value: unknown): number | null => {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(100, Math.round(n)));
};

const inferProgressFromMessage = (message: string, status: ActivityStatus): number => {
  const lower = message.toLowerCase();
  if (status === 'success' || status === 'error') return 100;
  if (lower.includes('deploy') || message.includes('部署')) return 70;
  if (lower.includes('upload') || message.includes('上传')) return 45;
  if (lower.includes('domain') || message.includes('域名')) return 65;
  if (lower.includes('dns') || message.includes('解析')) return 82;
  if (lower.includes('create') || message.includes('创建')) return 35;
  return 25;
};

const extractStreamProgress = (event: unknown, fallbackMessage: string, status: ActivityStatus): number => {
  const eventObj =
    event && typeof event === 'object' && !Array.isArray(event) ? (event as Record<string, unknown>) : {};
  const data =
    eventObj.data && typeof eventObj.data === 'object' && !Array.isArray(eventObj.data)
      ? (eventObj.data as Record<string, unknown>)
      : {};
  return (
    normalizeProgress(eventObj.progress ?? eventObj.percent ?? data.progress ?? data.percent) ??
    inferProgressFromMessage(fallbackMessage, status)
  );
};

export const useSlotOperations = () => {
  const slotOperations = ref<Record<AppSlotKey, SlotOperationState>>({
    frontend_app: createEmptySlotOperation(),
    backend_app: createEmptySlotOperation(),
  });

  const resetSlotOperation = (slot: AppSlotKey) => {
    slotOperations.value[slot] = createEmptySlotOperation();
  };

  const resetAllSlotOperations = () => {
    resetSlotOperation('frontend_app');
    resetSlotOperation('backend_app');
  };

  const startSlotOperation = (slot: AppSlotKey, title: string, stage: string) => {
    slotOperations.value[slot] = {
      visible: true,
      title,
      stage,
      detail: '已提交操作，等待服务端响应',
      status: 'running',
      progress: 12,
      messages: [],
    };
  };

  const updateSlotOperation = (
    slot: AppSlotKey,
    message: string,
    status: SlotOperationStatus = 'running',
    progress?: number
  ) => {
    const current = slotOperations.value[slot];
    const nextProgress = progress === undefined ? current.progress : Math.max(current.progress, progress);
    slotOperations.value[slot] = {
      ...current,
      visible: true,
      detail: message,
      stage: status === 'running' ? current.stage || '执行中' : status === 'success' ? '已完成' : '执行异常',
      status,
      progress: status === 'success' || status === 'error' ? 100 : nextProgress,
      messages: message ? [...current.messages, message].slice(-30) : current.messages,
    };
  };

  const updateSlotOperationFromStream = (slot: AppSlotKey, event: unknown, fallbackStatus: ActivityStatus = 'info') => {
    const message = getStreamMessage(event);
    if (!message) return;
    const inferredStatus = inferActivityStatus(event);
    const status = inferredStatus === 'info' ? fallbackStatus : inferredStatus;
    updateSlotOperation(
      slot,
      message,
      status === 'success' ? 'success' : status === 'error' ? 'error' : status === 'warning' ? 'warning' : 'running',
      extractStreamProgress(event, message, status)
    );
  };

  return {
    slotOperations,
    resetAllSlotOperations,
    resetSlotOperation,
    startSlotOperation,
    updateSlotOperation,
    updateSlotOperationFromStream,
    getStreamMessage,
  };
};
