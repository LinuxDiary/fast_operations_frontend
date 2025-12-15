import request from './request';
export type * from './type';
import type { Param, Response } from '../types/permission';
// 权限管理
export const permissionApi = {
  // 获取权限列表
  getPermissionList: (data: Param.GetPermissionListParam): Promise<Response.PermissionListResponse> =>
    request.post('/permission/list', data),
  // 创建权限
  createPermission: (data: Param.CreatePermissionParam) => request.post('/permission/create', data),
  // 更新权限
  updatePermission: (data: Param.UpdatePermissionParam) => request.post(`/permission/update`, data),
  // 删除权限
  deletePermission: (data: Param.DeletePermissionParam) => request.post(`/permission/delete`, data),
  // 获取所有权限
  getAllPermissions: () => request.post('/permission/all'),
};
// 角色管理
export const roleApi = {
  // 获取角色列表
  getRoleList: (data: Param.GetRoleListParam) => request.post('/role/list', data),
  // 创建角色
  createRole: (data: Param.CreateRoleParam) => request.post('/role/create', data),
  // 更新角色
  updateRole: (data: Param.UpdateRoleParam) => request.post(`/role/update`, data),
  // 批量删除角色
  deleteRole: (data: Param.DeleteRoleParam) => request.post(`/role/delete`, data),
  // 角色详情
  getRoleDetail: (id: number | string) => request.post(`/role/detail/${id}`),
  // 导出角色数据
  exportRoleData: (data: Param.DeleteRoleParam) => request.post('/role/export', data),
  // 导入角色数据
  importRoleData: (data: Param.RoleConfig) => request.post('/role/import', data),
};
// 审计日志
export const auditLogApi = {
  // 查询审计日志列表
  getAuditLogList: (data: Param.GetAuditLogListParam) => request.post('/audit/list', data),
  // 批量删除审计日志
  deleteAuditLog: (data: Param.DeleteAuditLogParam) => request.post(`/audit/delete`, data),
};

// ACL权限设置
export const aclApi = {
  // 获取所有标签/部分标签
  getAllTags: (data: Param.GetAllTagsParam) => request.post('/permission/tag/all', data),
  // 授权标签
  authorizeTag: (authType: string, data: Param.AuthorizeTagParam) =>
    request.post(`/permission/tag/${authType}/authorize`, data),
  // 取消标签授权
  revokeTag: (authType: string, data: Param.AuthorizeTagParam) =>
    request.post(`/permission/tag/${authType}/revoke`, data),
};
