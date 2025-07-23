import {
  getCloudHost,
  terminateServer,
  startServer,
  stopServer,
  restartServer,
  refreshServer,
  updateCloudHost,
} from '@/api'
import { formatTime } from '@/utils'

/**
 * 云主机状态枚举
 */
export enum HostStatus {
  STARTING = 0,
  RUNNING = 16,
  SHUTTING_DOWN = 32,
  TERMINATED = 48,
  STOPPING = 64,
  STOPPED = 80,
}

/**
 * 云主机数据接口
 */
export interface CloudHostData {
  id: string
  instance_id: string
  status: number
  ssh_user: string
  instance_type: string
  public_dns_name: string
  public_ip_address: string
  key_name: string
  launch_time: string
  hostname?: string
  private_ip?: string
  ip?: string
}

/**
 * 云主机业务类
 */
export class CloudHost {
  // 数据属性
  public tabList: CloudHostData[] = []
  public tableLoading = false
  public total = 0
  public query = {
    page: 1,
    size: 10,
  }
  public selectedServers: CloudHostData[] = []
  public commandDialogVisible = false
  public serverData: any = {}
  public sshUserDialogVisible = false

  // 表单验证规则
  public rules = {
    ssh_user: [{ required: true, message: '请输入ssh_user', trigger: 'blur' }],
  }

  /**
   * 获取云主机列表
   */
  public async getList(): Promise<void> {
    this.tableLoading = true
    try {
      const res = await getCloudHost({ ...this.query })
      this.tabList = res.list || []
      this.total = res.total || 0
    } catch (error) {
      console.error('获取云主机列表失败:', error)
    } finally {
      this.tableLoading = false
    }
  }

  /**
   * 获取主机状态文本
   * @param status 状态码
   * @returns 状态文本
   */
  public getHostStatusText(status: number): string {
    switch (status) {
      case HostStatus.STARTING:
        return '启动中'
      case HostStatus.RUNNING:
        return '正在运行'
      case HostStatus.SHUTTING_DOWN:
        return '关闭中'
      case HostStatus.TERMINATED:
        return '已终止'
      case HostStatus.STOPPING:
        return '停止中'
      case HostStatus.STOPPED:
        return '已停止'
      default:
        return status.toString()
    }
  }

  /**
   * 终止云主机
   * @param instanceId 实例ID
   * @returns Promise<boolean> 是否成功
   */
  public async handleTerminate(instanceId: string): Promise<boolean> {
    try {
      await terminateServer({ instanceIds: [instanceId] })
      console.log('云主机终止成功')
      await this.getList()
      return true
    } catch (error) {
      console.error('终止云主机失败:', error)
      return false
    }
  }

  /**
   * 启动云主机
   * @param instanceId 实例ID
   * @returns Promise<boolean> 是否成功
   */
  public async handleStart(instanceId: string): Promise<boolean> {
    try {
      await startServer({ instanceIds: [instanceId] })
      console.log('启动命令发送成功')
      await this.getList()
      return true
    } catch (error) {
      console.error('启动云主机失败:', error)
      return false
    }
  }

  /**
   * 停止云主机
   * @param instanceId 实例ID
   * @returns Promise<boolean> 是否成功
   */
  public async handleStop(instanceId: string): Promise<boolean> {
    try {
      await stopServer({ instanceIds: [instanceId] })
      console.log('停止命令发送成功')
      await this.getList()
      return true
    } catch (error) {
      console.error('停止云主机失败:', error)
      return false
    }
  }

  /**
   * 重启云主机
   * @param instanceId 实例ID
   * @returns Promise<boolean> 是否成功
   */
  public async handleRestart(instanceId: string): Promise<boolean> {
    try {
      await restartServer({ instanceIds: [instanceId] })
      console.log('重启命令发送成功')
      await this.getList()
      return true
    } catch (error) {
      console.error('重启云主机失败:', error)
      return false
    }
  }

  /**
   * 刷新云主机状态
   * @param instanceId 实例ID
   * @returns Promise<boolean> 是否成功
   */
  public async handleRefresh(instanceId: string): Promise<boolean> {
    try {
      await refreshServer(instanceId)
      console.log('刷新成功')
      await this.getList()
      return true
    } catch (error) {
      console.error('刷新云主机失败:', error)
      return false
    }
  }

  /**
   * 处理表格选择变化
   * @param selection 选中的行数据
   */
  public handleSelectionChange(selection: CloudHostData[]): void {
    this.selectedServers = selection
  }

  /**
   * 打开批量命令弹窗
   * @returns boolean 是否可以打开
   */
  public openBatchCommandDialog(): boolean {
    if (this.selectedServers.length === 0) {
      console.warn('请先选择要发送命令的云主机')
      return false
    }
    this.commandDialogVisible = true
    return true
  }

  /**
   * 复制实例ID到剪贴板
   * @param instanceId 实例ID
   * @returns Promise<boolean> 是否成功
   */
  public async copyInstanceId(instanceId: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(instanceId)
      console.log('实例ID已复制到剪贴板')
      return true
    } catch {
      // 降级方案：使用传统的复制方法
      const textArea = document.createElement('textarea')
      textArea.value = instanceId
      document.body.appendChild(textArea)
      textArea.select()
      try {
        document.execCommand('copy')
        console.log('实例ID已复制到剪贴板')
        return true
      } catch (fallbackError) {
        console.error('复制失败:', fallbackError)
        return false
      } finally {
        document.body.removeChild(textArea)
      }
    }
  }

  /**
   * 格式化时间
   * @param time 时间字符串
   * @returns 格式化后的时间
   */
  public formatTime(time: string): string {
    return time === '0' ? '' : formatTime(time)
  }

  /**
   * 打开修改SSH用户弹窗
   * @param row 云主机数据
   */
  public openSshUserDialog(row: CloudHostData): void {
    this.serverData = { ...row }
    this.sshUserDialogVisible = true
  }

  /**
   * 提交修改SSH用户
   * @param sshUser SSH用户名（可选，如果不传则使用serverData中的值）
   * @returns Promise<boolean> 是否成功
   */
  public async submitSshUser(sshUser?: string): Promise<boolean> {
    try {
      const params = {
        ssh_user: sshUser || this.serverData.ssh_user,
        id: this.serverData.id,
      }
      await updateCloudHost(params)
      this.sshUserDialogVisible = false
      await this.getList()
      console.log('SSH用户修改成功')
      return true
    } catch (error) {
      console.error('修改SSH用户失败:', error)
      return false
    }
  }

  /**
   * 初始化数据
   */
  public async init(): Promise<void> {
    await this.getList()
  }

  /**
   * 刷新数据
   */
  public async refresh(): Promise<void> {
    await this.getList()
  }
}
