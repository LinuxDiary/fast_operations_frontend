import { BaseListDetailBusiness } from './base/base'
import http from './http/http'

/**
 * 日志页面业务类
 * 处理日志列表和详情的业务逻辑
 */
export class LogPage extends BaseListDetailBusiness {
  constructor({ page = 1, size = 10 } = {}) {
    super({ page, size })
  }

  /**
   * 获取日志列表
   */
  async getList(): Promise<any> {
    this.tableLoading = true
    try {
      const res = await http.getCommandLogs({
        page: this.page,
        size: this.size,
      })
      this.tableList = res.data || []
      this.total = res.total || 0
      return res
    } catch (error) {
      console.error('获取日志列表失败:', error)
      throw error
    } finally {
      this.tableLoading = false
    }
  }

  /**
   * 获取日志详情
   * @param id 日志ID
   */
  async getDetail(id: number): Promise<any> {
    this.detailLogding = true
    try {
      const res = await http.getCommandDetail(id)
      this.rowDetail = res
      return res
    } catch (error) {
      console.error('获取日志详情失败:', error)
      throw error
    } finally {
      this.detailLogding = false
    }
  }

  /**
   * 打开详情弹窗
   * @param id 日志ID
   */
  async openDetail(id: number): Promise<any> {
    try {
      this.detailDialogVisible = true
      const res = await this.getDetail(id)
      return res
    } catch (error) {
      this.detailDialogVisible = false
      throw error
    }
  }

  /**
   * 关闭详情弹窗
   */
  closeDetail(): void {
    super.closeDetail()
  }

  /**
   * 初始化数据
   */
  init(): void {
    this.getList()
  }
}
