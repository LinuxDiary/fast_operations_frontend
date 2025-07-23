import {
  createActionButtom,
  createActionScript,
  createTemlateList,
  deleteActionButtom,
  deleteScript,
  deleteTemplateFile,
  getFileList,
  getTemplateDetail,
  updataActionButtom,
  updateScript,
  updateTemlateList
} from '@/api'
import { deepClone } from '@/utils'

/**
 * 模板表单数据接口
 */
export interface TemplateFormData {
  id?: number
  name?: string
  version?: string
  type?: string
  config_template?: any
  user_permission?: []
  description: string
  form_str?: any[]
  action_script?: any[]
}

/**
 * 动作表单数据接口
 */
export interface ActionFormData {
  id?: number
  name: string
  description: string
  template_id?: number
  type?: string
  script?: string
}

/**
 * 脚本表单数据接口
 */
export interface ScriptFormData {
  id?: number
  name?: string
  description?: string
  index?: number
  script_type?: string
  env?: string
  work_dir?: string
  local?: boolean
  config_file_name?: string
  parameters?: any
  cmd?: string
  button_id?: number
  type?: string
  script?: string
}

/**
 * 文件项接口
 */
export interface FileItem {
  name: string
  path: string
}

/**
 * 模板编辑业务类
 * 封装模板编辑页面的所有业务逻辑
 */
export class TemplateEdit {
  // 表单验证规则
  public readonly rulesDataRules = {
    name: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
    version: [{ required: true, message: '请输入版本', trigger: 'blur' }],
    type: [{ required: true, message: '请选择类型', trigger: 'change' }],
    config_template: [{ required: true, message: '请输入配置模板', trigger: 'blur' }]
  }

  // 动作表单验证规则
  public readonly actionRules = {
    name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
    description: [{ required: true, message: '请输入描述', trigger: 'blur' }]
  }

  // 类型选项相关
  private readonly TYPE_OPTIONS_KEY = 'template_type_options'
  public readonly defaultTypeList = ['shell', 'javascript', 'ansible']
  public readonly typeList = ['shell', 'javascript', 'ansible']

  // 响应式数据
  public drawer = false
  public loading = false
  public isEditTemplate = false
  public formData: TemplateFormData = {
    action_script: [],
    description: ''
  }
  public typeOptions: { label: string; value: string }[] = []
  public fileList: FileItem[] = []

  // 动作脚本相关
  public actionScript: ActionFormData[] = []
  public rightScript: any = {}
  public scriptList: any[] = []

  // 弹窗状态
  public addActionDialogVisible = false
  public addScriptDialogVisible = false
  public uploadDialogVisible = false

  // 表单数据
  public actionForm: ActionFormData = { name: '', description: '', type: '', script: '' }
  public scriptForm: ScriptFormData = { type: '', script: '' }

  // 编辑状态
  public isEditAction = false
  public isEditScript = false
  public currentActionRow: any = {}
  public currentScriptIndex = 0
  public currentUploadId = ''
  public isCover = false

  // 表格展开状态
  public expandedRows: any = []

  // 指引相关
  private guide: any = null

  constructor() {
    this.initTypeOptions()
  }

  /**
   * 获取类型选项
   */
  private getTypeOptions(): { label: string; value: string }[] {
    try {
      const options = localStorage.getItem(this.TYPE_OPTIONS_KEY)
      return options ? JSON.parse(options) : this.defaultTypeList.map(type => ({ label: type, value: type }))
    } catch (error) {
      console.error('获取类型选项失败:', error)
      return this.defaultTypeList.map(type => ({ label: type, value: type }))
    }
  }

  /**
   * 保存类型选项到本地存储
   */
  private saveTypeOptions(options: { label: string; value: string }[]): void {
    try {
      localStorage.setItem(this.TYPE_OPTIONS_KEY, JSON.stringify(options))
    } catch (error) {
      console.error('保存类型选项失败:', error)
    }
  }

  /**
   * 初始化类型选项
   */
  public initTypeOptions(): void {
    this.typeOptions = this.getTypeOptions()
  }

  /**
   * 处理类型变化
   */
  public handleTypeChange(value: string): void {
    if (!value || !value.trim()) return

    const trimmedValue = value.trim()

    // 检查是否为新创建的选项
    const exists = this.typeOptions.some(option => option.value === trimmedValue)
    if (!exists) {
      // 添加新选项
      const newOption = { label: trimmedValue, value: trimmedValue }
      this.typeOptions.unshift(newOption)

      // 限制选项数量为30个
      if (this.typeOptions.length > 30) {
        this.typeOptions.splice(30)
      }

      // 保存到本地存储
      this.saveTypeOptions(this.typeOptions)
    }

    this.formData.type = trimmedValue
  }

  /**
   * 打开模板编辑弹窗
   */
  public async open(row?: any): Promise<void> {
    this.loading = true
    this.drawer = true
    this.rightScript = {}
    this.fileList = []
    this.isEditTemplate = !!row
    this.formData = { action_script: [], description: '' }
    this.actionScript = []

    console.log(this)
    // 初始化类型选项
    this.initTypeOptions()

    // 如果是创建新模板且未显示过指引，则启动指引
    if (!row && !localStorage.getItem('template_create_drawer_guide_visited')) {
      setTimeout(() => {
        if (this.guide && this.guide.templateCreateDrawerGuide) {
          this.guide.templateCreateDrawerGuide()
        }
        localStorage.setItem('template_create_drawer_guide_visited', 'true')
      }, 1000)
    }

    if (row) {
      await this.loadTemplateDetail(row.id)
    } else {
      await this.createNewTemplate()
    }
  }

  /**
   * 加载模板详情
   */
  private async loadTemplateDetail(id: number): Promise<void> {
    try {
      const res = await getTemplateDetail(id)
      this.loading = false

      // 处理从服务器获取的JSON字符串格式的form_str
      const processedRes = { ...res }
      if (typeof res.form_str === 'string' && res.form_str) {
        try {
          processedRes.form_str = JSON.parse(res.form_str)
        } catch (error) {
          console.error('解析form_str JSON失败:', error)
          processedRes.form_str = []
        }
      } else if (!res.form_str) {
        processedRes.form_str = []
      }

      this.formData = deepClone(processedRes)
      this.actionScript = res.actionDetails || []
      await this.getFileListData(res.id)
    } catch (error) {
      this.loading = false
      console.error('加载模板详情失败:', error)
      throw error
    }
  }

  /**
   * 创建新模板
   */
  private async createNewTemplate(): Promise<void> {
    try {
      const res = await createTemlateList({})
      this.loading = false

      if (res) {
        this.formData = deepClone({ ...res, form_str: [] })
      }
    } catch (error) {
      this.loading = false
      console.error('创建新模板失败:', error)
      throw error
    }
  }

  /**
   * 确认保存模板
   */
  public async handleConfirm(): Promise<void> {
    try {
      await updateTemlateList({
        ...this.formData,
        form_str: JSON.stringify(this.formData.form_str)
      })
      this.drawer = false
      return Promise.resolve()
    } catch (error) {
      console.error('保存模板失败:', error)
      throw error
    }
  }

  /**
   * 预览配置
   */
  public configOptionHandler(config_template: any): boolean {
    if (!config_template) {
      console.warn('请先填写配置模板')
      return false
    }
    return true
  }

  // ==================== 动作脚本管理 ====================

  /**
   * 添加动作脚本
   */
  public handleAddScript(): void {
    this.isEditAction = false
    this.addActionDialogVisible = true
    this.actionForm = { name: '', description: '' }
  }

  /**
   * 确认添加/编辑动作
   */
  public async handleAddActionConfirm(): Promise<void> {
    if (this.isEditAction) {
      const params = {
        ...this.actionForm,
        template_id: this.formData.id
      }
      const res = await updataActionButtom(params)
      const index = this.actionScript.findIndex((item: any) => item.id === res.id)
      if (index !== -1) {
        this.actionScript[index] = res
      }
      this.rightScript = res
      this.addActionDialogVisible = false
      return
    }

    const params = {
      name: this.actionForm.name,
      description: this.actionForm.description,
      template_id: this.formData.id
    }
    const res = await createActionButtom(params)
    this.actionScript.push({
      ...res,
      scripts: []
    })
    this.addActionDialogVisible = false
  }

  /**
   * 编辑动作
   */
  public handleEditAction(row: any): void {
    this.actionForm = { ...row }
    this.isEditAction = true
    this.currentActionRow = row
    this.addActionDialogVisible = true
  }

  /**
   * 删除动作菜单
   */
  public async handleDeleteMenu(item: any, index: number): Promise<void> {
    try {
      if (confirm('确认删除吗？')) {
        await deleteActionButtom(item.id)
        this.actionScript.splice(index, 1)
        this.rightScript = {}
      }
    } catch (error) {
      console.error('删除动作失败:', error)
    }
  }

  /**
   * 选择菜单项
   */
  public handleMenuSelect(row: any): void {
    if (row) {
      this.rightScript = row
      this.scriptList = row.scripts || []
    }
  }

  // ==================== 脚本管理 ====================

  /**
   * 添加子脚本
   */
  public handleAddScriptChildren(row: any): void {
    this.isEditScript = false
    this.scriptForm = {
      index: this.rightScript.scripts?.length + 1 || 1
    }
    this.currentActionRow = row
    this.addScriptDialogVisible = true
  }

  /**
   * 编辑脚本
   */
  public handleEditScript(row: any, index: number): void {
    this.addScriptDialogVisible = true
    this.isEditScript = true
    this.scriptForm = { ...row }
    this.currentActionRow = this.rightScript
    this.currentScriptIndex = index
  }

  /**
   * 确认添加/编辑脚本
   */
  public async handleAddScriptConfirm(): Promise<void> {
    if (this.isEditScript) {
      const res = await updateScript({
        ...this.scriptForm,
        button_id: this.rightScript.id
      })
      if (this.currentScriptIndex !== undefined) {
        this.rightScript.scripts[this.currentScriptIndex] = res
      }
      this.addScriptDialogVisible = false
      return
    }

    const params = {
      ...this.scriptForm,
      button_id: this.rightScript.id
    }
    const res = await createActionScript(params)
    this.scriptList.push(res)
    this.addScriptDialogVisible = false
  }

  /**
   * 删除子脚本
   */
  public async handleDeleteChildren(row: any, index: number): Promise<void> {
    try {
      if (confirm('确认删除吗？')) {
        await deleteScript(row.id)
        this.scriptList.splice(index, 1)
        this.rightScript.scripts = this.scriptList
      }
    } catch (error) {
      console.error('删除脚本失败:', error)
    }
  }

  // ==================== 文件管理 ====================

  /**
   * 获取文件列表
   */
  public async getFileListData(id: any): Promise<void> {
    try {
      const res = await getFileList(id)
      this.fileList = res || []
    } catch (error) {
      console.error('获取文件列表失败:', error)
    }
  }

  /**
   * 打开上传弹窗
   */
  public uploadFile(cover = false): void {
    this.isCover = cover
    this.currentUploadId = this.formData.id?.toString() || ''
    this.uploadDialogVisible = true
  }

  /**
   * 上传成功回调
   */
  public async handleUploadSuccess(fileName: string): Promise<void> {
    this.uploadDialogVisible = false
    await this.getFileListData(this.formData.id)

    if (this.isCover && !this.scriptForm.config_file_name) {
      this.scriptForm.config_file_name = fileName
    }
  }

  /**
   * 上传失败回调
   */
  public handleUploadError(error: any): void {
    console.error('上传失败:', error)
  }

  /**
   * 删除文件
   */
  public async handleDeleteFile(row: FileItem): Promise<void> {
    try {
      if (confirm('确认删除吗？')) {
        const params = {
          id: this.formData.id,
          path: row.path
        }
        await deleteTemplateFile(params)
        this.fileList = this.fileList.filter((item: any) => item.path !== row.path)
        console.log('删除成功')
      }
    } catch (error) {
      console.error('删除文件失败:', error)
    }
  }

  // ==================== 表格展开管理 ====================

  /**
   * 处理表格展开状态变化
   */
  public handleExpandChange(row: any, expanded: any[]): void {
    this.expandedRows = expanded
  }

  /**
   * 手动切换行的展开状态
   */
  public toggleRowExpansion(row: any, actionTableRef: any): void {
    if (actionTableRef) {
      actionTableRef.toggleRowExpansion(row)
    }
  }

  /**
   * 收起所有展开的行
   */
  public collapseAllRows(actionTableRef: any): void {
    if (actionTableRef && this.expandedRows.length > 0) {
      this.expandedRows.forEach((row:any) => {
        actionTableRef.toggleRowExpansion(row, false)
      })
    }
  }

  /**
   * 关闭弹窗
   */
  public close(): void {
    this.drawer = false
  }
}
