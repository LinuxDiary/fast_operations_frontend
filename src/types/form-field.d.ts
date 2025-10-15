/**
 * 表单字段配置类型定义
 */
export interface FormField {
  /** 字段唯一标识 */
  id: string;
  /** 字段类型 */
  type: 'script' | 'cloud_build_machine' | 'string' | 'number' | 'boolean' | 'date' | 'textarea';
  /** 字段键名 */
  key: string;
  /** 字段标签 */
  label: string;
  /** 占位符文本 */
  placeholder: string;
  /** 是否必填 */
  required: boolean;
  /** 是否禁用 */
  disabled: boolean;
  /** 默认值 */
  defaultValue: string;
  /** 字段描述 */
  description: string;
}