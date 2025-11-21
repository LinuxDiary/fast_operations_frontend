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
}
export interface RoleDetail {
  role_id: number;
  role_name: string;
  role_description?: string | null;
  param_security_level: 'CRITICAL' | 'SENSITIVE' | 'NORMAL';
  role_permissions: number[] | { permission_id: number }[];
}
