interface CascaderNode {
  value: string;
  label: string;
  children?: CascaderNode[];
}

type FieldGroupsTree = Record<string, unknown>;
