export type PipelineRunStatus = 'pending' | 'running' | 'success' | 'failed' | 'cancelled';
export type PipelineStepRunStatus = 'pending' | 'running' | 'success' | 'failed' | 'skipped';
export type PipelineRunTriggerSource = 'api' | 'retry' | 'system';
export type PipelineStepParamType = 'text' | 'number' | 'object' | 'image_ref' | 'host_select' | 'image_select';
export type PipelineStepKind =
  | 'materialize_gitlab_source_tree'
  | 'build_docker_image'
  | 'registry_push'
  | 'deploy_to_host'
  | 'deploy_to_kubernetes'
  | 'script'
  | 'ensure_host'
  | 'amplify_deploy'
  | 'amplify_domain'
  | 'cf_dns'
  | 'nginx_reload';

export type PipelineProjectParams = Record<string, Record<string, unknown>>;

export interface PipelineStepParamSchema {
  name: string;
  type: PipelineStepParamType;
  required: boolean;
  description: string;
}

export interface PipelineStepWritebackDef {
  param: string;
  from: string;
}

export interface PipelineStepKindSchema {
  step_kind: PipelineStepKind;
  label: string;
  params: PipelineStepParamSchema[];
  output?: string;
  writeback?: PipelineStepWritebackDef[];
}

export interface PipelineTemplateStep {
  id: number;
  template_id: number;
  step_key: string;
  step_name: string;
  step_order: number;
  step_kind: PipelineStepKind;
  exposed: boolean;
  exposed_params: Array<{
    name: string;
    type: 'image_select' | 'host_select' | 'text';
    required?: boolean;
    scope?: Record<string, unknown>;
  }>;
  retry_count: number;
  timeout_sec: number | null;
  create_time?: number | string;
  update_time?: number | string;
}

export interface PipelineTemplate {
  id: number;
  name: string;
  description: string;
  enabled: boolean;
  steps: PipelineTemplateStep[];
  created_by?: number | null;
  updated_by?: number | null;
  create_time?: number | string;
  update_time?: number | string;
}

export interface PipelineProject {
  id: number;
  name: string;
  description: string;
  template_id: number;
  params: PipelineProjectParams;
  enabled: boolean;
  created_by?: number | null;
  updated_by?: number | null;
  create_time?: number | string;
  update_time?: number | string;
}

export interface PipelineRun {
  id: number;
  template_id: number | null;
  project_id: number | null;
  status: PipelineRunStatus;
  trigger_source: PipelineRunTriggerSource;
  input_source: PipelineProjectParams;
  target_intent: Record<string, unknown>;
  current_step_key: string | null;
  root_artifact_id: number | null;
  final_artifact_id: number | null;
  entry_step_key: string | null;
  error_message: string | null;
  operator_id: number | null;
  operator_name: string | null;
  started_at: number | null;
  finished_at: number | null;
  create_time?: number | string;
  update_time?: number | string;
}

export interface PipelineStepRun {
  id: number;
  pipeline_run_id: number;
  step_key: string;
  step_kind: PipelineStepKind;
  status: PipelineStepRunStatus;
  input_artifact_id: number | null;
  output_artifact_id: number | null;
  input_payload: Record<string, unknown> | null;
  output_payload: Record<string, unknown> | null;
  error_message: string | null;
  started_at: number | null;
  finished_at: number | null;
  logs: string | null;
  retry_count: number;
  timeout_sec: number | null;
  create_time?: number | string;
  update_time?: number | string;
}

export interface CreatePipelineProjectRequest {
  name: string;
  description?: string;
  template_id: number;
  params?: PipelineProjectParams;
}

export interface UpdatePipelineProjectRequest {
  name?: string;
  description?: string;
  template_id?: number;
  params?: PipelineProjectParams;
}

export interface ClonePipelineProjectRequest {
  name: string;
}

export interface CreatePipelineRunRequest {
  template_id?: number;
  project_id?: number;
  params?: PipelineProjectParams;
}

export interface BatchPipelineRunRequest {
  project_ids: number[];
  override_params?: PipelineProjectParams;
  entry_step_key?: string;
}
