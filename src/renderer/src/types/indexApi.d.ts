import type { ProjectWorkflowDefinition, WorkflowRuntimeSnapshot } from './project-workflow';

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
    cloudHosts?: number[];
    cloud_hosts?: number[];
  }
  interface ResourceMapping {
    id?: string;
    mapping_path?: string;
    mapping_target?: string;
    auto_sync?: boolean;
  }
  interface ParamItem {
    param_key: string;
    param_value?: unknown;
    param_group?: string;
    description?: string;
    param_type?: string;
    security_level?: string;
    sort?: number;
  }
  type ProjectParams = ReadonlyArray<ParamItem>;

  type ScriptParamType = 'constant' | 'variable' | 'function';
  interface ScriptParam {
    type: ScriptParamType;
    content: unknown;
    group?: string;
    description?: string;
    groupOrder?: number;
  }
  interface ProjectConfig {
    script_id?: number;
    uuid?: string;
    params?: Record<string, ScriptParam>;
  }

  interface GitRepoConfig {
    repository: string;
    branch?: string;
    authorization: string;
    scan_regex?: string;
  }
  interface createProjectRequest {
    name: string;
    config?: ProjectConfig[];
    params?: ProjectParams;
    hosts?: number[];
    cloud_hosts?: number[];
    form_str?: string;
    script_groups?: ScriptGroup[];
    workflow_definition?: ProjectWorkflowDefinition;
    description?: string;
    tags?: string[];
    resource_mapping?: ResourceMapping[];
    git_repo?: GitRepoConfig;
  }
  interface updateProjectRequest extends Omit<createProjectRequest, 'name'> {
    id: string;
    name?: string;
  }
  interface runProjectRequest {
    id: string | number;
    script_uuid?: string;
    group_uuid?: string;
    node_id?: string;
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
    prots?: string[];
    ext?: string;
    extra?: string;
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
    env?: string;
    work_dir?: string;
    local?: boolean;
    config_file_name?: string;
  }
  // 密钥列表
  interface GetkeyPageParams {
    page?: number;
    pageSize?: number;
    aws_account_id?: number;
    account_id?: number | string;
    region?: string;
  }
  interface scriptGetListReq {
    name?: string;
    remark?: string;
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
    page?: number;
    pageSize?: number;
    region?: string;
    sort?: Record<string, 'ASC' | 'DESC'>;
    find?: Record<string, 'ASC' | 'DESC'>;
  }
  interface getKeyPairsRequest extends Omit<searchAmiListRequest, 'find'> {
    account_id?: string | number;
    has_secret?: boolean;
  }

  // interface SsdOptions {
  //   size?: number;
  //   type?: Record<string, any>; // 根据实际情况调整类型
  //   iops?: number;
  //   throughput?: number;
  //   deleteOnTermination?: boolean;
  //   deviceName?: string;
  // }
  // interface createKeyPairsRequest {
  //   account_id?: number;
  //   name?: string;
  //   image_id?: string;
  //   image_des?: string;
  //   instance_type?: string;
  //   min_count?: number;
  //   max_count?: number;
  //   key_id?: number;
  //   security_group_ids?: number[];
  //   subnet_id?: number;
  //   tags?: string[];
  //   ssdOptions?: SsdOptions[];
  //   boot_task_id?: number;
  // }

  // 执行任务
  interface BuildTaskParams {
    taskId?: string;
    script?: string;
    workDir?: string;
    env?: Record<string, unknown> | Record<string, unknown>[];
    lang?: string;
    langVersion?: string;
    targetFullPath?: string;
    runId?: string;
  }
  interface UploadArtifactParams {
    filePath?: string;
    taskId?: string;
  }
  interface TaskStatusParams {
    taskId?: string;
  }
  interface execTaskReq {
    commandNo?: number;
    buildTaskParams?: BuildTaskParams;
    uploadArtifactParams?: UploadArtifactParams;
    taskStatusParams?: TaskStatusParams;
  }

  interface updateCloudHostRequest {
    id: string | number;
    ssh_user?: string;
    tags?: string[];
    name?: string;
    desc?: string; // 描述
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
    aws_account_id?: number;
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
    form_str?: string;
    params?: Record<string, string>;
  }

  interface taskCreateReq {
    task_name?: string;
    description?: string;
    category?: string;
    tags?: string[];
    scripts?: ScriptItem[];
    // extra?: Record<string, any>;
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
    min_count?: number;
  }
  interface accountUpdateReq extends accountCreateReq {
    id: string | number;
  }

  interface templateGetListRequest {
    tags?: string[];
    page?: number;
    size?: number;
    name?: string;
  }

  // 域名解析
  interface createDnsRecordReq {
    account_id: number;
    zone_id: string;
    record: { type: string; name: string; content: string; proxied: boolean; ttl?: number };
  }
  interface updateDnsRecordReq {
    account_id: number;
    zone_id: string;
    record_id: string;
    record: { type: string; name: string; content: string; proxied: boolean; ttl?: number };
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
    account_id?: string | number;
    remark?: string;
  }

  interface cloudflareSetSslModeReq {
    account_id: number;
    zone_id: string;
    mode: string; //flexible, full, strict, origin_pull off
  }
  interface cloudflareToggleHttpsReq {
    account_id: number;
    zone_id: string;
    value: string; // on off
  }
  interface cloudflareClearCacheReq {
    account_id: number;
    zone_id: string;
  }
  interface cloudflareCreateClientCertReq {
    account_id: number;
    zone_id: string;
    // subject: {
    //   CN: string; // 域名
    //   O: string; // 组织
    //   OU: string; // 组织单位
    //   C: string; // 国家
    //   ST: string; // 省份
    //   L: string; // 城市
    // };
    csr: string;
    validity_days?: number; // 有效期
  }
  // 删除域名
  interface cloudflareDeleteDomainReq {
    account_id: number;
    domain_id: string;
  }
  // 批量设置ssl模式 https模式 waf规则模板
  interface cloudflareSetRuleSetReq {
    zone_ids: string[];
    account_id: number;
    rule?: Ruleset;
    https_status?: string; // on off
    ssl_mode?: string; // flexible, full, strict, origin_pull off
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
    form_str?: string;
    params?: Record<string, string>;
  }
  interface cronJobCreateReq {
    id?: string;
    task_name?: string;
    description?: string;
    schedule_type?: string;
    schedule_config?: string;
    enabled?: boolean;
    tags?: string[];
    template_id?: string;
    host_ids?: number[];
    timeout?: number;
    retry_count?: number;
    notify_on_failure?: boolean;
    type?: string;
    name?: string;
    cron_expression?: string;
    script_id?: string;

    scripts?: ScriptJob[];
  }
  interface updateCronJobReq extends cronJobCreateReq {
    schedule_id: string | number;
  }

  interface securityGetListReq {
    aws_account_id?: number | string;
    name?: string;
    type?: number | string;
    project_id?: number[];
    tags?: string[];
    page?: number;
    pageSize?: number;
    active?: boolean | string;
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
    new?: boolean;
    oldCidr?: string;
  }

  interface securityCreateReq {
    name?: string;
    description?: string;
    vpcId?: string;
    rules?: RuleSecurity[];
    tags?: string[];
    type?: number | string;
    project_id?: number[];
    aws_account_id?: string | number;
  }

  interface securityUpdateReq extends securityCreateReq {
    id: string | number;
    create_time?: string;
    update_time?: string;
    builtin?: boolean;
    group_id?: string | number;
    group_name?: string;
    userIdGroupPairs?: bboolean;
    vpc_id?: string;
    region?: string;
    group?: SecurityGroup;
  }
  // group
  interface IpRange {
    CidrIp?: string;
    Description?: string;
  }

  interface IpPermission {
    IpProtocol?: string;
    FromPort?: number;
    ToPort?: number;
    UserIdGroupPairs?: unknown[];
    IpRanges?: IpRange[];
    Ipv6Ranges?: unknown[];
    PrefixListIds?: unknown[];
  }

  interface SecurityGroup {
    GroupId?: string;
    IpPermissionsEgress?: IpPermission[];
    VpcId?: string;
    SecurityGroupArn?: string;
    OwnerId?: string;
    GroupName?: string;
    Description?: string;
    IpPermissions?: IpPermission[];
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
    enabled?: boolean;
  }
  type integrationType = 'email' | 'sms' | 'feishu_webhook' | 'telegram';
  type notificationChannelType = 'email' | 'sms' | 'feishu_webhook' | 'telegram';
  type notificationEndpointOwnerType = 'user' | 'admin';
  type notificationPrincipalType = 'user' | 'admin';
  type notificationScopeType = 'project' | 'kubernetes_cluster' | 'cloud_instance' | 'host' | 'server';
  type notificationRoleKey = 'server' | 'k8s' | 'release' | 'alarm';
  interface integrationCreateReq {
    isc_id?: string;
    isc_name?: string;
    isc_type?: integrationType;
    isc_config?: Record<string, unknown>;
    isc_enabled?: boolean;
    isc_description?: string;
    isc_config_form?: string;
  }
  interface integrationUpdateReq extends integrationCreateReq {
    isc_id?: string | number;
  }
  interface integrationTestReq {
    message?: string;
  }
  interface integrationContactListReq {
    ownerType: notificationEndpointOwnerType;
    ownerId: number;
  }
  interface integrationContactEndpointReq extends Partial<integrationContactListReq> {
    channelType?: notificationChannelType;
    address?: string;
    isVerified?: boolean;
    isEnabled?: boolean;
    isPrimary?: boolean;
    remark?: string;
  }
  interface integrationResponsibilityListReq {
    scopeType?: notificationScopeType;
    scopeId?: string;
    roleKey?: notificationRoleKey;
    principalType?: notificationPrincipalType;
    principalId?: number;
  }
  interface integrationResponsibilityReq extends integrationResponsibilityListReq {}
  interface integrationPolicyListReq {
    eventKey?: string;
    roleKey?: notificationRoleKey;
    isEnabled?: boolean;
  }
  interface integrationPolicyReq extends integrationPolicyListReq {
    channelTypes?: notificationChannelType[];
    description?: string;
  }
  interface integrationDispatchTestReq {
    eventKey: string;
    roleKey?: notificationRoleKey;
    scopeType?: notificationScopeType;
    scopeId?: string;
    projectId: number;
    payload?: Record<string, unknown>;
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
      script_id?: number | string;
      params?: string | Record<string, unknown>;
      hosts?: number[];
      cloud_hosts?: number[];
      index?: number;
      remark?: string;
      name?: string;
    }[];
    config?: {
      script_id?: number | string;
      uuid?: string;
      params?: string | Record<string, unknown>;
    }[];
  }

  interface startUpUpdateReq extends startUpCreateReq {
    id?: string | number | undefined;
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
    desc?: string; // 描述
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
    region?: string;
  }

  interface ec2instanceListFilesReq {
    instanceId?: string | number;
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
    region?: string;
    instanceId: string;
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
    tags?: string[];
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
    boot_task_id?: number;
    security_group_ids?: number[];
    subnet_id?: number;
    key_id?: number;
    account_id?: number;
    region?: string;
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
    ports?: string[];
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
  interface Ruleset {
    action?: string;
    expression?: string;
    description?: string;
    enabled?: boolean;
    action_parameters?: CfRulesActionParameters;
  }
  // WAF规则集
  interface cfRulesSetRuleSetReq {
    zone_id?: string;
    account_id?: number;
    rule?: Ruleset;
    ruleId?: string;
    rulesetId?: string;
  }
  type cfRulesSetRuleSetsReq = Omit<cfRulesSetRuleSetReq, 'rule'> & {
    rules: Ruleset[];
  };
  // 获取规则集列表
  interface cfRulesGetListReq {
    zone_id?: string;
    account_id?: number;
  }
  // 删除WAF规则集
  interface cfRulesDeleteRuleSetReq {
    zone_id?: string;
    account_id?: number;
    rulesetId?: string;
    ruleId?: string;
  }

  interface permissionProjectReq {
    project_id: number;
    uid?: number[];
  }
  // 设置项目自定义参数
  interface projectParam {
    param_key: string;
    param_value?: unknown;
    param_group: string;
    description?: string;
    param_type?: string;
    security_level?: string;
    sort?: number;
    form_str?: string;
  }
  interface setProjectParamsReq {
    project_id: number;
    params: projectParam[];
  }

  interface ProjectPermission {
    uid: string;
    role_strategy: string;
    readable_groups: string[];
    editable_groups: string[];
    editable_param_keys: string[];
    can_create_param: boolean;
    can_delete_param: boolean;
    allowed_actions: string[];
  }
  interface grantProjectReq {
    project_id: number;
    permissions: Array<ProjectPermission>;
  }

  interface ScriptItem {
    name: string;
    script_type: string;
    description: string;
    cmd: string;
    form_str: string;
    cloud_name: string;
    cloud_params: Record<string, unknown>[];
    tags: string[];
  }
  interface scriptResult {
    new: ScriptItem;
    old: ScriptItem;
  }
  interface ScriptImportItem {
    name: string;
    script_type: string;
    description: string;
    cmd: string;
    form_str: string;
    cloud_name: string;
    cloud_params: Record<string, unknown>[];
    tags: string[];
    version?: number;
    id?: number;
    create_time?: string;
    update_time?: string;
  }
  interface ScriptImportResult {
    new: ScriptImportItem;
    old: ScriptImportItem;
  }

  interface workflowsSearchRunsReq {
    status?: string;
    projectId: number;
    projectName?: string;
    groupName?: string;
    limit?: number;
    offset?: number;
  }

  interface workflowsSearchRunsResp {
    runs: Array<{
      runId: string;
      runName: string;
      status: string;
      projectId: number;
      creatorId: number;
      creatorName: string;
      timeout: number;
      createdAt: string;
      updatedAt: string;
      steps: [
        {
          stepId: string;
          stepName: string;
          status: string;
          exitCode: number;
          error: string;
        },
      ];
      totalSteps: number;
      completedSteps: number;
      failedSteps: number;
    }>;
    total: number;
  }

  interface workflowRunStatusResp extends WorkflowRuntimeSnapshot {}

  interface LoginResponse {
    token: string;
    user_id: number;
    username: string;
    cookies: {
      auth_tokens: string;
      token: string;
    };
    localStorage: {
      userInfo: string;
    };
  }

  interface createDnsTemplateReq {
    name: string;
    description: string;
    rules: Ruleset[];
  }
  interface updateDnsTemplateReq extends createDnsTemplateReq {
    id: string;
  }
  interface getDnsTemplateListReq {
    page: number;
    size: number;
  }
  interface createClusterReq {
    clusterName: string;
    accountId: string;
    region: string;
    nodes: {
      serviceName: string;
      startupTemplateId: string;
      nodeType: string;
      count: number;
    }[];
  }
  interface addNodesReq {
    clusterId: string;
    nodes: {
      serviceName: string;
      startupTemplateId: string;
      nodeType: string;
      count: number;
    }[];
  }

  interface importClusterReq {
    cloudHostId: number;
    clusterName: string;
    remark?: string;
  }

  interface importClusterResp {
    cluster_id: string;
    cluster_name: string;
    api_server: string;
    cluster_version: string;
    master_nodes: string[];
    worker_nodes: string[];
  }
}

// Cloudflare WAF 动作参数类型（全部可选）
export interface CfRulesActionParameters {
  phases?: Array<'http_request_sbfm' | 'http_request_firewall_managed' | 'http_ratelimit'>;
  ruleset?: string;
}
export namespace Response {
  interface AwsAccountExtraInfo {
    region: string;
    access_key_id: string;
  }

  interface AwsAccount {
    id: number;
    name: string;
    type: string;
    email: string;
    tags: string[]; // 可按需要细化
    extra_info: AwsAccountExtraInfo;
  }
  interface awsAccountsRecord {
    list: AwsAccount[];
    total: number;
    page: number;
    page_size: number;
  }
}
