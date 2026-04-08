export type ScriptType = 'shell' | 'python' | 'cmd' | 'powershell' | string;

export interface ScriptEntity {
  id: number;
  name: string;
  script_type: ScriptType;
  description: string;
  form_str: string;
  tags: string[];
  version: number;
  cmd?: string;
  cloud_name?: string;
  cloud_params?: ReadonlyArray<unknown>;
}

export interface ScriptData {
  _uuid?: string;
  hosts: ReadonlyArray<number>;
  index: number;
  params: Record<string, unknown>;
  script_id: number;
  cloud_hosts: ReadonlyArray<number>;
  script_entity: ScriptEntity;
  hosts_name?: ReadonlyArray<string>;
  cloud_hosts_name?: ReadonlyArray<string>;
  name?: string;
  remark?: string;
}

export interface ScriptGroupData {
  name: string;
  _uuid?: string;
  hosts: ReadonlyArray<number>;
  index: number;
  scripts: ReadonlyArray<ScriptData>;
  cloud_hosts: ReadonlyArray<number>;
  hosts_name?: ReadonlyArray<string>;
  cloud_hosts_name?: ReadonlyArray<string>;
}

export interface ConfigParamItem {
  param_key: string;
  param_value?: unknown;
  param_group?: string;
  description?: string;
  param_type?: string;
  security_level?: string;
  sort?: number;
  form_str?: string;
}

export type ProjectParamsArray = ReadonlyArray<ConfigParamItem>;

export interface ResourceMappingItem {
  id: string | number;
  mapping_path: string;
  mapping_target: string;
  auto_sync: boolean;
}

export interface GitRepoConfig {
  branch?: string;
  repository?: string;
  authorization?: string;
}

export interface ProjectDiffData {
  id?: string;
  name: string;
  params?: ProjectParamsArray;
  hosts?: ReadonlyArray<number>;
  cloud_hosts?: ReadonlyArray<number>;
  users?: ReadonlyArray<number>;
  script_groups: ReadonlyArray<ScriptGroupData>;
  form_str?: string;
  description?: string;
  tags?: ReadonlyArray<string>;
  files?: ReadonlyArray<unknown>;
  resource_mapping?: ReadonlyArray<ResourceMappingItem>;
  git_repo?: GitRepoConfig;
}

export type DiffNodeType = 'project' | 'group' | 'script' | 'field';

export interface ProjectNodeData {
  id: number | string;
  name: string;
}

export interface GroupNodeData {
  uuid?: string;
  name: string;
}

export interface ScriptNodeData {
  uuid?: string;
  script_id?: number;
  name: string;
  json: string;
}

export interface FieldNodeData {
  label: string;
  value: string | number | boolean;
}
export interface ScriptNodeData {
  label: string;
  value: string | number | boolean;
}

export type NodePayload = ProjectNodeData | GroupNodeData | ScriptNodeData | FieldNodeData | ScriptGroupData;

export interface DiffNode {
  id: string;
  type: DiffNodeType;
  left?: NodePayload;
  right?: NodePayload;
  leftParams?: Record<string, unknown>;
  rightParams?: Record<string, unknown>;
  children: ReadonlyArray<DiffNode>;
  selection: 'left' | 'right' | 'none';
}

export interface DiffBuildOptions {
  prefer?: 'left' | 'right';
}

export interface SelectedDiffResult {
  name: string;
  description: string;
  tags: ReadonlyArray<string>;
  resourceMappings: ReadonlyArray<{ mapping_path: string; mapping_target: string }>;
  configKeys: ReadonlyArray<{ key: string; value: string }>;
  selectedGroups: ReadonlyArray<{ name: string; scripts: ReadonlyArray<string> }>;
}

export interface KeyDiffItem {
  label: string;
  oldValue: string | number | boolean;
  newValue: string | number | boolean;
  formStr?: string;
  description?: string;
  oldDescription?: string;
  newDescription?: string;
}

export interface EditChangeItem {
  name: string;
  keyList?: ReadonlyArray<KeyDiffItem>;
  oldList?: ReadonlyArray<string>;
  newList?: ReadonlyArray<string>;
}

export interface ProjectUpdateScriptItem {
  params: Record<string, unknown>;
  script_id: number;
  index: number;
  _uuid?: string;
  hosts: ReadonlyArray<number>;
  cloud_hosts: ReadonlyArray<number>;
  remark?: string;
  name?: string;
}

export interface ProjectUpdateScriptGroup {
  name?: string;
  index: number;
  _uuid?: string;
  hosts: ReadonlyArray<number>;
  cloud_hosts: ReadonlyArray<number>;
  scripts: ReadonlyArray<ProjectUpdateScriptItem>;
}

export interface ProjectUpdateParams {
  id?: number | string;
  name?: string;
  description?: string;
  tags?: ReadonlyArray<string>;
  hosts?: ReadonlyArray<number>;
  cloud_hosts?: ReadonlyArray<number>;
  params: ProjectParamsArray;
  script_groups: ReadonlyArray<ProjectUpdateScriptGroup>;
  resource_mapping?: ReadonlyArray<ResourceMappingItem>;
}

export interface ProjectValidationResult {
  check: boolean;
  unresolved: ReadonlyArray<string>;
  id?: string | number;
}

export interface UnresolvedItem {
  groupIndex: number;
  scriptIndex: number;
  fields: ReadonlyArray<string>;
}

export interface UnresolvedDisplayItem {
  groupIndex: number;
  groupName: string;
  scriptIndex: number;
  scriptTitle: string;
  fields: ReadonlyArray<string>;
}
