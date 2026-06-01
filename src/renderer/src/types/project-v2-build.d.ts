export type BuildPhase = 'form' | 'running' | 'done';
export type BuildStepStatus = 'pending' | 'running' | 'success' | 'failed';
export type BuildResultStatus = 'success' | 'failed';
export type BuildCardStatus = 'pending' | 'running' | 'success' | 'failed' | 'cancelled';
export type BuildLogType = 'info' | 'done' | 'error';

export interface GitRepoConfig {
  repository?: string;
  branch?: string;
  authorization?: string;
  scan_regex?: string;
}

export interface ProjectListItem {
  id: string | number;
  name: string;
  tags: string[];
  description?: string;
  create_time?: string;
  git_repo?: GitRepoConfig;
}

export interface ProjectListResponse {
  data?: ProjectListItem[];
  total?: number;
}

export interface BuildLogLine {
  text: string;
  type: BuildLogType;
}

export interface BuildStep {
  name: string;
  status: BuildStepStatus;
  duration: number | null;
  logs: BuildLogLine[];
}

export interface BuildFormModel {
  image_name: string;
  image_tag: string;
  repository: string;
  branch: string;
  gitlabUrl: string;
  clientId: string;
}

export interface BuildRequestBody {
  image_name: string;
  image_tag: string;
  stream: true;
  repository?: string;
  branch?: string;
  authorization?: string;
}

export interface BuildRuntimeState {
  steps: BuildStep[];
  globalLogs: BuildLogLine[];
  expandedSteps: Set<string>;
  currentStepName: string;
  buildResult: BuildResultStatus;
  finalImage: string;
  phase: BuildPhase;
}

export interface BuildSseEvent {
  type?: string;
  step?: string;
  status?: BuildStepStatus;
  message?: string;
  data?: string;
  duration?: number;
  success?: boolean;
  image?: string;
  error?: string;
}

export interface BuildStreamOptions {
  projectId: string | number;
  baseUrl: string;
  token: string;
  body: BuildRequestBody;
  signal: AbortSignal;
  onEvent(event: BuildSseEvent): void;
}

export interface BuildTarget {
  id: string | number;
  name: string;
  git_repo?: GitRepoConfig;
}

export interface BatchBuildFormModel {
  image_tag: string;
  branch: string;
  gitlabUrl: string;
  clientId: string;
}

export interface BatchBuildCardState extends BuildRuntimeState {
  projectId: string | number;
  projectName: string;
  imageName: string;
  repository: string;
  branch: string;
  status: BuildCardStatus;
  expanded: boolean;
}

export interface GitlabProjectResponse {
  name_with_namespace: string;
  http_url_to_repo: string;
}

export interface GitlabRepoOption {
  label: string;
  value: string;
}

export interface StoredGitlabToken {
  access_token?: string;
  expires_at?: number;
  created_at?: number;
  base_url?: string;
  client_id?: string;
}
