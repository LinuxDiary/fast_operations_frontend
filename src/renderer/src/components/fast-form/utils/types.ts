export const BASIC_TYPES = ['string', 'number', 'boolean', 'date', 'datetime', 'datetimerange', 'textarea'] as const;

export const FIELD_TYPE_OPTIONS = [
  { label: '自定义', value: 'custom' },
  { label: '字符串', value: 'string' },
  { label: '数字', value: 'number' },
  { label: '布尔值', value: 'boolean' },
  { label: '日期', value: 'date' },
  { label: '日期时间', value: 'datetime' },
  { label: '日期范围', value: 'datetimerange' },
  { label: '多行文本', value: 'textarea' },
  { label: '对象', value: 'object' },
  { label: '数组', value: 'array' },
];

export const ARRAY_ITEM_TYPE_OPTIONS = [
  { label: '字符串', value: 'string' },
  { label: '数字', value: 'number' },
  { label: '布尔值', value: 'boolean' },
  { label: '日期', value: 'date' },
  { label: '对象', value: 'object' },
  { label: '自定义', value: 'custom' },
];

export interface ObjectProperty {
  key: string;
  type: string;
  objectProps?: ObjectProperty[];
  arrayItemType?: string;
}

export interface FormFieldConfig {
  key: string;
  type: string;
  title: string;
  description?: string;
  placeholder?: string;
  default?: any;
  required?: boolean;
  enum?: any[];
}

export interface CustomFieldParams {
  type: string;
  label?: string;
  placeholder?: string;
  class?: string;
  style?: string | object;
  required?: boolean;
  disabled?: boolean;
  options?: Array<{ label: string; value: any }>;
  multiple?: boolean;
  rows?: number;
  min?: number;
  max?: number;
  step?: number;
  checkboxLabel?: string;
  showText?: boolean;
  showAlpha?: boolean;
  allowHalf?: boolean;
  showInput?: boolean;
  properties?: FormFieldConfig[];
  description?: string;
  default?: any;
  predefine?: string[];
}

export interface FieldConfig {
  key: string;
  type:
    | 'string'
    | 'number'
    | 'boolean'
    | 'date'
    | 'datetime'
    | 'datetimerange'
    | 'textarea'
    | 'object'
    | 'array'
    | 'custom'
    | 'checkbox';
  label?: string;
  placeholder?: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;
  class?: string;
  style?: string | object;

  arrayItemType?: string;
  customConfig?: string;

  objectProperties?: string;
  objectProps?: ObjectProperty[];

  customParams?: CustomFieldParams;

  options?: Array<{ label: string; value: any }>;
  multiple?: boolean;
  rows?: number;
  min?: number;
  max?: number;
  step?: number;
  checkboxLabel?: string;
  showText?: boolean;
  showAlpha?: boolean;
  allowHalf?: boolean;
  showInput?: boolean;
  predefine?: string[];
}
