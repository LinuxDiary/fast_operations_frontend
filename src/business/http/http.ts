// import request from '@/api/request'
import { apiClient as request } from './apiClient';

export type * from '@/api/type'
interface TaskListParams {
  page: number
  size: number
  client_id: number
}

class Http {
  getTemplateList = (data: any): Promise<any> => {
    return request.post('/template/list', data)
  }
  createTemlateList = (data: any): Promise<any> => {
    return request.post('/template', data)
  }
  updateTemlateList = (data: any): Promise<any> => {
    return request.post(`/template/update/${data.id}`, data)
  }
  deleteTemplateList = (data: any): Promise<any> => {
    return request.post(`/template/delete/${data}`)
  }
  getTemplateDetail = (data: any): Promise<any> => {
    return request.get(`/template/${data}`)
  }
  deleteTemplateFile = (data: any): Promise<any> => {
    return request.post(`/template/files/delete/${data.id}`, data)
  }
  deleteActionButtom = (data: any): Promise<any> => {
    return request.post(`/action-button/delete/${data}`)
  }
  cloneTemplate = (data: any): Promise<any> => {
    return request.post(`/template/clone/${data}`)
  }
  cloneProject = (data: any): Promise<any> => {
    return request.post(`/project/clone/${data}`)
  }
  cloneServer = (data: any): Promise<any> => {
    return request.post(`/host/clone/${data}`)
  }

  importTemplate = (formData: FormData): Promise<any> => {
    return request.post('/template/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  }
  importProject = (formData: FormData): Promise<any> => {
    return request.post('/project/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  }

  exportProject = (data: any): Promise<any> => {
    return request.post(`/project/export/${data}`, {}, { responseType: 'blob' })
  }
  exportTemplate = (data: any): Promise<any> => {
    return request.post(`/template/export/${data}`, {}, { responseType: 'blob' })
  }

  getProjectList = (data: any): Promise<any> => {
    return request.post('/project/list', data)
  }
  createProject = (data: any): Promise<any> => {
    return request.post('/project', data)
  }
  updateProject = (data: any): Promise<any> => {
    return request.post(`/project/update/${data.id}`, data)
  }
  deleteProject = (data: any): Promise<any> => {
    return request.post(`/project/delete/${data}`)
  }
  deleteProjectFile = (data: any): Promise<any> => {
    return request.post(`/project/files/delete/${data.id}`, data)
  }

  runProject = (data: any): Promise<any> => {
    return request.post(`/project/run/${data.id}`, data)
  }

  getServerList = (data: any): Promise<any> => {
    return request.post('/host/findByTags', data)
  }
  createServer = (data: any): Promise<any> => {
    return request.post('/host', data)
  }
  updateServer = (data: any): Promise<any> => {
    return request.post(`/host/update/${data.id}`, data)
  }
  deleteServer = (data: any): Promise<any> => {
    return request.post(`/host/delete/${data}`)
  }
  runScript = (data: any): Promise<any> => {
    return request.post(`/host/run/${data.id}`, { config_id: data.config_id })
  }

  getProject = (data: any): Promise<any> => {
    return request.get(`/project/${data}`)
  }

  createActionButtom = (data: any): Promise<any> => {
    return request.post(`/action-button`, data)
  }
  createActionScript = (data: any): Promise<any> => {
    return request.post(`/action-script`, data)
  }
  getActionButtom = (data: any): Promise<any> => {
    return request.get(`/action-button/${data.id}`)
  }

  updataActionButtom = (data: any): Promise<any> => {
    return request.post(`/action-button/update/${data.id}`, data)
  }

  updateScript = (data: any): Promise<any> => {
    return request.post(`/action-script/update/${data.id}`, data)
  }
  deleteScript = (data: any): Promise<any> => {
    return request.post(`/action-script/delete/${data}`)
  }
  getFileList = (data: any): Promise<any> => {
    return request.post(`/template/files/${data}`)
  }
  getProjectFileList = (data: any): Promise<any> => {
    return request.post(`/project/files/${data}`)
  }
  Login = (data: any): Promise<any> => {
    return request.post(`/login`, data)
  }
  getCommandLogs = (data: any): Promise<any> => {
    return request.post('/command-logs/list', data)
  }

  getCommandDetail = (data: any): Promise<any> => {
    return request.get(`/command-logs/${data}`)
  }

  //云主机
  getInstanceType = (): Promise<any> => {
    return request.get('/ec2instance/instance_type/list')
  }
  searchAmiList = (): Promise<any> => {
    return request.get('/ec2instance/ami')
  }
  // 安全组
  getSecurityGroups = (): Promise<any> => {
    return request.get('/ec2instance/security_groups/list')
  }
  // 子网
  getSubnets = (): Promise<any> => {
    return request.get('/ec2instance/subnets/list')
  }
  // 密钥对
  getKeyPairs = (): Promise<any> => {
    return request.get('/ec2instance/key-pairs/list')
  }
  // 创建密钥对
  createKeyPairs = (data: any): Promise<any> => {
    return request.post('/ec2instance/key-pairs/create', data)
  }

  // 创建云主机
  createCloudHost = (data: any): Promise<any> => {
    return request.post('/ec2instance', data)
  }
  // 更新云主机
  updateCloudHost = (data: any): Promise<any> => {
    return request.post(`/ec2instance/update/${data.id}`, data)
  }

  // 获取云主机
  getCloudHost = (data: any): Promise<any> => {
    return request.post(`/ec2instance/list`, data)
  }

  getAllTags = (): Promise<any> => {
    return request.get(`/host/allTags`)
  }

  // 启动主机
  startServer = (data: any): Promise<any> => {
    return request.post(`/ec2instance/instance/start`, data)
  }
  // 关闭主机
  stopServer = (data: any): Promise<any> => {
    return request.post(`/ec2instance/instance/stop`, data)
  }
  // 重启主机
  restartServer = (data: any): Promise<any> => {
    return request.post(`/ec2instance/instance/reboot`, data)
  }
  terminateServer = (data: any): Promise<any> => {
    return request.post(`/ec2instance/instance/terminate`, data)
  }

  // 刷新
  refreshServer = (data: any): Promise<any> => {
    return request.get(`/ec2instance/instance/${data}`)
  }

  /**
   * 上传模板文件
   * @param data 模板相关数据
   * @param file 要上传的文件
   * @returns Promise<any>
   */
  uploadTemplateList = (data: any, file: File): Promise<any> => {
    const formData = new FormData()
    formData.append('file', file)
    return request.post(`/template/upload/${data}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  }
  // 上传项目文件
  uploadProjectFile = (data: any, file: File): Promise<any> => {
    const formData = new FormData()
    formData.append('file', file)
    return request.post(`/project/upload/${data}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  }
  // 上传密钥文件
  uploadSecretKey = (data: any, file: File): Promise<any> => {
    const formData = new FormData()
    formData.append('file', file)
    return request.post(`/host/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  }

  batchUploadFile = (formData: any): Promise<any> => {
    return request.post(`/host/putfiles`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  }

  login = (data: any): Promise<any> => {
    return request.post('/login', data)
  }

  // 域名解析相关接口
  /**
   * 获取域名解析列表
   * @param data 查询参数
   * @returns Promise<any>
   */
  getDnsList = (data: any): Promise<any> => {
    return request.get('/dns/domains', data)
  }

  /**
   * 创建域名解析记录
   * @param data 域名解析数据
   * @returns Promise<any>
   */
  createDns = (data: any): Promise<any> => {
    return request.post('/dns', data)
  }

  /**
   * 更新域名解析记录
   * @param data 域名解析数据
   * @returns Promise<any>
   */
  updateDns = (data: any): Promise<any> => {
    return request.post(`/dns/update/${data.id}`, data)
  }

  /**
   * 删除域名解析记录
   * @param id 记录ID
   * @returns Promise<any>
   */
  deleteDns = (id: number): Promise<any> => {
    return request.post(`/dns/delete/${id}`)
  }

  /**
   * 获取域名解析记录详情
   * @param id 记录ID
   * @returns Promise<any>
   */
  getDnsDetail = (id: number): Promise<any> => {
    return request.get(`/dns/${id}`)
  }

  /**
   * 批量删除域名解析记录
   * @param ids 记录ID数组
   * @returns Promise<any>
   */
  batchDeleteDns = (ids: number[]): Promise<any> => {
    return request.post('/dns/batch-delete', { ids })
  }

  /**
   * 启用/禁用域名解析记录
   * @param data 包含id和status的对象
   * @returns Promise<any>
   */
  toggleDnsStatus = (data: { id: number; status: string }): Promise<any> => {
    return request.post(`/dns/toggle-status/${data.id}`, { status: data.status })
  }

  getTaskList = (): Promise<any> => {
    return request.get('/task/clients')
  }

  getDomainDetail = (domain: string): Promise<any> => {
    return request.get(`/dns/domains/${domain}`)
  }

  getDomainRecords = (domain: string): Promise<any> => {
    return request.get(`/dns/domains/${domain}/records`)
  }
  createDnsRecord = (domain: string, data: any): Promise<any> => {
    return request.post(`/dns/domains/${domain}/records`, data)
  }

  deleteDnsRecord = (domain: string, data: any): Promise<any> => {
    return request.delete(`/dns/domains/${domain}/records/${data}`)
  }
  updateDnsRecord = (domain: string, data: any): Promise<any> => {
    return request.put(`/dns/domains/${domain}/records/${data.id}`, data)
  }
  toggleDnsRecordStatus = (domain: string, data: any): Promise<any> => {
    return request.put(`/dns/domains/${domain}/records/${data.id}/toggle`, data)
  }

  // 执行任务
  execTask = (client_id: string, data: any): Promise<any> => {
    return request.post(`/task/cmd/${client_id}`, data)
  }

  // 获取任务列表
  getClientTaskList = (data: TaskListParams): Promise<any> => {
    return request.post('/task/tasks', data)
  }
}

export default new Http()
