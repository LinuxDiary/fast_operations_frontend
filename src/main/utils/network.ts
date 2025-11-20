import axios from 'axios';

export const isUrlReachable = async (url: string, timeoutMs = 3000): Promise<boolean> => {
  try {
    const res = await axios.request({ method: 'HEAD', url, timeout: timeoutMs, validateStatus: () => true });
    if (res.status >= 200 && res.status < 400) return true;
    return false;
  } catch {
    try {
      const res = await axios.request({ method: 'GET', url, timeout: timeoutMs, validateStatus: () => true });
      return res.status >= 200 && res.status < 400;
    } catch {
      return false;
    }
  }
};

export const resolveReachableUrl = async (
  primary: string,
  fallback: string,
  timeoutMs = 3000
): Promise<string> => {
  const ok = await isUrlReachable(primary, timeoutMs);
  return ok ? primary : fallback;
};