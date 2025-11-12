import { rawRequest } from '@/api/raw';
import type { GitLabAuthScheme, GitLabHeaders, GitLabParams } from '@/types/gitlab';

export const buildGitLabHeaders = (token: string, scheme: GitLabAuthScheme): GitLabHeaders => {
  return scheme === 'bearer' ? { Authorization: `Bearer ${token}` } : { 'PRIVATE-TOKEN': token };
};

const getStatusCode = (e: unknown): number | undefined => {
  if (typeof e === 'object' && e !== null) {
    const resp = (e as { response?: { status?: number } }).response;
    return resp?.status;
  }
  return undefined;
};

export async function gitlabGetJsonWithFallback<T>(url: string, token: string, params?: GitLabParams): Promise<T> {
  try {
    const res = await rawRequest.get<T>(url, { headers: buildGitLabHeaders(token, 'privateToken'), params });
    return res.data;
  } catch (err) {
    const status = getStatusCode(err);
    if (status === 401 || status === 403 || status === undefined) {
      const res2 = await rawRequest.get<T>(url, { headers: buildGitLabHeaders(token, 'bearer'), params });
      return res2.data;
    }
    throw err;
  }
}

export async function gitlabFetchWithFallback(url: string, token: string): Promise<Response> {
  // 优先尝试 PRIVATE-TOKEN，如未授权则回退到 Bearer
  let res = await fetch(url, { headers: buildGitLabHeaders(token, 'privateToken') as Record<string, string> });
  if (!res.ok && (res.status === 401 || res.status === 403)) {
    res = await fetch(url, { headers: buildGitLabHeaders(token, 'bearer') as Record<string, string> });
  }
  return res;
}