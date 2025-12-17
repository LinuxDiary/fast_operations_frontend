export const getOriginFromUrl = (rawUrl: string): string => {
  const u = new URL(rawUrl);
  return `${u.protocol}//${u.host}`;
};

export const setCookieBeforeLoad = async (rawUrl: string, name: string, value: string): Promise<void> => {
  const origin = getOriginFromUrl(rawUrl);
  const isHttps = origin.startsWith('https:');
  const sameSite = isHttps ? 'no_restriction' : 'lax';
  console.log('[cookieBridge] setCookieBeforeLoad', { origin, name, hasValue: !!value });
  const res = await window.electronAPI?.setCookie({ url: origin, name, value, path: '/', secure: isHttps, sameSite });
  console.log('[cookieBridge] setCookieBeforeLoad result', res);
};

export const seedLocalStorageBeforeLoad = async (
  rawUrl: string,
  items: ReadonlyArray<{ key: string; value: string }>
): Promise<SeedLocalStorageResult> => {
  console.log('[cookieBridge] seedLocalStorageBeforeLoad begin', { url: rawUrl, items });
  const res = await window.electronAPI?.seedLocalStorage({ url: rawUrl, items });
  console.log('[cookieBridge] seedLocalStorageBeforeLoad result', res);
  return res as SeedLocalStorageResult;
};

export const seedLocalStorageInEmbeddedFrame = async (
  rawUrl: string,
  items: ReadonlyArray<{ key: string; value: string }>,
  timeoutMs?: number
): Promise<SeedLocalStorageInFrameResult> => {
  console.log('[cookieBridge] seedLocalStorageInEmbeddedFrame begin', { url: rawUrl, items, timeoutMs });
  const res = await window.electronAPI?.seedLocalStorageInEmbeddedFrame({ url: rawUrl, items, timeoutMs });
  console.log('[cookieBridge] seedLocalStorageInEmbeddedFrame result', res);
  return res as SeedLocalStorageInFrameResult;
};
