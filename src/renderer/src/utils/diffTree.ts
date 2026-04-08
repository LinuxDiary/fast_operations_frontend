import type {
  ProjectDiffData,
  DiffBuildOptions,
  DiffNode,
  FieldNodeData,
  ScriptGroupData,
  ScriptData,
  ProjectNodeData,
  GroupNodeData,
  ScriptNodeData,
  NodePayload,
  SelectedDiffResult,
  ConfigParamItem,
  ResourceMappingItem,
} from '@renderer/types/diff-model';
/*
  Reusable diff builder and selection helpers for project/group/script structures.
  Pure TypeScript: no Vue imports. Designed for Electron renderer usage.
*/

function groupKey(g: ScriptGroupData): string {
  return g._uuid ? `uuid:${g._uuid}` : `name:${g.name}`;
}

function scriptKey(s: ScriptData): string {
  if (typeof s.script_id === 'number') {
    return `id:${s.script_id}`;
  }
  if (s._uuid) {
    return `uuid:${s._uuid}`;
  }
  return `name:${s.script_entity.name}`;
}

function toProjectNodeData(p: ProjectDiffData): ProjectNodeData {
  return { id: p.id, name: p.name };
}

function toGroupNodeData(g: ScriptGroupData): GroupNodeData {
  return { uuid: g._uuid, name: g.name };
}

function toScriptNodeData(s: ScriptData): ScriptNodeData {
  return { uuid: s._uuid, script_id: s.script_id, name: s.script_entity.name, json: JSON.stringify(s) };
}

function safeString(v: unknown): string {
  try {
    if (typeof v === 'string') return v;
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (v === null || v === undefined) return '';
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

export function buildProjectDiff(
  oldRes: ProjectDiffData,
  newRes: ProjectDiffData,
  options?: DiffBuildOptions
): DiffNode {
  const prefer: 'left' | 'right' = options?.prefer ?? 'right';

  const rootChildren: DiffNode[] = [];

  // Field: Project Name
  const nameNode: DiffNode = {
    id: 'field:name',
    type: 'field',
    left: { label: '项目名称', value: oldRes.name },
    right: { label: '项目名称', value: newRes.name },
    children: [],
    selection: prefer,
  };
  rootChildren.push(nameNode);

  // Field: Description
  const descNode: DiffNode = {
    id: 'field:description',
    type: 'field',
    left: { label: '项目描述', value: oldRes.description ?? '' },
    right: { label: '项目描述', value: newRes.description ?? '' },
    children: [],
    selection: prefer,
  };
  rootChildren.push(descNode);

  // git_repo：branch / repository / authorization 三个子字段独立对比
  const gitFields: Array<{ key: string; label: string }> = [
    { key: 'branch', label: 'Git 分支' },
    { key: 'repository', label: 'Git 仓库地址' },
    { key: 'authorization', label: 'Git 授权 Token' },
  ];
  for (const { key, label } of gitFields) {
    const oldVal = (oldRes.git_repo as Record<string, string> | undefined)?.[key] ?? '';
    const newVal = (newRes.git_repo as Record<string, string> | undefined)?.[key] ?? '';
    const hasOld = !!(oldRes.git_repo as Record<string, string> | undefined)?.[key];
    const hasNew = !!(newRes.git_repo as Record<string, string> | undefined)?.[key];
    rootChildren.push({
      id: `git_repo:${key}`,
      type: 'field',
      left: hasOld || oldVal ? { label, value: oldVal } : undefined,
      right: hasNew || newVal ? { label, value: newVal } : undefined,
      children: [],
      selection: prefer,
    } satisfies DiffNode);
  }

  // Tags
  const oldTags: ReadonlyArray<string> = oldRes.tags ?? [];
  const newTags: ReadonlyArray<string> = newRes.tags ?? [];
  const tagKeys = new Set<string>([...oldTags, ...newTags]);
  for (const t of tagKeys) {
    const hasOld = oldTags.includes(t);
    const hasNew = newTags.includes(t);
    const tagNode: DiffNode = {
      id: `tag:${t}`,
      type: 'field',
      left: hasOld ? { label: t, value: t } : undefined,
      right: hasNew ? { label: t, value: t } : undefined,
      children: [],
      selection: hasOld && hasNew ? prefer : 'none',
    };
    rootChildren.push(tagNode);
  }

  // Field: Project Host
  const hostNode: DiffNode = {
    id: 'field:host',
    type: 'field',
    left: { label: '项目主机', value: JSON.stringify(oldRes.hosts) },
    right: { label: '项目主机', value: JSON.stringify(newRes.hosts) },
    children: [],
    selection: prefer,
  };
  rootChildren.push(hostNode);
  // Field: Project Cloud Host
  const cloudHostNode: DiffNode = {
    id: 'field:cloud_host',
    type: 'field',
    left: { label: '项目云主机', value: JSON.stringify(oldRes.cloud_hosts) },
    right: { label: '项目云主机', value: JSON.stringify(newRes.cloud_hosts) },
    children: [],
    selection: prefer,
  };
  rootChildren.push(cloudHostNode);

  const oldCfgArr: ReadonlyArray<ConfigParamItem> = oldRes.params || [];
  const newCfgArr: ReadonlyArray<ConfigParamItem> = newRes.params || [];
  const oldMap = new Map<string, ConfigParamItem>((oldCfgArr || []).map(x => [x.param_key, x]));
  const newMap = new Map<string, ConfigParamItem>((newCfgArr || []).map(x => [x.param_key, x]));
  const cfgKeys = new Set<string>([...oldMap.keys(), ...newMap.keys()]);
  for (const key of cfgKeys) {
    const o = oldMap.get(key)?.param_value;
    const n = newMap.get(key)?.param_value;
    const cfgNode: DiffNode = {
      id: `config:${key}`,
      type: 'field',
      left: oldMap.has(key) ? { label: key, value: safeString(o) } : undefined,
      right: newMap.has(key) ? { label: key, value: safeString(n) } : undefined,
      children: [],
      selection: oldMap.has(key) && newMap.has(key) ? prefer : 'none',
    };
    rootChildren.push(cfgNode);
  }

  // Resource mapping
  const oldResources: ReadonlyArray<ResourceMappingItem> = oldRes.resource_mapping ?? [];
  const newResources: ReadonlyArray<ResourceMappingItem> = newRes.resource_mapping ?? [];
  const resMapOld = new Map<string, ResourceMappingItem>(oldResources.map(r => [r.mapping_path, r]));
  const resMapNew = new Map<string, ResourceMappingItem>(newResources.map(r => [r.mapping_path, r]));
  const resKeys = new Set<string>([...resMapOld.keys(), ...resMapNew.keys()]);
  for (const rp of resKeys) {
    const o = resMapOld.get(rp);
    const n = resMapNew.get(rp);
    const resNode: DiffNode = {
      id: `resource:${rp}`,
      type: 'field',
      left: o ? { label: rp, value: o.mapping_target } : undefined,
      right: n ? { label: rp, value: n.mapping_target } : undefined,
      children: [],
      selection: o && n ? prefer : 'none',
    };
    rootChildren.push(resNode);
  }

  // Groups
  const oldGroupMap = new Map<string, ScriptGroupData>((oldRes.script_groups ?? []).map(g => [groupKey(g), g]));
  const newGroupMap = new Map<string, ScriptGroupData>((newRes.script_groups ?? []).map(g => [groupKey(g), g]));

  const keys = new Set<string>([...oldGroupMap.keys(), ...newGroupMap.keys()]);

  for (const k of keys) {
    const oldG = oldGroupMap.get(k);
    const newG = newGroupMap.get(k);
    const hasBoth = !!oldG && !!newG;

    const groupChildren: DiffNode[] = [];

    // Build script pairs when both exist
    if (oldG && newG) {
      const oldBuckets = new Map<string, ScriptData[]>();
      for (const s of oldG.scripts) {
        const sk = scriptKey(s);
        const arr = oldBuckets.get(sk) ?? [];
        arr.push(s);
        oldBuckets.set(sk, arr);
      }
      const newBuckets = new Map<string, ScriptData[]>();
      for (const s of newG.scripts) {
        const sk = scriptKey(s);
        const arr = newBuckets.get(sk) ?? [];
        arr.push(s);
        newBuckets.set(sk, arr);
      }
      const sKeys = new Set<string>([...oldBuckets.keys(), ...newBuckets.keys()]);
      for (const sk of sKeys) {
        const oArr = oldBuckets.get(sk) ?? [];
        const nArr = newBuckets.get(sk) ?? [];
        const m = Math.max(oArr.length, nArr.length);
        for (let i = 0; i < m; i++) {
          const os = oArr[i];
          const ns = nArr[i];
          const scriptNode: DiffNode = {
            id: `script:${k}:${sk}:${i}`,
            type: 'script',
            left: os ? toScriptNodeData(os) : undefined,
            right: ns ? toScriptNodeData(ns) : undefined,
            children: [],
            selection: os && ns ? prefer : 'none',
          };
          groupChildren.push(scriptNode);
        }
      }
    } else if (oldG && !newG) {
      // Only old group: add its scripts as unmatched children
      for (const s of oldG.scripts) {
        groupChildren.push({
          id: `script:${k}:${scriptKey(s)}`,
          type: 'script',
          left: toScriptNodeData(s),
          right: undefined,
          children: [],
          selection: 'none',
        });
      }
    } else if (newG && !oldG) {
      for (const s of newG.scripts) {
        groupChildren.push({
          id: `script:${k}:${scriptKey(s)}`,
          type: 'script',
          left: undefined,
          right: toScriptNodeData(s),
          children: [],
          selection: 'none',
        });
      }
    }

    const groupNode: DiffNode = {
      id: `group:${k}`,
      type: 'group',
      left: oldG ? toGroupNodeData(oldG) : undefined,
      right: newG ? toGroupNodeData(newG) : undefined,
      children: groupChildren,
      selection: hasBoth ? prefer : 'none',
    };
    rootChildren.push(groupNode);
  }

  const root: DiffNode = {
    id: 'project:root',
    type: 'project',
    left: toProjectNodeData(oldRes),
    right: toProjectNodeData(newRes),
    children: rootChildren,
    selection: prefer,
  };

  return root;
}

export function toggleLeft(node: DiffNode, checked: boolean): DiffNode {
  const hasLeft = !!node.left;
  const hasRight = !!node.right;
  if (!hasLeft) {
    return node; // nothing to toggle
  }
  if (hasLeft && hasRight) {
    node.selection = checked ? 'left' : 'right';
  } else if (hasLeft && !hasRight) {
    node.selection = checked ? 'left' : 'none';
  }
  return node;
}

export function toggleRight(node: DiffNode, checked: boolean): DiffNode {
  const hasLeft = !!node.left;
  const hasRight = !!node.right;
  if (!hasRight) {
    return node; // nothing to toggle
  }
  if (hasLeft && hasRight) {
    node.selection = checked ? 'right' : 'left';
  } else if (!hasLeft && hasRight) {
    node.selection = checked ? 'right' : 'none';
  }
  return node;
}

export function isLeftChecked(node: DiffNode): boolean {
  return node.selection === 'left';
}

export function isRightChecked(node: DiffNode): boolean {
  return node.selection === 'right';
}

export function displayLabel(payload: NodePayload | undefined): string {
  if (!payload) return '';
  if ('label' in payload) {
    return String(payload.label);
  }
  if ('name' in payload) {
    return String(payload.name);
  }
  return '';
}

// Compute merged result according to selection
export function buildSelectedResult(root: DiffNode): SelectedDiffResult {
  const nameField = root.children.find(c => c.id === 'field:name');
  const selectedName =
    nameField?.selection === 'left'
      ? String((nameField?.left as FieldNodeData).value)
      : String((nameField?.right as FieldNodeData).value);

  const descField = root.children.find(c => c.id === 'field:description');
  const selectedDesc =
    descField?.selection === 'left'
      ? String((descField?.left as FieldNodeData).value)
      : String((descField?.right as FieldNodeData).value);

  const selectedGroups: Array<{ name: string; scripts: ReadonlyArray<string> }> = [];
  for (const g of root.children.filter(c => c.type === 'group')) {
    const chosenGroupName =
      g.selection === 'left' ? displayLabel(g.left) : g.selection === 'right' ? displayLabel(g.right) : '';
    const scripts: string[] = [];
    for (const s of g.children) {
      if (s.selection === 'left' && s.left) {
        scripts.push(displayLabel(s.left));
      } else if (s.selection === 'right' && s.right) {
        scripts.push(displayLabel(s.right));
      }
    }
    if (chosenGroupName) {
      selectedGroups.push({ name: chosenGroupName, scripts });
    }
  }

  const selectedTags: string[] = [];
  for (const t of root.children.filter(c => c.id.startsWith('tag:'))) {
    if (t.selection === 'left' && t.left) {
      selectedTags.push((t.left as FieldNodeData).label);
    } else if (t.selection === 'right' && t.right) {
      selectedTags.push((t.right as FieldNodeData).label);
    }
  }

  const selectedResources: Array<{ mapping_path: string; mapping_target: string }> = [];
  for (const r of root.children.filter(c => c.id.startsWith('resource:'))) {
    if (r.selection === 'left' && r.left) {
      const leftPayload = r.left as FieldNodeData;
      selectedResources.push({ mapping_path: leftPayload.label, mapping_target: String(leftPayload.value) });
    } else if (r.selection === 'right' && r.right) {
      const rightPayload = r.right as FieldNodeData;
      selectedResources.push({ mapping_path: rightPayload.label, mapping_target: String(rightPayload.value) });
    }
  }

  const selectedConfig: Array<{ key: string; value: string }> = [];
  for (const c of root.children.filter(n => n.id.startsWith('config:'))) {
    if (c.selection === 'left' && c.left) {
      const leftPayload = c.left as FieldNodeData;
      selectedConfig.push({ key: leftPayload.label, value: String(leftPayload.value) });
    } else if (c.selection === 'right' && c.right) {
      const rightPayload = c.right as FieldNodeData;
      selectedConfig.push({ key: rightPayload.label, value: String(rightPayload.value) });
    }
  }

  return {
    name: selectedName,
    description: selectedDesc,
    tags: selectedTags,
    resourceMappings: selectedResources,
    configKeys: selectedConfig,
    selectedGroups,
  };
}
