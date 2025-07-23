import { BaseListDetailBusiness } from '../base/base'
import http from '../http/http'
import { ElMessage, ElMessageBox } from 'element-plus'
import { downloadBinaryFile } from '@/utils'

/**
 * 模板查询接口
 */
export interface TemplateQuery {
  page: number
  size: number
}

/**
 * 模板项接口
 */
export interface TemplateItem {
  id: string
  name: string
  version: string
  type: string
  config_template: string
}

/**
 * 模板业务类
 */
export class Template extends BaseListDetailBusiness {
  constructor({ page = 1, size = 20 } = {}) {
    super({ page, size })
  }

  // 查询条件
  public query: TemplateQuery = {
    page: 1,
    size: 20,
  }

  tableList: TemplateItem[] = []

  /**
   * 实现抽象方法：获取模板列表
   * @param params 查询参数
   * @returns Promise<any>
   */
  async getList(params: any = {}): Promise<any> {
    this.tableLoading = true
    try {
      const res = await http.getTemplateList({
        ...this.query,
        ...params,
      })
      this.tableList = res.data || []
      this.total = res.total || 0
      return res
    } catch (error) {
      console.error('获取模板列表失败:', error)
      throw error
    } finally {
      this.tableLoading = false
    }
  }

  /**
   * 删除模板
   * @param id 模板ID
   */
  async deleteTemplate(id: string): Promise<void> {
    try {
      await ElMessageBox.confirm('确认删除该模板吗？', '删除模板', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })
      await http.deleteTemplateList(id)
      ElMessage.success('删除成功')
      await this.getList()
    } catch (error) {
      console.error('删除模板失败:', error)
      ElMessage.error('删除失败')
      throw error
    }
  }

  /**
   * 导出模板
   * @param item 模板项
   */
  async exportTemplate(item: TemplateItem): Promise<void> {
    try {
      const res = await http.exportTemplate(item.id)
      if (res) {
        const filename = item.name ? `template_${item.name}_${item.id}.zip` : `template_${item.id}.zip`
        downloadBinaryFile(res, filename, 'application/zip')
        ElMessage.success('模板导出成功')
      } else {
        ElMessage.error('获取模板详情失败')
      }
    } catch (error) {
      console.error('导出模板失败:', error)
      ElMessage.error('导出模板失败')
      throw error
    }
  }

  /**
   * 克隆模板
   * @param id 模板ID
   */
  async cloneTemplate(id: string): Promise<void> {
    try {
      const confirmed = await ElMessageBox.confirm('确认克隆该模板吗？', '克隆模板', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      })

      if (confirmed) {
        const res = await http.cloneTemplate(id)
        if (res) {
          ElMessage.success('模板克隆成功')
          await this.getList()
        }
      }
    } catch (error) {
      if (error !== 'cancel') {
        console.error('克隆模板失败:', error)
        ElMessage.error('克隆模板失败')
        throw error
      }
    }
  }

  /**
   * 导入模板
   * @param formData 表单数据
   */
  async importTemplate(formData: FormData): Promise<void> {
    try {
      await http.importTemplate(formData)
      ElMessage.success('导入成功')
      await this.getList()
    } catch (error) {
      console.error('导入模板失败:', error)
      ElMessage.error('导入失败')
      throw error
    }
  }



  /**
   * 初始化
   */
  async init(): Promise<void> {
    await this.getList()
  }
}
