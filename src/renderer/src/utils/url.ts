export function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

// 从 URL 中提取文件名（最后一个 '/' 之后的片段）
export function fileNameFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const segments = u.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1] || '';
    return last || 'download';
  } catch {
    const parts = url.split('/').filter(Boolean);
    return parts[parts.length - 1] || 'download';
  }
}