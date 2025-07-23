import { BaseDetailBusiness } from '../base/base'
import http from '../http/http'
import { ElMessage, ElMessageBox } from 'element-plus'
import { dayjs } from 'element-plus'
import { useLogStore } from '@/stores/log'

/**
 * 项目详情数据接口
 */
export interface ProjectDetailData {
  id: string
  name: string
  action_groups: any[]
  hosts: string[]
  tpl_detail: any
}

/**
 * 日志查询参数接口
 */
export interface LogQuery {
  page: number
  size: number
  total: number
}

/**
 * 项目详情业务类
 * 处理项目详情页面的业务逻辑
 */
export class ProjectDetail extends BaseDetailBusiness {
  constructor() {
    super()
  }

  // 项目数据
  public formData: ProjectDetailData = {
    id: '',
    name: '',
    action_groups: [],
    hosts: [],
    tpl_detail: {}
  }

  // 抽屉显示状态
  public drawerVisible: boolean = false

  public drawerLoading: boolean = false
  // 右侧分组数据
  public rightGroup: any = undefined

  // 当前菜单索引
  public currentMenuIndex: number = 0

  // 按钮列表
  public actionScript: any[] = []

  // 主机列表
  public hostList: any[] = []

  // 选中的主机ID
  public hostId: any[] = []

  // 按钮加载状态
  public loadingButton: any = false

  // 当前按钮
  public currentButton: any = {}

  // 日志查询参数
  public query: LogQuery = {
    page: 1,
    size: 10,
    total: 0
  }

  // 日志列表
  public logList: any[] = []

  // 日志加载状态
  public logLoading: boolean = false

  // 详情弹窗显示状态
  public dialogVisible: boolean = false

  // 当前行详情数据
  public rowDetail: any = {}

  // 当前行数据
  public currentRow: any = {}

  // 文件列表
  public fileList: any[] = []

  // 上传弹窗显示状态
  public uploadDialogVisible: boolean = false

  // 当前上传ID
  public currentUploadId: string = ''

  /**
   * 计算属性：按钮列表
   */
  get buttonList(): any[] {
    if (this.rightGroup) {
      return this.actionScript.filter((item: { id: any }) =>
        this.rightGroup.action_ids.find((item1: any) => item1 === item.id)
      )
    }
    return []
  }

  /**
   * 计算属性：项目主机列表
   */
  get projectHostList(): any[] {
    return this.hostList.filter((filter: { id: any }) =>
      this.formData.hosts?.find((item: any) => item === filter.id)
    )
  }

  /**
   * 计算属性：项目主机
   */
  get projectHosts(): any[] {
    if (this.rightGroup.host_ids && this.hostList.length > 0) {
      return this.hostList.filter((item: { id: any }) =>
        this.rightGroup.host_ids.find((item1: any) => item1 === item.id)
      )
    }
    return []
  }

  /**
   * 打开项目详情
   * @param row 项目数据
   */
  async open(row: any): Promise<void> {
    this.rightGroup = undefined
    this.drawerVisible = true
    this.drawerLoading=true
    this.hostId = []
    this.logList = []
    this.fileList = []
    this.currentButton = {}

    // 初始化Socket连接
    const logStore = useLogStore()
    logStore.initSocket()

    try {
      const res = await http.getProject(row.id)
      this.drawerLoading=false
      this.formData = res

      if (res.action_groups && res.action_groups.length > 0) {
        this.rightGroup = res.action_groups[0]
        this.currentMenuIndex = 0
      }

      this.actionScript = res.tpl_detail.actionDetails
      await this.getLogList()
    } catch (error) {
      console.error('获取项目详情失败:', error)
      ElMessage.error('获取项目详情失败')
    }
  }

  /**
   * 关闭项目详情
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
    this.formData = {
      id: '',
      name: '',
      action_groups: [],
      hosts: [],
      tpl_detail: {}
    }
    this.rightGroup = undefined
    this.currentMenuIndex = 0
    this.actionScript = []
    this.hostId = []
    this.loadingButton = false
    this.currentButton = {}
    this.logList = []
    this.fileList = []
    this.rowDetail = {}
    this.currentRow = {}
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
   * 获取日志列表
   */
  async getLogList(): Promise<void> {
    this.logLoading = true
    try {
      const res = await http.getCommandLogs({
        page: this.query.page,
        size: this.query.size,
        button_id: this.currentButton.id,
        project_id: this.formData.id
      })

      this.query.page = res.page
      this.query.size = res.size
      this.query.total = res.total
      this.logList = res.data || []
    } catch (error) {
      console.error('获取日志列表失败:', error)
    } finally {
      this.logLoading = false
    }
  }

  /**
   * 处理按钮点击
   * @param item 按钮数据
   */
  async handleButtonClick(item: any): Promise<void> {
    this.loadingButton = true
    const params = {
      button_id: item.id,
      id: this.formData.id,
      host_id: this.hostId[0],
    }
    this.currentButton = item

    try {
      const result = await http.runProject(params)

      // 如果返回了log_id，则添加到log store并打开日志抽屉
      if (result && result.log_id) {
        const logStore = useLogStore()
        // 确保Socket连接已建立
        logStore.initSocket()

        // 添加日志监听，传递按钮信息
        const buttonInfo = {
          name: item.name,
          id: item.id
        }
        const success = logStore.addLog(result.log_id, buttonInfo)
        if (success) {
          // 切换到当前日志标签页
          logStore.switchToLog(result.log_id)
          // 打开日志抽屉
          logStore.openLogDrawer()
          ElMessage.success('执行成功，日志已开始记录')
        } else {
          ElMessage.warning('执行成功，但日志连接失败')
        }
      } else {
        ElMessage.success('执行成功')
      }

      // 刷新日志列表
      await this.getLogList()
    } catch (error) {
      console.error('执行失败:', error)
      ElMessage.error('执行失败')
    } finally {
      this.loadingButton = false
    }
  }

  /**
   * 处理服务器选择变化 - 实现单选行为
   * @param value 选中的值数组
   */
  handleHostChange(value: any[]): void {
    if (value.length === 0) {
      this.hostId = []
    } else if (value.length === 1) {
      this.hostId = value
    } else {
      // 如果选中多项，只保留最新选中的项
      const lastSelected = value[value.length - 1]
      this.hostId = [lastSelected]
    }
  }

  /**
   * 处理菜单选择
   * @param item 菜单项
   * @param index 索引
   */
  handleMenuSelect(item: any, index: number): void {
    this.rightGroup = item
    this.currentMenuIndex = index
  }

  /**
   * 处理日志详情
   * @param row 日志行数据
   */
  async handleDetail(row: any): Promise<void> {
    this.currentRow = row
    try {
      const res = await http.getCommandDetail(row.id)
      this.rowDetail = res
      this.dialogVisible = true
    } catch (error) {
      console.error('获取日志详情失败:', error)
      ElMessage.error('获取日志详情失败')
    }
  }

  /**
   * 刷新日志列表
   */
  handleRefresh(): void {
    this.getLogList()
  }

  /**
   * 格式化时间
   * @param time 时间字符串
   */
  formatTime(time: string): string {
    if (!time || time === '0') return ''
    return dayjs(Number(time)).format('YYYY-MM-DD HH:mm:ss')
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
    this.currentUploadId = this.formData.id
    this.uploadDialogVisible = true
  }

  /**
   * 上传成功回调
   */
  handleUploadSuccess(): void {
    this.uploadDialogVisible = false
    this.getFileListData(this.formData.id)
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
        id: this.formData.id,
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
   * 初始化
   */
  async init(): Promise<void> {
    await this.getHostList()
  }
}
