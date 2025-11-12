/**
 * 表单记住功能相关类型定义（Electron 渲染进程）
 */

export interface RememberedFormPayload<T extends Record<string, unknown>> {
  /** 是否记住 */
  remember: boolean;
  /** 记住的数据（部分字段） */
  data: Partial<T>;
}