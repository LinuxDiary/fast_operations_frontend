const isPlainObject = (v: unknown): v is Record<string, unknown> => {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
};

const pickContentChildren = (content: unknown): CascaderNode[] => {
  if (!isPlainObject(content)) return [];
  const nodes: CascaderNode[] = [];
  for (const k of Object.keys(content)) {
    if (typeof k === 'string' && k.trim().length > 0) {
      nodes.push({ value: k, label: k });
    }
  }
  return nodes;
};

export const toCascaderOptionsFromGroups = (groups: FieldGroupsTree): CascaderNode[] => {
  if (!isPlainObject(groups)) return [];
  const result: CascaderNode[] = [];
  for (const key of Object.keys(groups)) {
    if (typeof key !== 'string' || key.trim().length === 0) continue;
    const nodeVal = (groups as Record<string, unknown>)[key];
    let children: CascaderNode[] | undefined;
    if (isPlainObject(nodeVal)) {
      if ('content' in nodeVal) {
        children = pickContentChildren((nodeVal as Record<string, unknown>)['content']);
      } else {
        children = toCascaderOptionsFromGroups(nodeVal as Record<string, unknown>);
      }
    }
    const node: CascaderNode = { value: key, label: key };
    if (children && children.length > 0) node.children = children;
    result.push(node);
  }
  return result;
};
