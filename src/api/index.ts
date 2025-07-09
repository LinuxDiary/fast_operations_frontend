
// 路由:上传成本计划 post /Cost/upload
// 路由:查询成本计划 post /Cost/query

// 路由:获取成本曲线图 post /Cost/chart

// 路由:确认成本数据 post /Cost/confirm

// 路由:获取用户信息 post /info
// 路由:修改用户信息 post /update

// 路由:修改成本数据 post /Cost/update

import request from './request'
import * as T from './type'
export type * from './type'


export const getTemplateList = (data: any): Promise<any> => { return request.post('/template/list', data) }
export const createTemlateList = (data: any): Promise<any> => { return request.post('/template', data) }
export const updateTemlateList = (data: any): Promise<any> => { return request.post(`/template/update/${data.id}`, data) }
export const deleteTemplateList = (data: any): Promise<any> => { return request.post(`/template/delete/${data}`) }
export const getTemplateDetail = (data: any): Promise<any> => { return request.get(`/template/${data}`) }
export const deleteTemplateFile = (data: any): Promise<any> => { return request.post(`/template/files/delete/${data.id}`, data) }
export const deleteActionButtom = (data: any): Promise<any> => { return request.post(`/action-button/delete/${data}`) }
export const cloneTemplate = (data: any): Promise<any> => { return request.post(`/template/clone/${data}`) }
export const cloneProject = (data: any): Promise<any> => { return request.post(`/project/clone/${data}`) }
export const cloneServer = (data: any): Promise<any> => { return request.post(`/host/clone/${data}`) }

export const importTemplate = (formData: FormData): Promise<any> => {
  return request.post('/template/import',  formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}
export const importProject = (formData: FormData): Promise<any> => {
  return request.post('/project/import', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

export const exportProject = (data: any): Promise<any> => { return request.post(`/project/export/${data}`, {}, { responseType: 'blob' }) }
export const exportTemplate = (data: any): Promise<any> => { 
  return request.post(`/template/export/${data}`, {}, { responseType: 'blob' }) 
}

export const getProjectList = (data: any): Promise<any> => { return request.post('/project/list', data) }
export const createProject = (data: any): Promise<any> => { return request.post('/project', data) }
export const updateProject = (data: any): Promise<any> => { return request.post(`/project/update/${data.id}`, data) }
export const deleteProject = (data: any): Promise<any> => { return request.post(`/project/delete/${data}`) }
export const deleteProjectFile = (data: any): Promise<any> => { return request.post(`/project/files/delete/${data.id}`, data) }


export const runProject = (data: any): Promise<any> => { return request.post(`/project/run/${data.id}`, data) }

export const getServerList = (data: any): Promise<any> => { return request.post('/host/findByTags', data) }
export const createServer = (data: any): Promise<any> => { return request.post('/host', data) }
export const updateServer = (data: any): Promise<any> => { return request.post(`/host/update/${data.id}`, data) }
export const deleteServer = (data: any): Promise<any> => { return request.post(`/host/delete/${data}`) }
export const runScript = (data: any): Promise<any> => { return request.post(`/host/run/${data.id}`, { config_id: data.config_id }) }

export const getProject = (data: any): Promise<any> => { return request.get(`/project/${data}`) }

export const createActionButtom = (data: any): Promise<any> => { return request.post(`/action-button`, data) }
export const createActionScript = (data: any): Promise<any> => { return request.post(`/action-script`, data) }
export const getActionButtom = (data: any): Promise<any> => { return request.get(`/action-button/${data.id}`) }

export const updataActionButtom = (data: any): Promise<any> => { return request.post(`/action-button/update/${data.id}`, data) }

export const updateScript = (data: any): Promise<any> => { return request.post(`/action-script/update/${data.id}`, data) }
export const deleteScript = (data: any): Promise<any> => { return request.post(`/action-script/delete/${data}`) }
export const getFileList = (data: any): Promise<any> => { return request.post(`/template/files/${data}`) }
export const getProjectFileList = (data: any): Promise<any> => { return request.post(`/project/files/${data}`) }
// export const getProjectList = (data: any): Promise<any> => { return request.post('/project/list', data) }
// export const createProject = (data: any): Promise<any> => { return request.post('/project', data) }
// export const updateProject = (data: any): Promise<any> => { return request.post(`/project/${data.id}`, data) }
// export const deleteProject = (data: any): Promise<any> => { return request.post(`/project/delete/${data}`) }
export const Login = (data: any): Promise<any> => { return request.post(`/login`, data) }
export const getCommandLogs = (data: any): Promise<any> => { return request.post('/command-logs/list', data) }
export const getCommandDetail = (data: any): Promise<any> => { return request.get(`/command-logs/${data}`) }

//云主机
export const getInstanceType = (): Promise<any> => { return request.get('/ec2instance/instance_type/list') }
export const searchAmiList = (): Promise<any> => { return request.get('/ec2instance/ami') }
// 安全组
export const getSecurityGroups = (): Promise<any> => { return request.get('/ec2instance/security_groups/list') }
// 子网
export const getSubnets = (): Promise<any> => { return request.get('/ec2instance/subnets/list') }
// 密钥对
export const getKeyPairs = (): Promise<any> => { return request.get('/ec2instance/key-pairs/list') }
// 创建密钥对
export const createKeyPairs = (data: any): Promise<any> => { return request.post('/ec2instance/key-pairs/create', data) }

// 创建云主机
export const createCloudHost = (data: any): Promise<any> => { return request.post('/ec2instance', data) }

// 获取云主机
export const getCloudHost = (data: any): Promise<any> => { return request.post(`/ec2instance/list`,data) }

export const getAllTags = (): Promise<any> => { return request.get(`/host/allTags`) }

// 启动主机
export const startServer = (data: any): Promise<any> => { return request.post(`/ec2instance/instance/start`,data) }
// 关闭主机
export const stopServer = (data: any): Promise<any> => { return request.post(`/ec2instance/instance/stop`,data) }
// 重启主机
export const restartServer = (data: any): Promise<any> => { return request.post(`/ec2instance/instance/reboot`,data) }
export const terminateServer = (data: any): Promise<any> => { return request.post(`/ec2instance/instance/terminate`,data) }

// 刷新
export const refreshServer = (data: any): Promise<any> => { return request.get(`/ec2instance/instance/${data}`) }

/**
 * 上传模板文件
 * @param data 模板相关数据
 * @param file 要上传的文件
 * @returns Promise<any>
 */
export const uploadTemplateList = (data: any, file: File): Promise<any> => {
  const formData = new FormData();
  formData.append('file', file);
  return request.post(`/template/upload/${data}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
}
// 上传项目文件
export const uploadProjectFile = (data: any, file: File): Promise<any> => {
  const formData = new FormData();
  formData.append('file', file);
  return request.post(`/project/upload/${data}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
}
// 上传密钥文件
export const uploadSecretKey = (data: any, file: File): Promise<any> => {
  const formData = new FormData();
  formData.append('file', file);
  return request.post(`/host/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
}

export const batchUploadFile = (formData: any,): Promise<any> => {
  return request.post(`/host/putfiles`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
}

export const login = (data: any): Promise<any> => { return request.post('/login', data) }
// 用户列表
export const getUserList = (data: any): Promise<any> => { return request.post('/getUserList', data) }
// 创建用户
export const createUser = (data: any): Promise<any> => { return request.post('/createUser', data) }
// 修改用户
export const editUser = (data: any): Promise<any> => { return request.post('/editUser', data) }
// 用户详情
export const userDetail = (data: any): Promise<any> => { return request.post('/userDetail', data) }
// 用户二维码
export const getUserCaptchaQrCode = (data: any): Promise<any> => { return request.post('/getUserCaptchaQrCode', data) }
// 重置动态验证码
export const resetUserDynamicCode = (data: any): Promise<any> => { return request.post('/resetUserDynamicCode', data) }
//  修改用户状态
export const setUserStatus = (data: any): Promise<any> => { return request.post('/setUserStatus', data) }
//  为用户创建插件
export const createPlugin = (data: any): Promise<any> => { return request.post('/createPlugin', data) }
//  设置插件状态
export const setPluginStatus = (data: any): Promise<any> => { return request.post('/setPluginStatus', data) }
//  获取插件列表
export const getPluginList = (data: any): Promise<any> => { return request.post('/getPluginList', data) }
//  获取用户配置
export const getUserConfig = (data: any): Promise<any> => { return request.post('/getUserConfig', data) }
//  设置用户配置
export const setUserConfig = (data: any): Promise<any> => { return request.post('/setUserConfig', data) }
//  获取用户余额
export const getUserBalance = (data: any): Promise<any> => { return request.post('/getUserBalance', data) }
//  获取用户流水
export const getUserFlow = (data: any): Promise<any> => { return request.post('/getUserFlow', data) }
//  用户充值
export const rechargeUserBalance = (data: any): Promise<any> => { return request.post('/rechargeUserBalance', data) }
//  用户扣款
export const deductUserBalance = (data: any): Promise<any> => { return request.post('/deductUserBalance', data) }
//  查询用户计费模型
export const getUserModelPriceConfigList = (data: any): Promise<any> => { return request.post('/getUserModelPriceConfigList', data) }
//  设置用户计费模型
export const setUserModelPriceConfig = (data: any): Promise<any> => { return request.post('/setUserModelPriceConfig', data) }
//  删除用户计费模型
export const deleteUserModelPriceConfig = (data: any): Promise<any> => { return request.post('/deleteUserModelPriceConfig', data) }
//  查询模型价格列表
export const getModelPriceConfigList = (data: any): Promise<any> => { return request.post('/getModelPriceConfigList', data) }
//  创建模型价格
export const addModelPriceConfig = (data: any): Promise<any> => { return request.post('/addModelPriceConfig', data) }
//  修改模型价格
export const updateModelPriceConfig = (data: any): Promise<any> => { return request.post('/updateModelPriceConfig', data) }
//  删除模型价格
export const deleteModelPriceConfig = (data: any): Promise<any> => { return request.post('/deleteModelPriceConfig', data) }
//  获取账户列表
export const getPlatformKeyList = (data: any): Promise<any> => { return request.post('/getPlatformKeyList', data) }
//  修改账户状态
export const updatePlatformKeyStatus = (data: any): Promise<any> => { return request.post('/updatePlatformKeyStatus', data) }
//  创建账户
export const addPlatformKey = (data: any): Promise<any> => { return request.post('/addPlatformKey', data) }
//  修改账户
export const updatePlatformKey = (data: any): Promise<any> => { return request.post('/updatePlatformKey', data) }
//  删除账户
export const deletePlatformKey = (data: any): Promise<any> => { return request.post('/deletePlatformKey', data) }
//  添加账户余额
export const addPlatformKeyBalance = (data: any): Promise<any> => { return request.post('/addPlatformKeyBalance', data) }
//  扣除账户余额
export const deductPlatformKeyBalance = (data: any): Promise<any> => { return request.post('/deductPlatformKeyBalance', data) }
//  获取模型列表
export const getModelConfigList = (data: any): Promise<any> => { return request.post('/getModelConfigList', data) }
//  修改模型列表
export const updateModelConfig = (data: any): Promise<any> => { return request.post('/updateModelConfig', data) }
//  添加模型列表
export const createModelConfig = (data: any): Promise<any> => { return request.post('/createModelConfig', data) }
//  删除模型列表
export const deleteModelConfig = (data: any): Promise<any> => { return request.post('/deleteModelConfig', data) }
//  获取模型名称列表
export const getModelNameList = (data: any): Promise<any> => { return request.post('/getModelNameList', data) }
//  添加模型名称列表
export const addModelName = (data: any): Promise<any> => { return request.post('/addModelName', data) }
//  删除模型名称列表
export const deleteModelName = (data: any): Promise<any> => { return request.post('/deleteModelName', data) }
//  获取分流器列表
export const getPlatformKeySplitterList = (data: any): Promise<any> => { return request.post('/getPlatformKeySplitterList', data) }
//  添加分流器
export const addPlatformKeySplitter = (data: any): Promise<any> => { return request.post('/addPlatformKeySplitter', data) }
// 修改分流器
export const updatePlatformKeySplitter = (data: any): Promise<any> => { return request.post('/updatePlatformKeySplitter', data) }
// 修改分流器状态
export const updatePlatformKeySplitterStatus = (data: any): Promise<any> => { return request.post('/updatePlatformKeySplitterStatus', data) }
//  删除分流器
export const deletePlatformKeySplitter = (data: any): Promise<any> => { return request.post('/deletePlatformKeySplitter', data) }

//  清空分流器池子
export const clearPlatformKeySplitterPool = (data: any): Promise<any> => { return request.post('/clearPlatformKeySplitterPool', data) }

//  加载分流器
export const loadPlatformKeySplitter = (data: any): Promise<any> => { return request.post('/loadPlatformKeySplitter', data) }

//  退出登录
export const logout = (data: any): Promise<any> => { return request.post('/logout', data) }
//  获取登录信息
export const info = (data: any): Promise<any> => { return request.post('/info', data) }



//  获取AI配置
export const getAiConfigList = (data: any): Promise<any> => { return request.post('/getAiConfigList', data) }
//  修改AI配置
export const setAiConfig = (data: any): Promise<any> => { return request.post('/setAiConfig', data) }
//  获取配置列表
//  提示词预览
export const previewPrompt = (data: any): Promise<any> => { return request.post('/previewPrompt', data) }
//  创建模型配置
export const setModelConfig = (data: any): Promise<any> => { return request.post('/setModelConfig', data) }
//  设置插件AI配置
export const setPluginAiConfig = (data: any): Promise<any> => { return request.post('/setPluginAiConfig', data) }
//  给插件设置模型配置
export const setPluginModelConfig = (data: any): Promise<any> => { return request.post('/setPluginModelConfig', data) }
//  查询会话列表
export const getMessageList = (data: any): Promise<any> => { return request.post('/getMessageList', data) }
//  查询会话详情
export const getMessageDetail = (data: any): Promise<any> => { return request.post('/getMessageDetail', data) }
//  删除AI配置
export const deleteAiConfig = (data: any): Promise<any> => { return request.post('/deleteAiConfig', data) }
//  查询用户模型列表
export const getUserModelList = (data: any): Promise<any> => { return request.post('/getUserModelList', data) }
//  AI分流
export const getAiModelConfigList = (data?: any): Promise<any> => { return request.post('/getAiModelConfigList', data) }
//  设置模型配置
export const setAiModelConfig = (data?: any): Promise<any> => { return request.post('/setAiModelConfig', data) }
//  修改模型启用状态
export const setAiModelStatus = (data?: any): Promise<any> => { return request.post('/setAiModelStatus', data) }
//  删除模型配置
export const deleteAiModel = (data?: any): Promise<any> => { return request.post('/deleteAiModel', data) }

//  增加余额
export const addAiModelBalance = (data?: any): Promise<any> => { return request.post('/addAiModelBalance', data) }
//  删除插件
export const deletePlugin = (data?: any): Promise<any> => { return request.post('/deletePlugin', data) }
//  删除账号
export const deleteUser = (data?: any): Promise<any> => { return request.post('/deleteUser', data) }
//  报表查询
export const getUserConsumption = (data?: any): Promise<any> => { return request.post('/getUserConsumption', data) }
//  报表小时查询
export const getUserConsumptionHH = (data?: any): Promise<any> => { return request.post('/getUserConsumptionHH', data) }
//  修改用户密码
export const setUserPassword = (data?: any): Promise<any> => { return request.post('/setUserPassword', data) }
// 获取AIkey列表
export const getAiKeysList = (data?: any): Promise<any> => { return request.post('/getAiKeysList', data) }
// 配置列表
export const setAiKeysList = (data?: any): Promise<any> => { return request.post('/setAiKeysList', data) }
// 删除AI 配置列表
export const deleteAiKeysList = (data?: any): Promise<any> => { return request.post('/deleteAiKeysList', data) }
// AI 配置添加账户余额
export const addAiKeysBalance = (data?: any): Promise<any> => { return request.post('/addAiKeysBalance', data) }
// 修改AI Key配置状态
export const setAiKeysStatus = (data?: any): Promise<any> => { return request.post('/setAiKeysStatus', data) }
// 线路配置
export const getAiModeList = (data?: any): Promise<any> => { return request.post('/getAiModeList', data) }

// 新增会话分支
export const createSession = (data?: any): Promise<any> => { return request.post('/createSession', data) }
// 发送消息
export const testSendMessage = (data?: any): Promise<any> => { return request.post('/testSendMessage', data) }
// 获取用户会话列表
export const getUserSessionList = (data?: any): Promise<any> => { return request.post('/getUserSessionList', data) }
// 获取用户会话列表ES
export const getUserSessionListES = (data?: any): Promise<any> => { return request.post('/getUserSessionListES', data) }

// 获取用户tonken
export const getUserTokenFlow = (data?: any): Promise<any> => { return request.post('/getUserTokenFlow', data) }
//获取客户端配置列表
export const getClientConfigList = (data?: any): Promise<any> => { return request.post('/client/getClientList', data) }
//保存客户端配置
export const setClientConfig = (data?: any): Promise<any> => { return request.post('/saveClient', data) }
//获取客户端服务器列表
export const getClientServerList = (data?: any): Promise<any> => { return request.post('/getClientServerList', data) }
//保存客户端模板
export const setClientTemplate = (data?: any): Promise<any> => { return request.post('/saveClientTemplate', data) }
//获取客户端模板
export const getClientTemplate = (data?: any): Promise<any> => { return request.post('/getClientTemplate', data) }
//修改客户模板状态
export const setClientTemplateStatus = (data?: any): Promise<any> => { return request.post('/changeClientTemplateStatus', data) }
//给客户端服务器发送指令
export const sendClientServerCommand = (data?: any): Promise<any> => { return request.post('/sendClientServerInstruction', data) }
//获取客户端服务器指令列表
export const getClientServerCommandList = (data?: any): Promise<any> => { return request.post('/getClientServerInstructionList', data) }

//获取token列表

// 域名解析相关接口
/**
 * 获取域名解析列表
 * @param data 查询参数
 * @returns Promise<any>
 */
export const getDnsList = (data: any): Promise<any> => { return request.post('/dns/list', data) }

/**
 * 创建域名解析记录
 * @param data 域名解析数据
 * @returns Promise<any>
 */
export const createDns = (data: any): Promise<any> => { return request.post('/dns', data) }

/**
 * 更新域名解析记录
 * @param data 域名解析数据
 * @returns Promise<any>
 */
export const updateDns = (data: any): Promise<any> => { return request.post(`/dns/update/${data.id}`, data) }

/**
 * 删除域名解析记录
 * @param id 记录ID
 * @returns Promise<any>
 */
export const deleteDns = (id: number): Promise<any> => { return request.post(`/dns/delete/${id}`) }

/**
 * 获取域名解析记录详情
 * @param id 记录ID
 * @returns Promise<any>
 */
export const getDnsDetail = (id: number): Promise<any> => { return request.get(`/dns/${id}`) }

/**
 * 批量删除域名解析记录
 * @param ids 记录ID数组
 * @returns Promise<any>
 */
export const batchDeleteDns = (ids: number[]): Promise<any> => { return request.post('/dns/batch-delete', { ids }) }

/**
 * 启用/禁用域名解析记录
 * @param data 包含id和status的对象
 * @returns Promise<any>
 */
export const toggleDnsStatus = (data: { id: number, status: string }): Promise<any> => { return request.post(`/dns/toggle-status/${data.id}`, { status: data.status }) }
export const getTokenList = (data?: any): Promise<any> => { return request.post('/getUserTokenStatisticsList', data) }
//获取会话创建列表
export const getSessionCreateList = (data?: any): Promise<any> => { return request.post('/getUserSessionStatisticsList', data) }
// 获取消息列表
export const getUserMessageList = (data?: any): Promise<any> => { return request.post('/getUserMessageList', data) }
// 当前提示词预览
export const getPreviewModelConfig = (data?: any): Promise<any> => { return request.post('/previewModelConfig', data) }
// 发起会话
export const createMessage = (data?: any): Promise<any> => { return request.post('/conversation', data) }
//获取用户模型配置及提示词预览
export const getUserModelConfig = (data?: any): Promise<any> => { return request.post('/getUserModelConfig', data) }
//发起会话
export const createSessionByUser = (data?: any): Promise<any> => { return request.post('/conversation', data) }
//发起会话分支
export const conversationBranch = (data?: any): Promise<any> => { return request.post('/conversationBranch', data) }
// 删除客户端
export const deleteClient = (data?: any): Promise<any> => { return request.post('/deleteClient', data) }
// 删除客户端模板
export const deleteClientTemplate = (data?: any): Promise<any> => { return request.post('/deleteClientTemplate', data) }
// 客户端开机/关机/重启
export const getToggleClientPower = (data?: any): Promise<any> => { return request.post('/toggleClientPower', data) }

//上传图片
export const upload = (file: any): Promise<any> => { return request.post("/upload", file) };
//创建文件夹
export const editDir = (data: any): Promise<any> => { return request.post("/resource/createDir", data) };

//获取资源管理列表
export const queryResourceList = (data: any): Promise<any> => { return request.post("/resource/queryResourceList", data) }

//删除资源
export const deleteResource = (data: any): Promise<any> => { return request.post("/resource/deleteResource", data) }

//客户端详情
export const getClientInfo = (data: string): Promise<any> => { return request.post(`/getClientList/${data}`) }

//云函数列表
export const queryCloudFuncList = (data: any): Promise<any> => { return request.post("/cloudfunc/queryCloudFuncList", data) }

// 复制模型
export const cloneModelConfig = (data: any): Promise<any> => { return request.post("/cloneModelConfig", data) }


// 获取客户端的会话统计

export const getClientSessionStatistics = (data: any): Promise<any> => { return request.post("/getClientSessionStatisticsList", data) }


// 获取客户端调用模板管理
export const getCallTemplateList = (data: any): Promise<any> => { return request.post("/getCallTemplateList", data) }

// 保存客户端调用模板管理
export const saveCallTemplateList = (data: any): Promise<any> => { return request.post("/saveCallTemplateList", data) }

// 删除客户端调用模板管理
export const destroyCallTemplateList = (data: any): Promise<any> => { return request.post("/destroyCallTemplateList", data) }


// 回访配置
export const getFollowUpList = (data: any): Promise<any> => { return request.post("/FollowUp/getFollowUpList", data) }
export const setFollowUp = (data: any): Promise<any> => { return request.post("/FollowUp/setFollowUp", data) }
export const deleteFollowUp = (data: any): Promise<any> => { return request.post("/FollowUp/deleteFollowUp", data) }
export const getFollowUpDetail = (data: any): Promise<any> => { return request.post("/FollowUp/getFollowUpDetail", data) }

// 模型配置详情
export const getModelConfigDetail = (data?: any): Promise<any> => { return request.post('/getModelConfigDetail', data) }

// 给客户端发消息
export const sendMessageToClient = (data?: any): Promise<any> => { return request.post('/sendMessageToClient', data) }
// 查询提示词
export const getUserMessageListSystemPrompt = (data?: any): Promise<any> => { return request.post('/getUserMessageListSystemPrompt', data) }

// 查询回访内容
export const getFollowUpStatus = (data?: any): Promise<any> => { return request.post('/getFollowUpStatus', data) }

// 会话详情
export const getSessionDetail = (data?: any): Promise<any> => { return request.post('/getSessionDetail', data) }

// 系统配置
export const getSystemConfig = (data?: any): Promise<any> => { return request.post('/querySystemConfigList', data) }
export const addSystemConfig = (data?: any): Promise<any> => { return request.post('/createSystemConfig', data) }
export const upSystemConfig = (data?: any): Promise<any> => { return request.post('/updateSystemConfig', data) }

export const delSystemConfig = (data?: any): Promise<any> => { return request.post('/deleteSystemConfig', data) }



// 复制客户端
export const getCopyClient = (data?: any): Promise<any> => { return request.post('/client/copyClient', data) }


// 获取客户端类型列表
export const getClientTypeList = (data?: any): Promise<any> => { return request.post('/client/getClientTemplateType', data) }

// 获取客户端状态列表
export const getClientsStatus = (data?: any): Promise<any> => { return request.post('/client/getClientsStatus', data) }

// 根据用户id查询客户端列表

export const getClientListByUserIds = (data?: any): Promise<any> => { return request.post('/client/getClientListByUserIds', data) }

// 复制回访配置
export const getCopyFollowUp = (data?: any): Promise<any> => { return request.post('/FollowUp/copyFollowUp', data) }

// 私有化变量配置
// 查询变量列表
export const getVariableList = (data?: any): Promise<any> => { return request.post('/variable/list', data) }

// 删除变量
export const deleteVariable = (data?: any): Promise<any> => { return request.post('/variable/delete', data) }

// 设置变量
export const updateVariable = (data?: any): Promise<any> => { return request.post('/variable/update', data) }

// 变量详情
export const detailVariable = (data?: any): Promise<any> => { return request.post('/variable/detail', data) }

// 变量快速填写
export const quickFillVariable = (data?: any): Promise<any> => { return request.post('/variable/quickFill', data) }

//通知公告
export const getAnnouncementList = (data?: any): Promise<any> => { return request.post('/announcement/list', data) }
export const createAnnouncement = (data?: any): Promise<any> => { return request.post('/announcement/create', data) }
export const updateAnnouncement = (data?: any): Promise<any> => { return request.post('/announcement/update', data) }
export const deleteAnnouncement = (data?: any): Promise<any> => { return request.post('/announcement/delete', data) }
export const getAnnouncementDetail = (data?: any): Promise<any> => { return request.post('/announcement/detail', data) }


//更新客户端服务器
export const clientServerUpdate = (data?: any): Promise<any> => { return request.post('/sendClientServerUpdate', data) }
//重启客户端服务器
export const clientServerRestart = (data?: any): Promise<any> => { return request.post('/sendClientServerRestart', data) }


// 服务器列表分组
export const getClientServerGroupList = (data?: any): Promise<any> => { return request.post('/clientServerGroup/list', data) }
export const getClientServerGroupCreate = (data?: any): Promise<any> => { return request.post('/clientServerGroup/create', data) }
export const getClientServerGroupUpdate = (data?: any): Promise<any> => { return request.post('/clientServerGroup/update', data) }
export const getClientServerGroupDelete = (data?: any): Promise<any> => { return request.post('/clientServerGroup/delete', data) }
export const getClientServerGroupDetail = (data?: any): Promise<any> => { return request.post('/clientServerGroup/detail', data) }

// 批量设置回访
export const batchSetClientFollowup = (data?: any): Promise<any> => { return request.post('/batchSetClientFollowup', data) }
// 批量设置分组服务器
export const batchSetClientServerGroup = (data?: any): Promise<any> => { return request.post('/batchSetClientServerGroup', data) }

//客户端服务器编辑
export const editClientServer = (data?: any): Promise<any> => { return request.post('/editClientServer', data) }


// 菜单模块
export const getMenuList = (data?: any): Promise<any> => { return request.post('/menu/getAllMenu', data) }
export const getMenuCreate = (data?: any): Promise<any> => { return request.post('/menu/create', data) }
export const getMenuUpdate = (data?: any): Promise<any> => { return request.post('/menu/update', data) }
export const getMenuDelete = (data?: any): Promise<any> => { return request.post('/menu/delete', data) }

// 按钮模块
export const getButtonRoleList = (data?: any): Promise<any> => { return request.post('/button/list', data) }
export const getButtonRoleCreate = (data?: any): Promise<any> => { return request.post('/button/create', data) }
export const getButtonRoleUpdate = (data?: any): Promise<any> => { return request.post('/button/update', data) }
export const getButtonRoleDelete = (data?: any): Promise<any> => { return request.post('/button/delete', data) }



//获取转速统计
export const getRPMStatistics = (data: any): Promise<any> => { return request.post("/getUserRPMStatisticsList", data) }

// 角色模块
export const getRoleList = (data?: any): Promise<any> => { return request.post('/role/list', data) }
export const getRoleCreate = (data?: any): Promise<any> => { return request.post('/role/create', data) }
export const getRoleDelete = (data?: any): Promise<any> => { return request.post('/role/delete', data) }
export const getBindRoleMenu = (data?: any): Promise<any> => { return request.post('/role/updateMenu', data) }
export const getBindRoleMenuCodes = (data?: any): Promise<any> => { return request.post('/user/menuCodes', data) }

// 账号管理
export const getAdminList = (data?: any): Promise<any> => { return request.post('/getAdminList', data) }
export const deleteAdmin = (data?: any): Promise<any> => { return request.post('/deleteAdmin', data) }
export const createAdmin = (data?: any): Promise<any> => { return request.post('/createAdmin', data) }
export const updateAdmin = (data?: any): Promise<any> => { return request.post('/updateAdmin', data) }
export const getAdminInfo = (data?: any): Promise<any> => { return request.post('/getAdminInfo', data) }

// 获取用户菜单
export const getUserMenu = (data?: any): Promise<any> => { return request.post('/user/menu', data) }

//获取验证二维码
export const getQrCode = (data?: any): Promise<any> => { return request.post('/getCaptchaQrCode', data) }

//绑定和解绑
export const isBindCaptcha = (data?: any): Promise<any> => { return request.post('/updateCaptcha', data) }

//白名单
export const getWhiteList = (data?: any): Promise<any> => { return request.post('/ipAddress/list', data) }
export const addWhiteList = (data?: any): Promise<any> => { return request.post('/ipAddress/add', data) }
export const delWhiteList = (data?: any): Promise<any> => { return request.post('/ipAddress/delete', data) }

export const updateWhiteList = (data?: any): Promise<any> => { return request.post('/ipAddress/update', data) }

// 设置客户端会话价格
export const getClientSessionPrice = (data?: any): Promise<any> => { return request.post('/clientPrice', data) }
export const setClientSessionPrice = (data?: any): Promise<any> => { return request.post('/clientPrice/update', data) }



// 缓存迁移
export const getCacheMigrate = (data?: any): Promise<any> => { return request.post('/cache/migrate', data) }

// 初始化
export const getInitialize = (data?: any): Promise<any> => { return request.post('/initialize', data) }

// 浅更新
export const getShallowUpdate = (data?: any): Promise<any> => { return request.post('/shallowUpdate', data) }

// 导入菜单
export const permissionImportMenu = (data?: any): Promise<any> => { return request.post('/permission/importMenu', data) }
// 导出菜单
export const permissionExportMenu = (data?: any): Promise<any> => { return request.post('/permission/exportMenu', data) }

// 导入按钮
export const permissionImportButton = (data?: any): Promise<any> => { return request.post('/permission/importButton', data) }
// 导出按钮
export const permissionExportButton = (data?: any): Promise<any> => { return request.post('/permission/exportButton', data) }

// 根据id查询会话id
export const getUsersSessionId = (data?: any): Promise<any> => { return request.post('/users/sessionId', data) }

// 系统操作日志
export const getSystemLogList = (data?: any): Promise<any> => { return request.post('/systemLog/list', data) }

// 动态统计
export const getDynamicStatistics = (data?: any): Promise<any> => { return request.post('/dynamicStatistic/list', data) }
export const addDynamicStatistics = (data?: any): Promise<any> => { return request.post('/dynamicStatistic/add', data) }
export const updateDynamicStatistics = (data?: any): Promise<any> => { return request.post('/dynamicStatistic/update', data) }
export const deleteDynamicStatistics = (data?: any): Promise<any> => { return request.post('/dynamicStatistic/delete', data) }

// 批量设置调用方式
export const batchSetClientCallTemplate = (data?: any): Promise<any> => { return request.post('/batchSetClientCallTemplate', data) }
// 导出系统配置
export const exportSystemConfig = (data?: any): Promise<any> => { return request.post('/exportSystemConfig', data) }

// 获取客户端数量类型
export const getClientCountType = (data?: any): Promise<any> => { return request.post('/client/getClientTemplateTypeByUser', data) }

// 获取用户客户端数量
export const getUserClientCount = (data?: any): Promise<any> => { return request.post('/client/getUserByTemplateType', data) }

// 获取消息队列
export const getAllAppInstance = (data?: any): Promise<any> => { return request.post('/getAllAppInstance', data) }
// 暂停消息队列
export const pauseConsumer = (data?: any): Promise<any> => { return request.post('/pauseConsumer', data) }
// 启动消息队列
export const resumeConsumer = (data?: any): Promise<any> => { return request.post('/resumeConsumer', data) }
// 设置用户信用额度
export const setUserCredit = (data?: any): Promise<any> => { return request.post('/setUserCredit', data) }
// 根据name获取系统配置
export const findSystemConfigByName = (data?: any): Promise<any> => { return request.post('/findSystemConfigByName', data) }
// 导出用户流水
export const exportUserFlow = (data?: any): Promise<any> => { return request.post('/exportUserFlow', data, { responseType: "blob" }) }
// 导出用户token流水
export const exportUserTokenFlow = (data?: any): Promise<any> => { return request.post('/exportUserTokenFlow', data, { responseType: "blob" }) }

// 消息队列统计
export const getServerStatList = (data?: any): Promise<{ list: { name: string; list: { minute_interval: string; success_count: number; failed_count: number; server_name: string; total_count: number }[] }[] }> => { return request.post('/getServerStatList', data) }

// 清理会话列表
export const clearUserSessionList = (data?: any): Promise<any> => { return request.post('/clearUserSessionList', data) }
// 登出用户
export const getUserLogout = (data?: any): Promise<any> => { return request.post('/userLogout', data) }
// 同步会话数据到opensearch
export const syncSessionList = (data?: any): Promise<any> => { return request.post('/syncSessionList', data, { timeout: 1000 * 60 * 5 }) }
// 获取用户标签
export const getSessionTags = (data?: any): Promise<any> => { return request.post('/getSessionTags', data) }
// 获取admin标题
export const getAdminPlatformTitle = (data?: any): Promise<any> => { return request.post('/getAdminPlatformTitle', data) }
// 黑名单
export const getBlackList = (data?: any): Promise<any> => { return request.post('/blackIpList', data) }

export const editBlackIp = (data?: any): Promise<any> => { return request.post('/editBlackIp', data) }

export const delBlackIp = (data?: any): Promise<any> => { return request.post('/delBlackIp', data) }

export const addBlackIp = (data?: any): Promise<any> => { return request.post('/addBlackIp', data) }

// 用户会话统计折线图
export const getUserSessionStatistics = (data?: any): Promise<any> => { return request.post('/getUserSessionStatistics', data) }
// 清除缓存
export const clearFollowUpCache = (data?: any): Promise<any> => { return request.post('/client/clearFollowUpCache', data) }


// 团队快捷回复列表
export const getTeamQuickReplyList = (data?: any): Promise<any> => { return request.post('/quick_reply/list', data) }

// 团队快捷回复列表增加
export const addTeamQuickReply = (data?: any): Promise<any> => { return request.post('/quick_reply/add', data) }

// 团队快捷回复列表删除
export const deleteTeamQuickReply = (data?: any): Promise<any> => { return request.post('/quick_reply/del', data) }

// 团队快捷回复列表修改
export const updateTeamQuickReply = (data?: any): Promise<any> => { return request.post('/quick_reply/edit', data) }

// 团队快捷回复分类
export const getTeamQuickReplyCategory = (data?: any): Promise<any> => { return request.post('/quick_reply/category', data) }


// 坐席快捷回复列表
export const getSeatsQuickReplyList = (data?: any): Promise<any> => { return request.post('/cs_quick_reply/list', data) }

// 坐席快捷回复列表增加
export const addSeatsQuickReply = (data?: any): Promise<any> => { return request.post('/cs_quick_reply/add', data) }

// 坐席快捷回复列表删除
export const deleteSeatsQuickReply = (data?: any): Promise<any> => { return request.post('/cs_quick_reply/del', data) }

// 坐席快捷回复列表修改
export const updateSeatsQuickReply = (data?: any): Promise<any> => { return request.post('/cs_quick_reply/edit', data) }

// 坐席
export const getCustomerServiceList = (data?: any): Promise<any> => { return request.post('/customer_service/list', data) }
export const getCustomerServiceAdd = (data?: any): Promise<any> => { return request.post('/customer_service/add', data) }
export const getCustomerServiceEdit = (data?: any): Promise<any> => { return request.post('/customer_service/edit', data) }
export const getCustomerServiceDel = (data?: any): Promise<any> => { return request.post('/customer_service/del', data) }
export const getCustomerServiceForceLogout = (data?: any): Promise<any> => { return request.post('/customer_service/forceLogout', data) }


// 客服端版本列表
export const clientVersionList = (data?: any): Promise<any> => { return request.post('/clientVersionList', data) }

// 客服端版本新增
export const clientVersionAdd = (data?: any): Promise<any> => {
  return request.post('/clientVersionAdd', data, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}
// 客服端版本修改
export const clientVersionEdit = (data?: any): Promise<any> => { return request.post('/clientVersionEdit', data) }
// 客服端版本删除
export const clientVersionDel = (data?: any): Promise<any> => { return request.post('/clientVersionDel', data) }

// 坐席动态验证码
export const clientDynamicCode = (data?: any): Promise<any> => { return request.post('/cs/getCaptchaQrCode', data) }
// 重置坐席动态验证码
export const clientDynamicCodeReset = (data?: any): Promise<any> => { return request.post('/customer_service/resetSecret', data) }

// 获取会话ai状态
export const getAiStatus = (data?: any): Promise<any> => { return request.post('/aiStatus', data) }
// 暂停会话ai功能
export const getPauseAi = (data?: any): Promise<any> => { return request.post('/pauseAi', data) }
// 删除实例
export const deleteAppInstance = (data?: any): Promise<any> => { return request.post('/deleteAppInstance', data) }


// 翻译管理
export const getTranslateList = (data?: any): Promise<any> => { return request.post('/translateConfig/list', data) }

export const getTranslateAdd = (data?: any): Promise<any> => { return request.post('/translateConfig/add', data) }

export const getTranslateEdit = (data?: any): Promise<any> => { return request.post('/translateConfig/edit', data) }

export const getTranslateDel = (data?: any): Promise<any> => { return request.post('/translateConfig/del', data) }

// 获取动态码列表
export const getDynamicCodeList = (data?: any): Promise<any> => { return request.get('/getCaptchas', data) }

// 充值活动
export const getRechargeActivityList = (data?: any): Promise<any> => { return request.post('/recharge_activity/list', data) }

export const getRechargeActivityAdd = (data?: any): Promise<any> => { return request.post('/recharge_activity/create', data) }

export const getRechargeActivityEdit = (data?: any): Promise<any> => { return request.post('/recharge_activity/update', data) }

export const getRechargeActivityDel = (data?: any): Promise<any> => { return request.post('/recharge_activity/delete', data) }

// 充值订单
export const getRechargeOrderList = (data?: any): Promise<any> => { return request.post('/recharge_order/list', data) }

// 手动创建充值订单
export const getRechargeOrderAdd = (data?: any): Promise<any> => { return request.post('/recharge_order/manualCreate', data) }
// 手动完成订单
export const getRechargeOrderFinish = (data?: any): Promise<any> => { return request.post('/recharge_order/finish', data) }

// 获取用户活动充值组名
export const getRechargeGroupName = (data?: any): Promise<any> => { return request.post('/recharge_activity/groups', data) }

// 用户管理控制动态验证码
export const enableDoubleSecurity = (data?: any): Promise<any> => { return request.post('/enableDoubleSecurity', data) }

// 获取动态验证码文件
export const getSysCaptchaCode = (data?: any): Promise<any> => { return request.post('/getSysCaptchaCode', data) }

// 兑换汇率
export const getExchangeRateList = (data?: any): Promise<any> => { return request.post('/exchange/rate/list', data) }
export const getExchangeRateUpdate = (data?: any): Promise<any> => { return request.post('/exchange/rate/save', data) }
// 批量删除兑换汇率
export const getExchangeRateDel = (data?: any): Promise<any> => { return request.post('/exchange/rate/delete', data) }
// 批量更新兑换汇率状态
export const getExchangeRatebatchUpdateStatus = (data?: any): Promise<any> => { return request.post('/exchange/rate/batchUpdateStatus', data) }

// 用户点数列表
export const exchangePointsList = (data?: any): Promise<any> => { return request.post('/exchange/points/list', data) }

// 用户兑换记录列表
export const exchangeRecordList = (data?: any): Promise<any> => { return request.post('/exchange/record/list', data) }

// 用户消费点数列表
export const exchangeConsumptionList = (data?: any): Promise<any> => { return request.post('/exchange/consumption/list', data) }

// es会话查询
export const esSessionList = (data?: any): Promise<any> => { return request.post('/esSessionList', data) }

// 创建群聊任务
export const groupChatCreate = (data?: any): Promise<any> => { return request.post('/groupChat/create', data) }

// 群聊任务列表
export const groupChatList = (data?: any): Promise<any> => { return request.post('/groupChat/list', data) }

// 删除群聊任务
export const groupChatDelete = (data?: any): Promise<any> => { return request.post('/groupChat/delete', data) }

// 暂停群聊任务
export const groupChatPause = (data?: any): Promise<any> => { return request.post('/groupChat/pause', data) }

// 恢复群聊任务
export const groupChatResume = (data?: any): Promise<any> => { return request.post('/groupChat/resume', data) }

// 任务进度
export const groupChatProgress = (data?: any): Promise<any> => { return request.post('/groupChat/progress', data) }

// 增加用户客户端会话数量
export const addUserSessionNum = (data?: any): Promise<any> => { return request.post('/addUserSessionNum', data) }
// 减少用户客户端会话数量
export const deductUserSessionNum = (data?: any): Promise<any> => { return request.post('/deductUserSessionNum', data) }

// 修改用户客户端VIP天数
export const changeUserVipDays = (data?: any): Promise<any> => { return request.post('/changeUserVipDays', data) }

// 转换
export const balanceConvertPoints = (data?: any): Promise<any> => { return request.post('/balance/convertPoints', data) }

// 会话详情
export const sessionDetails = (data?: any): Promise<any> => { return request.post('/session/details', data) }


//向量导入
export const vectorImport = (data: T.VectorImportData): Promise<any> => { return request.post('/vector/import', data) }

//向量列表
export const getVectorList = (data: T.VectorListParams): Promise<T.PageList<T.VectorList[]>> => { return request.post('/vector/list', data) }

export const deleteVector = (data: T.VectorDeleteParams): Promise<any> => { return request.post('/vector/delete', data) }

export const editVector = (data: T.VectorEditParams): Promise<any> => { return request.post('/vector/edit', data) }