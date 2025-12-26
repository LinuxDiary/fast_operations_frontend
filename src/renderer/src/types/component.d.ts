// 组件相关类型声明文件

declare namespace Component {
  // 上传对话框组件类型
  interface UploadDialogProps {
    /** 弹窗显示状态 */
    modelValue: boolean;
    /** 关联的ID */
    relatedId?: string | string[];
    /** 上传URL */
    uploadUrl?: string;
    /** 接受的文件类型 */
    accept?: string;
    /** 是否支持多文件上传 */
    multiple?: boolean;
    /** 文件大小限制（MB） */
    maxSize?: number;
  }

  interface UploadDialogEmits {
    /** 更新弹窗显示状态 */
    (e: 'update:modelValue', value: boolean): void;
    /** 上传成功回调 */
    (e: 'success', fileName: string): void;
    /** 上传失败回调 */
    (e: 'error', error: Error | string): void;
  }

  // 批量命令对话框组件类型
  interface BatchCommandDialogProps {
    /** 弹窗显示状态 */
    visible: boolean;
    /** 选中的服务器列表 */
    selectedServers: any[];
    /** 对话框标题 */
    title?: string;
  }

  interface BatchCommandDialogEmits {
    /** 更新弹窗显示状态 */
    (e: 'update:visible', value: boolean): void;
    /** 发送命令事件 */
    (e: 'send-command', data: { servers: any[]; command: string }): void;
  }

  // 批量上传文件对话框组件类型
  interface BatchUploadFileDialogProps {
    /** 弹窗显示状态 */
    visible: boolean;
    /** 关联的ID列表 */
    relatedId?: string[];
    /** 上传URL */
    uploadUrl?: string;
    /** 最大文件数量 */
    maxCount?: number;
  }

  interface BatchUploadFileDialogEmits {
    /** 更新弹窗显示状态 */
    (e: 'update:visible', value: boolean): void;
    /** 上传成功回调 */
    (e: 'success', files: string[]): void;
    /** 上传失败回调 */
    (e: 'error', error: Error | string): void;
  }

  // 安全组选择器组件类型
  interface SecurityGroupSelectorProps {
    /** 当前选中的安全组 */
    modelValue?: any[];
    /** VPC ID */
    vpcId?: string;
    /** 是否支持多选 */
    multiple?: boolean;
    /** 是否禁用 */
    disabled?: boolean;
    /** 占位符文本 */
    placeholder?: string;
  }

  interface SecurityGroupSelectorEmits {
    /** 更新选中值 */
    (e: 'update:modelValue', value: any[]): void;
    /** 选择变化事件 */
    (e: 'change', value: any[]): void;
  }

  // 子网选择器组件类型
  interface SubnetSelectorProps {
    /** 当前选中的子网 */
    modelValue?: any;
    /** VPC ID */
    vpcId?: string;
    /** 可用区 */
    availabilityZone?: string;
    /** 是否禁用 */
    disabled?: boolean;
    /** 占位符文本 */
    placeholder?: string;
  }

  interface SubnetSelectorEmits {
    /** 更新选中值 */
    (e: 'update:modelValue', value: any): void;
    /** 选择变化事件 */
    (e: 'change', value: any): void;
  }

  // 实例类型选择器组件类型
  interface InstanceTypeSelectorProps {
    /** 当前选中的实例类型 */
    modelValue?: any;
    /** 实例类别过滤 */
    category?: string;
    /** 是否禁用 */
    disabled?: boolean;
    /** 占位符文本 */
    placeholder?: string;
  }

  interface InstanceTypeSelectorEmits {
    /** 更新选中值 */
    (e: 'update:modelValue', value: any): void;
  }

  // 系统选择器组件类型
  interface SystemSelectorProps {
    /** 当前选中的系统 */
    modelValue?: any;
    /** 架构类型 */
    architecture?: string;
    /** 平台类型 */
    platform?: string;
    /** 是否禁用 */
    disabled?: boolean;
  }

  interface SystemSelectorEmits {
    /** 更新选中值 */
    (e: 'update:modelValue', value: any): void;
    /** 选择变化事件 */
    (e: 'change', value: any): void;
  }

  // 密钥对选择器组件类型
  interface KeyPairSelectorProps {
    /** 当前选中的密钥对 */
    modelValue?: string;
    /** 区域 */
    region?: string;
    /** 是否禁用 */
    disabled?: boolean;
    /** 占位符文本 */
    placeholder?: string;
  }

  interface KeyPairSelectorEmits {
    /** 更新选中值 */
    (e: 'update:modelValue', value: string): void;
    /** 选择变化事件 */
    (e: 'change', value: string): void;
  }

  // 云参数输入组件类型
  interface CloudParamsInputProps {
    /** 参数值 */
    modelValue: CloudParam[];
    /** 是否禁用 */
    disabled?: boolean;
  }

  interface CloudParamsInputEmits {
    /** 更新参数值 */
    (e: 'update:modelValue', value: CloudParam[]): void;
  }

  // 云参数类型
  interface CloudParam {
    key: string;
    desc: string;
    type: string;
    default: string;
    required: boolean;
  }

  // 对象输入组件类型
  interface ObjectInputProps {
    /** 对象值 */
    modelValue: Record<string, any>;
    /** 只读键列表 */
    readonlyKeys?: string[];
    /** 是否禁用 */
    disabled?: boolean;
    /** 占位符 */
    placeholder?: {
      key?: string;
      value?: string;
    };
  }

  interface ObjectInputEmits {
    /** 更新对象值 */
    (e: 'update:modelValue', value: Record<string, any>): void;
  }

  // 字段选择组件类型
  interface SelectFieldProps {
    /** 当前选中的字段 */
    modelValue?: any;
    /** 字段类型 */
    fieldType?: string;
    /** 是否禁用 */
    disabled?: boolean;
  }

  interface SelectFieldEmits {
    /** 更新选中值 */
    (e: 'update:modelValue', value: any): void;
  }

  // 模板项类型
  interface TemplateItem {
    id: string;
    name: string;
    description?: string;
    category?: string;
    tags?: string[];
    [key: string]: any;
  }

  // 执行者项类型
  interface ActorItem {
    id: string;
    name: string;
    type: string;
    status?: string;
    [key: string]: any;
  }

  // 应用项类型
  interface AppItem {
    id: string;
    name: string;
    version?: string;
    description?: string;
    [key: string]: any;
  }

  // DNS记录类型
  interface DnsRecord {
    id?: string;
    name: string;
    type: 'A' | 'AAAA' | 'CNAME' | 'MX' | 'TXT' | 'NS' | 'PTR' | 'SRV';
    value: string;
    ttl?: number;
    priority?: number;
    weight?: number;
    port?: number;
  }

  // 域名详情类型
  interface DomainDetail {
    id: string;
    name: string;
    status: string;
    registrar?: string;
    createdAt?: string;
    expiresAt?: string;
    nameServers?: string[];
    records?: DnsRecord[];
    [key: string]: any;
  }

  // DNS详情组件Emits类型
  interface DnsDetailEmits {
    /** 关闭事件 */
    (e: 'close'): void;
    /** 刷新事件 */
    (e: 'refresh'): void;
  }

  // 图片列表类型
  interface ImgList {
    datalist: any[];
    imgloadlist: any[];
    [key: string]: any;
  }

  // 脚本类型（用于脚本管理）
  interface Script {
    id: string;
    name: string;
    content?: string;
    description?: string;
    language?: string;
    parameters?: any[];
    tags?: string[];
    [key: string]: any;
  }

  // 通用组件Props基础类型
  interface BaseComponentProps {
    /** 组件ID */
    id?: string;
    /** CSS类名 */
    className?: string;
    /** 内联样式 */
    style?: Record<string, any>;
    /** 是否禁用 */
    disabled?: boolean;
    /** 是否只读 */
    readonly?: boolean;
    /** 是否可见 */
    visible?: boolean;
  }

  // 通用表单组件Props类型
  interface BaseFormComponentProps extends BaseComponentProps {
    /** 字段名 */
    name?: string;
    /** 标签文本 */
    label?: string;
    /** 占位符 */
    placeholder?: string;
    /** 是否必填 */
    required?: boolean;
    /** 验证规则 */
    rules?: any[];
    /** 错误信息 */
    error?: string;
    /** 帮助文本 */
    help?: string;
  }

  interface RemarkTagProps {
    text?: string;
    previewLength?: number;
    type?: 'primary' | 'success' | 'info' | 'warning' | 'danger';
    size?: 'small' | 'default' | 'large';
  }
}
