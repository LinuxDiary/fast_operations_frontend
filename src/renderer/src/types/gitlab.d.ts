export interface GitLabProject {
  id: number;
  name: string;
  description?: string;
  path_with_namespace: string;
  default_branch?: string;
  visibility: 'private' | 'internal' | 'public';
  web_url: string;
}