/**
 * 资源配置项接口
 */
export interface ResourceConfigItem {
  /** 资源ID */
  id: string | number;
  /** 资源标签/显示名称 */
  label: string;
  /** 输入值 */
  inputValue: string;
  /** 资源路径 */
  path: string;
  /** 资源类型 */
  type: 'directory' | 'file';
  /** 映射目标路径 */
  mapping_target: string;
  /** 是否自动同步 */
  auto_sync: boolean;
}

/**
 * 资源配置组件的Props接口
 */
export interface ResourceConfigProps {
  /** 资源配置列表 */
  modelValue: ResourceConfigItem[];
  /** 服务器ID列表 */
  hostIds?: number[] | string[];
  /** 云主机ID列表 */
  cloudHostIds?: number[] | string[];
}

/**
 * 资源配置组件的Emits接口
 */
export interface ResourceConfigEmits {
  /** 更新modelValue事件 */
  (e: 'update:modelValue', value: ResourceConfigItem[]): void;
  /** 变化事件 */
  (e: 'change', value: ResourceConfigItem[]): void;
}
