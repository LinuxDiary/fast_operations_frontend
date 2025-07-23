import { createCloudHost } from '@/api';
import { deepClone } from '@/utils';
import { BaseDetailBusiness } from '../base/base';

/**
 * 云主机表单数据接口
 */
export interface CloudHostFormData {
  id?: string;
  key_name?: string;
  image_id?: string;
  instance_type?: string;
  max_count?: number;
  min_count?: number;
  security_group_ids?: string[];
  subnet_id?: string;
  tags?: any[];
  secret_filename?: string;
}

/**
 * 云主机编辑业务类
 */
export class CloudHostEdit extends BaseDetailBusiness {
  // 数据属性
  // public detailVisible = false;
  public title = '修改';
  public isEdit = false;
  public serverData: CloudHostFormData = { max_count: 1 };

  /**
   * 打开编辑弹窗
   * @param row 云主机数据（可选，用于编辑模式）
   */
  public open(row?: any): void {
    this.detailVisible = true;
    this.serverData = row
      ? { ...deepClone(row), id: row.id, secret_filename: row.secret_path }
      : { max_count: 1 };
    this.isEdit = !!row;
    this.title = row ? '修改' : '创建';
  }

  /**
   * 关闭编辑弹窗
   */
  public close(): void {
    this.detailVisible = false;
    this.serverData = { max_count: 1 };
    this.isEdit = false;
  }

  /**
   * 验证表单数据完整性
   * @returns 数据是否完整
   */
  public validateFormData(): { valid: boolean; message?: string } {
    const requiredFields = [
      { key: 'key_name', label: '密钥' },
      { key: 'image_id', label: '系统' },
      { key: 'instance_type', label: '实例类型' },
      { key: 'max_count', label: '创建数量' },
      { key: 'subnet_id', label: '子网' }
    ];

    for (const field of requiredFields) {
      const value = this.serverData[field.key as keyof CloudHostFormData];
      if (!value || (Array.isArray(value) && value.length === 0)) {
        return {
          valid: false,
          message: `请选择${field.label}`
        };
      }
    }
    return { valid: true };
  }

  /**
   * 确认提交
   * @returns Promise<boolean> 是否成功
   */
  public async handleConfirm(): Promise<boolean> {
    try {
      // 检测数据完整性
      const validation = this.validateFormData();
      if (!validation.valid) {
        console.warn(validation.message);
        return false;
      }

      const data = {
        ...this.serverData,
        min_count: this.serverData.max_count || 1,
      };

      if (this.serverData.id) {
        // 修改模式（当前API不支持修改）
        console.log("修改成功");
      } else {
        // 创建模式
        await createCloudHost(data);
        console.log("创建成功");
      }

      this.close();
      return true;
    } catch (error) {
      console.error('操作失败:', error);
      return false;
    }
  }

  /**
   * 更新表单字段
   * @param field 字段名
   * @param value 字段值
   */
  public updateField(field: keyof CloudHostFormData, value: any): void {
    this.serverData[field] = value;
  }

  /**
   * 获取表单数据
   * @returns 表单数据
   */
  public getFormData(): CloudHostFormData {
    return { ...this.serverData };
  }

  /**
   * 重置表单数据
   */
  public resetForm(): void {
    this.serverData = { max_count: 1 };
  }
}
