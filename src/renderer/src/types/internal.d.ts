export namespace Param {
  interface SubnetListRequest {
    aws_account_id?: string;
    page?: number;
    page_size?: number;
    active?: boolean;
    region?: string;
    name?: string;
    tags?: string[];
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
    role_ids: number[];
  }
  interface setAdminRoleRequest {
    admin_id: number;
    role_ids: number[];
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

  interface SyncResourceSpaceProgress {
    progress: number;
    message?: string;
  }

  type SyncResourceSpaceSseEvent =
    | { type: 'progress'; data: SyncResourceSpaceProgress }
    | { type: 'complete'; data: boolean }
    | { type: 'error'; data: { message?: string } };
}
