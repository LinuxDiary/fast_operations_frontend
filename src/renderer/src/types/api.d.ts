// API 相关类型声明文件

declare namespace API {
  // 基础 API 响应结构
  interface Response<T = any> {
    code?: number;
    message?: string;
    data?: T;
    success?: boolean;
  }

  // 分页响应结构
  interface PaginatedResponse<T = any> {
    list?: T[];
    data?: T[];
    tasks?: T[];
    total: number;
    page?: number;
    pageSize?: number;
    current?: number;
    size?: number;
  }

  // 列表查询参数
  interface ListQueryParams {
    page?: number;
    pageSize?: number;
    keyword?: string;
    status?: string | number;
    sort?: string[];
    [key: string]: any;
  }

  // 服务器相关类型
  interface ServerInfo {
    id: string;
    name: string;
    ip?: string;
    host?: string;
    port?: number;
    sshport?: number;
    username?: string;
    password?: string;
    keyFile?: string;
    authType?: 'password' | 'key';
    status?: string;
    tags?: string[];
    instance_id?: string;
    instance?: {
      PublicIpAddress?: string;
      PrivateIpAddress?: string;
      BlockDeviceMappings?: BlockDeviceMapping[];
    };
    [key: string]: any;
  }

  interface CloudHostInfo extends ServerInfo {
    instanceType?: string;
    imageId?: string;
    securityGroups?: SecurityGroup[];
    subnetId?: string;
    vpcId?: string;
    keyPairName?: string;
  }

  interface CloudBuilderMeta {
    hostname?: string;
    ip?: string;
    os?: string;
    cpu?: number;
    cpuCores?: number;
    memory?: number;
    disk?: number;
    clientId?: string;
  }

  interface CloudBuilderInfo {
    id: string | number;
    name?: string;
    description?: string;
    url?: string;
    api_key?: string;
    online?: boolean;
    meta?: CloudBuilderMeta;
  }

  interface SecurityGroup {
    id: string;
    name: string;
    description?: string;
    vpcId?: string;
    IpPermissions?: IpPermission[];
    [key: string]: any;
  }

  interface IpPermission {
    IpProtocol: string;
    FromPort?: number;
    ToPort?: number;
    IpRanges?: { CidrIp: string; Description?: string }[];
    UserIdGroupPairs?: { GroupId: string; Description?: string }[];
    [key: string]: any;
  }

  interface BlockDeviceMapping {
    DeviceName: string;
    Ebs?: {
      VolumeId?: string;
      VolumeSize?: number;
      VolumeType?: string;
      DeleteOnTermination?: boolean;
    };
    [key: string]: any;
  }

  interface ProjectInfo {
    id: string;
    name: string;
    description?: string;
    user_id?: string;
    model_id?: string;
    hosts?: string[];
    cloudHosts?: string[];
    action_groups?: ActionGroup[];
    followup_id?: string;
    variable_id?: string;
    client_server_group_id?: string;
    call_template_id?: string;
    [key: string]: any;
  }

  interface ActionGroup {
    id?: string;
    name: string;
    description?: string;
    host_ids?: string[];
    action_ids?: string[];
    [key: string]: any;
  }

  interface ScriptInfo {
    id: string;
    name: string;
    content?: string;
    description?: string;
    parameters?: ScriptParameter[];
    cloud_params?: CloudParameter[];
    type?: string;
    script_type?: string;
    form_str?: string;
    tags?: string[];
    index_id?: string;
    [key: string]: any;
  }

  interface ScriptParameter {
    name: string;
    type: string;
    description?: string;
    required?: boolean;
    default?: any;
    [key: string]: any;
  }

  interface CloudParameter {
    key: string;
    value: any;
    type?: string;
    description?: string;
    [key: string]: any;
  }

  interface TemplateInfo {
    id: string;
    name: string;
    description?: string;
    script_groups?: ScriptGroup[];
    files?: FileInfo[];
    hosts?: string[];
    cloudHosts?: string[];
    [key: string]: any;
  }

  interface ScriptGroup {
    id?: string;
    name: string;
    description?: string;
    scripts: ScriptInfo[];
    hosts?: string[];
    cloudHosts?: string[];
    [key: string]: any;
  }

  interface FileInfo {
    id: string;
    name?: string;
    path: string;
    remote_path?: string;
    size?: number;
    type?: string;
    [key: string]: any;
  }

  interface TaskInfo {
    id: string;
    name: string;
    description?: string;
    status?: string;
    type?: string;
    scripts?: ScriptInfo[];
    hosts?: string[];
    cloudHosts?: string[];
    task_name?: string;
    [key: string]: any;
  }

  interface CronJobInfo {
    id: string;
    name: string;
    description?: string;
    cron_expression?: string;
    status?: 'active' | 'inactive';
    next_run_time?: string;
    last_run_time?: string;
    [key: string]: any;
  }

  interface UserInfo {
    id: string;
    username: string;
    email?: string;
    role?: string;
    status?: string;
    fa2?: boolean;
    [key: string]: any;
  }

  interface AwsAccountInfo {
    id: string;
    name: string;
    access_key?: string;
    secret_key?: string;
    region?: string;
    [key: string]: any;
  }

  interface VpcInfo {
    id: string;
    name?: string;
    cidr?: string;
    region?: string;
    [key: string]: any;
  }

  interface SubnetInfo {
    id: string;
    name?: string;
    cidr?: string;
    vpcId?: string;
    availabilityZone?: string;
    [key: string]: any;
  }

  interface KeyPairInfo {
    id: string;
    name: string;
    fingerprint?: string;
    [key: string]: any;
  }

  interface InstanceTypeInfo {
    name: string;
    vcpu?: number;
    memory?: number;
    storage?: string;
    network?: string;
    description?: string;
    [key: string]: any;
  }

  interface ImageInfo {
    id: string;
    name: string;
    description?: string;
    architecture?: string;
    platform?: string;
    [key: string]: any;
  }

  interface WorkOrderInfo {
    id: string;
    title: string;
    description?: string;
    status?: string;
    priority?: string;
    assignee?: string;
    creator?: string;
    created_at?: string;
    updated_at?: string;
    [key: string]: any;
  }

  interface CommentInfo {
    id: string;
    content: string;
    author?: string;
    created_at?: string;
    replies?: CommentInfo[];
    files?: FileInfo[];
    [key: string]: any;
  }

  interface ResourceInfo {
    id: string;
    name: string;
    path: string;
    type?: string;
    size?: number;
    created_at?: string;
    [key: string]: any;
  }

  interface IntegrationInfo {
    id: string;
    name: string;
    type: string;
    enabled: boolean;
    config?: Record<string, any>;
    [key: string]: any;
  }

  interface PushInfo {
    id: string;
    name: string;
    type: string;
    config?: Record<string, any>;
    [key: string]: any;
  }

  interface VersionInfo {
    id: string;
    version: string;
    description?: string;
    status?: string;
    created_at?: string;
    [key: string]: any;
  }

  interface ServerHealthInfo {
    init: boolean;
    version: string;
    name: string;
    description: string;
    memory: {
      total: number;
      used: number;
      free: number;
    };
    cpu: string;
    os: {
      type: string;
      release: string;
      arch: string;
    };
    openObserveInit?: boolean;
    rainbondInit?: boolean;
    rustFsInit?: boolean;
  }

  interface RouteAuthArtifacts {
    openObserveAuthToken: string;
    rainbondToken: string;
    userInfo: string;
  }
}
