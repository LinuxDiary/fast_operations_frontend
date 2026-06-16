import request from './request';
import type { Param, Response } from '../types/indexApi';
import { routeInterceptor } from '@/utils/routeInterceptor';
import { useUserStore } from '@/stores/user';
export type * from './type';
export { Statement, resourceSpace } from './internal';

export type SseMessageHandler = (data: any) => void;

const postStream = async (url: string, data: any, onMessage?: SseMessageHandler): Promise<any> => {
  const store = useUserStore();
  const isFormData = data instanceof FormData;
  const body = isFormData ? data : JSON.stringify(data);
  const headers: Record<string, string> = {
    Accept: 'text/event-stream',
    Authorization: store.token,
  };
  if (!isFormData) headers['Content-Type'] = 'application/json;charset=UTF-8';
  const response = await fetch(`${routeInterceptor.getBaseURL()}${url}`, {
    method: 'POST',
    headers,
    body,
  });
  if (!response.ok) throw new Error(`请求失败：${response.status}`);
  const reader = response.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let lastData: any = null;
  const parseBlock = (block: string) => {
    const dataLines = block
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.startsWith('data:'))
      .map(line => line.replace(/^data:\s*/, ''));
    if (!dataLines.length) return;
    const raw = dataLines.join('\n');
    if (!raw || raw === '[DONE]') return;
    try {
      lastData = JSON.parse(raw);
    } catch {
      lastData = raw;
    }
    onMessage?.(lastData);
    if (lastData?.code && ![1, 200, '1', '200'].includes(lastData.code)) {
      throw new Error(lastData.message || lastData.msg || '流式请求失败');
    }
  };
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split(/\n\n/);
    buffer = blocks.pop() || '';
    blocks.forEach(parseBlock);
  }
  if (buffer.trim()) parseBlock(buffer);
  return lastData?.data ?? lastData;
};

export const userInfo = (): Promise<any> => {
  return request.get('/admins/info');
};
// export const getTemplateList = (data: any): Promise<any> => {
//   return request.post('/template/list', data);
// };
// export const createTemlateList = (data: any): Promise<any> => {
//   return request.post('/template', data);
// };
// export const updateTemlateList = (data: any): Promise<any> => {
//   return request.post(`/template/update/${data.id}`, data);
// };
// export const deleteTemplateList = (data: any): Promise<any> => {
//   return request.post(`/template/delete/${data}`);
// };
// export const getTemplateDetail = (data: any): Promise<any> => {
//   return request.get(`/template/${data}`);
// };
// export const deleteTemplateFile = (data: any): Promise<any> => {
//   return request.post(`/template/files/delete/${data.id}`, data);
// };
// export const deleteActionButtom = (data: any): Promise<any> => {
//   return request.post(`/action-button/delete/${data}`);
// };
export const cloneTemplate = (data: string | number) => {
  return request.post(`/template/clone/${data}`);
};
export const cloneProject = (data: string | number, value: { name: string }): Promise<any> => {
  return request.post(`/project/clone/${data}`, value);
};
export const cloneServer = (data: string | number): Promise<any> => {
  return request.post(`/host/clone/${data}`);
};

export const importTemplate = (formData: FormData): Promise<any> => {
  return request.post('/template/import', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};
export const importProject = (formData: FormData): Promise<any> => {
  return request.post('/project/import', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};

// export const exportProject = (data: string | number): Promise<any> => {
//   return request.post(`/project/export/${data}`, {}, { responseType: 'blob', timeout: 10 * 1000 * 60 });
// };
// export const exportTemplate = (data: string | number): Promise<any> => {
//   return request.post(`/template/export/${data}`, {}, { responseType: 'blob', timeout: 10 * 1000 * 60 });
// };

// export const getProjectList = (data: Param.getProjectListRequest): Promise<any> => {
//   return request.post('/project/list', data);
// };
// export const createProject = (data: Param.createProjectRequest): Promise<any> => {
//   return request.post('/project', data);
// };
// export const updateProject = (data: Param.updateProjectRequest): Promise<any> => {
//   return request.post(`/project/update/${data.id}`, data);
// };
// export const deleteProject = (data: string | number): Promise<any> => {
//   return request.post(`/project/delete/${data}`);
// };
// export const deleteProjectFile = (data: { id: string | number; path: string }): Promise<any> => {
//   return request.post(`/project/files/delete/${data.id}`, data);
// };

export const runProject = (data: Param.runProjectRequest): Promise<any> => {
  return request.post(`/project/run/${data.id}`, data);
};

export const getServerList = (data: Param.getServerListRequest): Promise<any> => {
  return request.post('/host/findByTags', data);
};
export const createServer = (data: Param.createServerRequest): Promise<any> => {
  return request.post('/host', data);
};
export const updateServer = (data: Param.updateServerRequest): Promise<any> => {
  return request.post(`/host/update/${data.id}`, data);
};
export const deleteServer = (data: string | number): Promise<any> => {
  return request.post(`/host/delete/${data}`);
};

// export const updataActionButtom = (data: any): Promise<any> => {
//   return request.post(`/action-button/update/${data.id}`, data);
// };

export const updateScript = (data: Param.updateScriptRequest): Promise<any> => {
  return request.post(`/action-script/update/${data.id}`, data);
};
export const deleteScript = (data: string | number): Promise<any> => {
  return request.post(`/action-script/delete/${data}`);
};
export const getFileList = (data: string | number): Promise<any> => {
  return request.post(`/template/files/${data}`);
};
export const getProjectFileList = (data: string | number): Promise<any> => {
  return request.post(`/project/files/${data}`);
};
export const Login = (data: Param.LoginRequest): Promise<Param.LoginResponse> => {
  return request.post(`/login`, data);
};
export const getCommandLogs = (data: Param.getCommandLogsRequest): Promise<any> => {
  return request.post('/command-logs/list', data);
};
export const getCommandDetail = (data: string | number): Promise<any> => {
  return request.get(`/command-logs/${data}`);
};

//云主机
export const getInstanceType = (data: Param.getInstanceTypeRequest): Promise<any> => {
  return request.post(`/ec2instance/instance_type/list`, data);
};
export const searchAmiList = (data: Param.searchAmiListRequest): Promise<any> => {
  return request.post(`/ec2instance/ami`, data);
};
// 安全组
export const getSecurityGroups = (aws_account_id: string): Promise<any> => {
  return request.get(`/ec2instance/security_groups/list/${aws_account_id}`);
};
// 子网
export const getSubnets = (aws_account_id: string): Promise<any> => {
  return request.get(`/ec2instance/subnets/list/${aws_account_id}`);
};

// 密钥对
export const getKeyPairs = (data: Param.getKeyPairsRequest): Promise<any> => {
  // return request.get('/key-pair/list', { params: data });
  return request.post('/key-pair/list', data);
};
// 创建密钥对
export const createKeyPairs = (data: {
  name?: string;
  aws_account_id?: string | number;
  region?: string;
}): Promise<any> => {
  return request.post('/ec2instance/key-pairs/create', data);
};

// 创建云主机
export const createCloudHost = (data: Param.ec2instanceCreateReq): Promise<any> => {
  return request.post('/ec2instance', data);
};
// // 更新云主机
export const updateCloudHost = (data: Param.updateCloudHostRequest): Promise<any> => {
  return request.post(`/ec2instance/update/${data.id}`, data);
};

// 获取云主机
export const getCloudHost = (data: Param.getCloudHostRequest): Promise<any> => {
  return request.post(`/ec2instance/list`, data);
};

export const getAllTags = (): Promise<any> => {
  return request.get(`/host/allTags`);
};

// 启动主机
export const startServer = (data: Param.startServerRequest): Promise<any> => {
  return request.post(`/ec2instance/instance/start`, data);
};
// 关闭主机
export const stopServer = (data: Param.startServerRequest): Promise<any> => {
  return request.post(`/ec2instance/instance/stop`, data);
};
// 重启主机
export const restartServer = (data: Param.startServerRequest): Promise<any> => {
  return request.post(`/ec2instance/instance/reboot`, data);
};
export const terminateServer = (data: Param.startServerRequest): Promise<any> => {
  return request.post(`/ec2instance/instance/terminate`, data);
};

// 更新安全策略组
// export const updateSecurityGroup = (data: Param.updateSecurityGroup, group_id: string | number): Promise<any> => {
//   return request.post(`/ec2instance/security-group/update/${group_id}`, data);
// };
// 获取安全策略组
// export const getSecurityGroup = (data: any, params: any): Promise<any> => {
//   return request.get(`/ec2instance/security-group/${data}`, { params });
// };

// 删除安全策略组
// export const deleteSecurityGroup = (data: any): Promise<any> => {
//   return request.post(`/ec2instance/security-group/delete/${data}`);
// };
// 刷新
// export const refreshServer = (data: any): Promise<any> => {
//   return request.get(`/ec2instance/instance/${data}`);
// };

export const getTaskInfo = (data: string): Promise<any> => {
  return request.get(`/task/info/${data}`);
};

export const downloadTaskFile = (data: string): Promise<any> => {
  return request.post(`/task/downloadFile/${data}`, {}, { responseType: 'blob', timeout: 60 * 1000 * 60 });
};

export const getTaskFile = (data: string): Promise<any> => {
  return request.post(`/task/getFile/${data}`);
};

/**
 * 上传模板文件
 * @param data 模板相关数据
 * @param file 要上传的文件
 * @returns Promise<any>
 */
export const uploadTemplateList = (data: string | number, file: File): Promise<any> => {
  const formData = new FormData();
  formData.append('file', file);
  return request.post(`/template/upload/${data}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};
// 上传项目文件
export const uploadProjectFile = (data: string | number, file: File): Promise<any> => {
  const formData = new FormData();
  formData.append('file', file);
  return request.post(`/project/upload/${data}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};
// 上传密钥文件
export const uploadSecretKey = (data: string | number, file: File): Promise<any> => {
  const formData = new FormData();
  formData.append('file', file);
  return request.post(`/host/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};

export const batchUploadFile = (formData: FormData): Promise<any> => {
  return request.post(`/host/putfiles`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};

export const login = (data: Param.LoginRequest): Promise<any> => {
  return request.post('/login', data);
};

// 域名解析相关接口
/**
 * 获取域名解析列表
 * @param data 查询参数
 * @returns Promise<any>
 */
// export const getDnsList = (data: any): Promise<any> => {
//   return request.get('/dns/domains', data);
// };

/**
 * 创建域名解析记录
 * @param data 域名解析数据
 * @returns Promise<any>
 */
// export const createDns = (data: any): Promise<any> => {
//   return request.post('/dns', data);
// };

/**
 * 更新域名解析记录
 * @param data 域名解析数据
 * @returns Promise<any>
 */
// export const updateDns = (data: any): Promise<any> => {
//   return request.post(`/dns/update/${data.id}`, data);
// };

/**
 * 删除域名解析记录
 * @param id 记录ID
 * @returns Promise<any>
 */
// export const deleteDns = (id: number): Promise<any> => {
//   return request.post(`/dns/delete/${id}`);
// };

/**
 * 获取域名解析记录详情
 * @param id 记录ID
 * @returns Promise<any>
 */
export const getDnsDetail = (id: number): Promise<any> => {
  return request.get(`/dns/${id}`);
};

/**
 * 批量删除域名解析记录
 * @param ids 记录ID数组
 * @returns Promise<any>
 */
export const batchDeleteDns = (ids: number[]): Promise<any> => {
  return request.post('/dns/batch-delete', { ids });
};

/**
 * 启用/禁用域名解析记录
 * @param data 包含id和status的对象
 * @returns Promise<any>
 */
export const toggleDnsStatus = (data: { id: number; status: string }): Promise<any> => {
  return request.post(`/dns/toggle-status/${data.id}`, { status: data.status });
};

export const getTaskList = (): Promise<any> => {
  return request.get('/task/clients');
};

export const getDomainDetail = (domain: string): Promise<any> => {
  return request.get(`/dns/domains/${domain}`);
};

export const getDomainRecords = (domain: string): Promise<any> => {
  return request.get(`/dns/domains/${domain}/records`);
};
export const createDnsRecord = (domain: string, data: Param.createDnsRecordReq): Promise<any> => {
  return request.post(`/dns/domains/${domain}/records`, data);
};
export const createDnsTemplate = (data: Param.createDnsTemplateReq): Promise<any> => {
  return request.post('/cloudflare/waf-template/create', data);
};
export const getDnsTemplateList = (data: Param.getDnsTemplateListReq): Promise<any> => {
  return request.post('/cloudflare/waf-template/list', data);
};
export const getDnsTemplateDetail = (id: string): Promise<any> => {
  return request.get(`/cloudflare/waf-template/${id}`);
};
export const deleteDnsTemplate = (id: string): Promise<any> => {
  return request.delete(`/cloudflare/waf-template/${id}`);
};
export const updateDnsTemplate = (id: string, data: Param.createDnsTemplateReq): Promise<any> => {
  return request.put(`/cloudflare/waf-template/${id}`, data);
};
// export const deleteDnsRecord = (domain: string, data: any): Promise<any> => {
//   return request.delete(`/dns/domains/${domain}/records/${data}`);
// };
// export const updateDnsRecord = (domain: string, data: any): Promise<any> => {
//   return request.put(`/dns/domains/${domain}/records/${data.id}`, data);
// };
// export const toggleDnsRecordStatus = (domain: string, data: any): Promise<any> => {
//   return request.put(`/dns/domains/${domain}/records/${data.id}/toggle`, data);
// };

// 执行任务
export const execTask = (client_id: string, data: Param.execTaskReq): Promise<any> => {
  return request.post(`/task/cmd/${client_id}`, data);
};

interface TaskListParams {
  page: number;
  size: number;
  client_id: number;
}
// 获取任务列表
export const getClientTaskList = (data: TaskListParams): Promise<any> => {
  return request.post('/task/tasks', data);
};

export const getCloudFuncs = (): Promise<any> => {
  return request.get('/action-script/cloud-funcs');
};

// 获取密钥列表
// export const getkeyList = (params: GetkeyPageParams): Promise<any> => {
//   const queryString = new URLSearchParams(params as any).toString();
//   return request.get(`/key-pair/list?${queryString}`);
// };
export const getkeyList = (params: Param.GetkeyPageParams): Promise<any> => {
  // const queryString = new URLSearchParams(params as any).toString();
  return request.post(`/key-pair/list`, params);
};
// 上传密钥 密钥管理
export const uploadSecretKeyManagement = (params: FormData): Promise<any> => {
  return request.post(`/key-pair/upload`, params);
};
// 下载密钥 密钥管理
export const downloadSecretKeyManagement = (params: { key_id: string }): Promise<any> => {
  const queryString = new URLSearchParams(params).toString();
  return request.get(`/key-pair/download?${queryString}`, {
    headers: {
      'Content-Type': 'application/x-pem-file',
    },
    responseType: 'blob',
    timeout: 10 * 1000 * 60,
  });
};

//获取aws账号列表
// export const getAwsAccountList = (data: any): Promise<any> => {
//   return request.post('/ec2instance/aws-account/list', data);
// };
//创建aws账号
// export const createAwsAccount = (data: any): Promise<any> => {
//   return request.post('/ec2instance/aws-account/create', data);
// };
//删除aws账号
// export const deleteAwsAccount = (data: any): Promise<any> => {
//   return request.post('/ec2instance/aws-account/delete/' + data.id);
// };
//更新aws账号
// export const updateAwsAccount = (data: any): Promise<any> => {
//   return request.post('/ec2instance/aws-account/update/' + data.id, data);
// };
//同步aws账号
export const syncAwsAccount = (data: string | number): Promise<any> => {
  return request.post('/ec2instance/instance/sync/' + data);
};
//获取cloudflare账号列表
// export const getCloudflareAccountList = (data: any): Promise<any> => {
//   return request.post('/cloudflare/account/list', data);
// };
//创建cloudflare账号
// export const createCloudflareAccount = (data: any): Promise<any> => {
//   return request.post('/cloudflare/account/create', data);
// };
//删除cloudflare账号
// export const deleteCloudflareAccount = (data: any): Promise<any> => {
//   return request.post('/cloudflare/account/delete', data);
// };
//更新cloudflare账号
// export const updateCloudflareAccount = (data: any): Promise<any> => {
//   return request.post('/cloudflare/account/update', data);
// };
//映射到服务器
export const mapToServer = (data: { ids: string[] | number[] }): Promise<any> => {
  return request.post('/ec2instance/ec2instance/map', data);
};

export const script = {
  getList: (data: Param.scriptGetListReq): Promise<any> => {
    return request.post('/action-script/list', data);
  },
  create: (data: Param.scriptCreateReq): Promise<any> => {
    return request.post('/action-script', data);
  },
  update: (data: Param.updateScriptRequest): Promise<any> => {
    return request.post('/action-script/update/' + data.id, data);
  },
  delete: (data: { ids: string[] | number[] }): Promise<any> => {
    return request.post('/action-script/delete-many', data);
  },
  detail: (data: string): Promise<any> => {
    return request.get('/action-script/' + data);
  },
  import: (data: FormData): Promise<Param.scriptResult[]> => {
    return request.post('/action-script/import', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

export const task = {
  getList: (data: Param.taskGetListReq): Promise<any> => {
    return request.post('/script-tasks/list', data);
  },
  create: (data: Param.taskCreateReq): Promise<any> => {
    return request.post('/script-tasks/create', data);
  },
  update: (data: Param.taskUpdateReq): Promise<any> => {
    return request.post(`/script-tasks/update/${data.task_id}`, data);
  },
  delete: (data: string | number): Promise<any> => {
    return request.post(`/script-tasks/delete/${data}`);
  },
  detail: (data: { task_id: string | number }): Promise<any> => {
    return request.post(`/script-tasks/detail/${data.task_id}`);
  },
};

export const account = {
  getList: (data?: Param.accountGetListReq): Promise<Response.awsAccountsRecord> => {
    return request.post('/account/list', data);
  },
  create: (data: Param.accountCreateReq): Promise<any> => {
    return request.post('/account/create', data);
  },
  update: (data: Param.accountUpdateReq): Promise<any> => {
    return request.post('/account/update/' + data.id, data);
  },
  delete: (id: string | number, type: string): Promise<any> => {
    return request.post('/account/delete/' + id, { type });
  },
};
// 模板
export const template = {
  getList: (data: Param.templateGetListRequest): Promise<any> => {
    return request.post('/template/list', data);
  },
  create: (data: Param.createProjectRequest): Promise<any> => {
    return request.post('/template', data);
  },
  update: (data: Param.updateProjectRequest): Promise<any> => {
    return request.post('/template/update/' + data.id, data);
  },
  delete: (data: string | number): Promise<any> => {
    return request.post('/template/delete/' + data);
  },
  detail: (data: string | number): Promise<any> => {
    return request.get('/template/' + data);
  },
};
export const host = {
  getList: (data: Param.getServerListRequest): Promise<any> => {
    return request.post('/host/findByTags', data);
  },
  // create: (data: Param.createServerRequest): Promise<any> => {
  //   return request.post('/host/create', data);
  // },
  // update: (data: Param.updateServerRequest): Promise<any> => {
  //   return request.post('/host/update/' + data.id, data);
  // },
  delete: (data: string | number): Promise<any> => {
    return request.post('/host/delete/' + data);
  },
  runTask: (data: { taskId: string; hostIds: number[] }): Promise<any> => {
    return request.post('/host/run-task', data);
  },
  // 云主机读取远程文件内容
  readFile: (data: { host_id: number | string; filePath: string }): Promise<any> => {
    return request.post('/host/readFile', data);
  },
  // 写入远程文件内容
  writeFile: (data: {
    host_id: number | string;
    filePath: string;
    content: string;
    overwrite?: boolean; // 是否覆盖文件，默认 true
  }): Promise<any> => {
    return request.post('/host/writeFile', data);
  },
  // 创建运程路径或文件
  mkPaths: (data: {
    host_id: number | string;
    remotePath: string;
    dir: boolean; // 是否为目录
  }): Promise<any> => {
    return request.post('/host/mkPaths', data);
  },
  // 删除运程文件或者目录
  deletePaths: (data: {
    host_id: number | string;
    paths: string[];
    recursive?: boolean; // 是否递归删除 默认false
  }): Promise<any> => {
    return request.post('/host/deletePaths', data);
  },
  // 重命名远程文件或目录
  rename: (data: { host_id: number | string; oldPath: string; newPath: string }): Promise<any> => {
    return request.post('/host/rename', data);
  },
};
// 项目
export const project = {
  getList: (data: Param.getProjectListRequest): Promise<any> => {
    return request.post('/project/list', data);
  },
  create: (data: Param.createProjectRequest): Promise<any> => {
    return request.post('/project', data);
  },
  update: (data: Param.updateProjectRequest): Promise<any> => {
    return request.post('/project/update/' + data.id, data);
  },
  delete: (data: string | number): Promise<any> => {
    return request.post('/project/delete/' + data);
  },
  detail: (data: string | number): Promise<any> => {
    return request.get('/project/' + data);
  },
  grant: (data: Param.grantProjectReq): Promise<any> => {
    return request.post('/project/permission/grant', data);
  },
  permission: (data: Param.permissionProjectReq): Promise<any> => {
    return request.post('/project/permissions', data);
  },
  // 设置项目的自定义参数
  setProjectParams: (data: Param.setProjectParamsReq): Promise<any> => {
    return request.post('/project/setProjectParams', data);
  },
  getProjectParams: (project_id: number): Promise<any> => {
    return request.post('/project/getProjectParams', { project_id });
  },
  updateProjectParam: (data: {
    project_param_id: number;
    project_id: number;
    param_key: string;
    param_value: any;
    param_group?: string;
    param_type?: string;
    description?: string;
    security_level?: string;
    sort?: number;
  }): Promise<any> => {
    return request.post('/project/updateProjectParam', data);
  },
  revokePermission: (data: { project_id: number; uid: number }): Promise<any> => {
    return request.post('/project/permission/revoke', data);
  },
  configFileList: (projectId: number): Promise<any> => {
    return request.post(`/project/${projectId}/config-files/list`, {});
  },
  configFileUpdate: (projectId: number, nodeId: number, data: { content: string }): Promise<any> => {
    return request.post(`/project/${projectId}/config-files/update/${nodeId}`, data);
  },
  configFilePull: (projectId: number, data: { git_file_path: string; branch?: string }): Promise<any> => {
    return request.post(`/project/${projectId}/config-files/pull`, data);
  },
  configFileCreate: (
    projectId: number,
    data: { project_id: number; file_name: string; git_file_path: string; sort_order?: number }
  ): Promise<any> => {
    return request.post(`/project/${projectId}/config-files`, data);
  },
  configFileDelete: (projectId: number, nodeId: number): Promise<any> => {
    return request.post(`/project/${projectId}/config-files/delete/${nodeId}`, {});
  },
};
export const cronJob = {
  getList: (data: Param.cronJobGetListReq): Promise<any> => {
    return request.post('/schedule-tasks/list', data);
  },
  create: (data: Param.cronJobCreateReq): Promise<any> => {
    return request.post('/schedule-tasks/create', data);
  },
  update: (data: Param.updateCronJobReq): Promise<any> => {
    return request.post(`/schedule-tasks/update/${data.schedule_id}`, data);
  },
  delete: (data: { ids: string[] | number[] }): Promise<any> => {
    return request.post('/schedule-tasks/delete', data);
  },
  detail: (data: string | number): Promise<any> => {
    return request.post('/schedule-tasks/detail/' + data);
  },
  disable: (data: string | number): Promise<any> => {
    return request.post('/schedule-tasks/disable/' + data);
  },
  enable: (data: string | number): Promise<any> => {
    return request.post('/schedule-tasks/enable/' + data);
  },
};
// 安全组
export const security = {
  getList: (params: Param.securityGetListReq): Promise<any> => {
    return request.post('/security-group/list', params);
  },
  create: (data: Param.securityCreateReq): Promise<any> => {
    return request.post(`/security-group/create/${data.aws_account_id}`, data);
  },
  update: (data: Param.securityUpdateReq): Promise<any> => {
    return request.post('/security-group/edit/' + data.id, data);
  },
  delete: (aws_account_id: string | number, group_id: string | number): Promise<any> => {
    return request.post(`/security-group/delete/${aws_account_id}/${group_id}`);
  },
  detail: (data: string | number): Promise<any> => {
    return request.get('/security-group/detail/' + data);
  },
  updateRule: (data: Param.securityupdateRuleReq): Promise<any> => {
    return request.post(`/security-group/updateSecurityGroupRule/${data.group_id}/${data.aws_account_id}`, data);
  },
};
export const vpc = {
  getList: (id: string | number): Promise<any> => {
    return request.get('/ec2instance/vpc/list/' + id);
  },
};
// 集成服务
export const integration = {
  getList: (data: Param.integrationGetListReq): Promise<any> => {
    return request.post('/integration/list', data);
  },
  create: (data: Param.integrationCreateReq): Promise<any> => {
    return request.post('/integration/create', data);
  },
  update: (data: Param.integrationUpdateReq): Promise<any> => {
    const { isc_id, ...body } = data;
    return request.post('/integration/update/' + isc_id, body);
  },
  delete: (data: string | number): Promise<any> => {
    return request.post('/integration/delete/' + data);
  },
  detail: (data: string | number): Promise<any> => {
    return request.post('/integration/detail/' + data);
  },
  test: (id: string | number, data: Param.integrationTestReq): Promise<any> => {
    return request.post('/integration/test/' + id, data);
  },
  gitlabWebhook: (data: unknown): Promise<any> => {
    return request.post('/integration/webhook/gitlab', data);
  },
  createContact: (data: Param.integrationContactEndpointReq): Promise<any> => {
    return request.post('/integration/contacts/create', data);
  },
  getContacts: (data: Param.integrationContactListReq): Promise<any> => {
    return request.post('/integration/contacts/list', data);
  },
  updateContact: (data: Param.integrationContactEndpointReq & { ce_id: string | number }): Promise<any> => {
    const { ce_id, ...body } = data;
    return request.post('/integration/contacts/update/' + ce_id, body);
  },
  deleteContact: (id: string | number): Promise<any> => {
    return request.post('/integration/contacts/delete/' + id);
  },
  createResponsibility: (data: Param.integrationResponsibilityReq): Promise<any> => {
    return request.post('/integration/responsibilities/create', data);
  },
  getResponsibilities: (data: Param.integrationResponsibilityListReq): Promise<any> => {
    return request.post('/integration/responsibilities/list', data);
  },
  updateResponsibility: (data: Param.integrationResponsibilityReq & { rb_id: string | number }): Promise<any> => {
    const { rb_id, ...body } = data;
    return request.post('/integration/responsibilities/update/' + rb_id, body);
  },
  deleteResponsibility: (id: string | number): Promise<any> => {
    return request.post('/integration/responsibilities/delete/' + id);
  },
  createPolicy: (data: Param.integrationPolicyReq): Promise<any> => {
    return request.post('/integration/policies/create', data);
  },
  getPolicies: (data: Param.integrationPolicyListReq): Promise<any> => {
    return request.post('/integration/policies/list', data);
  },
  updatePolicy: (data: Param.integrationPolicyReq & { np_id: string | number }): Promise<any> => {
    const { np_id, ...body } = data;
    return request.post('/integration/policies/update/' + np_id, body);
  },
  deletePolicy: (id: string | number): Promise<any> => {
    return request.post('/integration/policies/delete/' + id);
  },
  testDispatch: (data: Param.integrationDispatchTestReq): Promise<any> => {
    return request.post('/integration/dispatch/test', data);
  },
};
// 开机任务
export const startUp = {
  getList: (data: Param.startUpGetListReq): Promise<any> => {
    return request.post('/startup-task/list', data);
  },
  create: (data: Param.startUpCreateReq): Promise<any> => {
    return request.post('/startup-task', data);
  },
  update: (data: Param.startUpUpdateReq): Promise<any> => {
    return request.post('/startup-task/update/' + data.id, data);
  },
  delete: (id: string | number): Promise<any> => {
    return request.post('/startup-task/delete/' + id);
  },
  details: (id: string | number): Promise<any> => {
    return request.get('/startup-task/details/' + id);
  },
};
// 云主机
export const ec2instance = {
  create: (data: Param.ec2instanceCreateReq): Promise<any> => {
    return request.post('/ec2instance', data);
  },
  getList: (data: Param.ec2instanceGetListReq): Promise<any> => {
    return request.post('/ec2instance/list', data);
  },
  enableSsh: (data: { instanceIds: number[] }): Promise<any> => {
    return request.post('/ec2instance/instance/enable-ssh', data);
  },
  disableSsh: (data: { instanceIds: number[] }): Promise<any> => {
    return request.post('/ec2instance/instance/disable-ssh', data);
  },
  runTask: (data: { instanceIds: number[]; taskId: string }): Promise<any> => {
    return request.post('/ec2instance/instance/run-task', data);
  },
  getDiskDetail: (data: Param.ec2instanceGetDiskDetailReq): Promise<any> => {
    return request.post(`/ec2instance/volume/details/${data.account_id}`, data);
  },
  listFiles: (data: Param.ec2instanceListFilesReq): Promise<any> => {
    return request.post('/ec2instance/ec2instance/listFiles', data);
  },
  // 服务器获取文件列表
  getFileList: (data: Param.ec2instanceGetFileListReq): Promise<any> => {
    return request.post('/host/listFiles', data);
  },
  // 服务器上传文件
  hostUploadFiles: (formData: FormData): Promise<any> => {
    return request.post(`/host/uploadFiles`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  uploadFiles: (formData: FormData): Promise<any> => {
    return request.post(`/ec2instance/ec2instance/uploadFiles`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  syncFiles: (data: Param.ec2instanceSyncFilesReq): Promise<any> => {
    return request.post('/ec2instance/ec2instance/syncFiles', data);
  },
  adjustVolumeSize: (data: Param.ec2instanceAdjustVolumeSizeReq): Promise<any> => {
    return request.post('/ec2instance/ec2instance/volumn/adjust', data);
  },
  instanceDetail: (data: { instanceId: string | number }): Promise<any> => {
    return request.get(`/ec2instance/instance/${data.instanceId}`);
  },
  toTemplate: (data: { id: string | number; name: string }): Promise<any> => {
    return request.post(`/ec2instance/instance/to-template/${data.id}`, data);
  },
  modifySecurityGroups: (data: {
    instanceId: string | number;
    securityGroupIds: string[] | number[];
  }): Promise<any> => {
    return request.post('/ec2instance/instance/edit-security-group', data);
  },
  createByTemplate: (data: Param.ec2instanceCreateByTemplateReq): Promise<any> => {
    return request.post('/ec2instance/instance/create-by-template', data);
  },
  instanceTypeDetail: (data: string): Promise<any> => {
    return request.post(`/ec2instance/instance/type/details/${data}`);
  },
  imageDetail: (data: { image_des: string; region?: string }): Promise<any> => {
    return request.post(`/ec2instance/image/details/desc`, data);
  },
  imageDetailById: (imgId: string, region?: string): Promise<any> => {
    return request.post(`/ec2instance/image/details/${imgId}`, region ? { region } : {});
  },
  // 同步镜像
  syncImage: (data: { region: string }): Promise<any> => {
    return request.get(`/ec2instance/image/sync/${data.region}`, {
      timeout: 10 * 60 * 1000,
    });
  },
  regionList: (id: string): Promise<{ regions: string[] }> => {
    return request.get(`/ec2instance/region/list/${id}`);
  },
  // ec2读取远程文件内容
  readFile: (data: { instanceId: number | string; filePath: string }): Promise<any> => {
    return request.post('/ec2instance/ec2instance/readFile', data);
  },
  // ec2写入远程文件内容
  writeFile: (data: {
    instanceId: number | string;
    filePath: string;
    content: string;
    overwrite?: boolean; // 是否覆盖文件，默认 true
  }): Promise<any> => {
    return request.post('/ec2instance/ec2instance/writeFile', data);
  },
  // ec2创建远程文件或目录
  createFileOrDir: (data: {
    instanceId: number | string;
    remotePath: string;
    dir?: boolean; // 是否为目录
  }): Promise<any> => {
    return request.post('/ec2instance/ec2instance/mkPaths', data);
  },
  // ec2删除远程文件或目录
  deleteFileOrDir: (data: {
    instanceId: number | string;
    paths: string[];
    recursive?: boolean; // 是否递归删除 默认false
  }): Promise<any> => {
    return request.post('/ec2instance/ec2instance/deletePaths', data);
  },
  // ec2重命名远程文件或目录
  renameFileOrDir: (data: { instanceId: number | string; oldPath: string; newPath: string }): Promise<any> => {
    return request.post('/ec2instance/ec2instance/rename', data);
  },
  getEc2Metrics: (instance_id: string, data: { statMinutes: number }): Promise<any> => {
    return request.post(`/ec2instance/instance/ec2-metrics/${instance_id}`, data);
  },
};
// 开机模板
export const hostTemplate = {
  getList: (data: Param.hostTemplateGetListReq): Promise<any> => {
    return request.post('/cloud-template/list', data);
  },
  create: (data: Param.hostTemplateCreateReq): Promise<any> => {
    return request.post('/cloud-template', data);
  },
  update: (data: Param.hostTemplateUpdateReq): Promise<any> => {
    return request.post('/cloud-template/updata/' + data.id, data);
  },
  delete: (data: string): Promise<any> => {
    return request.post('/cloud-template/delete/' + data);
  },
  detail: (data: string): Promise<any> => {
    return request.post(`/cloud-template/${data}`);
  },
};
export const thirdData = {
  getList: (): Promise<any> => {
    return request.post('/third-data/list', {});
  },
};
// 客户端版本
export const version = {
  getList: (data: Param.versionGetListReq): Promise<any> => {
    return request.post('/client-version/list', data);
  },
  create: (data: Param.versionCreateReq): Promise<any> => {
    return request.post('/client-version', data);
  },
  update: (data: Param.versionUpdateReq): Promise<any> => {
    return request.post('/client-version/update/' + data.id, data);
  },
  needUpdate: (data: { version: string }): Promise<any> => {
    return request.post('/client-version/need-update', data);
  },
  detail: (data: string | number): Promise<any> => {
    return request.get('/client-version/details/' + data);
  },
  delete: (data: string | number): Promise<any> => {
    return request.post('/client-version/delete/' + data);
  },
};
// 云打包
export const builder = {
  getList: (data: Param.builderGetListReq): Promise<any> => {
    return request.post('/builder/builder/list', data);
  },
  create: (data: Param.builderCreateReq): Promise<any> => {
    return request.post('/builder/addBuilder', data);
  },
  update: (data: Param.builderUpdateReq): Promise<any> => {
    return request.post('/builder/update/builder/info', data);
  },
  delete: (data: { id: string | number }): Promise<any> => {
    return request.post('/builder/remove/' + data.id);
  },
  detail: (data: { id: string | number }): Promise<any> => {
    return request.get('/builder/builder/details/' + data.id);
  },
  addTask: (data: Param.builderAddTaskReq): Promise<any> => {
    return request.post('/builder/addTask', data);
  },
  // upload: (data: any): Promise<any> => {
  //   return request.post('/builder/upload', data);
  // },
  report: (data: Param.builderReportReq): Promise<any> => {
    return request.post('/builder/report', data);
  },
  log: (data: Param.builderLogReq): Promise<any> => {
    return request.post('/builder/log', data);
  },
  taskList: (data: Param.builderTaskListReq): Promise<any> => {
    return request.post('/builder/tasks/list', data);
  },
  stopTask: (data: { task_id: string | number; builder_id: string | number }): Promise<any> => {
    return request.post('/builder/stopTask', data);
  },
};
// 域名解析新接口
export const cloudflare = {
  // 创建域名
  createDomain: (data: { account_id: string | number; name: string }): Promise<any> => {
    return request.post('/cloudflare/domain/create', data);
  },
  // 刷新账户信息
  refreshAccount: (account_id: string | number): Promise<any> => {
    return request.post(`/cloudflare/refresh/account/${account_id}`);
  },
  // 创建DNS记录
  createDnsRecord: (data: Param.createDnsRecordReq): Promise<any> => {
    return request.post('/cloudflare/dns/create', data);
  },
  // 删除DNS记录
  deleteDnsRecord: (data: Param.deleteDnsRecordReq): Promise<any> => {
    return request.post(`/cloudflare/dns/delete`, data);
  },
  // 更新DNS记录
  updateDnsRecord: (data: Param.updateDnsRecordReq): Promise<any> => {
    return request.post(`/cloudflare/dns/update`, data);
  },
  // 获取域名列表
  getList: (data: Param.cloudflareGetListReq): Promise<any> => {
    return request.post('/cloudflare/domains/list', data);
  },
  // // 列出账户
  // getAccountList: (data: any): Promise<any> => {
  //   return request.post('/cloudflare/account/list', data);
  // },
  // // 删除Cloudflare账户
  // deleteCloudflare: (data: any): Promise<any> => {
  //   return request.post(`/cloudflare/account/delete`, data);
  // },
  // // 获取Cloudflare账户详情
  getCloudflareDetail: (data: { cfid: string }): Promise<any> => {
    return request.post(`/cloudflare/account/detail`, data);
  },
  // 设置SSL模式
  setSslMode: (data: Param.cloudflareSetSslModeReq): Promise<any> => {
    return request.post(`/cloudflare/ssl/mode`, data);
  },
  // 切换HTTPS
  toggleHttps: (data: Param.cloudflareToggleHttpsReq): Promise<any> => {
    return request.post(`/cloudflare/https/toggle`, data);
  },
  // 清除cloudflare缓存
  clearCache: (data: Param.cloudflareClearCacheReq): Promise<any> => {
    return request.post(`/cloudflare/cache/purge`, data);
  },
  // 创建客户端证书
  createClientCert: (data: Param.cloudflareCreateClientCertReq): Promise<any> => {
    return request.post(`/cloudflare/certificate/client/create`, data);
  },
  // 删除域名
  deleteDomain: (data: Param.cloudflareDeleteDomainReq): Promise<any> => {
    return request.post(`/cloudflare/domain/delete`, data);
  },
  // 批量设置ssl模式 https模式 waf规则模板
  setRuleSet: (data: Param.cloudflareSetRuleSetReq): Promise<any> => {
    return request.post('/cloudflare/bulk/setting', data);
  },
  batchApplyCertificate: (data: { account_id: number; enabled: boolean; zone_ids: string[] }): Promise<any> =>
    request.post('/cloudflare/certificate/batch/apply', data),
  getCertificateStatus: (params: { account_id: number | string; zone_id: string }): Promise<any> =>
    request.post('/cloudflare/certificate/status', params),
};

// CF规则集

export const cfRules = {
  // 设置WAF规则集
  setRuleSet: (data: Param.cfRulesSetRuleSetReq): Promise<any> => {
    return request.post('/cloudflare/waf/rule/set', data);
  },
  setRuleSets: (data: Param.cfRulesSetRuleSetsReq): Promise<any> => {
    return request.post('/cloudflare/waf/rule/sets', data);
  },
  // 更新WAF规则集
  updateRule: (data: Param.cfRulesSetRuleSetReq): Promise<any> => {
    return request.post('/cloudflare/waf/rule/update', data);
  },
  // 获取规则集列表
  getList: (data: Param.cfRulesGetListReq): Promise<any> => {
    return request.post('/cloudflare/waf/rule/list', data);
  },
  // 删除WAF规则集
  deleteRuleSet: (data: Param.cfRulesDeleteRuleSetReq): Promise<any> => {
    return request.post('/cloudflare/waf/rule/delete', data);
  },
};

//工作流
export const workflows = {
  // 搜索工作流运行记录
  searchRuns: (data: Param.workflowsSearchRunsReq): Promise<Param.workflowsSearchRunsResp> => {
    return request.post('/workflows/runs/search', data);
  },
  getRun: (runId: string): Promise<Param.workflowRunStatusResp> => {
    return request.get(`/workflows/runs/${runId}`);
  },
};
export const k8s = {
  getClusterList: (): Promise<any> => {
    return request.post(`/kubernetes/list-clusters`);
  },
  createCluster: (data: Param.createClusterReq): Promise<any> => {
    return request.post(`/kubernetes/create-cluster`, data);
  },
  getList: (data: { cluster_id: string }): Promise<any> => {
    return request.get(`/kubernetes/nodes/${data.cluster_id}`);
  },
  getNamespaces: (data: { cluster_id: string }): Promise<any> => {
    return request.get(`/kubernetes/namespaces/${data.cluster_id}`);
  },
  getPods: (data: { cluster_id: string; namespace: string }): Promise<any> => {
    return request.get(`/kubernetes/pods/${data.cluster_id}`, { params: { namespace: data.namespace } });
  },
  getServices: (data: { cluster_id: string; namespace: string }): Promise<any> => {
    return request.get(`/kubernetes/services/${data.cluster_id}`, { params: { namespace: data.namespace } });
  },
  getDeployments: (data: { cluster_id: string; namespace: string }): Promise<any> => {
    return request.get(`/kubernetes/deployments/${data.cluster_id}`, { params: { namespace: data.namespace } });
  },
  scaleDeployment: (data: {
    cluster_id: string;
    namespace: string;
    deployment_name: string;
    replicas: number;
  }): Promise<any> => {
    const namespace = encodeURIComponent(data.namespace);
    const deploymentName = encodeURIComponent(data.deployment_name);
    return request.post(`/kubernetes/deployments/${data.cluster_id}/${namespace}/${deploymentName}/scale`, {
      replicas: data.replicas,
    });
  },
  restartDeployment: (data: {
    cluster_id: string;
    namespace: string;
    deployment_name: string;
    reason?: string;
  }): Promise<any> => {
    const namespace = encodeURIComponent(data.namespace);
    const deploymentName = encodeURIComponent(data.deployment_name);
    return request.post(`/kubernetes/deployments/${data.cluster_id}/${namespace}/${deploymentName}/restart`, {
      reason: data.reason || '',
    });
  },
  getIngresses: (data: { cluster_id: string; namespace: string }): Promise<any> => {
    return request.get(`/kubernetes/ingresses/${data.cluster_id}`, { params: { namespace: data.namespace } });
  },
  getConfigMaps: (data: { cluster_id: string; namespace: string }): Promise<any> => {
    return request.get(`/kubernetes/configmaps/${data.cluster_id}`, { params: { namespace: data.namespace } });
  },
  getSecrets: (data: { cluster_id: string; namespace: string }): Promise<any> => {
    return request.get(`/kubernetes/secrets/${data.cluster_id}`, { params: { namespace: data.namespace } });
  },
  getPersistentVolumes: (data: { cluster_id: string }): Promise<any> => {
    return request.get(`/kubernetes/persistentvolumes/${data.cluster_id}`);
  },
  getPersistentVolumeClaims: (data: { cluster_id: string; namespace: string }): Promise<any> => {
    return request.get(`/kubernetes/persistentvolumeclaims/${data.cluster_id}`, {
      params: { namespace: data.namespace },
    });
  },

  deleteCluster: (cluster_id: string): Promise<any> => {
    return request.delete(`/kubernetes/cluster/${cluster_id}`);
  },
  addNodes: (data: Param.addNodesReq): Promise<any> => {
    return request.post(`/kubernetes/add-node`, data);
  },
  deleteNode: (cluster_id: string, node_name: string): Promise<any> => {
    return request.delete(`/kubernetes/node/${cluster_id}/${node_name}`);
  },
};

export const registry = {
  catalog: (data?: { limit?: number; last?: string }): Promise<any> => request.post('/registry/catalog', data ?? {}),
  tags: (data: { repository: string; limit?: number; last?: string }): Promise<any> =>
    request.post('/registry/tags', data),
  manifest: (data: { repository: string; reference: string }): Promise<any> => request.post('/registry/manifest', data),
  deleteManifest: (data: { repository: string; reference: string }): Promise<any> =>
    request.delete('/registry/manifest', { data }),
  deleteTag: (data: { repository: string; tag: string }): Promise<any> => request.delete('/registry/tag', { data }),
};

// 云主机监控
export const monitor = {
  getMetrics: (instanceId: string): Promise<any> => request.get(`/monitor/metrics/${instanceId}`),
  getRules: (data: {
    keyword?: string;
    instance_id?: string;
    enabled?: boolean;
    page?: number;
    pageSize?: number;
  }): Promise<any> => request.post('/monitor/list', data),
  createRule: (data: any): Promise<any> => request.post('/monitor', data),
  getRule: (id: number): Promise<any> => request.get(`/monitor/${id}`),
  updateRule: (id: number, data: any): Promise<any> => request.post(`/monitor/update/${id}`, data),
  deleteRule: (id: number): Promise<any> => request.post(`/monitor/delete/${id}`),
};

// Cloudflare Workers
export const cfWorker = {
  list: (account_id: number): Promise<any> => request.post('/cloudflare/worker/list', { account_id }),
  detail: (account_id: number, worker_id: string): Promise<any> =>
    request.post('/cloudflare/worker/detail', { account_id, worker_id }),
  deploy: (data: {
    account_id: number;
    worker_name: string;
    force_update?: boolean;
    worker?: { worker_content: string };
    pages?: {
      gitlab_repo: string;
      gitlab_branch?: string;
      gitlab_token: string;
      gitlab_assets_path?: string;
      html_handling?: string;
      not_found_handling?: string;
    };
  }): Promise<any> => request.post('/cloudflare/worker/deploy', data),
  delete: (account_id: number, worker_id: string, force?: boolean): Promise<any> =>
    request.post('/cloudflare/worker/delete', { account_id, worker_id, force }),
};

// AWS Amplify
export const amplify = {
  listApps: (data: { aws_account_id: number; region: string; nextToken?: string; maxResults?: number }): Promise<any> =>
    request.post('/amplify/apps/list', data),
  appDetail: (data: { aws_account_id: number; region: string; appId: string }): Promise<any> =>
    request.post('/amplify/app/detail', data),
  createApp: (data: any): Promise<any> => request.post('/amplify/app/create', data),
  createAppStream: (data: any, onMessage?: SseMessageHandler): Promise<any> =>
    postStream('/amplify/app/create', data, onMessage),
  createDomain: (data: any): Promise<any> => request.post('/amplify/domain/create', data),
  createDomainStream: (data: any, onMessage?: SseMessageHandler): Promise<any> =>
    postStream('/amplify/domain/create', { ...data, stream: true }, onMessage),
  listDomains: (data: {
    aws_account_id: number;
    region: string;
    appId: string;
    refresh?: boolean;
    nextToken?: string;
    maxResults?: number;
  }): Promise<any> => request.post('/amplify/domains/list', data),
  domainDetail: (data: { aws_account_id: number; region: string; appId: string; domainName: string }): Promise<any> =>
    request.post('/amplify/domain/detail', data),
  updateDomain: (data: any): Promise<any> => request.post('/amplify/domain/update', data),
  deleteDomain: (data: any): Promise<any> => request.post('/amplify/domain/delete', data),
  updateApp: (data: any): Promise<any> => request.post('/amplify/app/update', data),
  updateAppStream: (data: any, onMessage?: SseMessageHandler): Promise<any> =>
    postStream('/amplify/app/update', { ...data, stream: true }, onMessage),
  deleteApp: (data: { aws_account_id: number; region: string; appId: string }): Promise<any> =>
    request.post('/amplify/app/delete', data),
  listBranches: (data: { aws_account_id: number; region: string; appId: string }): Promise<any> =>
    request.post('/amplify/branches/list', data),
  createBranch: (data: any): Promise<any> => request.post('/amplify/branch/create', data),
  deleteBranch: (data: { aws_account_id: number; region: string; appId: string; branchName: string }): Promise<any> =>
    request.post('/amplify/branch/delete', data),
  listJobs: (data: { aws_account_id: number; region: string; appId: string; branchName: string }): Promise<any> =>
    request.post('/amplify/jobs/list', data),
};

// 资源空间
export const resourceSpaces = {
  list: (data: { rs_name?: string; rs_type?: string; page?: number; pageSize?: number }): Promise<any> =>
    request.post('/resource-spaces/list', data),
  distribute: (data: {
    resourceId: string;
    awsAccountId: number;
    region: string;
    cloudflareAccountId?: number;
    password?: string;
    expiration?: number;
    burnOnRead?: boolean;
  }): Promise<any> => request.post('/resource-spaces/distribute', data),
};

// ── 一键发布平台（release module） ────────────────────────────────────────────
export const releaseApi = {
  // ── 项目 CRUD ──────────────────────────────────────────────────────────────

  /** POST /release/projects — 创建项目，同时支持 GitLab 仓库和资源路径 */
  createProject: (data: {
    name: string;
    gitlab?: {
      gitlab_token: string;
      gitlab_repos: Array<{ repo_url: string; default_branch?: string }>;
    };
    resources?: string[];
    aws_account_id?: number;
    region?: string;
    cloudflare_account_id?: number;
  }): Promise<any> => request.post('/release/projects', data),

  /** GET /release/projects — 项目列表（分页） */
  listProjects: (params: { page?: number; size?: number }): Promise<any> =>
    request.get('/release/projects', { params }),

  /** GET /release/projects/:id — 项目详情（含 services、resources、latest_releases） */
  getProject: (id: number): Promise<any> => request.get(`/release/projects/${id}`),

  /** PATCH /release/projects/:id — 更新项目基本信息 */
  updateProject: (
    id: number,
    data: {
      name?: string;
      status?: string;
      aws_account_id?: number;
      region?: string;
      cloudflare_account_id?: number;
    }
  ): Promise<any> => request.patch(`/release/projects/${id}`, data),

  /** DELETE /release/projects — 批量删除项目（单个时传单元素数组） */
  deleteProjects: (ids: number[]): Promise<any> => request.delete('/release/projects', { data: { ids } }),

  // ── 服务管理 ───────────────────────────────────────────────────────────────

  /** POST /release/projects/:id/services — 新增服务 */
  createService: (
    id: number,
    data: {
      service_name: string;
      gitlab?: {
        gitlab_token?: string;
        gitlab_repos?: Array<{ repo_url: string; default_branch?: string }>;
      };
      resource_url?: string;
    }
  ): Promise<any> => request.post(`/release/projects/${id}/services`, data),

  /** PATCH /release/projects/:id/services/:serviceId — 更新服务资源路径 */
  updateService: (
    id: number,
    serviceId: string,
    data: {
      resource_url: string;
    }
  ): Promise<any> => request.patch(`/release/projects/${id}/services/${serviceId}`, data),

  /** DELETE /release/projects/:id/services — 批量删除服务 */
  deleteServices: (id: number, serviceIds: string[]): Promise<any> =>
    request.delete(`/release/projects/${id}/services`, { data: { ids: serviceIds } }),

  /** POST /release/projects/:id/services/batch-update-order — 批量更新服务排序 */
  batchUpdateServiceOrder: (id: number, services: Array<{ service_id: string; sort_order: number }>): Promise<any> =>
    request.post(`/release/projects/${id}/services/batch-update-order`, { services }),

  // ── 服务资源 ───────────────────────────────────────────────────────────────

  /** POST /release/projects/:id/services/:serviceId/resources — 为服务添加资源（amplify/cloudflare_worker 由发布流程生成，不可手动添加） */
  addResource: (
    id: number,
    serviceId: string,
    data: {
      resource_type: string;
      config_json?: Record<string, any>;
    }
  ): Promise<any> => request.post(`/release/projects/${id}/services/${serviceId}/resources`, data),

  /** DELETE /release/projects/:id/services/:serviceId/resources — 批量删除服务资源 */
  deleteResources: (id: number, serviceId: string, ids: string[]): Promise<any> =>
    request.delete(`/release/projects/${id}/services/${serviceId}/resources`, { data: { ids } }),

  /** PATCH /release/projects/:id/services/:serviceId/resources/:resourceId — 修改服务资源 */
  updateResource: (
    id: number,
    serviceId: string,
    resourceId: string,
    data: {
      resource_type?: string;
      config_json?: Record<string, any>;
    }
  ): Promise<any> => request.patch(`/release/projects/${id}/services/${serviceId}/resources/${resourceId}`, data),

  // ── 发布 ───────────────────────────────────────────────────────────────────

  /**
   * POST /release/projects/:id/services/release — 发布服务
   * service_id 支持：单个 service-1、逗号分隔 service-1,service-2、全部 all
   */
  releaseService: (id: number, serviceId: string): Promise<any> =>
    request.post(`/release/projects/${id}/services/release`, { service_id: serviceId }),

  /** GET /release/releases/:runId — 发布运行详情 */
  getRelease: (runId: number): Promise<any> => request.get(`/release/releases/${runId}`),

  /** GET /release/releases/:runId/steps — 发布步骤列表 */
  getReleaseSteps: (runId: number): Promise<any> => request.get(`/release/releases/${runId}/steps`),

  /** POST /release/releases/:runId/retry — 重试发布 */
  retryRelease: (runId: number): Promise<any> => request.post(`/release/releases/${runId}/retry`),
};

// ── Cloudflare Amplify 项目记录 ──────────────────────────────────────────────
export const cloudflareAmplifyProjects = {
  /** POST /cloudflare-amplify-projects — 创建项目记录 */
  create: (data: {
    name: string;
    description?: string;
    cloudflare_account_ids: number[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    frontend_app?: Record<string, any>[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    backend_app?: Record<string, any>[];
    bind_ip?: string;
    remark?: string;
  }): Promise<unknown> => request.post('/cloudflare-amplify-projects', data),

  /** GET /cloudflare-amplify-projects — 列表 */
  list: (params?: { page?: number; size?: number; name?: string }): Promise<unknown> =>
    request.get('/cloudflare-amplify-projects', { params }),

  /** GET /cloudflare-amplify-projects/:id — 详情 */
  detail: (id: number): Promise<unknown> => request.get(`/cloudflare-amplify-projects/${id}`),

  /** PATCH /cloudflare-amplify-projects/:id — 更新 */
  update: (
    id: number,
    data: {
      name?: string;
      description?: string;
      cloudflare_account_ids?: number[];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      frontend_app?: Record<string, any>[];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      backend_app?: Record<string, any>[];
      bind_ip?: string;
      remark?: string;
    }
  ): Promise<unknown> => request.patch(`/cloudflare-amplify-projects/${id}`, data),

  /** DELETE /cloudflare-amplify-projects — 批量删除 */
  delete: (ids: number[]): Promise<unknown> => request.delete('/cloudflare-amplify-projects', { data: { ids } }),
};

export type ForwardProxyStatus = {
  running: boolean;
  host: string;
  port: number;
  activeUsers: number;
  activeConnections: number;
};

export const forwardProxy = {
  getStatus: (): Promise<ForwardProxyStatus> => request.get('/forward-proxy/status'),
};

// S3 云存储接口（需要先配置 aws_s3 类型账号）
export const s3Storage = {
  // 列出对象，prefix 为目录前缀（以 / 结尾表示目录），返回 { key, type, size?, lastModified? }[]
  list: (params: { prefix?: string; limit?: number }): Promise<any> => request.get('/s3-storate/list', { params }),
  // 获取上传预签名 URL，前端直接 PUT 文件到此 URL
  presignUpload: (data: { key: string; contentType?: string; expires?: number }): Promise<string> =>
    request.post('/s3-storate/presign/upload', data),
  // 获取下载预签名 URL
  presignDownload: (params: { key: string; expires?: number }): Promise<string> =>
    request.get('/s3-storate/presign/download', { params }),
  // 删除对象
  deleteObject: (data: { key: string }): Promise<any> => request.delete('/s3-storate/object', { data }),
};
