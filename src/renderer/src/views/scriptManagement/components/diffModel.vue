<template>
  <el-dialog v-model="visible" width="1000" :destroy-on-close="true" align-center>
    <template #title>
      <div class="dialog-title">脚本重复，请选择差异</div>
    </template>

    <div class="dialog-actions">
      <el-button size="small" @click="selectAll('right')">全选新</el-button>
      <el-button size="small" @click="selectAll('left')">全选旧</el-button>
      <el-button size="small" @click="expandAllCards">展开全部</el-button>
      <el-button size="small" @click="collapseAllCards">收起全部</el-button>
    </div>
    <div class="diff-container">
      <div v-for="(root, idx) in diffRoots" :key="idx" class="script-card">
        <div class="script-title pair-row">
          <div class="cell left">
            <span class="title-label">{{ fieldValue(root, 'field:name', 'left') || '旧脚本' }}</span>
          </div>
          <div class="cell right">
            <span class="title-label">{{ fieldValue(root, 'field:name', 'right') || '新脚本' }}</span>
          </div>
        </div>
        <div class="card-header">
          <el-button type="primary" @click="toggleCard(idx)">
            {{ isCardCollapsed(idx) ? '展开脚本' : '收起脚本' }}
          </el-button>
        </div>
        <div v-show="!isCardCollapsed(idx)">
          <div class="pair-row compare-header">
            <div class="cell left" style="display: flex; align-items: center; gap: 10px">
              <span class="side-label">旧</span>
              <el-checkbox
                :model-value="cardSelectLeft[idx] || false"
                @change="(v: boolean) => selectCardSide(idx, 'left', v)"
                label="全选"
                
              />
            </div>
            <div class="cell right" style="display: flex; align-items: center; gap: 10px">
              <span class="side-label">新</span>
              <el-checkbox
                :model-value="cardSelectRight[idx] || false"
                @change="(v: boolean) => selectCardSide(idx, 'right', v)"
                label="全选"
              />
            </div>
          </div>

          <div class="section-title section-basic" @click="toggleSection(idx, 'basic')">
            <el-icon class="collapse-arrow">
              <CaretBottom v-if="!isCollapsed(idx, 'basic')" />
              <CaretRight v-else />
            </el-icon>
            <span>基本信息</span>
          </div>
          <div v-show="!isCollapsed(idx, 'basic')">
            <div class="pair-row header">
              <div class="cell left">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:name', 'left')"
                  :model-value="isSideChecked(root, 'field:name', 'left')"
                  @change="(v: boolean) => onToggle(root, 'field:name', 'left', v)"
                >
                  <span class="label"><b>名称：</b>{{ fieldValue(root, 'field:name', 'left') }}</span>
                </el-checkbox>
              </div>
              <div class="cell right">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:name', 'right')"
                  :model-value="isSideChecked(root, 'field:name', 'right')"
                  @change="(v: boolean) => onToggle(root, 'field:name', 'right', v)"
                >
                  <span class="label"><b>名称：</b>{{ fieldValue(root, 'field:name', 'right') }}</span>
                </el-checkbox>
              </div>
            </div>

            <div class="pair-row">
              <div class="cell left">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:script_type', 'left')"
                  :model-value="isSideChecked(root, 'field:script_type', 'left')"
                  @change="(v: boolean) => onToggle(root, 'field:script_type', 'left', v)"
                >
                  <span class="label"><b>类型：</b>{{ fieldValue(root, 'field:script_type', 'left') }}</span>
                </el-checkbox>
              </div>
              <div class="cell right">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:script_type', 'right')"
                  :model-value="isSideChecked(root, 'field:script_type', 'right')"
                  @change="(v: boolean) => onToggle(root, 'field:script_type', 'right', v)"
                >
                  <span class="label"><b>类型：</b>{{ fieldValue(root, 'field:script_type', 'right') }}</span>
                </el-checkbox>
              </div>
            </div>

            <div class="pair-row">
              <div class="cell left">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:description', 'left')"
                  :model-value="isSideChecked(root, 'field:description', 'left')"
                  @change="(v: boolean) => onToggle(root, 'field:description', 'left', v)"
                >
                  <span class="label"><b>描述：</b>{{ fieldValue(root, 'field:description', 'left') }}</span>
                </el-checkbox>
              </div>
              <div class="cell right">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:description', 'right')"
                  :model-value="isSideChecked(root, 'field:description', 'right')"
                  @change="(v: boolean) => onToggle(root, 'field:description', 'right', v)"
                >
                  <span class="label"><b>描述：</b>{{ fieldValue(root, 'field:description', 'right') }}</span>
                </el-checkbox>
              </div>
            </div>

            <div class="pair-row">
              <div class="cell left">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:version', 'left')"
                  :model-value="isSideChecked(root, 'field:version', 'left')"
                  @change="(v: boolean) => onToggle(root, 'field:version', 'left', v)"
                >
                  <span class="label"><b>版本：</b>{{ fieldValue(root, 'field:version', 'left') }}</span>
                </el-checkbox>
              </div>
              <div class="cell right">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:version', 'right')"
                  :model-value="isSideChecked(root, 'field:version', 'right')"
                  @change="(v: boolean) => onToggle(root, 'field:version', 'right', v)"
                >
                  <span class="label"><b>版本：</b>{{ fieldValue(root, 'field:version', 'right') }}</span>
                </el-checkbox>
              </div>
            </div>
          </div>
          <div class="section-title section-param" @click="toggleSection(idx, 'param')">
            <el-icon class="collapse-arrow">
              <CaretBottom v-if="!isCollapsed(idx, 'param')" />
              <CaretRight v-else />
            </el-icon>
            <span>参数</span>
          </div>
          <div v-show="!isCollapsed(idx, 'param')">
            <div class="pair-row">
              <div class="cell left start">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:form_str', 'left')"
                  :model-value="isSideChecked(root, 'field:form_str', 'left')"
                  @change="(v: boolean) => onToggle(root, 'field:form_str', 'left', v)"
                  class="config-checkbox"
                >
                  <!-- <pre class="code-block">{{ fieldValue(root, 'field:form_str', 'left') }}</pre> -->
                  <!-- <anylysisScript
                    :typeObj="getTypeObj(root, 'field:form_str', 'left')"
                    :model-value="root.leftParams"
                    style="width: 100%"
                  /> -->
                  <FastFormRender :data="getTypeObj(root, 'field:form_str', 'left')" v-model:form="root.leftParams" style="width: 100%" />
                </el-checkbox>
              </div>
              <div class="cell right start">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:form_str', 'right')"
                  :model-value="isSideChecked(root, 'field:form_str', 'right')"
                  @change="(v: boolean) => onToggle(root, 'field:form_str', 'right', v)"
                  class="config-checkbox"
                >
                  <!-- <anylysisScript
                    :typeObj="getTypeObj(root, 'field:form_str', 'right')"
                    :model-value="root.rightParams"
                    style="width: 100%"
                  /> -->
                  <FastFormRender :data="getTypeObj(root, 'field:form_str', 'right')" v-model:form="root.rightParams" style="width: 100%" />
                  <!-- <pre class="code-block">{{ fieldValue(root, 'field:form_str', 'right') }}</pre> -->
                </el-checkbox>
              </div>
            </div>
          </div>
          <div class="section-title section-cmd" @click="toggleSection(idx, 'cmd')">
            <el-icon class="collapse-arrow">
              <CaretBottom v-if="!isCollapsed(idx, 'cmd')" />
              <CaretRight v-else />
            </el-icon>
            <span>cmd</span>
          </div>
          <div v-show="!isCollapsed(idx, 'cmd')">
            <div class="pair-row">
              <div class="cell left start">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:cmd', 'left')"
                  :model-value="isSideChecked(root, 'field:cmd', 'left')"
                  @change="(v: boolean) => onToggle(root, 'field:cmd', 'left', v)"
                  class="config-checkbox"
                >
                  <pre class="code-block">{{ fieldValue(root, 'field:cmd', 'left') }}</pre>
                </el-checkbox>
              </div>
              <div class="cell right start">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:cmd', 'right')"
                  :model-value="isSideChecked(root, 'field:cmd', 'right')"
                  @change="(v: boolean) => onToggle(root, 'field:cmd', 'right', v)"
                  class="config-checkbox"
                >
                  <pre class="code-block">{{ fieldValue(root, 'field:cmd', 'right') }}</pre>
                </el-checkbox>
              </div>
            </div>
          </div>

          <div class="section-title section-cloud" @click="toggleSection(idx, 'cloud')">
            <el-icon class="collapse-arrow">
              <CaretBottom v-if="!isCollapsed(idx, 'cloud')" />
              <CaretRight v-else />
            </el-icon>
            <span>云参数</span>
          </div>
          <div v-show="!isCollapsed(idx, 'cloud')">
            <div class="pair-row">
              <div class="cell left">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:cloud_name', 'left')"
                  :model-value="isSideChecked(root, 'field:cloud_name', 'left')"
                  @change="(v: boolean) => onToggle(root, 'field:cloud_name', 'left', v)"
                >
                  <span class="label"><b>云函数：</b>{{ fieldValue(root, 'field:cloud_name', 'left') }}</span>
                </el-checkbox>
              </div>
              <div class="cell right">
                <el-checkbox
                  :disabled="!fieldValue(root, 'field:cloud_name', 'right')"
                  :model-value="isSideChecked(root, 'field:cloud_name', 'right')"
                  @change="(v: boolean) => onToggle(root, 'field:cloud_name', 'right', v)"
                >
                  <span class="label"><b>云函数：</b>{{ fieldValue(root, 'field:cloud_name', 'right') }}</span>
                </el-checkbox>
              </div>
            </div>

            <div v-for="p in cloudParamNodes(root)" :key="p.id" class="pair-row">
              <div class="cell left start">
              <el-checkbox
                :disabled="!p.left"
                :model-value="p.selection === 'left'"
                @change="(v: boolean) => toggleLeftNode(idx, p, v)"
                class="config-checkbox"
              >
                  <pre class="code-block">{{ (p.left as FieldNodeData)?.value }}</pre>
                </el-checkbox>
              </div>
              <div class="cell right start">
              <el-checkbox
                :disabled="!p.right"
                :model-value="p.selection === 'right'"
                @change="(v: boolean) => toggleRightNode(idx, p, v)"
                class="config-checkbox"
              >
                  <pre class="code-block">{{ (p.right as FieldNodeData)?.value }}</pre>
                </el-checkbox>
              </div>
            </div>
          </div>

          <div class="section-title section-tags" v-if="tagNodes(root).length > 0" @click="toggleSection(idx, 'tags')">
            <el-icon class="collapse-arrow">
              <CaretBottom v-if="!isCollapsed(idx, 'tags')" />
              <CaretRight v-else />
            </el-icon>
            <span>标签</span>
          </div>
          <div v-if="tagNodes(root).length > 0" v-show="!isCollapsed(idx, 'tags')">
            <div v-for="t in tagNodes(root)" :key="t.id" class="pair-row">
              <div class="cell left">
              <el-checkbox
                :disabled="!t.left"
                :model-value="t.selection === 'left'"
                @change="(v: boolean) => toggleLeftNode(idx, t, v)"
              >
                  <span class="label">{{ displayLabel(t.left) }}</span>
                </el-checkbox>
              </div>
              <div class="cell right">
              <el-checkbox
                :disabled="!t.right"
                :model-value="t.selection === 'right'"
                @change="(v: boolean) => toggleRightNode(idx, t, v)"
              >
                  <span class="label">{{ displayLabel(t.right) }}</span>
                </el-checkbox>
              </div>
            </div>
          </div>

          <el-divider />
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="visible = false">取消</el-button>
        <el-button @click="confirmSelection(false)">覆盖旧脚本</el-button>
        <el-button type="primary" @click="confirmSelection(true)">新建脚本</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { CaretBottom, CaretRight } from '@element-plus/icons-vue';
import { toggleLeft, toggleRight, displayLabel } from '@renderer/utils/diffTree';
import type { DiffNode, FieldNodeData } from '@renderer/types/diff-model';
import { script } from '@renderer/api';
import type { Param } from '@renderer/types/indexApi';
import { Handle,FastFormRender } from 'fast-form';

const emit = defineEmits<{ (e: 'confirm'): void }>();

const visible = defineModel<boolean>('visible', { default: false });

const importPairs = ref<ReadonlyArray<Param.ScriptImportResult>>([]);
const diffRoots = ref<DiffNode[]>([]);
const collapsedCardMap = ref<Record<number, boolean>>({});
const cardSelectLeft = ref<Record<number, boolean>>({});
const cardSelectRight = ref<Record<number, boolean>>({});

const open = async (obj: ReadonlyArray<Param.ScriptImportResult> | Param.ScriptImportResult) => {
  importPairs.value = Array.isArray(obj) ? obj : [obj];

  diffRoots.value = importPairs.value.map(p => buildScriptDiff(p.old, p.new, { prefer: 'right' }));

  initSections(importPairs.value.length);
  visible.value = true;
};

watch(
  () => visible.value,
  v => {
    if (!v) {
      diffRoots.value = [];
      importPairs.value = [];
      collapsedSectionsMap.value = {};
    }
  }
);

type SectionKey = 'basic' | 'cmd' | 'param' | 'cloud' | 'tags';
const collapsedSectionsMap = ref<Record<number, Record<SectionKey, boolean>>>({});
function initSections(count: number) {
  const m: Record<number, Record<SectionKey, boolean>> = {};
  for (let i = 0; i < count; i++) {
    m[i] = { basic: false, cmd: false, param: false, cloud: false, tags: false };
  }
  collapsedSectionsMap.value = m;
  const c: Record<number, boolean> = {};
  for (let i = 0; i < count; i++) c[i] = false;
  collapsedCardMap.value = c;
  const l: Record<number, boolean> = {};
  const r: Record<number, boolean> = {};
  for (let i = 0; i < count; i++) { l[i] = false; r[i] = false; }
  cardSelectLeft.value = l;
  cardSelectRight.value = r;
}
const toggleSection = (idx: number, k: SectionKey) => {
  collapsedSectionsMap.value[idx][k] = !collapsedSectionsMap.value[idx][k];
};
const isCollapsed = (idx: number, k: SectionKey): boolean => collapsedSectionsMap.value[idx]?.[k] ?? false;
const toggleCard = (idx: number) => {
  collapsedCardMap.value[idx] = !collapsedCardMap.value[idx];
};
const isCardCollapsed = (idx: number): boolean => collapsedCardMap.value[idx] ?? false;
const collapseAllCards = () => {
  const c: Record<number, boolean> = {};
  for (let i = 0; i < diffRoots.value.length; i++) c[i] = true;
  collapsedCardMap.value = c;
};
const expandAllCards = () => {
  const c: Record<number, boolean> = {};
  for (let i = 0; i < diffRoots.value.length; i++) c[i] = false;
  collapsedCardMap.value = c;
};

const applySelect = (root: DiffNode, side: 'left' | 'right') => {
  for (const node of root.children) {
    if (side === 'right') {
      if (node.right) toggleRight(node, true);
      else if (node.left) toggleLeft(node, true);
    } else {
      if (node.left) toggleLeft(node, true);
      else if (node.right) toggleRight(node, true);
    }
  }
};
function updateCardSelectState(idx: number) {
  const root = diffRoots.value[idx];
  if (!root) return;
  const allLeft = root.children.every(n => (!n.left && !n.right ? true : n.selection === 'left'));
  const allRight = root.children.every(n => (!n.left && !n.right ? true : n.selection === 'right'));
  cardSelectLeft.value[idx] = allLeft;
  cardSelectRight.value[idx] = allRight;
  if (allLeft) cardSelectRight.value[idx] = false;
  if (allRight) cardSelectLeft.value[idx] = false;
}
const selectAll = (side: 'left' | 'right') => {
  for (let i = 0; i < diffRoots.value.length; i++) {
    const r = diffRoots.value[i];
    applySelect(r, side);
    updateCardSelectState(i);
  }
};
const selectCardSide = (idx: number, side: 'left' | 'right', checked: boolean) => {
  if (!checked) return;
  const root = diffRoots.value[idx];
  if (!root) return;
  applySelect(root, side);
  if (side === 'left') cardSelectLeft.value[idx] = true;
  else cardSelectRight.value[idx] = true;
  if (side === 'left') cardSelectRight.value[idx] = false; else cardSelectLeft.value[idx] = false;
  updateCardSelectState(idx);
};

const toggleLeftNode = (idx: number, node: DiffNode, checked: boolean) => {
  toggleLeft(node, checked);
  updateCardSelectState(idx);
};
const toggleRightNode = (idx: number, node: DiffNode, checked: boolean) => {
  toggleRight(node, checked);
  updateCardSelectState(idx);
};

const getTypeObj = (root: DiffNode, fieldId: string, side: 'left' | 'right'):any => {
  const json = fieldValue(root, fieldId, side);
  try {
    return Handle.parse(json);
  } catch {
    return {};
  }
};

function safe(v: unknown): string {
  try {
    if (typeof v === 'string') return v;
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (v === null || v === undefined) return '';
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

function buildScriptDiff(
  oldData: Param.ScriptImportItem,
  newData: Param.ScriptImportItem,
  options?: { prefer?: 'left' | 'right' }
): DiffNode {
  const prefer = options?.prefer ?? 'right';
  const children: DiffNode[] = [];
  children.push({
    id: 'field:name',
    type: 'field',
    left: { label: '名称', value: oldData.name },
    right: { label: '名称', value: newData.name },
    children: [],
    selection: prefer,
  });
  children.push({
    id: 'field:script_type',
    type: 'field',
    left: { label: '类型', value: oldData.script_type },
    right: { label: '类型', value: newData.script_type },
    children: [],
    selection: prefer,
  });
  children.push({
    id: 'field:description',
    type: 'field',
    left: { label: '描述', value: oldData.description },
    right: { label: '描述', value: newData.description },
    children: [],
    selection: prefer,
  });
  children.push({
    id: 'field:version',
    type: 'field',
    left: { label: '版本', value: oldData.version ?? '' },
    right: { label: '版本', value: newData.version ?? '' },
    children: [],
    selection: prefer,
  });
  children.push({
    id: 'field:cmd',
    type: 'field',
    left: { label: 'cmd', value: safe(oldData.cmd) },
    right: { label: 'cmd', value: safe(newData.cmd) },
    children: [],
    selection: prefer,
  });
  children.push({
    id: 'field:form_str',
    type: 'field',
    left: {
      label: 'form_str',
      value: safe(oldData.form_str),
    },
    right: {
      label: 'form_str',
      value: safe(newData.form_str),
    },
    children: [],
    selection: prefer,
  });
  children.push({
    id: 'field:cloud_name',
    type: 'field',
    left: { label: 'cloud_name', value: oldData.cloud_name },
    right: { label: 'cloud_name', value: newData.cloud_name },
    children: [],
    selection: prefer,
  });
  const leftParams = (oldData.cloud_params ?? []).reduce<Record<string, unknown>>(
    (acc, it: Record<string, unknown>) => {
      const k = typeof it.key === 'string' ? it.key : JSON.stringify(it);
      acc[k] = it;
      return acc;
    },
    {}
  );
  const rightParams = (newData.cloud_params ?? []).reduce<Record<string, unknown>>(
    (acc, it: Record<string, unknown>) => {
      const k = typeof it.key === 'string' ? it.key : JSON.stringify(it);
      acc[k] = it;
      return acc;
    },
    {}
  );
  const keys = new Set<string>([...Object.keys(leftParams), ...Object.keys(rightParams)]);
  for (const k of keys) {
    const l = leftParams[k];
    const r = rightParams[k];
    children.push({
      id: `cloud_param:${k}`,
      type: 'field',
      left: l ? { label: k, value: safe(l) } : undefined,
      right: r ? { label: k, value: safe(r) } : undefined,
      children: [],
      selection: l && r ? prefer : 'none',
    });
  }
  const oldTags = oldData.tags ?? [];
  const newTags = newData.tags ?? [];
  const tagKeys = new Set<string>([...oldTags, ...newTags]);
  for (const t of tagKeys) {
    const hasOld = oldTags.includes(t);
    const hasNew = newTags.includes(t);
    children.push({
      id: `tag:${t}`,
      type: 'field',
      left: hasOld ? { label: t, value: t } : undefined,
      right: hasNew ? { label: t, value: t } : undefined,
      children: [],
      selection: hasOld && hasNew ? prefer : 'none',
    });
  }
  let leftForm;
  let rightForm;
  try {
    leftForm = Handle.getDefault(Handle.parse(oldData.form_str));
  } catch {
    leftForm = {};
  }
  try {
    rightForm = Handle.getDefault(Handle.parse(newData.form_str));
  } catch {
    rightForm = {};
  }
  return {
    id: 'script:root',
    type: 'field',
    left: { label: 'root', value: '' },
    right: { label: 'root', value: '' },
    leftParams: leftForm,
    rightParams: rightForm,
    children,
    selection: prefer,
  };
}

function getNode(root: DiffNode, id: string): DiffNode | null {
  return root.children.find(c => c.id === id) ?? null;
}
function fieldValue(root: DiffNode, id: string, side: 'left' | 'right'): string {
  const node = getNode(root, id);
  const payload =
    side === 'left' ? (node?.left as FieldNodeData | undefined) : (node?.right as FieldNodeData | undefined);
  return payload ? String(payload.value) : '';
}
function isSideChecked(root: DiffNode, id: string, side: 'left' | 'right'): boolean {
  const node = getNode(root, id);
  return node ? node.selection === side : false;
}
function onToggle(root: DiffNode, id: string, side: 'left' | 'right', checked: boolean) {
  const node = getNode(root, id);
  if (!node) return;
  if (side === 'left') toggleLeft(node, checked);
  else toggleRight(node, checked);
  const idx = diffRoots.value.findIndex(r => r === root);
  if (idx >= 0) updateCardSelectState(idx);
}
function cloudParamNodes(root: DiffNode): ReadonlyArray<DiffNode> {
  return root.children.filter(c => c.id.startsWith('cloud_param:'));
}
function tagNodes(root: DiffNode): ReadonlyArray<DiffNode> {
  return root.children.filter(c => c.id.startsWith('tag:'));
}

const confirmSelection = async (isCreate = false) => {
  if (diffRoots.value.length === 0) {
    visible.value = false;
    return;
  }
  const tasks = diffRoots.value.map((root, i) => {
    const name = selectedFieldValue(root, 'field:name');
    const script_type = selectedFieldValue(root, 'field:script_type');
    const description = selectedFieldValue(root, 'field:description');
    const cmd = selectedFieldValue(root, 'field:cmd');
    const form_str = selectedFieldValue(root, 'field:form_str');
    const cloud_name = selectedFieldValue(root, 'field:cloud_name');
    const versionStr = selectedFieldValue(root, 'field:version');
    const version = versionStr ? Number(versionStr) : undefined;
    const tags = root.children
      .filter(c => c.id.startsWith('tag:'))
      .map(c => (c.selection === 'left' ? c.left : c.right))
      .filter((p): p is FieldNodeData => !!p)
      .map(p => String(p.label));
    const cloud_params: Param.CloudParam[] = [];
    for (const c of cloudParamNodes(root)) {
      const chosen = c.selection === 'left' ? c.left : c.right;
      if (!chosen) continue;
      try {
        const v = (chosen as FieldNodeData).value;
        const obj = typeof v === 'string' ? JSON.parse(v) : (v as Record<string, unknown>);
        const label = (chosen as FieldNodeData).label;
        const raw: { key?: unknown; desc?: unknown; type?: unknown; default?: unknown; required?: unknown } = obj;
        const item: Param.CloudParam = {
          key: typeof raw.key === 'string' ? raw.key : label,
          desc: typeof raw.desc === 'string' ? raw.desc : undefined,
          type: typeof raw.type === 'string' ? raw.type : undefined,
          default: typeof raw.default === 'string' ? raw.default : typeof v === 'string' ? v : JSON.stringify(obj),
          required: typeof raw.required === 'boolean' ? raw.required : undefined,
        };
        cloud_params.push(item);
      } catch {
        const label = (chosen as FieldNodeData).label;
        const item: Param.CloudParam = { key: label, default: String((chosen as FieldNodeData).value) };
        cloud_params.push(item);
      }
    }
    const payload: Param.scriptCreateReq = {
      name,
      script_type,
      description,
      cmd,
      form_str,
      cloud_name,
      cloud_params,
      tags,
      version,
    };
    if (isCreate) {
      return script.create(payload);
    }
    const id = importPairs.value[i]?.old?.id ?? 0;
    return script.update({ ...payload, id });
  });
  await Promise.all(tasks);
  visible.value = false;
  emit('confirm');
};

function selectedFieldValue(root: DiffNode, fieldId: string): string {
  const node = root.children.find(c => c.id === fieldId);
  if (!node) return '';
  const chosen = node.selection === 'left' ? node.left : node.right;
  if (!chosen) return '';
  const p = chosen as FieldNodeData;
  return String(p.value);
}

defineExpose({ open });
</script>

<style scoped lang="scss">
.compare-header.pair-row {
  padding: 6px 12px;
  margin-bottom: 8px;
  background: #f5f7fa;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  .side-label {
    display: inline-block;
    font-size: 13px;
    font-weight: 600;
    color: #606266;
  }
}
.dialog-title {
  font-weight: 600;
}
.diff-container {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 220px);
  overflow: auto;
  gap: 8px;
}
.dialog-actions {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}
.script-card {
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  padding: 8px 10px;
  background: #fff;
}
.card-header {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 6px;
}
.script-title.pair-row {
  padding: 6px 12px;
  margin-bottom: 6px;
  background: #f8f9fb;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  .title-label {
    display: inline-block;
    font-size: 13px;
    font-weight: 600;
    color: #303133;
  }
}
.section-title {
  font-weight: 600;
  margin: 12px 0 4px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 6px;
  cursor: pointer;
}
.section-title .collapse-arrow {
  color: var(--el-text-color-regular);
}
.section-basic {
  background: #f5f7fa;
}
.section-content {
  background: #eef3ff;
}
.section-cmd {
  background: #eef3ff;
}
.section-param {
  background: #eef3ff;
}
.section-cloud {
  background: #f5f3ff;
}
.section-tags {
  background: #f0f9eb;
}
.pair-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: 12px;
  padding: 6px 0;
}
.pair-row.header {
  border-bottom: 1px solid var(--el-border-color);
  margin-bottom: 8px;
}
.config-checkbox {
  width: 100%;
}

.cell.start {
  align-items: start;
}
.code-block {
  white-space: pre-wrap;
  word-break: break-all;
  background: #f8f8f8;
  padding: 8px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
}
.config-checkbox {
  width: 100%;
  display: flex;
  align-items: flex-start;
  height: auto;
  .label {
    width: 100%;
  }
  :deep(.el-checkbox__label) {
    width: 100%;
  }
}
</style>
