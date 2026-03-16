export namespace Param {
  // 获取权限列表参数
  export interface GetPermissionListParam {
    permission_key?: string; //权限键（模糊匹配）
    permission_name?: string; //权限名称（模糊匹配）
    permission_group?: string; //权限组
    page?: number;
    pageSize?: number;
  }
  // 创建权限参数
  export interface CreatePermissionParam {
    permission_key: string; //权限键（唯一）
    permission_name: string; //权限名称（唯一）
    permission_description?: string; //权限描述
    permission_group: string; //权限组
  }
  // 更新权限参数
  export interface UpdatePermissionParam extends CreatePermissionParam {
    permission_id: number; //权限ID
  }
  // 删除权限参数
  export interface DeletePermissionParam {
    ids: number[]; //权限ID列表
  }
  // 获取角色列表
  export interface GetRoleListParam {
    role_name?: string; // 角色名称
    page?: number;
    pageSize?: number;
  }
  // 创建角色
  export interface CreateRoleParam {
    role_name: string;
    role_description?: string;
    param_security_level?: 'CRITICAL' | 'SENSITIVE' | 'NORMAL'; //最大参数安全等级
    permission_ids?: number[]; //角色拥有的权限ID列表
    pages?: string[]; //角色可访问的菜单页面路径列表
  }
  export interface UpdateRoleParam extends CreateRoleParam {
    role_id: number;
  }
  export interface DeleteRoleParam {
    role_ids: number[];
  }
  export interface Role {
    role_name: string;
    role_description: string;
    param_security_level: string;
    permission_keys: string[];
    weight: number;
  }

  export interface RoleConfig {
    roles: Role[];
    overwrite?: boolean;
  }
  // 查询审计日志列表
  export interface GetAuditLogListParam {
    page?: number;
    pageSize?: number;
    username?: string;
    resourceType?: string; // 资源类型
    action?: string; // 操作类型
    startTime?: string; // 开始时间
    endTime?: string; // 结束时间
    ip?: string; // IP地址
    method?: string; // HTTP方法
    path?: string; // 请求路径
    success?: boolean; // 是否成功
  }
  // 批量删除审计日志
  export interface DeleteAuditLogParam {
    ids: number[]; // 审计日志ID列表
  }
  // 获取所有标签/部分标签
  export interface GetAllTagsParam {
    auth_type?: string; // "admin"/"user"
    uid?: number;
  }
  // 授权标签
  export interface AuthorizeTagParam {
    tags: string[]; // 标签列表
    uid: number; // 用户ID
  }
}
export interface PermissionItem {
  create_time: string;
  update_time: string;
  permission_id: number;
  permission_key: string;
  permission_name: string;
  permission_description?: string | null;
  permission_group: string;
}
export interface PermissionEditData {
  permission_id?: number;
  permission_key?: string;
  permission_name?: string;
  permission_description?: string;
  permission_group?: string;
}
export interface RoleItem {
  create_time: string;
  update_time: string;
  role_id: number;
  role_name: string;
  role_description?: string | null;
  param_security_level: 'CRITICAL' | 'SENSITIVE' | 'NORMAL';
  creator_id: number;
  updater_id: number;
  weight: number;
}
export interface RoleEditData {
  role_id?: number;
  role_name?: string;
  role_description?: string;
  param_security_level?: 'CRITICAL' | 'SENSITIVE' | 'NORMAL';
  permission_ids?: number[];
  pages?: string[];
}
export interface RoleDetail {
  role_id: number;
  role_name: string;
  role_description?: string | null;
  param_security_level: 'CRITICAL' | 'SENSITIVE' | 'NORMAL';
  role_permissions: number[] | { permission_id: number }[];
  pages?: string[];
}
export interface AuditLogItem {
  create_time: string;
  update_time: string;
  audit_log_id: number;
  userId: number;
  username: string;
  roleNames: string[];
  method: string;
  path: string;
  params: string | null;
  ip: string;
  userAgent: string;
  status: number;
  isSuccess: boolean;
  errorMessage: string | null;
  duration: number;
  response: string | null;
  resourceType: string | null;
  resourceId: string | number | null;
  action: string | null;
  description: string | null;
  clientId: string | null;
  metadata: unknown | null;
}

export interface ACLTagItem {
  tag_type: string;
  tag: string;
}

export namespace Response {
  export interface PermissionListResponse {
    list: PermissionItem[];
    total: number;
    page: number;
    pageSize: number;
  }
}
