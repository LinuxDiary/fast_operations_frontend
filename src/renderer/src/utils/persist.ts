// 通用持久化工具，仅在Electron渲染进程中使用
// 禁止使用 any 类型，采用严格类型约束

export interface RememberedFormPayload<T extends Record<string, unknown>> {
  remember: boolean;
  data: Partial<T>;
}

export function loadRememberedForm<T extends Record<string, unknown>>(key: string): RememberedFormPayload<T> {
  const saved = localStorage.getItem(key);
  if (!saved) {
    return { remember: false, data: {} };
  }
  try {
    const parsed = JSON.parse(saved) as { remember?: boolean; data?: Partial<T> };
    const remember = Boolean(parsed.remember);
    const data = (parsed.data ?? {}) as Partial<T>;
    return { remember, data };
  } catch {
    // 数据损坏时清理并返回默认值
    localStorage.removeItem(key);
    return { remember: false, data: {} };
  }
}

export function saveRememberedForm<T extends Record<string, unknown>>(key: string, remember: boolean, data: T): void {
  if (!remember) {
    // 不记住则清理
    localStorage.removeItem(key);
    return;
  }
  const payload: RememberedFormPayload<T> = { remember, data };
  localStorage.setItem(key, JSON.stringify(payload));
}

export function clearRememberedForm(key: string): void {
  localStorage.removeItem(key);
}