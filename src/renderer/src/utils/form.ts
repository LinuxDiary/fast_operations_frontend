export function toFormUrlEncoded<T extends Record<string, string | number | boolean>>(params: T): string {
  const entries = Object.entries(params);
  return entries
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
}