import { ref, onMounted, onUnmounted, type Ref } from 'vue';

/**
 * 观察元素宽度并返回响应式宽度值（像素）。
 * 禁止 any，类型严格。
 */
export function useElementWidth(targetEl: Ref<HTMLElement | null>): { width: Ref<number> } {
  const width = ref<number>(0);
  let resizeObserver: ResizeObserver | null = null;

  const updateWidth = (el: HTMLElement | null): void => {
    if (!el) return;
    // 使用content盒模型下的可视宽度
    const rect = el.getBoundingClientRect();
    width.value = Math.max(0, Math.floor(rect.width));
  };

  onMounted(() => {
    const el = targetEl.value;
    if (el) {
      updateWidth(el);
      resizeObserver = new ResizeObserver(entries => {
        for (const entry of entries) {
          const target = entry.target as HTMLElement;
          updateWidth(target);
        }
      });
      resizeObserver.observe(el);
    }

    // 兜底：窗口变化时也触发一次
    window.addEventListener('resize', windowResizeHandler);
  });

  const windowResizeHandler = (): void => {
    updateWidth(targetEl.value);
  };

  onUnmounted(() => {
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    window.removeEventListener('resize', windowResizeHandler);
  });

  return { width };
}