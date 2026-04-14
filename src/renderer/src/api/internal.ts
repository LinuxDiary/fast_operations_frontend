import request from './request';
export type * from './type';
import { useUserStore } from '@/stores/user';
import type { Param, Response } from '../types/internal';
// 内网管理
export const internalNetwork = {
  // 获取vpc列表
  // getVpcList: (aws_account_id: string): Promise<any> => {
  //   return request.get(`/ec2instance/vpc/list/${aws_account_id}`);
  // },
  // 获取vpc列表
  getVpcList: (aws_account_id: string, region: string): Promise<Response.vpsRes[]> => {
    return request.post(`/aws-subnet/list-vpc/${aws_account_id}`, { region });
  },
  // 创建vpc
  // createVpc: (aws_account_id: string, data: any): Promise<any> => {
  //   return request.post(`/ec2instance/vpc/create/${aws_account_id}`, data);
  // },
  createVpc: (aws_account_id: string, data: Param.createVpcRequest): Promise<any> => {
    return request.post(`/aws-subnet/create-vpc/${aws_account_id}`, data);
  },
  // 获取子网列表
  // getSubnetList: (aws_account_id: string): Promise<any> => {
  //   return request.get(`/ec2instance/subnets/list/${aws_account_id}`);
  // },
  getSubnetList: (data?: Param.SubnetListRequest): Promise<Response.SubnetListResponse> => {
    return request.post(`/aws-subnet/list`, data);
  },
  // 创建子网
  // createSubnet: (aws_account_id: string, data: any): Promise<any> => {
  //   return request.post(`/ec2instance/subnets/create/${aws_account_id}`, data);
  // },
  createSubnet: (aws_account_id: string, data: Param.createSubnetRequest): Promise<any> => {
    return request.post(`/aws-subnet/create/${aws_account_id}`, data);
  },
  // 获取可用区列表
  getAvailableList: (aws_account_id: string, region: string): Promise<any> => {
    return request.get(`/ec2instance/availability_zone/list/${aws_account_id}/${region}`);
  },
  // 获取vpc子网列表
  getVpcSubList: (aws_account_id: string, vpc_id: string | number): Promise<any> => {
    return request.post(`/aws-subnet/subnet-of-vpc/${aws_account_id}/${vpc_id}`);
  },
  // 删除子网
  deleteSub: (id: string | number): Promise<any> => {
    return request.post(`/aws-subnet/${id}`);
  },
};

// 资源空间
export const resourceSpace = {
  // 获取资源空间列表
  getResourceList: (data?: Param.getResourceListRequest): Promise<any> => {
    return request.post(`/resource-spaces/list`, data);
  },
  // 创建资源空间
  createResource: (data: Param.createResourceRequest): Promise<any> => {
    return request.post(`/resource-spaces/create`, data);
  },
  // 获取资源空间详情
  getResourceSpaceDetail: (id: string | number): Promise<any> => {
    return request.post(`/resource-spaces/detail/${id}`);
  },
  // 更新资源空间
  updateResourceSpace: (id: string | number, data: Param.updateResourceSpaceRequest): Promise<any> => {
    return request.post(`/resource-spaces/update/${id}`, data);
  },
  // 删除资源空间
  deleteResourceSpace: (ids: Param.deleteResourceSpaceRequest): Promise<any> => {
    return request.post(`/resource-spaces/delete`, ids);
  },
  // 获取资源访问链接
  getResoureLink: (id: string | number): Promise<any> => {
    return request.get(`/resource/${id}`);
  },
  // 同步资源空间到远程主机
  syncResourceSpace: (data: Param.syncResourceSpaceRequest): Promise<any> => {
    return request.post(`/resource-spaces/syncResourcesToRemote`, data);
  },
  // 分发资源空间
  distributeResourceSpace: (data: Param.distributeResourceSpaceRequest): Promise<any> => {
    return request.post(`/resource-spaces/distribute`, data);
  },

  // 流式文件上传（使用fetch）
  fileStreamUpload: async (file: File, path: string, abortController?: AbortController): Promise<any> => {
    const store = useUserStore();
    const { routeInterceptor } = await import('@/utils/routeInterceptor');

    // 将文件转换为ArrayBuffer以避免duplex相关问题
    const arrayBuffer = await file.arrayBuffer();

    // 获取正确的API基础URL
    const baseURL = routeInterceptor.getBaseURL();
    const uploadURL = `${baseURL}/resource-spaces/upload`;

    const res = await fetch(uploadURL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Filename': encodeURIComponent(file.name),
        'X-Filesize': String(file.size),
        'X-Filepath': encodeURIComponent(path),
        Authorization: store.token,
      },
      body: arrayBuffer,
      signal: abortController?.signal,
    });

    if (res.ok) {
      const result = await res.json();
      return result;
    } else {
      throw new Error(`上传失败: ${res.status} ${res.statusText}`);
    }
  },
  // 文件下载
  fileDownload: (id: string | number): Promise<any> => {
    return request.post(
      `/resource-spaces/download/${id}`,
      {},
      {
        responseType: 'blob',
        timeout: 60 * 1000 * 60,
        headers: {
          Accept: 'application/zip,application/x-pem-file,image/*',
          'Content-Type': 'application/json',
          'Content-Disposition': 'attachment',
        },
      }
    );
  },
  uploadLink: (data: Param.uploadLinkRequest): Promise<any> => {
    return request.post(`/resource-spaces/import-urls`, data);
  },
  /**
   * 上传链接（SSE）：后端以 text/event-stream 返回进度与完成事件
   * 事件格式示例：
   * data: {"type":"progress","data":{"message":"...","progress":100}}
   * data: {"type":"complete","data":{...}}
   */
  uploadLinkSse: async (
    data: Param.uploadLinkRequest,
    opts?: {
      signal?: AbortSignal;
      onEvent?: (evt: { type?: string; data?: any }) => void;
    }
  ): Promise<any> => {
    const store = useUserStore();
    const { routeInterceptor } = await import('@/utils/routeInterceptor');

    const baseURL = routeInterceptor.getBaseURL();
    const url = `${baseURL}/resource-spaces/import-urls`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: store.token,
      },
      body: JSON.stringify(data),
      signal: opts?.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(text || `导入失败: ${res.status} ${res.statusText}`);
    }

    // 非流式返回则直接按 JSON 兼容
    if (!res.body) {
      return await res.json().catch(() => ({}));
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let lastComplete: any = null;

    const emit = (evt: any) => {
      try {
        opts?.onEvent?.(evt);
      } catch {
        // ignore consumer error to avoid breaking stream consumption
      }
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split(/\n\n/);
      buffer = parts.pop() ?? '';

      for (const part of parts) {
        const lines = part.split(/\n/);
        const dataLines = lines
          .filter(l => l.startsWith('data:'))
          .map(l => l.slice(5).trimStart())
          .filter(Boolean);
        if (!dataLines.length) continue;

        const payloadText = dataLines.join('\n').trim();
        if (!payloadText) continue;

        let evt: any = null;
        try {
          evt = JSON.parse(payloadText);
        } catch {
          continue;
        }

        emit(evt);

        if (evt?.type === 'error') {
          throw new Error(evt?.data?.message || evt?.message || '导入失败');
        }
        if (evt?.type === 'complete') {
          lastComplete = evt?.data ?? true;
        }
      }
    }

    return lastComplete;
  },
  /**
   * 从 GitLab 仓库导入资源（SSE），后端路径 POST /resource-spaces/import-from-gitlab
   */
  importFromGitlabSse: async (
    data: {
      gitlab_repo: string;
      gitlab_token: string;
      gitlab_branch?: string;
      gitlab_path?: string;
      resource_path: string;
      description?: string;
    },
    opts?: {
      signal?: AbortSignal;
      onEvent?: (evt: { type?: string; data?: any }) => void;
    }
  ): Promise<any> => {
    const store = useUserStore();
    const { routeInterceptor } = await import('@/utils/routeInterceptor');

    const baseURL = routeInterceptor.getBaseURL();
    const url = `${baseURL}/resource-spaces/import-from-gitlab`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: store.token,
      },
      body: JSON.stringify(data),
      signal: opts?.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(text || `导入失败: ${res.status} ${res.statusText}`);
    }

    if (!res.body) {
      return await res.json().catch(() => ({}));
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let lastComplete: any = null;

    const emit = (evt: any) => {
      try { opts?.onEvent?.(evt); } catch { /* ignore */ }
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split(/\n\n/);
      buffer = parts.pop() ?? '';

      for (const part of parts) {
        const lines = part.split(/\n/);
        const dataLines = lines
          .filter(l => l.startsWith('data:'))
          .map(l => l.slice(5).trimStart())
          .filter(Boolean);
        if (!dataLines.length) continue;

        const payloadText = dataLines.join('\n').trim();
        if (!payloadText) continue;

        let evt: any = null;
        try { evt = JSON.parse(payloadText); } catch { continue; }

        emit(evt);

        if (evt?.type === 'error') {
          throw new Error(evt?.data?.message || evt?.message || '导入失败');
        }
        if (evt?.type === 'complete') {
          lastComplete = evt?.data ?? true;
        }
      }
    }

    return lastComplete;
  },
};

// 用户管理
// interface UserList {
//   page: 0;
//   pageSize: 0;
//   id: 0;
//   username: 'string';
//   status: 0;
// }
// interface UserUpdate {
//   username: 'string';
//   password: 'string';
//   status: 0;
//   fa2: true;
//   fa2_secret: 'string';
//   pages: ['string'];
// }

export const userManage = {
  // 创建用户
  createUser: (data: Param.userCreate): Promise<any> => {
    return request.post(`/create/user`, data);
  },
  // 获取用户列表
  getUserList: (data: Param.getUserListRequest): Promise<any> => {
    return request.post(`/users/list`, data);
  },
  // 获取用户详情
  //   {
  //   "id": 0
  // }
  // getUserDetails: (data: any): Promise<any> => {
  //   return request.post(`/users/datail`, data);
  // },
  // 更新用户信息
  updateUserInfo: (data: Param.updateUserInfoRequest): Promise<any> => {
    return request.post(`/users/update`, data);
  },
  // 更改用户密码
  changeUserPassword: (data: Param.changeUserPasswordRequest): Promise<any> => {
    return request.post(`/changeUserPassword`, data);
  },
  // 删除用户
  deleteUser: (data: Param.deleteUserRequest): Promise<any> => {
    return request.post(`/users/delete`, data);
  },
  // 设置用户角色
  setUserRole: (data: Param.setUserRoleRequest): Promise<any> => {
    const roleId = (data as unknown as { role_id?: number }).role_id;
    return request.post(`/users/setRoles`, {
      user_id: data.user_id,
      role_ids: typeof roleId === 'number' ? [roleId] : [],
    });
  },
};

// 管理员模块
// {
//   "page": 1,
//   "pageSize": 10,
//   "username": "string",
//   "status": 0,
//   "is_super": true
// }
// interface adminCreate extends userCreate {
//   is_super: boolean;
// }
export const administrator = {
  // 创建管理员
  createAdmin: (data: Param.adminCreate): Promise<any> => {
    return request.post(`/create/admin`, data);
  },
  // 获取管理员列表
  getAListOfAdmins: (data: Param.getAListOfAdminsRequest): Promise<any> => {
    return request.post(`/admins/list`, data);
  },
  // 获取管理员详情
  // getAdministratorDetails: (data: { id: number }): Promise<any> => {
  //   return request.post(`/admins/detail`, data);
  // },
  //   {
  //   "id": 0,
  //   "username": "string",
  //   "status": 0,
  //   "is_super": true,
  //   "fa2": true
  // }
  // 更新管理员信息
  updateAdministrator: (data: Param.updateAdministratorRequest): Promise<any> => {
    return request.post(`/admins/update`, data);
  },
  // 更改 管理员密码
  changeAdminPassword: (data: Param.changeUserPasswordRequest): Promise<any> => {
    return request.post(`/changeAdminPassword`, data);
  },
  //   {
  //   "id": 0
  // }
  // 删除管理员
  deleteAdministrator: (data: Param.deleteUserRequest): Promise<any> => {
    return request.post(`/admins/delete`, data);
  },
  // 获取totp二维码
  getTotpQrcode: (data: { admin_id: number | string }): Promise<any> => {
    return request.post(`/totpQrcode`, data);
  },
  // 验证Totp令牌
  verifyTotpToken: (data: { admin_id: number | string; code: string }): Promise<any> => {
    return request.post(`/verify-totp`, data);
  },
  // 设置管理员角色
  setAdminRole: (data: Param.setAdminRoleRequest): Promise<any> => {
    return request.post(`/admins/setRoles`, data);
  },
};

// 工单模块
// interface workOrderList {
//   page: 1;
//   size: 10;
//   ao_title: 'string';
//   ao_category: 'string';
//   ao_tags: ['string'];
//   ao_status: 'pending';
// }
// interface createWorkOrder {
//   ao_title: 'string';
//   ao_description: 'string';
//   ao_priority: 'low';
//   ao_category: 'string';
//   ao_collaborators: ['string'];
//   ao_attachments: ['string'];
//   ao_extra_info: {};
//   ao_tags: ['string'];
// }
export const workOrder = {
  // 获取工单列表

  getWorkOrderList: (data: Param.getWorkOrderListRequest): Promise<any> => {
    return request.post(`/assist-order/list`, data);
  },
  // 获取工单详情
  getWorkOrderDetail: (id: string): Promise<any> => {
    return request.post(`/assist-order/detail/${id}`);
  },
  // 创建工单
  createWorderOrder: (data: Param.createWorderOrderRequest): Promise<any> => {
    return request.post(`/assist-order/create`, data);
  },
  // 更新工单
  updateWorkOrder: (id: string, data: Param.updateWorkOrderRequest): Promise<any> => {
    return request.post(`/assist-order/update/${id}`, data);
  },
  // 删除工单
  deleteJob: (id: string): Promise<any> => {
    return request.post(`/assist-order/delete/${id}`);
  },
  //   {
  //   "assignee": 0,
  // }
  // 指派工单负责人
  assignWorkOrderOwner: (id: string, data: { assignee: number | string }): Promise<any> => {
    return request.post(`/assist-order/assign/${id}`, data);
  },
  // 获取所有工单分类
  getAllWorkOrderCategories: (): Promise<any> => {
    return request.post(`/assist-order/categories`);
  },
  // 获取所有工单标签
  getAllWorkOrderTags: (): Promise<any> => {
    return request.post(`/assist-order/tags`);
  },

  // 工单评论或回复
  commentOrReply: (orderId: string, data: Comment): Promise<any> => {
    return request.post(`/assist-order/${orderId}/comments`, data);
  },
  // 获取工单评论列表
  getCommentList: (orderId: string): Promise<any> => {
    return request.post(`/assist-order/${orderId}/comments/list`);
  },
  // 工单上传附件
  uploadWorkOrderAttachment: (data: FormData): Promise<any> => {
    return request.post(`/assist-order/upload`, data);
  },
};

export const Statement = {
  //   {
  //     "accountId": 6,
  //     "startDate": "2025-08-01",
  //     "endDate": "2025-10-01"
  // }
  // 获取账单列表
  getStatementList: (data: { accountId: number | number[]; startDate: string; endDate: string }): Promise<any> => {
    return request.post(`/account/ec2-instance-billing`, data);
  },
};
