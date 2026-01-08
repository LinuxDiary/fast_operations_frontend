// 管理员管理相关类型定义

// 管理员基础信息接口
export interface AdminInfo {
  id?: number | string;
  username?: string;
  password?: string;
  is_super?: boolean;
  status?: number;
  fa2?: boolean;
  created_at?: string;
  updated_at?: string;
  role_id?: number;
  role_name?: string;
}

// 管理员编辑表单数据接口
export interface AdminFormData {
  id?: number | string;
  username?: string;
  password?: string;
  newPassword?: string;
  newPasswordAgain?: string;
  is_super?: boolean;
  status?: number;
  fa2?: boolean;
}

// 创建管理员请求参数
export interface CreateAdminParams {
  username: string;
  password: string;
  is_super: boolean;
}

// 更新管理员请求参数
export interface UpdateAdminParams {
  id: number | string;
  username?: string;
  status?: number;
  is_super?: boolean;
  fa2?: boolean;
}

// 修改管理员密码请求参数
export interface ChangeAdminPasswordParams {
  id: number | string;
  password: string;
}

// 管理员查询参数
export interface AdminQueryParams {
  page?: number;
  pageSize?: number;
  username?: string;
  status?: number | null | undefined;
  is_super?: boolean | null | undefined;
  order?: Record<string, 'ASC' | 'DESC'>;
}

// 删除管理员请求参数
export interface DeleteAdminParams {
  id: number | string;
}
