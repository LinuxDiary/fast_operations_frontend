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
  links: GitLabReleaseAssetLink[];
}
