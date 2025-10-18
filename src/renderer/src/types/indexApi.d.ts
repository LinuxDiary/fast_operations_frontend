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
    _uuid?: string;
    task_id?: string;
    script_id?: number;
    params?: Record<string, string>;
    hosts?: number[];
    cloud_hosts?: number[];
    index?: number;
    remark?: string;
    name?: string;
  }
  interface ScriptGroup {
    task_id?: string;
    name?: string;
    _uuid?: string;
    index?: number;
    scripts?: Script[];
    hosts?: number[];
    cloud_hosts?: number[];
  }
  interface ResourceMapping {
    id?: string;
    mapping_path?: string;
    mapping_target?: string;
    auto_sync?: boolean;
  }
  interface ConfigItem {
    script_id?: number;
    uuid?: string;
    params?: Record<string, string>;
  }
  interface projectGetListResponse {
    name?: string;
    id?: number;
    tags?: string[];
    page?: number;
    size?: number;
    order?: Record<string, 'ASC' | 'DESC'>;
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
  interface CloudParam {
    key?: string;
    desc?: string;
    type?: string;
    default?: string;
    required?: boolean;
  }

  interface updateScriptRequest {
    id: string | number;
    script_type?: string;
    name?: string;
    description?: string;
    cmd?: string;
    form_str?: string;
    cloud_name?: string;
    cloud_params?: CloudParam[];
    tags?: string[];
  }
  interface scriptGetListReq {
    name?: string;
    script_type?: string;
    tags?: string[];
    page?: number;
    size?: number;
    order?: Record<string, 'ASC' | 'DESC'>;
  }

  interface scriptCreateReq {
    id?: number;
    name?: string;
    script_type?: string;
    description?: string;
    cmd?: string;
    form_str?: string;
    cloud_name?: string;
    cloud_params?: CloudParam[];
    tags?: string[];
    version?: number;
    env?: string;
    work_dir?: string;
    local?: boolean;
    config_file_name?: string;
  }
  interface LoginRequest {
    username: string;
    password: string;
    code?: string;
  }
  interface getCommandLogsRequest {
    page?: number;
    size?: number;
    button_id?: string | number;
    project_id?: string | number;
    script_id?: string | number;
  }
  interface getInstanceTypeRequest {
    name?: string;
    page?: number;
    pageSize?: number;
    cpuCountMin?: number;
    cpuCountMax?: number;
    cpuCoresMin?: number;
    cpuCoresMax?: number;
    sizeInMiBMax?: number;
    sizeInMiBMin?: number;
    supportedArchitectures?: string;
    currentGeneration?: boolean;
    freeTierEligible?: boolean;
    instanceStorageSupported?: boolean;
    supportedVirtualizationTypes?: string;
    hypervisor?: string;
    dedicatedHostsSupported?: boolean;
    sort?: Record<string, 'ASC' | 'DESC'>;
  }
  interface searchAmiListRequest {
    name?: string;
    pageSize?: number;
    sort?: Record<string, 'ASC' | 'DESC'>;
    find?: Record<string, 'ASC' | 'DESC'>;
  }
  interface getKeyPairsRequest extends Omit<searchAmiListRequest, 'find'> {
    account_id?: string | number;
  }

  interface SsdOptions {
    size?: number;
    type?: Record<string, any>; // 根据实际情况调整类型
    iops?: number;
    throughput?: number;
    deleteOnTermination?: boolean;
    deviceName?: string;
  }
  interface createKeyPairsRequest {
    account_id?: number;
    name?: string;
    image_id?: string;
    image_des?: string;
    instance_type?: string;
    min_count?: number;
    max_count?: number;
    key_id?: number;
    security_group_ids?: number[];
    subnet_id?: number;
    tags?: string[];
    ssdOptions?: SsdOptions[];
    boot_task_id?: number;
  }

  interface updateCloudHostRequest {
    id: string | number;
    ssh_user?: string;
    tags?: string[];
    name?: string;
  }
  interface getCloudHostRequest {
    page?: number;
    size?: number;
    account_id?: number;
    email?: string;
    name?: string;
    aws_name?: string;
    tags?: string[];
    ip?: string;
    sort?: Record<string, 'ASC' | 'DESC'>;
    active?: boolean;
    state?: string;
  }

  interface startServerRequest {
    instanceIds: string[];
  }

  interface Rule {
    fromPort?: number;
    toPort?: number;
    protocol?: string;
    oldCidr?: string;
    newCidr?: string;
    description?: string;
  }

  interface updateSecurityGroup {
    aws_account_id?: number;
    rules?: Rule[];
  }

  interface taskGetListReq {
    page?: number;
    pageSize?: number;
    task_name?: string;
    description?: string;
    category?: string;
    tags?: string[];
    script_id?: number;
    order?: Record<string, 'ASC' | 'DESC'>;
  }

  interface ScriptItem {
    script_id?: number;
    order?: number;
  }

  interface taskCreateReq {
    task_name?: string;
    description?: string;
    category?: string;
    tags?: string[];
    scripts?: ScriptItem[];
    extra?: Record<string, any>;
  }
  interface taskUpdateReq extends taskCreateReq {
    task_id: string | number;
  }

  interface accountGetListReq {
    name?: string;
    type?: string;
    email?: string;
    region?: string;
    access_key_id?: string;
    tags?: string[];
    page?: number;
    page_size?: number;
    order?: Record<string, 'ASC' | 'DESC'>;
  }

  interface accountCreateReq {
    name?: string;
    type?: string;
    email?: string;
    region?: string;
    access_key_id?: string;
    secret_access_key?: string;
    token?: string;
    cfid?: string;
    tags?: string[];
    extra_info?: string;
  }
  interface accountUpdateReq extends accountCreateReq {
    id: string | number;
  }

  interface templateGetListRequest {
    tags?: string[];
    page?: number;
    size?: number;
  }

  interface createDnsRecordReq {
    account_id: number;
    zone_id: string;
    record: { type: string; name: string; content: string; proxied: boolean };
  }
  interface updateDnsRecordReq {
    account_id: number;
    zone_id: string;
    record_id: string;
    record: { type: string; name: string; content: string; proxied: boolean };
  }
  interface deleteDnsRecordReq {
    account_id: number;
    zone_id: string;
    record_id: string;
  }

  interface cloudflareGetListReq {
    page?: number;
    size?: number;
    name?: string;
    remark?: string;
  }

  interface cronJobGetListReq {
    task_name?: string;
    status?: string;
    enabled?: boolean;
    type?: string;
    scheduleType?: string;
    tags?: string[];
    page?: number;
    pageSize?: number;
    order?: Record<string, 'ASC' | 'DESC'>;
  }

  interface ScriptJob {
    id?: number;
    order?: number;
  }
  interface cronJobCreateReq {
    task_name?: string;
    description?: string;
    type?: string;
    schedule_type?: string;
    schedule_config?: string;
    enabled?: boolean;
    tags?: string[];
    retry_count?: number;
    timeout?: number;
    host_ids?: number[];
    notify_on_failure?: boolean;
    scripts?: ScriptJob[];
  }

  interface securityGetListReq {
    aws_account_id?: number;
    name?: string;
    type?: number;
    project_id?: number[];
    tags?: string[];
    page?: number;
    pageSize?: number;
    active?: boolean;
    vpc_id?: string;
    keyword?: string;
    description?: string;
    order?: Record<string, 'ASC' | 'DESC'>;
    region?: string;
  }

  interface RuleSecurity {
    fromPort?: number;
    toPort?: number;
    protocol?: string;
    newCidr?: string;
    description?: string;
    userIdGroupPairs?: boolean;
  }

  interface securityCreateReq {
    name?: string;
    description?: string;
    vpcId?: string;
    rules?: RuleSecurity[];
    tags?: string[];
    type?: number;
    project_id?: number[];
  }

  interface securityUpdateReq extends securityCreateReq {
    id: string | number;
  }
  interface securityupdateRuleReq {
    aws_account_id?: number;
    group_id?: string | number;
    rules?: RuleSecurity[];
  }

  interface integrationGetListReq {
    page?: number;
    pageSize?: number;
    keyword?: string;
  }
  interface integrationCreateReq {
    isc_id?: string;
    isc_name?: string;
    isc_type?: string;
    isc_config?: Record<string, unknown>;
    isc_enabled?: boolean;
    isc_description?: string;
    isc_config_form?: string;
  }
  interface integrationUpdateReq extends integrationCreateReq {
    id: string | number;
  }

  interface startUpGetListReq {
    name?: string;
    tags?: string[];
    page?: number;
    pageSize?: number;
    order?: Record<string, 'ASC' | 'DESC'>;
  }
  interface startUpCreateReq {
    name?: string;
    description?: string;
    tags?: string[];
    scripts?: {
      _uuid?: string;
      task_id?: string;
      script_id?: number;
      params?: Record<string, string>;
      hosts?: number[];
      cloud_hosts?: number[];
      index?: number;
      remark?: string;
      name?: string;
    }[];
    config?: {
      script_id?: number;
      uuid?: string;
      params?: Record<string, string>;
    }[];
  }

  interface startUpUpdateReq extends startUpCreateReq {
    id: string | number;
  }

  interface ec2instanceCreateReq {
    account_id?: number;
    name?: string;
    image_id?: string;
    image_des?: string;
    instance_type?: string;
    min_count?: number;
    max_count?: number;
    key_id?: number;
    security_group_ids?: number[];
    subnet_id?: number;
    tags?: string[];
    ssdOptions?: {
      size?: number;
      type?: Record<string, unknown>;
      iops?: number;
      throughput?: number;
      deleteOnTermination?: boolean;
      deviceName?: string;
    }[];
    boot_task_id?: number;
  }
  interface ec2instanceGetListReq {
    page?: number;
    size?: number;
    account_id?: number;
    email?: string;
    name?: string;
    aws_name?: string;
    tags?: string[];
    ip?: string;
    sort?: {
      key?: string;
      sort?: 'ASC' | 'DESC';
    }[];
    active?: boolean;
    state?: string;
  }
  interface ec2instanceGetDiskDetailReq {
    account_id: string | number;
    volumeIds: string[];
  }

  interface ec2instanceListFilesReq {
    instanceId?: string;
    path?: string;
    recursive?: boolean;
  }

  interface ec2instanceGetFileListReq {
    path?: string;
    host_id?: string | number;
    instanceId?: string | number;
    recursive?: boolean;
  }

  interface ec2instanceSyncFilesReq {
    instanceId?: string;
    hostIds?: number[];
    sourcePath?: string;
    targetPath?: string;
    filterRegex?: string;
    overwrite?: boolean;
    recursive?: boolean;
  }

  interface ec2instanceAdjustVolumeSizeReq {
    volumeId?: string;
    newSize?: number;
    aws_account_id?: number;
  }
  interface ec2instanceCreateByTemplateReq {
    template_id?: number;
    aws_account_id?: number;
    count?: number;
    boot_task_id?: number;
    subnet_id?: number;
    key_id?: number;
    name?: string;
    tags?: string[];
    ssd_size?: number;
  }
  interface hostTemplateGetListReq {
    name?: string;
    instance_type?: string;
    page?: number;
    page_size?: number;
    order?: Record<string, 'ASC' | 'DESC'>;
  }
  interface hostTemplateCreateReq {
    name?: string;
    image_id?: string;
    image_des?: string;
    instance_type?: Record<string, unknown>;
    ssd_size?: number;
    tags?: string[];
    min_count?: number;
  }
  interface hostTemplateUpdateReq extends hostTemplateCreateReq {
    id: string | number;
  }

  interface versionGetListReq {
    id?: number;
    page?: number;
    pageSize?: number;
    available?: boolean;
    version?: string;
    order?: Record<string, 'ASC' | 'DESC'>;
  }
  interface versionCreateReq {
    version?: string;
    available?: boolean;
    rs_id?: string;
    desc?: string;
    file_path?: string;
    ports?: any[];
    secret_filename?: string;
    passwd?: string;
  }
  interface versionUpdateReq extends versionCreateReq {
    id: string | number;
  }
  interface builderGetListReq {
    page?: number;
    pageSize?: number;
    name?: string;
  }
  interface builderCreateReq {
    name?: string;
    url?: string;
    self_url?: string;
    description?: string;
    api_key?: string;
  }
  interface builderUpdateReq {
    builder_id?: number;
    active?: boolean;
    api_key?: string;
    name?: string;
    description?: string;
  }
  interface builderAddTaskReq {
    builder_id?: number;
    task_type?: string;
    task_params?: Record<string, unknown>;
  }
  interface builderReportReq {
    hostname?: string;
    os?: string;
    ip?: string;
    remark?: string;
    cpu?: number;
    cpuCores?: number;
    memory?: number;
    disk?: number;
    clientId?: string;
  }
  interface builderLogReq {
    task_id?: string;
    log?: string;
    cmd?: string;
    start_time?: number;
    std?: string;
    client_id?: string;
    complete?: boolean;
  }
  interface builderTaskListReq {
    page?: number;
    pageSize?: number;
    builder_id?: number;
    status?: number;
  }
}
