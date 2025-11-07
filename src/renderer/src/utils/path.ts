/**
 * 资源路径相关通用工具
 * - 规范化路径，避免重复斜杠
 * - 拼接父路径与子目录名
 */
// import type { NormalizePathOptions } from '@/types/utils';
/**
 * 路径规范化选项
 */
export interface NormalizePathOptions {
  /** 是否确保前导斜杠，默认true */
  leadingSlash?: boolean;
  /** 是否确保以斜杠结尾，默认false */
  ensureTrailingSlash?: boolean;
  /** 是否去重连续斜杠，默认true */
  dedupeSlashes?: boolean;
}

/**
 * 规范化路径
 */
export const normalizePath = (
  input: string,
  options: NormalizePathOptions = {
    leadingSlash: true,
    ensureTrailingSlash: false,
    dedupeSlashes: true,
  }
): string => {
  let p = (input || '').trim();

  if (options.dedupeSlashes !== false) {
    p = p.replace(/\/+/g, '/').replace(/\/+$/g, '/');
    p = p.replace(/\/+/g, '/');
  }

  if (options.leadingSlash !== false) {
    if (!p.startsWith('/')) p = `/${p}`;
  }

  if (options.ensureTrailingSlash) {
    if (!p.endsWith('/')) p = `${p}/`;
  }

  // 特例：如果结果是空字符串，返回根路径
  if (p === '') return '/';
  return p;
};

/**
 * 拼接父路径与子目录名，输出以斜杠结尾的目录路径
 */
export const joinPath = (
  parent: string,
  childDirName: string,
  options: { ensureTrailingSlash?: boolean } = { ensureTrailingSlash: true }
): string => {
  const base = normalizePath(parent, { leadingSlash: true, ensureTrailingSlash: true, dedupeSlashes: true });
  const child = (childDirName || '').replace(/\/+/, '').replace(/\/+/, '');
  const result = `${base}${child}/`;
  return options.ensureTrailingSlash ? result : result.replace(/\/+$/, '');
};

export default {
  normalizePath,
  joinPath,
};
