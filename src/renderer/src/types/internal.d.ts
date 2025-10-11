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
    tags?: string[];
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
    password: string;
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
}
