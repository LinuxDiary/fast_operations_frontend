// 资源管理相关类型定义

// 资源信息接口
export interface ResourceInfo {
  rs_id?: string;
  rs_name?: string;
  rs_path?: string;
  rs_description?: string;
  rs_type?: string;
  rs_id?: string;
  created_at?: string;
  updated_at?: string;
  size?: number;
}

// 创建资源请求参数
export interface CreateResourceParams {
  rs_name: string;
  rs_path: string;
  rs_description?: string;
}

// 更新资源请求参数
export interface UpdateResourceParams {
  rs_name?: string;
  rs_description?: string;
}

// 资源查询参数
export interface ResourceQueryParams {
  rs_name?: string;
  rs_type?: string;
  rs_path?: string;
  page?: number;
  pageSize?: number;
}

// 删除资源请求参数
export interface DeleteResourceParams {
  ids: string[];
}
