import { BaseListDetailBusiness } from '../base/base'
import http from '../http/http'
import { ElMessage, ElMessageBox } from 'element-plus'
import { downloadBinaryFile } from '@/utils'

/**
 * 项目查询接口
 */
export interface ProjectQuery {
  page: number
  size: number
}

/**
 * 项目项接口
 */
export interface ProjectItem {
  id: string
  name: string
  desc?: string
  template_id: string
  config: any
  action_groups: any[]
  hosts: string[]
  path: string
  tpl_detail: any
}

/**
 * 项目业务类，继承基础列表详情业务类
 * 包含项目管理的所有业务逻辑
 */
export class Project extends BaseListDetailBusiness {
  constructor({ page = 1, size = 100 } = {}) {
    super({ page, size })
  }

  // 查询条件
  public query: ProjectQuery = {
    page: 1,
    size: 100,
  }

  tableList: ProjectItem[] = []

  /**
   * 实现抽象方法：获取项目列表
   * @param params 查询参数
   * @returns Promise<any>
   */
  async getList(params: any = {}): Promise<any> {
    this.tableLoading = true
    try {
      const res = await http.getProjectList({
        ...this.query,
        ...params,
      })
      this.tableList = res.data || []
      this.total = res.total || 0
      return res
    } catch (error) {
      console.error('获取项目列表失败:', error)
      throw error
    } finally {
      this.tableLoading = false
    }
  }

  /**
   * 删除项目
   * @param id 项目ID
   */
  async deleteProject(id: string): Promise<void> {
    try {
      await http.deleteProject(id)
      ElMessage.success('删除成功')
      await this.getList()
    } catch (error) {
      console.error('删除项目失败:', error)
      throw error
    }
  }

  /**
   * 克隆项目
   * @param id 项目ID
   */
  async cloneProject(id: string): Promise<boolean> {
    try {
      await ElMessageBox.confirm('确认克隆该项目吗？', '克隆项目', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })
      const res = await http.cloneProject(id)
      if (res) {
        ElMessage.success('项目克隆成功')
        await this.getList()
        return true
      }
      return false
    } catch (error) {
      if (error === 'cancel') {
        // 用户取消操作
        return false
      }
      console.error('克隆项目失败:', error)
      return false
    }
  }

  /**
   * 导出项目
   * @param item 项目数据
   */
  async exportProject(item: ProjectItem): Promise<void> {
    try {
      const res = await http.exportProject(item.id)
      if (res) {
        const filename = item.name ? `project_${item.name}_${item.id}` : `project_${item.id}`
        downloadBinaryFile(res, filename, 'application/zip')
        ElMessage.success('项目导出成功')
      } else {
        ElMessage.error('项目导出失败')
      }
    } catch (error) {
      console.error('导出项目失败:', error)
      ElMessage.error('导出项目失败')
    }
  }

  /**
   * 导入项目
   * @param formData 表单数据
   */
  async importProject(formData: FormData): Promise<void> {
    try {
      await http.importProject(formData)
      ElMessage.success('项目导入成功')
      await this.getList()
    } catch (error) {
      console.error('导入项目失败:', error)
      throw error
    }
  }

  /**
   * 复制项目ID到剪贴板
   * @param id 项目ID
   * @param copyFn 复制函数
   */
  async copyProjectId(id: string, copyFn: (text: string) => Promise<void>): Promise<void> {
    try {
      await copyFn(id)
      ElMessage.success('复制成功')
    } catch (error) {
      console.error('复制失败:', error)
      ElMessage.error('复制失败')
    }
  }

  /**
   * 初始化数据
   */
  init(): void {
    this.getList()
  }
}
