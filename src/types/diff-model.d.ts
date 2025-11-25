declare type ScriptType = 'shell' | 'python' | 'cmd' | 'powershell' | string;

declare interface ScriptEntity {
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

declare interface ScriptData {
  _uuid?: string;
  hosts: ReadonlyArray<number>;
  index: number;
  params: Record<string, unknown>;
  script_id: number;
  cloud_hosts: ReadonlyArray<number>;
  script_entity: ScriptEntity;
  hosts_name?: ReadonlyArray<string>;
  cloud_hosts_name?: ReadonlyArray<string>;
}

declare interface ScriptGroupData {
  name: string;
  _uuid?: string;
  hosts: ReadonlyArray<number>;
  index: number;
  scripts: ReadonlyArray<ScriptData>;
  cloud_hosts: ReadonlyArray<number>;
  hosts_name?: ReadonlyArray<string>;
  cloud_hosts_name?: ReadonlyArray<string>;
}

declare interface ProjectDiffDataConfigItem {
  params: Record<string, unknown>;
}

declare interface ResourceMappingItem {
  id: string | number;
  mapping_path: string;
  mapping_target: string;
  auto_sync: boolean;
}

declare interface ProjectDiffData {
  id: number;
  name: string;
  config?: ReadonlyArray<ProjectDiffDataConfigItem>;
  hosts?: ReadonlyArray<number>;
  cloud_hosts?: ReadonlyArray<number>;
  script_groups: ReadonlyArray<ScriptGroupData>;
  form_str?: string;
  description?: string;
  tags?: ReadonlyArray<string>;
  files?: ReadonlyArray<unknown>;
  resource_mapping?: ReadonlyArray<ResourceMappingItem>;
}

declare type DiffNodeType = 'project' | 'group' | 'script' | 'field';

declare interface ProjectNodeData {
  id: number;
  name: string;
}

declare interface GroupNodeData {
  uuid?: string;
  name: string;
}

declare interface ScriptNodeData {
  uuid?: string;
  script_id?: number;
  name: string;
}

declare interface FieldNodeData {
  label: string;
  value: string | number | boolean;
}

declare type NodePayload = ProjectNodeData | GroupNodeData | ScriptNodeData | FieldNodeData;

declare interface DiffNode {
  id: string;
  type: DiffNodeType;
  left?: NodePayload;
  right?: NodePayload;
  children: ReadonlyArray<DiffNode>;
  selection: 'left' | 'right' | 'none';
}

declare interface DiffBuildOptions {
  prefer?: 'left' | 'right';
}