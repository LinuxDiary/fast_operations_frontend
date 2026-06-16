// ====== Cloudflare Amplify 项目记录类型 ======

/** Amplify 应用快照 */
export interface AmplifyCustomDomainSnapshot {
  domainName: string;
  subdomain?: string;
  rootDomain?: string;
  cloudflareAccountId?: number;
  cloudflareAccountName?: string;
  cloudflareAccountEmail?: string;
  cloudflareZoneId?: string;
  cloudflareStatus?: string;
  cloudflareNameServers?: string[];
  dnsRecords?: Array<{
    id?: string;
    type?: string;
    name?: string;
    content?: string;
    ttl?: number;
    proxied?: boolean;
    created_on?: string;
    modified_on?: string;
  }>;
  status?: string;
  domainStatus?: string;
  statusReason?: string;
  autoSubDomain?: string;
  certificateVerificationDNSRecord?: string;
  certificateVerificationCname?: string;
  createTime?: number;
  updateTime?: number;
  subDomains?: Array<{
    dnsRecord?: string;
    verified?: boolean;
    subDomainSetting?: {
      branchName?: string;
      prefix?: string;
    };
  }>;
}

export interface AmplifyCustomRule {
  source: string;
  target: string;
  status?: string;
  condition?: string;
}

export interface AmplifyAppSnapshot {
  aws_account_id: number;
  region: string;
  appId: string;
  appArn?: string;
  name: string;
  defaultDomain: string;
  repository?: string | null;
  platform?: string;
  enableBranchAutoBuild?: boolean;
  enableBasicAuth?: boolean;
  enableBranchAutoDeletion?: boolean;
  enableAutoBranchCreation?: boolean;
  customRules?: AmplifyCustomRule[];
  customHeaders?: string;
  cacheConfig?: { type: string };
  jobConfig?: { buildComputeType: string };
  productionBranch?: {
    branchName?: string;
    lastDeployTime?: number;
    status?: string;
    thumbnailUrl?: string | null;
  } | null;
  tags?: Record<string, string>;
  description?: string | null;
  createTime?: number;
  updateTime?: number;
  remark?: string;
  customDomains?: AmplifyCustomDomainSnapshot[];
  cloudflare_domains?: AmplifyCustomDomainSnapshot[];
}

/** Amplify 应用创建表单 */
export interface AmplifyAppCreateForm {
  aws_account_id: number;
  region: string;
  name: string;
}

/** Cloudflare 账号信息（精简） */
export interface CloudflareAccountInfo {
  id: number;
  name: string;
  email: string;
  remark?: string;
  tags?: string[];
  create_time: string;
  update_time: string;
}

/** Cloudflare 域名信息 */
export interface CloudflareDomainInfo {
  id: string;
  account_id: number;
  name: string;
  status: string;
  name_servers: string[];
  records?: Array<{
    id?: string;
    type?: string;
    name?: string;
    content?: string;
    ttl?: number;
    proxied?: boolean;
    created_on?: string;
    modified_on?: string;
  }>;
}

/** DNS 记录表单 */
export interface DnsRecordFormData {
  type: string;
  name: string;
  content: string;
  proxied: boolean;
  ttl?: number;
  priority?: number;
}

/** 商场发布项目记录 */
export interface CloudflareAmplifyProjectItem {
  id: number;
  name: string;
  description: string;
  cloudflare_account_ids: number[];
  bind_ip?: string;
  frontend_app?: AmplifyAppSnapshot[] | null;
  backend_app?: AmplifyAppSnapshot[] | null;
  remark: string;
  create_time: string;
  update_time: string;
  cloudflare_accounts?: CloudflareAccountInfo[];
  cloudflare_domains?: CloudflareDomainInfo[];
}

/** 创建项目记录 DTO */
export interface CreateCloudflareAmplifyProjectDto {
  name: string;
  description?: string;
  cloudflare_account_ids: number[];
  bind_ip?: string;
  frontend_app?: AmplifyAppSnapshot[];
  backend_app?: AmplifyAppSnapshot[];
  remark?: string;
}

/** 更新项目记录 DTO */
export type UpdateCloudflareAmplifyProjectDto = Partial<CreateCloudflareAmplifyProjectDto>;

/** 列表查询 DTO */
export interface ListCloudflareAmplifyProjectDto {
  page?: number;
  size?: number;
  name?: string;
}

/** 列表响应 */
export interface CloudflareAmplifyProjectListResponse {
  list: CloudflareAmplifyProjectItem[];
  total: number;
  page: number;
  size: number;
}

/** 阶段状态 */
export type DrawerPhase = 'form' | 'saving';
