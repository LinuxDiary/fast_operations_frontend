import { ElMessage, ElMessageBox } from 'element-plus'
import { BaseListDetailBusiness } from '../base/base'
import http from '../http/http'
import { nextTick } from 'vue'
/**
 * 服务器查询接口
 */
export interface ServerQuery {
  tags: string[]
  all: boolean
}

/**
 * 服务器项接口
 */
export interface ServerItem {
  id: string
  name: string
  ip: string
  sshport: number
  tags: string[]
  type: number
  remark: string
}

/**
 * 服务器业务类，继承基础列表详情业务类
 * 包含服务器管理的所有业务逻辑
 */
export class Server extends BaseListDetailBusiness {
  constructor({ page = 1, size = 10 } = {}) {
    super({ page, size })
  }
  // 查询条件
  public query: ServerQuery = {
    tags: [],
    all: false,
  }
  tableList: ServerItem[] = []
  // 选中的服务器列表
  public selectedServers: ServerItem[] = []

  // 当前操作的服务器
  public currentServer: ServerItem | null = null

  // 标签相关状态
  public tags: string[] = []
  public tabDialogVisible: boolean = false

  // 批量操作相关状态
  public commandDialogVisible: boolean = false
  public uploadDialogVisible: boolean = false

  // 脚本执行相关状态
  public runDialogVisible: boolean = false
  public scriptContent: any = undefined
  public configList: any[] = []
  public currentCheckId: any = undefined
  public serverConfigList: any = undefined

  // tableShell组件管理
  public tableShellRefs: Record<string, any> = {}

  /**
   * 实现抽象方法：获取服务器列表
   * @param params 查询参数
   * @returns Promise<any>
   */
  async getList(params: any = {}): Promise<any> {
    this.tableLoading = true
    try {
      const res = await http.getServerList({
        ...this.query,
        ...params,
      })
      this.tableList = res.list || []
      return res.list
    } finally {
      this.tableLoading = false
    }
  }

  /**
   * 获取项目配置列表
   */
  async getConfigData(): Promise<void> {
    try {
      const res = await http.getProjectList({ page: 1, size: 999 })
      this.configList = res.data || []
    } catch (error) {
      console.error('获取配置列表失败:', error)
    }
  }

  /**
   * 删除服务器
   * @param id 服务器ID
   */
  async deleteServer(id: string): Promise<void> {
    try {
      await http.deleteServer(id)
      ElMessage.success('删除成功')
      await this.getList()
    } catch (error) {
      console.error('删除服务器失败:', error)
    }
  }

  /**
   * 克隆服务器
   * @param id 服务器ID
   */
  async cloneServer(id: string): Promise<boolean> {
    try {
      await http.cloneServer(id)
      return true
    } catch (error) {
      console.error('克隆服务器失败:', error)
      return false
    }
  }

  /**
   * 更新服务器
   * @param data 更新数据
   */
  async updateServer(data: any): Promise<void> {
    try {
      await http.updateServer(data)
    } catch (error) {
      console.error('更新服务器失败:', error)
    }
  }

  /**
   * 运行脚本
   * @param data 脚本数据
   */
  async runScript(data: any): Promise<void> {
    try {
      await http.runScript({ config_id: data.config_id })
    } catch (error) {
      console.error('运行脚本失败:', error)
    }
  }

  /**
   * 处理表格多选变化
   * @param selection 选中的行数据
   */
  handleSelectionChange(selection: ServerItem[]): void {
    this.selectedServers = selection
  }

  /**
   * 处理标签变化事件
   * @param values 选中的标签值数组
   */
  handleTagChange(values: string[]): void {
    console.log(this)
    this.query.tags = values
    this.getList()
  }

  /**
   * 打开标签编辑弹窗
   * @param server 服务器数据
   */
  openTagDialog(server: ServerItem): void {
    this.currentServer = server
    this.tags = [...server.tags]
    this.tabDialogVisible = true
  }

  /**
   * 保存标签
   */
  async saveTag(): Promise<void> {
    if (this.currentServer) {
      await this.updateServer({
        id: this.currentServer.id,
        tags: this.tags,
      })
      ElMessage.success('标签保存成功')
      this.tabDialogVisible = false
      this.tags = []
      await this.getList()
    }
  }

  /**
   * 打开批量发送命令弹窗
   */
  openBatchCommandDialog(): void {
    if (this.selectedServers.length === 0) {
      ElMessage.warning('请先选择要发送命令的服务器')
      return
    }
    this.commandDialogVisible = true
  }

  /**
   * 打开批量发送文件弹窗
   */
  openBatchFileDialog(): void {
    if (this.selectedServers.length === 0) {
      ElMessage.error('请选择服务器')
      return
    }
    this.uploadDialogVisible = true
  }

  /**
   * 处理克隆点击事件
   * @param server 服务器数据
   */
  async handleCloneClick(server: ServerItem): Promise<void> {
    try {
      await ElMessageBox.confirm('确认克隆该服务器吗？', '克隆服务器', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      const success = await this.cloneServer(server.id)
      if (success) {
        ElMessage.success('服务器克隆成功')
        await this.getList()
      }
    } catch {
      // 用户取消操作或其他错误
    }
  }

  /**
   * 设置tableShell组件的ref
   * @param el 组件实例
   * @param serverId 服务器ID
   */
  setTableShellRef(el: any, serverId: string): void {
    if (el) {
      this.tableShellRefs[serverId] = el
    } else {
      delete this.tableShellRefs[serverId]
    }
  }

  /**
   * 获取指定服务器的tableShell组件实例
   * @param serverId 服务器ID
   * @returns tableShell组件实例
   */
  getTableShellRef(serverId: string): any {
    return this.tableShellRefs[serverId]
  }

  /**
   * 初始化数据
   */
  async init(): Promise<void> {
    await Promise.all([this.getList(), this.getConfigData()])
  }

  /**
   * 批量发送命令
   * @param data 包含服务器列表和命令的数据
   * @param tableRef 表格组件引用
   */
  async handleSendCommand(data: { servers: any[], command: string }, tableRef: any): Promise<void> {
    console.log('批量发送命令:', data)

    if (!data.servers || data.servers.length === 0) {
      ElMessage.warning('请先选择要发送命令的服务器')
      return
    }

    if (!data.command || !data.command.trim()) {
      ElMessage.warning('请输入要发送的命令')
      return
    }

    try {
      console.log('开始独立处理每台服务器...')

      // 每个服务器独立完成整个流程：展开终端 -> 等待连接 -> 等待输出 -> 发送命令
      const serverPromises = data.servers.map(async (server) => {
        try {
          console.log(`开始处理服务器 ${server.name}`)

          // 1. 检查并展开终端
          let shellRef = this.getTableShellRef(server.id)
          console.log(`服务器 ${server.name} 当前shellRef状态:`, !!shellRef)

          if (!shellRef && tableRef) {
            console.log(`展开服务器 ${server.name} 的终端`)
            tableRef.toggleRowExpansion(server, true)
            await nextTick()
            await new Promise(resolve => setTimeout(resolve, 500))
          } else if (shellRef) {
            console.log(`服务器 ${server.name} 终端已展开，直接使用现有引用`)
          }

          // 2. 等待获取shell组件引用
          let retryCount = 0
          const maxRetries = 60 // 30秒

          while (retryCount < maxRetries && !shellRef) {
            shellRef = this.getTableShellRef(server.id)
            if (!shellRef) {
              await new Promise(resolve => setTimeout(resolve, 500))
              retryCount++
            }
          }

          if (!shellRef) {
            throw new Error('终端组件未找到')
          }

          // 3. 等待SSH连接建立
          retryCount = 0
          while (retryCount < maxRetries) {
            if (shellRef.isSSHConnected && shellRef.isSSHConnected()) {
              break
            }
            await new Promise(resolve => setTimeout(resolve, 500))
            retryCount++
          }

          if (!shellRef.isSSHConnected()) {
            throw new Error('SSH连接超时')
          }

          // 4. 检查是否可以直接发送命令或需要等待SSH输出
          console.log(`服务器 ${server.name} SSH连接已建立，检查是否可以直接发送命令...`)
          const command = data.command // 保存命令到局部变量

          // 检查终端是否已经有输出历史或者可以直接发送命令
          if (shellRef.hasOutput && shellRef.hasOutput()) {
            console.log(`服务器 ${server.name} 终端已有输出历史，直接发送命令`)
            const success = shellRef.sendCommand(command)
            if (success) {
              console.log(`✓ 命令已发送到服务器 ${server.name} (${server.ip}): ${command}`)
              return { server, success: true }
            } else {
              console.error(`服务器 ${server.name} 命令发送失败`)
              return { server, success: false, error: '命令发送失败' }
            }
          }

          // 如果没有输出历史，则监听SSH输出消息
          console.log(`服务器 ${server.name} 监听SSH输出消息...`)
          return new Promise((resolve) => {
            const socket = shellRef.getSocket()
            if (!socket) {
              console.error(`服务器 ${server.name} 无法获取Socket实例`)
              resolve({ server, success: false, error: '无法获取Socket实例' })
              return
            }

            let hasReceived = false
            const timeout = setTimeout(() => {
              if (!hasReceived) {
                console.warn(`服务器 ${server.name} 等待SSH输出超时，尝试直接发送命令`)
                socket.off('ssh_output', onSSHOutput)

                // 超时后尝试直接发送命令
                const success = shellRef.sendCommand(command)
                if (success) {
                  console.log(`✓ 命令已发送到服务器 ${server.name} (${server.ip}): ${command}`)
                  resolve({ server, success: true })
                } else {
                  resolve({ server, success: false, error: 'SSH输出超时且命令发送失败' })
                }
              }
            }, 3000) // 缩短超时时间到3秒

            const onSSHOutput = () => {
              if (!hasReceived) {
                hasReceived = true
                clearTimeout(timeout)
                socket.off('ssh_output', onSSHOutput)

                console.log(`服务器 ${server.name} 收到SSH输出，立即发送命令`)

                // 立即发送命令
                const success = shellRef.sendCommand(command)
                if (!success) {
                  console.error(`服务器 ${server.name} 命令发送失败`)
                  resolve({ server, success: false, error: '命令发送失败' })
                } else {
                  console.log(`✓ 命令已发送到服务器 ${server.name} (${server.ip}): ${command}`)
                  resolve({ server, success: true })
                }
              }
            }

            socket.on('ssh_output', onSSHOutput)
          })

        } catch (error: any) {
          console.error(`服务器 ${server.name} 处理失败:`, error.message)
          return { server, success: false, error: error.message }
        }
      })

      // 等待所有服务器处理完成
      const results = await Promise.all(serverPromises)

      // 统计结果
      const successCount = results.filter((result: any) => result.success).length
      const failCount = data.servers.length - successCount

      // 显示结果消息
      if (successCount > 0 && failCount === 0) {
        ElMessage.success(`命令已成功发送到 ${successCount} 台服务器`)
      } else if (successCount > 0 && failCount > 0) {
        ElMessage.warning(`命令发送完成：成功 ${successCount} 台，失败 ${failCount} 台`)
      } else {
        ElMessage.error(`命令发送失败，请检查服务器连接状态`)
      }

    } catch (error) {
      console.error('批量发送命令时出错:', error)
      ElMessage.error('批量发送命令失败，请重试')
    }
  }

  /**
   * 重置状态
   */
  reset(): void {
    this.query.tags = []
    this.query.all = false
    this.selectedServers = []
    this.currentServer = null
    this.tags = []
    this.tabDialogVisible = false
    this.commandDialogVisible = false
    this.uploadDialogVisible = false
    this.runDialogVisible = false
    this.scriptContent = undefined
    this.configList = []
    this.tableShellRefs = {}
  }
}
