import type { AmplifyAppSnapshot } from '@/types/market-publish';

export type AppSlotKey = 'frontend_app' | 'backend_app';
export type ActivityStatus = 'info' | 'process' | 'success' | 'warning' | 'error';
export type SlotOperationStatus = 'idle' | 'running' | 'success' | 'error' | 'warning';

export interface SlotOperationState {
  visible: boolean;
  title: string;
  stage: string;
  detail: string;
  status: SlotOperationStatus;
  progress: number;
  messages: string[];
}

export interface AppSlotView {
  key: AppSlotKey;
  title: string;
  count: number;
  creating: boolean;
  operation: SlotOperationState;
}

export interface AppListRow {
  rowKey: string;
  slot: AppSlotKey;
  slotTitle: string;
  app: AmplifyAppSnapshot;
}
