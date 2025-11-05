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
  name: string;
  tag_name: string;
  description?: string;
  created_at?: string;
  released_at?: string;
  upcoming_release?: boolean;
  author?: GitLabReleaseAuthor;
}