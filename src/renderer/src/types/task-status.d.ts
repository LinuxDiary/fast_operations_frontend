/**
 * 任务状态枚举
 */
export enum TaskStatus {
  /** 等待中 */
  Pending = 0,
  /** 运行中 */
  Running = 1,
  /** 成功 */
  Success = 2,
  /** 失败 */
  Failed = 3,
  /** 已取消 */
  Canceled = 4,
  /** 中断 */
  Interrupted = 5,
}

/**
 * 任务状态映射配置
 */
export interface TaskStatusConfig {
  /** 状态对应的Element Plus标签类型 */
  type: 'primary' | 'success' | 'warning' | 'danger' | 'info';
  /** 状态显示文本 */
  text: string;
}

/**
 * 任务状态配置映射
 */
export const TASK_STATUS_CONFIG: Record<TaskStatus, TaskStatusConfig> = {
  [TaskStatus.Pending]: {
    type: 'info',
    text: '等待中',
  },
  [TaskStatus.Running]: {
    type: 'primary',
    text: '运行中',
  },
  [TaskStatus.Success]: {
    type: 'success',
    text: '已完成',
  },
  [TaskStatus.Failed]: {
    type: 'danger',
    text: '失败',
  },
  [TaskStatus.Canceled]: {
    type: 'warning',
    text: '已取消',
  },
  [TaskStatus.Interrupted]: {
    type: 'warning',
    text: '中断',
  },
};
