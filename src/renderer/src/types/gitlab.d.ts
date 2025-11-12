export interface GitLabProject {
  id: number;
  name: string;
  name_with_namespace: string;
  description?: string;
  path_with_namespace: string;
  default_branch?: string;
  visibility: 'private' | 'internal' | 'public';
  web_url: string;
}

export interface GitLabReleaseAuthor {
  id: number;
  username: string;
  name: string;
  state: 'active' | 'blocked' | 'ldap_blocked' | 'deactivated' | 'banned';
  avatar_url?: string;
  web_url?: string;
}

export interface GitLabRelease {
  id: number;
  name: string;
  tag_name: string;
  description?: string;
  created_at?: string;
  released_at?: string;
  upcoming_release?: boolean;
  author?: GitLabReleaseAuthor;
  assets?: GitLabReleaseAssets;
}

export interface GitLabReleaseAssetLink {
  id: number;
  name: string;
  url: string;
  direct_asset_url?: string;
  link_type?: string;
}

export interface GitLabReleaseAssets {
  count?: number;
  links: GitLabReleaseAssetLink[];
  sources?: GitLabReleaseSource[];
}

// GitLab 资源同步进度（下载与上传）
export interface LinkSyncProgress {
  // 下载进度
  downloadProgress: number;
  downloadLoaded: number;
  downloadTotal: number;
  downloadSpeed: number;
  // 上传进度
  uploadProgress: number;
  uploadLoaded: number;
  uploadTotal: number;
  uploadSpeed: number;
  // 状态
  status: 'idle' | 'downloading' | 'uploading' | 'done' | 'error';
  errorMessage?: string;
}

export interface GitLabReleaseSource {
  format: string;
  url: string;
}

// 统一选择的资源条目（用于表格选择与同步）
export interface SelectedAsset {
  id: number;
  name: string;
  url: string;
  kind: 'link' | 'source';
}

// GitLab 认证相关类型（用于构建请求头与通用工具）
export type GitLabAuthScheme = 'privateToken' | 'bearer';
export interface GitLabPrivateTokenHeader {
  'PRIVATE-TOKEN': string;
}
export interface GitLabBearerHeader {
  Authorization: string;
}
export type GitLabHeaders = GitLabPrivateTokenHeader | GitLabBearerHeader;
export type GitLabParams = Record<string, string | number | boolean>;
