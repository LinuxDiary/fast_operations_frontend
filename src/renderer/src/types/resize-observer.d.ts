declare module '@/utils/useElementWidth' {
  import type { Ref } from 'vue';

  /**
   * 观察元素宽度并返回响应式宽度值（像素）。
   */
  export function useElementWidth(targetEl: Ref<HTMLElement | null>): { width: Ref<number> };
}