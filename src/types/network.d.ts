declare interface UrlProbeOptions {
  timeoutMs?: number;
}

declare function isUrlReachable(url: string, timeoutMs?: number): Promise<boolean>;
declare function resolveReachableUrl(primary: string, fallback: string, timeoutMs?: number): Promise<string>;