/**
 * 表格拖动功能相关类型定义
 */

// 拖动状态接口
export interface DragState {
  isDragging: boolean;
  startX: number;
  scrollLeft: number;
  dragTimer: NodeJS.Timeout | null;
}

// 拖动配置接口
export interface DragConfig {
  longPressDelay?: number; // 长按延迟时间，默认200ms
  dragSpeed?: number; // 拖动速度倍数，默认2
  excludeSelectors?: string[]; // 排除的选择器，避免与其他交互元素冲突
}

// 拖动事件处理器类型
export type DragEventHandler = (event: MouseEvent) => void;

// 拖动清理函数类型
export type DragCleanupFunction = () => void;

// 表格拖动管理器接口
export interface TableDragManager {
  init: () => void;
  destroy: () => void;
  enable: () => void;
  disable: () => void;
}