/**
 * 选择资源组件的树节点类型
 */
export type ResourceType = 'directory' | 'file' | 'image' | 'text' | string;

export interface ResourceNode {
  /** 资源ID */
  id: string;
  /** 资源名称（文件夹名或文件名） */
  name: string;
  /** 完整路径（目录以/结尾，文件不以/结尾） */
  path: string;
  /** 父级目录路径（以/结尾） */
  parentPath: string;
  /** 资源类型 */
  type: ResourceType;
  /** 是否展开 */
  expanded: boolean;
  /** 是否正在加载子项 */
  loading: boolean;
  /** 子节点 */
  children?: ResourceNode[];
}

export interface SelectResourceTagNode {
  value: string;
  label: string;
  type: ResourceType;
  level: number;
  path: string;
  expanded: boolean;
  loading: boolean;
  children?: SelectResourceTagNode[];
  parent?: SelectResourceTagNode;
}
