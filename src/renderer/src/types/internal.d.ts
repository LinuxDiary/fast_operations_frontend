export namespace Param {
  interface SubnetListRequest {
    aws_account_id?: string;
    page?: number;
    page_size?: number;
    active?: boolean | string;
    region?: string;
    name?: string;
    tags?: string[];
    vpc_id?: string;
    keyword?: string;
  }
  interface createVpcRequest {
    cidr_block: string;
  }
  interface createSubnetRequest {
    name: string;
    vpcid: string;
    cidr_block: string;
    availability_zone?: string;
    tags?: string[] | { Key: string; Value: string }[];
  }
  interface getResourceListRequest {
    rs_name?: string;
    rs_type?: string;
    rs_path?: string;
    page?: number;
    pageSize?: number;
  }
  interface createResourceRequest {
    rs_name: string;
    rs_path: string;
    rs_description?: string;
  }
  interface updateResourceSpaceRequest {
    rs_name?: string;
    rs_description?: string;
  }
  interface deleteResourceSpaceRequest {
    ids: string[];
  }
  interface userCreate {
    username: string;
    password: string | undefined;
  }
  interface getUserListRequest {
    page?: number;
    pageSize?: number;
    username?: string;
    status?: number;
    order?: Record<string, 'ASC' | 'DESC'>;
  }
  interface updateUserInfoRequest {
    id: number;
    password?: string;
    fa2?: boolean;
    pages?: string[]; //用户页面权限
  }
  interface changeUserPasswordRequest {
    id: number | string;
    password: string | undefined;
  }
  interface deleteUserRequest {
    id: number;
  }
  interface setUserRoleRequest {
    user_id: number;
    role_id?: number;
  }
  interface setAdminRoleRequest {
    admin_id: number;
    role_id?: number;
  }
  interface adminCreate extends userCreate {
    is_super: boolean;
  }
  interface getAListOfAdminsRequest {
    page?: number;
    pageSize?: number;
    username?: string;
    status?: number | null | undefined;
    is_super?: boolean | null | undefined;
    order?: Record<string, 'ASC' | 'DESC'>;
  }
  interface updateAdministratorRequest {
    id: number;
    username?: string;
    status?: number;
    is_super?: boolean;
    fa2?: boolean;
  }
  interface getWorkOrderListRequest {
    page?: number;
    size?: number;
    ao_title?: string;
    ao_category?: string;
    ao_tags?: string[];
    ao_status?: string;
    order?: Record<string, 'ASC' | 'DESC'>;
  }
  interface BaseWorkOrderRequest {
    ao_title?: string;
    ao_description?: string;
    ao_priority?: string;
    ao_category?: string;
    ao_attachments?: string[];
    ao_extra_info?: Record<string, unknown>;
    ao_tags?: string[];
  }

  interface createWorderOrderRequest extends BaseWorkOrderRequest {
    ao_title: string;
    ao_description: string;
    ao_priority: string;
    ao_collaborators?: number[];
  }

  interface updateWorkOrderRequest extends BaseWorkOrderRequest {
    ao_status?: string;
    ao_assignee?: string;
    ao_collaborators?: string[];
  }
  interface syncResourceSpaceRequest {
    resourceSpacePath: string;
    hostIds?: number[] | string[];
    cloudHostIds?: number[] | string[];
    remotePath: string;
    bindChange?: boolean;
  }
  interface distributeResourceSpaceRequest {
    resourceId: string;
    awsAccountId: string;
    region: string;
    password?: string;
    cloudflareAccountId?: string;
    expiration?: number;
    burnOnRead?: boolean;
  }
  interface SyncResourceSpaceProgress {
    progress: number;
    message?: string;
  }

  type SyncResourceSpaceSseEvent =
    | { type: 'progress'; data: SyncResourceSpaceProgress }
    | { type: 'complete'; data: boolean }
    | { type: 'error'; data: { message?: string } };
  interface uploadLinkRequest {
    urls: string[];
    path: string;
    description: string;
  }
}

export namespace Response {
  interface vpsRes {
    id: string;
    cidr_block: string;
    name?: string;
    vpc_name?: string;
    IsDefault?: boolean;
    State?: string;
    Tags?: { Key: string; Value: string }[];
  }
  interface Subnet {
    State: string;
    VpcId: string;
    OwnerId: string;
    SubnetId: string;
    CidrBlock: string;
    SubnetArn: string;
    Ipv6Native: boolean;
    EnableDns64: boolean;
    DefaultForAz: boolean;
    AvailabilityZone: string;
    AvailabilityZoneId: string;
    MapPublicIpOnLaunch: boolean;
    AvailableIpAddressCount: number;
    BlockPublicAccessStates: {
      InternetGatewayBlockMode: string;
    };
    MapCustomerOwnedIpOnLaunch: boolean;
    AssignIpv6AddressOnCreation: boolean;
    Ipv6CidrBlockAssociationSet: unknown[]; // 如果后面有明确结构可以再细化
    PrivateDnsNameOptionsOnLaunch: {
      HostnameType: string;
      EnableResourceNameDnsARecord: boolean;
      EnableResourceNameDnsAAAARecord: boolean;
    };
  }
  interface AwsSubnetRecord {
    create_time: string;
    update_time: string;
    id: number;
    name: string;
    aws_account_id: number;
    subnet_id: string;
    vpc_id: string;
    subnet: Subnet;
    tags: string[];
    active: boolean;
    region: string;
    account_name: string;
    instance_count: number;
  }
  interface SubnetListResponse {
    list: AwsSubnetRecord[];
    total: number;
    page: number;
    page_size: number;
  }
}
