/**
 * 参数序列化工具
 * 用于安全地序列化参数，过滤掉不可序列化的值
 */

/**
 * 安全序列化参数，过滤掉不可序列化的值
 * @param obj 需要序列化的对象
 * @returns 可序列化的对象
 */
export const safeSerializeParams = (obj: unknown): unknown => {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string' || typeof obj === 'number' || typeof obj === 'boolean') return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => safeSerializeParams(item)).filter(item => item !== undefined);
  }
  if (typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      try {
        const serializedValue = safeSerializeParams(value);
        if (serializedValue !== undefined) {
          result[key] = serializedValue;
        }
      } catch {
        // 忽略不可序列化的属性
      }
    }
    return result;
  }
  return undefined;
};

/**
 * 安全地合并参数对象
 * @param params 参数对象数组
 * @returns 合并后的可序列化参数对象
 */
export const safeMergeParams = (...params: unknown[]): Record<string, unknown> => {
  const merged: Record<string, unknown> = {};
  
  for (const param of params) {
    if (param && typeof param === 'object' && !Array.isArray(param)) {
      const serializedParam = safeSerializeParams(param) as Record<string, unknown>;
      Object.assign(merged, serializedParam);
    }
  }
  
  return merged;
};
