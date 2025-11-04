// Deep Link 事件负载类型
interface DeepLinkPayload {
  url: string;
  path: string;
  query: Record<string, string>;
}

export { DeepLinkPayload };
