import { BaseDetailBusiness } from '../base/base'
import http from '../http/http'
import { ElMessage, ElMessageBox } from 'element-plus'
import { deepClone } from '@/utils'

/**
 * 项目编辑数据接口
 */
export interface ProjectEditData {
  id?: string
  name: string
  desc?: string
  template_id: string
  config: any
  action_groups: any[]
  hosts: string[]
  path: string
  config_spec?: any
}

/**
 * 分组表单数据接口
 */
export interface GroupFormData { 
  name: string
  action_ids: string[]
  host_ids: string[]
}

/**
 * 项目编辑业务类
 * 处理项目编辑页面的业务逻辑
 */
export class ProjectEdit extends BaseDetailBusiness {
  constructor() {
    super()
  }

  // 抽屉显示状态
  public drawerVisible: boolean = false

  // 标题
  public title: string = '修改'

  // 项目数据
  public projectData: ProjectEditData = {
    name: '',
    template_id: '',
    config: {},
    action_groups: [],
    hosts: [],
    path: ''
  }

  // 是否编辑模式
  public isEdit: boolean = false

  // 配置模板列表
  public clientTemplate: any[] = []

  // 类型对象
  public typeObj: any = {}

  // 配置模板字符串
  public configString: string = ''

  // 渲染器数据
  public rendererData: any = {}

  // 配置模板
  public configTemplate: any = undefined

  // 动作脚本列表
  public actionScript: any[] = []

  // 主机列表
  public hostList: any[] = []

  // 文件列表
  public fileList: any[] = []

  // 分组弹窗显示状态
  public groupVisible: boolean = false

  // 分组表单数据
  public groupForm: GroupFormData = {
    name: '',
    action_ids: [],
    host_ids: []
  }

  // 当前编辑的分组索引
  public currentIndex: number = -1

  // 上传弹窗显示状态
  public uploadDialogVisible: boolean = false

  // 当前上传ID
  public currentUploadId: string = ''

  // 原始数据
  private originData: any = null

  /**
   * 表单验证规则
   */
  public get projectDataRules() {
    return {
      template_id: {
        required: true,
        message: "请选择配置模板",
      },
      name: {
        required: true,
        message: "请输入配置名称",
      },
      path: {
        required: false,
        message: "请输入项目路径",
      },
      hosts: {
        required: false,
        message: "请选择关联服务器",
      },
    }
  }

  /**
   * 分组表单验证规则
   */
  public get groupFormRules() {
    return {
      name: [
        { required: true, message: '请输入分组名称', trigger: 'blur' }
      ],
      action_ids: [
        { required: true, message: '请选择指令', trigger: 'change' }
      ]
    }
  }

  /**
   * 计算属性：绑定的主机列表
   */
  get bindHostList(): any[] {
    return this.hostList.filter((filter: any) => {
      return this.projectData.hosts?.find((item: any) => item === filter.id)
    })
  }

  /**
   * 计算属性：绑定的动作脚本列表
   */
  get bindActionScript(): any[] {
    return this.actionScript.filter((filter: any) => {
      // 获取所有已选择的action_ids
      const selectedActionIds = this.projectData.action_groups?.flatMap((item: any) => item.action_ids || []) || []
      // 排除已选择的项
      return !selectedActionIds.includes(filter.id)
    })
  }

  /**
   * 计算属性：类型是否匹配
   */
  get isTypeMatch(): boolean {
    const validTypes = ['string', 'number', 'boolean', 'date', 'custom', 'object']
    return validTypes.includes(this.typeObj.type)
  }

  /**
   * 打开编辑弹窗
   * @param row 项目数据
   */
  async open(row?: any): Promise<void> {
    this.drawerVisible = true
    this.projectData = row ? { ...deepClone(row), ...{ id: row?.id } } : {
      name: '',
      template_id: '',
      config: {},
      action_groups: [],
      hosts: [],
      path: ''
    }
    this.title = row ? '修改' : '保存'
    this.typeObj = {}
    this.isEdit = !!row

    await this.getInit()

    if (row) {
      const data = row.tpl_detail
      this.actionScript = data.actionDetails
      this.projectData.action_groups = row.action_groups
      await this.getFileListData(row.id)
      this.configString = data.form_str
      this.projectData.template_id = data ? data.id : ""
      this.projectData.config_spec = data?.config_spec
      this.configTemplate = data.form_str
      this.rendererData = row.config
      this.originData = deepClone(this.projectData)
    } else {
      this.configString = ''
      this.rendererData = {}
    }
  }

  /**
   * 关闭编辑弹窗
   */
  close(): void {
    super.close()
    this.drawerVisible = false
    this.resetData()
  }

  /**
   * 重置数据
   */
  resetData(): void {
    this.projectData = {
      name: '',
      template_id: '',
      config: {},
      action_groups: [],
      hosts: [],
      path: ''
    }
    this.title = '修改'
    this.isEdit = false
    this.typeObj = {}
    this.configString = ''
    this.rendererData = {}
    this.configTemplate = undefined
    this.actionScript = []
    this.fileList = []
    this.groupForm = {
      name: '',
      action_ids: [],
      host_ids: []
    }
    this.currentIndex = -1
    this.groupVisible = false
    this.uploadDialogVisible = false
    this.currentUploadId = ''
    this.originData = null
  }

  /**
   * 获取初始化数据
   */
  async getInit(): Promise<void> {
    try {
      const { data: templateData } = await http.getTemplateList({
        page: 1,
        size: 999999,
      })
      this.clientTemplate = templateData || []
    } catch (error) {
      console.error('获取模板列表失败:', error)
    }
  }

  /**
   * 获取主机列表
   */
  async getHostList(): Promise<void> {
    try {
      const res = await http.getServerList({ tags: [], all: false })
      this.hostList = res.list || []
    } catch (error) {
      console.error('获取主机列表失败:', error)
    }
  }

  /**
   * 选择配置模板
   * @param templateId 模板ID
   */
  async selectClientConfig(templateId: string): Promise<void> {
    try {
      const res = await http.getTemplateDetail(templateId)
      this.actionScript = res.actionDetails
      this.configString = res.form_str
    } catch (error) {
      console.error('获取模板详情失败:', error)
    }
  }

  /**
   * 更新项目数据检查
   */
  async updateProjectData(): Promise<any> {
    if (!this.originData) return null

    for (const key in this.originData) {
      if (key === 'config' || key === 'ClientTemplate') continue
      if (this.originData[key] && (typeof this.originData[key] === 'object' || Array.isArray(this.originData[key]))) continue

      if (this.originData[key] !== this.projectData[key as keyof ProjectEditData]) {
        try {
          console.log('用户确认了修改')
          break
        } catch (error) {
          console.error('用户取消了操作', error)
          return error
        }
      }
    }
    return null
  }

  /**
   * 确认提交
   */
  async handleConfirm(): Promise<void> {
    try {
      if (this.title === '修改') {
        await this.updateProjectData()
      }

      const params = {
        ...this.projectData,
        config: this.rendererData
      }

      if (this.projectData.id) {
        await http.updateProject(params)
      } else {
        await http.createProject(params)
      }

      ElMessage.success("设置成功")
      this.close()
      return Promise.resolve()
    } catch (error) {
      console.error('提交失败:', error)
      return Promise.reject(error)
    }
  }

  /**
   * 添加分组
   */
  addGroup(): void {
    if (!this.projectData.template_id) {
      ElMessage.error('请先选择模板')
      return
    }
    this.currentIndex = -1
    this.groupForm = {
      name: '',
      action_ids: [],
      host_ids: []
    }
    this.groupVisible = true
  }

  /**
   * 确认分组
   */
  async handleGroupConfirm(): Promise<boolean> {
    // 这里需要表单验证，由组件层面处理
    if (this.currentIndex > -1) {
      this.projectData.action_groups[this.currentIndex] = { ...this.groupForm }
    } else {
      this.projectData.action_groups.push({ ...this.groupForm })
    }
    this.groupVisible = false
    return true
  }

  /**
   * 编辑分组
   * @param row 分组数据
   * @param index 索引
   */
  handleEditGroup(row: any, index: number): void {
    this.currentIndex = index
    this.groupForm = { ...row }
    this.groupVisible = true
  }

  /**
   * 删除分组
   * @param index 索引
   */
  handleDeleteGroup(index: number): void {
    this.projectData.action_groups.splice(index, 1)
  }

  /**
   * 获取文件列表
   * @param id 项目ID
   */
  async getFileListData(id: string): Promise<void> {
    try {
      const res = await http.getProjectFileList(id)
      this.fileList = res || []
    } catch (error) {
      console.error('获取文件列表失败:', error)
    }
  }

  /**
   * 打开上传弹窗
   */
  uploadFile(): void {
    this.currentUploadId = this.projectData.id || ''
    this.uploadDialogVisible = true
  }

  /**
   * 上传成功回调
   */
  handleUploadSuccess(): void {
    this.uploadDialogVisible = false
    if (this.projectData.id) {
      this.getFileListData(this.projectData.id)
    }
  }

  /**
   * 上传失败回调
   * @param error 错误信息
   */
  handleUploadError(error: any): void {
    console.error('上传失败:', error)
    ElMessage.error('文件上传失败')
  }

  /**
   * 删除文件
   * @param row 文件行数据
   */
  async handleDeleteFile(row: any): Promise<void> {
    try {
      await ElMessageBox.confirm('确认删除吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })

      const params = {
        id: this.projectData.id,
        path: row.path
      }
      await http.deleteProjectFile(params)
      this.fileList = this.fileList.filter((item: any) => item.path !== row.path)
      ElMessage.success('删除成功')
    } catch (error) {
      if (error === 'cancel') {
        // 用户取消操作
        return
      }
      console.error('删除文件失败:', error)
      ElMessage.error('删除失败')
    }
  }

  /**
   * 检查是否禁用
   * @param item 项目
   */
  getIsDisable(item: any): boolean {
    let flag = false
    this.projectData.action_groups.forEach((item1: any) => {
      item1.action_ids?.forEach((item2: any) => {
        if (item2 === item.id) {
          flag = true
        }
      })
    })
    return flag
  }

  /**
   * 初始化
   */
  async init(): Promise<void> {
    await Promise.all([
      this.getInit(),
      this.getHostList()
    ])
  }
}
