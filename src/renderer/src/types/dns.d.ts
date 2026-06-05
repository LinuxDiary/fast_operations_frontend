// DNS记录相关类型定义

/**
 * DNS记录接口
 */
export interface DnsRecord {
  /** 记录ID */
  id: string;
  /** TTL值 */
  ttl: number;
  /** 元数据 */
  meta: Record<string, unknown>;
  /** 记录名称 */
  name: string;
  /** 标签数组 */
  tags: string[];
  /** 记录类型 */
  type: string;
  /** 注释 */
  comment: string | null;
  /** 记录内容 */
  content: string;
  /** 是否代理 */
  proxied: boolean;
  /** 设置 */
  settings: Record<string, unknown>;
  /** 是否可代理 */
  proxiable: boolean;
  /** 创建时间 */
  created_on: string;
  /** 修改时间 */
  modified_on: string;
  /** 优先级（MX记录等使用） */
  priority?: number;
}

/**
 * DNS域名接口
 */
export interface DnsDomain {
  /** 账户ID */
  account_id: number;
  /** 域名ID */
  id: string;
  /** Cloudflare ID */
  cfid: string;
  /** 域名名称 */
  name: string;
  /** 状态 */
  status: string;
  /** 名称服务器 */
  name_servers: string[];
  /** 原始名称服务器 */
  original_name_servers: string[];
  /** 创建时间 */
  create_time: string;
  /** 更新时间 */
  update_time: string;
  /** DNS记录列表 */
  records?: DnsRecord[];
  /** 账户名称 */
  account_name: string;
  /** 类型 */
  type?: string;
}

/**
 * DNS记录表单接口
 */
export interface DnsRecordForm {
  /** 记录类型 */
  type: string;
  /** 记录名称 */
  name: string;
  /** 记录内容（IP地址等） */
  content: string;
  /** 是否代理 */
  proxied: boolean;
  /** TTL值（可选） */
  ttl?: number;
  /** 优先级（MX记录等使用，可选） */
  priority?: number;
}

/**
 * DNS记录弹窗参数接口
 */
export interface DnsRecordDialogParams {
  /** 账户ID */
  account_id: number;
  /** 区域ID */
  zone_id: string;
  /** 记录ID（编辑时使用） */
  record_id?: string;
}
