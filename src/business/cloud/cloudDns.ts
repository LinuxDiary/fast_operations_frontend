import { getDnsList, deleteDns } from '@/api';
import { BaseListBusiness } from '../base/base';

/**
 * 域名解析数据接口
 */
export interface DnsData {
  id: number;
  ym: string; // 名称
  dns: string; // 域名DNS
  zcsj: string; // 注册时间
  dqsj: string; // 到期时间
  zcs: string; // 注册商
  zt_txt: string; // 域名状态
  ymfz: string; // 域名分组
}

/**
 * 查询参数接口
 */
export interface DnsQueryParams {
  page: number;
  size: number;
}

/**
 * 域名解析业务类
 */
export class CloudDns extends BaseListBusiness {
  // 数据属性
  public tabList: DnsData[] = [];
  public tableLoading = false;
  public total = 0;
  public searchName = '';
  public query: DnsQueryParams = {
    page: 1,
    size: 10
  };

  /**
   * 获取域名解析列表
   */
  public async getList(): Promise<void> {
    this.tableLoading = true;
    try {
      const params = {
        page: this.query.page,
        size: this.query.size
      };
      const response = await getDnsList({ params });
      this.tabList = response.data || [];
      this.total = response.pagination?.count || 0;
    } catch (error) {
      console.error('获取域名解析列表失败:', error);
    } finally {
      this.tableLoading = false;
    }
  }

  /**
   * 删除域名解析记录
   * @param id 记录ID
   */
  public async handleDelete(id: number): Promise<boolean> {
    try {
      await deleteDns(id);
      console.log('删除成功');
      await this.getList();
      return true;
    } catch (error) {
      console.error('删除失败:', error);
      return false;
    }
  }

  /**
   * 获取记录类型对应的颜色
   * @param type 记录类型
   * @returns 颜色类型
   */
  public getRecordTypeColor(type: string): string {
    const colorMap: Record<string, string> = {
      'A': 'primary',
      'AAAA': 'success',
      'CNAME': 'warning',
      'MX': 'info',
      'TXT': 'danger',
      'NS': 'primary',
      'PTR': 'warning'
    };
    return colorMap[type] || 'info';
  }

  /**
   * 更新查询参数并重新获取数据
   * @param params 查询参数
   */
  public async updateQuery(params: Partial<DnsQueryParams>): Promise<void> {
    this.query = { ...this.query, ...params };
    await this.getList();
  }

  /**
   * 分页变化处理
   * @param page 页码
   * @param size 页大小
   */
  public async handlePageChange(page: number, size: number): Promise<void> {
    await this.updateQuery({ page, size });
  }

  /**
   * 搜索处理
   * @param searchText 搜索文本
   */
  public handleSearch(searchText: string): void {
    this.searchName = searchText;
    // 这里可以添加搜索逻辑，如果API支持搜索参数
    // 目前只是更新搜索文本，实际搜索需要根据API接口调整
  }

  /**
   * 重置查询条件
   */
  public resetQuery(): void {
    this.query = {
      page: 1,
      size: 10
    };
    this.searchName = '';
  }

  /**
   * 初始化数据
   */
  public async init(): Promise<void> {
    await this.getList();
  }

  /**
   * 刷新数据
   */
  public async refresh(): Promise<void> {
    await this.getList();
  }
}
