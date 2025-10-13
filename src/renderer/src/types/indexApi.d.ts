export namespace Param {
  interface getProjectListRequest {
    name?: string;
    id?: string | number;
    tags?: string[];
    page?: number;
    size?: number;
    order?: Record<string, 'ASC' | 'DESC'>;
  }

  interface Script {
    _uuid: string;
    task_id: string;
    script_id: number;
    params: Record<string, string>;
    hosts: number[];
    cloud_hosts: number[];
    index: number;
    remark: string;
    name: string;
  }
  interface ScriptGroup {
    task_id: string;
    name: string;
    _uuid: string;
    index: number;
    scripts: Script[];
    hosts: number[];
    cloud_hosts: number[];
  }
  interface ResourceMapping {
    id: string;
    mapping_path: string;
    mapping_target: string;
    auto_sync: boolean;
  }
  interface ConfigItem {
    script_id: number;
    uuid: string;
    params: Record<string, string>;
  }
  interface createProjectRequest {
    name: string;
    config?: ConfigItem[];
    hosts?: number[];
    cloud_hosts?: number[];
    form_str?: string;
    script_groups?: ScriptGroup[];
    description?: string;
    tags?: string[];
    resource_mapping?: ResourceMapping[];
  }
  interface updateProjectRequest extends Omit<createProjectRequest, 'name'> {
    id: string;
    name?: string;
  }
  interface getServerListRequest {
    tags?: string[];
    all?: boolean;
    name?: string;
    order?: Order;
    page?: number;
    size?: number;
    order?: Record<string, 'ASC' | 'DESC'>;
  }
  interface createServerRequest {
    name?: string;
    ip?: string;
    type?: number;
    authType?: number;
    remark?: string;
    description?: string;
    username?: string;
    tags?: string[];
    secret_filename?: string;
    passwd?: string;
    sshport?: number;
    secret?: string;
  }
  interface updateServerRequest extends createServerRequest {
    id: string;
  }
}
