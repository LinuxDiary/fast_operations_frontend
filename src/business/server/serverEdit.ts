import { ElMessage } from 'element-plus'
import { BaseDetailBusiness } from '../base/base'
import { createServer, updateServer } from '@/api/index'
import { deepClone } from '@/utils'
import http from '../http/http'

/**
 * 服务器数据接口
 */
export interface ServerEditData {
  id?: string
  name: string
  ip: string
  ports: number[]
  remark: string
  type: number
  authType: number
  username?: string
  passwd?: string
  secret_filename?: string
  sshport?: number
  projectId?: string
}

/**
 * 服务器编辑业务类
 * 处理服务器创建和编辑的所有业务逻辑
 */
export class ServerEdit extends BaseDetailBusiness {
  constructor() {
    super()
  }

  // 抽屉显示状态
  public drawerVisible: boolean = false

  // 标题
  public title: string = '修改'

  // 服务器数据
  public serverData: ServerEditData = {
    name: '',
    ip: '',
    ports: [],
    remark: '',
    type: 0,
    authType: 0,
    sshport: 22,

  }

  // 配置模板列表
  public clientTemplate: any[] = []

  // 配置列表
  public configList: any[] = []

  // 类型对象
  public typeObj: any = {}

  // 上传对话框显示状态
  public uploadDialogVisible: boolean = false

  /**
   * IP地址格式验证
   * @param rule 验证规则
   * @param value 输入值
   * @param callback 回调函数
   */
  validateIP = (rule: unknown, value: string, callback: (error?: Error) => void) => {
    if (!value) {
      callback(new Error('请输入服务器IP地址'))
      return
    }

    // IPv4 正则表达式
    const ipv4Regex = /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/

    if (!ipv4Regex.test(value)) {
      callback(new Error('请输入有效的IPv4地址格式（如：192.168.1.1）'))
      return
    }

    callback()
  }

  /**
   * 表单验证规则
   */
  public get serveRules() {
    return {
      name: {
        required: true,
        message: "请输入服务器名称",
      },
      ip: {
        required: true,
        validator: this.validateIP,
        trigger: 'blur'
      },
      ports: {
        required: true,
        message: "请选择服务器端口",
      },
      configs: {
        required: false,
        message: "请选择关联配置",
      },
      username: {
        required: true,
        message: "请输入用户名",
      },
    }
  }



  /**
   * 初始化数据
   */
  async init(): Promise<void> {
    try {
      // 获取基础数据
      const [templateResult, projectResult] = await Promise.all([
        http.getTemplateList({ page: 1, size: 999999 }),
        http.getProjectList({ page: 1, size: 999999 })
      ])

      this.clientTemplate = templateResult.data || []
      this.configList = projectResult.data || []
    } catch (error) {
      console.error('初始化数据失败:', error)
    }
  }

  /**
   * 打开编辑抽屉
   * @param row 服务器数据（编辑时传入，新建时为空）
   */
  open(row?: any): void {
    super.open(row) // 调用父类方法
    this.drawerVisible = true
    this.serverData = row
      ? { ...deepClone(row), ...{ id: row.id, secret_filename: row.secret_path } }
      : { name: '', ip: '', ports: [], remark: '', type: 0, authType: 0, sshport: 22 }

    this.title = row ? '修改' : '保存'
    this.typeObj = {}
  }

  /**
   * 关闭抽屉
   */
  close(): void {
    super.close() // 调用父类方法
    this.drawerVisible = false
    this.resetServerData()
  }

  /**
   * 确认提交
   * @param formRef 表单引用
   * @param onSuccess 成功回调
   */
  async handleConfirm(formRef: any, onSuccess?: () => void): Promise<void> {
    try {
      const valid = await formRef.validate((valid: any) => valid)
      if (!valid) return

      const params = {
        ...this.serverData,
        ports: [],
      }

      // 根据验证方式清理不需要的字段
      if (this.serverData.authType === 0) {
        params.secret_filename = ''
      }
      if (this.serverData.authType === 1) {
        params.passwd = ''
      }

      if (this.serverData.id) {
        await updateServer(params)
        ElMessage.success("修改成功")
      } else {
        await createServer(params)
        ElMessage.success("创建成功")
      }

      this.close()
      onSuccess?.()
    } catch (error) {
      console.error('提交失败:', error)
    }
  }

  /**
   * 打开上传密钥对话框
   */
  handleUploadKey(): void {
    this.uploadDialogVisible = true
  }

  /**
   * 上传密钥成功回调
   * @param filename 文件名
   */
  handleUploadKeySuccess(filename: string): void {
    console.log('上传密钥成功:', filename)
    this.serverData.secret_filename = filename
    this.uploadDialogVisible = false
  }

  /**
   * 重置服务器数据
   */
  resetServerData(): void {
    this.serverData = {
      name: '',
      ip: '',
      ports: [],
      remark: '',
      type: 0,
      authType: 0,
      sshport: 22
    }
    this.title = '修改'
    this.typeObj = {}
    this.uploadDialogVisible = false
  }

  /**
   * 重置状态
   */
  reset(): void {
    super.reset()
    this.resetServerData()
  }
}

// 创建并导出默认实例
export const serverEditManager = new ServerEdit()
