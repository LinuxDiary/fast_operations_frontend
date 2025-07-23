import { BaseDetailBusiness } from "../base/base";

/**
 * 域名解析编辑表单数据接口
 */
export interface DnsEditFormData {
  id?: number;
  ym?: string; // 名称
  dns?: string; // 域名DNS
  zcsj?: string; // 注册时间
  dqsj?: string; // 到期时间
  zcs?: string; // 注册商
  zt_txt?: string; // 域名状态
  ymfz?: string; // 域名分组
}

/**
 * 域名解析编辑业务类
 */
export class CloudDnsEdit extends BaseDetailBusiness {
  // 数据属性
  public dialogVisible = false;
  public title = '修改域名解析';
  public isEdit = false;
  public formData: DnsEditFormData = {};
  public loading = false;

  // 表单验证规则
  public rules = {
    ym: [
      { required: true, message: '请输入域名名称', trigger: 'blur' }
    ],
    dns: [
      { required: true, message: '请输入域名DNS', trigger: 'blur' }
    ]
  };

  /**
   * 打开编辑弹窗
   * @param row 域名解析数据（可选，用于编辑模式）
   */
  public open(row?: DnsEditFormData): void {
    this.dialogVisible = true;
    this.formData = row ? { ...row } : {};
    this.isEdit = !!row;
    this.title = row ? '修改域名解析' : '创建域名解析';
  }

  /**
   * 关闭编辑弹窗
   */
  public close(): void {
    this.dialogVisible = false;
    this.formData = {};
    this.isEdit = false;
    this.loading = false;
  }

  /**
   * 验证表单数据
   * @returns 验证结果
   */
  public validateForm(): { valid: boolean; message?: string } {
    if (!this.formData.ym?.trim()) {
      return { valid: false, message: '请输入域名名称' };
    }
    if (!this.formData.dns?.trim()) {
      return { valid: false, message: '请输入域名DNS' };
    }
    return { valid: true };
  }

  /**
   * 确认提交
   * @returns Promise<boolean> 是否成功
   */
  public async handleConfirm(): Promise<boolean> {
    try {
      this.loading = true;

      // 验证表单
      const validation = this.validateForm();
      if (!validation.valid) {
        console.warn(validation.message);
        return false;
      }

      if (this.isEdit) {
        // 修改模式
        // await updateDns(this.formData);
        console.log('修改域名解析成功');
      } else {
        // 创建模式
        // await createDns(this.formData);
        console.log('创建域名解析成功');
      }

      this.close();
      return true;
    } catch (error) {
      console.error('操作失败:', error);
      return false;
    } finally {
      this.loading = false;
    }
  }

  /**
   * 更新表单字段
   * @param field 字段名
   * @param value 字段值
   */
  public updateField(field: keyof DnsEditFormData, value: any): void {
    this.formData[field] = value;
  }

  /**
   * 获取表单数据
   * @returns 表单数据
   */
  public getFormData(): DnsEditFormData {
    return { ...this.formData };
  }

  /**
   * 重置表单数据
   */
  public resetForm(): void {
    this.formData = {};
  }

  /**
   * 设置加载状态
   * @param loading 加载状态
   */
  public setLoading(loading: boolean): void {
    this.loading = loading;
  }
}
