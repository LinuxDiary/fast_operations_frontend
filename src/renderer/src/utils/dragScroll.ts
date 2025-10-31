import type { DragConfig, DragCleanupFunction } from '@/types/table-drag';

/**
 * 绑定容器的长按横向拖拽滚动功能
 * - 默认仅在左键长按一段时间后进入拖拽
 * - 支持排除选择器，避免与交互控件冲突
 */
export const bindDragScroll = (container: HTMLElement, config: DragConfig = {}): DragCleanupFunction => {
  const {
    longPressDelay = 200,
    dragSpeed = 1,
    excludeSelectors = [
      'button',
      'input',
      'select',
      'textarea',
      'a',
      '.el-button',
      '.el-input',
      '.el-select',
      '.el-switch',
      '.el-tag',
      '.nested-table-container',
      '.nested-search-container',
      '.nested-table',
    ],
  } = config;

  let isDragging = false;
  let startX = 0;
  let scrollLeft = 0;
  let dragTimer: number | null = null;

  const isExcludedTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof HTMLElement)) return false;
    return excludeSelectors.some(sel => target.closest(sel) !== null);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;
    e.preventDefault();
    const dx = e.clientX - startX;
    container.scrollLeft = scrollLeft - dx * dragSpeed;
  };

  const stopDragging = () => {
    if (isDragging) {
      isDragging = false;
      container.classList.remove('dragging');
    }
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };

  const handleMouseUp = () => {
    if (dragTimer !== null) {
      window.clearTimeout(dragTimer);
      dragTimer = null;
    }
    stopDragging();
  };

  const handleEarlyMouseUp = () => {
    // 鼠标在长按计时阶段就抬起，取消拖拽
    if (dragTimer !== null) {
      window.clearTimeout(dragTimer);
      dragTimer = null;
    }
    document.removeEventListener('mouseup', handleEarlyMouseUp);
  };

  const handleMouseDown = (e: MouseEvent) => {
    // 仅左键
    if (e.button !== 0) return;
    // 排除交互元素区域
    if (isExcludedTarget(e.target)) return;

    // 记录初始状态
    startX = e.clientX;
    scrollLeft = container.scrollLeft;

    // 进入长按计时阶段
    if (dragTimer !== null) {
      window.clearTimeout(dragTimer);
      dragTimer = null;
    }
    document.addEventListener('mouseup', handleEarlyMouseUp, { once: true });

    dragTimer = window.setTimeout(() => {
      isDragging = true;
      container.classList.add('dragging');
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      dragTimer = null;
    }, longPressDelay);
  };

  const handleMouseLeave = () => {
    // 容器外时停止
    if (dragTimer !== null) {
      window.clearTimeout(dragTimer);
      dragTimer = null;
    }
    stopDragging();
  };

  container.addEventListener('mousedown', handleMouseDown);
  container.addEventListener('mouseleave', handleMouseLeave);

  const cleanup: DragCleanupFunction = () => {
    container.removeEventListener('mousedown', handleMouseDown);
    container.removeEventListener('mouseleave', handleMouseLeave);
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    document.removeEventListener('mouseup', handleEarlyMouseUp);
    if (dragTimer !== null) {
      window.clearTimeout(dragTimer);
      dragTimer = null;
    }
  };

  return cleanup;
};

/**
 * 绑定 Element Plus el-table 的 body 容器拖拽滚动
 */
const getHorizontalScrollableElement = (root: HTMLElement): HTMLElement | undefined => {
  const candidates: (HTMLElement | null)[] = [
    root.querySelector('.el-table__body-wrapper') as HTMLElement | null,
    root.querySelector('.el-table__inner-wrapper') as HTMLElement | null,
    root.querySelector('.el-scrollbar__wrap') as HTMLElement | null,
    root,
  ];

  for (const el of candidates) {
    if (!el) continue;
    const style = window.getComputedStyle(el);
    const canScrollX = el.scrollWidth > el.clientWidth && style.overflowX !== 'hidden';
    if (canScrollX || style.overflowX === 'auto' || style.overflowX === 'scroll') {
      return el;
    }
  }
  return undefined;
};

export const bindElTableDragScroll = (
  tableRootEl: HTMLElement,
  config: DragConfig = {}
): DragCleanupFunction | undefined => {
  const target = getHorizontalScrollableElement(tableRootEl);
  if (!target) return undefined;
  return bindDragScroll(target, config);
};