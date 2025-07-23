interface BaseQuery {
  page: number
  size: number
}

/**
 * 基础业务类 - 只包含通用功能
 */
export abstract class BaseBusiness {
  logLoading: boolean = false

  reset(): void {
    this.logLoading = false
  }
}

/**
 * 列表业务类 - 专门处理列表相关功能
 */
export abstract class BaseListBusiness extends BaseBusiness implements BaseQuery {
  page: number = 1
  size: number = 10
  total: number = 0
  tableLoading: boolean = false
  tableList: unknown[] = []

  constructor({ page = 1, size = 10 } = {}) {
    super()
    this.page = page
    this.size = size
  }

  /**
   * 抽象方法：获取列表数据
   * 子类必须实现此方法
   */
  abstract getList(params?: any): Promise<any>

  reset(): void {
    super.reset()
    this.page = 1
    this.size = 10
    this.total = 0
    this.tableLoading = false
    this.tableList = []
  }
}

/**
 * 详情业务类 - 专门处理详情相关功能
 */
export abstract class BaseDetailBusiness extends BaseBusiness {
  detailVisible: boolean = false
  currentData: any = {}
  detailLoading: boolean = false

  open(data?: any): void {
    this.detailVisible = true
    this.currentData = data || {}
  }

  close(): void {
    this.detailVisible = false
    this.currentData = {}
    this.detailLoading = false
  }

  reset(): void {
    super.reset()
    this.close()
  }
}

/**
 * 组合类 - 需要列表+详情功能时使用
 */
export abstract class BaseListDetailBusiness extends BaseListBusiness {
  // 详情相关状态
  rowDetail: any = {}
  detailDialogVisible: boolean = false
  currentRow: any = {}
  detailLogding: boolean = false

  /**
   * 通用的显示详情弹窗方法
   * @param row 行数据
   */
  async showDetail(row: any): Promise<void> {
    this.currentRow = row
    this.detailDialogVisible = true
  }

  /**
   * 关闭详情弹窗
   */
  closeDetail(): void {
    this.detailDialogVisible = false
    this.rowDetail = {}
    this.currentRow = {}
    this.detailLogding = false
  }

  reset(): void {
    super.reset()
    this.closeDetail()
  }
}

// // 保持向后兼容性的别名
// export abstract class BaseTableBusiness extends BaseListBusiness {}
// export abstract class BaseTableDetailBusiness extends BaseListDetailBusiness {}
