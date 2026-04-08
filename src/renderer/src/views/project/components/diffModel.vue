<template>
  <el-dialog v-model="visible" width="1200" :destroy-on-close="true" align-center>
    <template #title>
      <div class="dialog-title">项目重复！请选择项目的差异</div>
    </template>

    <div class="diff-container">
      <div class="pair-row compare-header">
        <div class="cell left">
          <span class="side-label">旧</span>
          <el-checkbox
            :model-value="headerSelectLeft"
            @change="(v: boolean) => onSelectAllSide('left', v)"
            label="全选"
          />
        </div>
        <div class="cell right">
          <span class="side-label">新</span>
          <el-checkbox
            :model-value="headerSelectRight"
            @change="(v: boolean) => onSelectAllSide('right', v)"
            label="全选"
          />
        </div>
      </div>
      <div class="section-title section-basic" @click="toggleSection('basic')">
        <el-icon class="collapse-arrow">
          <CaretBottom v-if="!collapsedSections.basic" />
          <CaretRight v-else />
        </el-icon>
        <span>基本信息</span>
      </div>
      <div v-show="!collapsedSections.basic">
        <!-- 顶部：项目名称选择 -->
        <div class="pair-row header">
          <div class="cell left">
            <el-checkbox
              :disabled="!nameNodeLeft"
              :model-value="nameNodeSelection === 'left'"
              @change="onToggleNameLeft"
            >
              <span class="label"> <b>名称：</b>{{ nameNodeLeft }}</span>
            </el-checkbox>
          </div>
          <div class="cell right">
            <el-checkbox
              :disabled="!nameNodeRight"
              :model-value="nameNodeSelection === 'right'"
              @change="onToggleNameRight"
            >
              <span class="label"><b>名称：</b>{{ nameNodeRight }}</span>
            </el-checkbox>
          </div>
        </div>

        <!-- 描述选择 -->
        <div class="pair-row">
          <div class="cell left">
            <el-checkbox
              :disabled="!descNodeLeft"
              :model-value="descNodeSelection === 'left'"
              @change="onToggleDescLeft"
            >
              <span class="label"><b>描述：</b>{{ descNodeLeft }}</span>
            </el-checkbox>
          </div>
          <div class="cell right">
            <el-checkbox
              :disabled="!descNodeRight"
              :model-value="descNodeSelection === 'right'"
              @change="onToggleDescRight"
            >
              <span class="label"><b>描述：</b>{{ descNodeRight }}</span>
            </el-checkbox>
          </div>
        </div>

        <!-- 服务器选择 -->
        <!-- <div class="pair-row">
          <div class="cell left">
            <el-checkbox
              :disabled="!serverNodeLeft"
              :model-value="serverNodeSelection === 'left'"
              class="config-checkbox"
              @change="onToggleServerLeft"
            >
              <span class="label">
                <b>服务器：</b>
                <selectHost disabled :model-value="serverNodeLeftStr" placeholder="请选择服务器" style="width: 85%" />

              </span>
            </el-checkbox>
          </div>
          <div class="cell right">
            <el-checkbox
              :disabled="!serverNodeRight"
              :model-value="serverNodeSelection === 'right'"
              class="config-checkbox"
              @change="onToggleServerRight"
            >
              <span class="label"
                ><b>服务器：</b>
                <selectHost disabled :model-value="serverNodeRightStr" placeholder="请选择服务器" style="width: 85%" />

              </span>
            </el-checkbox>
          </div>
        </div> -->
        <!-- 云主机选择 -->
        <!-- <div class="pair-row">
          <div class="cell left">
            <el-checkbox
              :disabled="!cloudHostNodeLeft"
              :model-value="cloudHostNodeSelection === 'left'"
              @change="onToggleCloudHostLeft"
              class="config-checkbox"
            >
              <span class="label"
                ><b>云主机：</b>
                <selectCloudHost
                  disabled
                  :model-value="cloudHostNodeLeftStr"
                  placeholder="请选择云主机"
                  style="width: 85%"
                />

              </span>
            </el-checkbox>
          </div>
          <div class="cell right">
            <el-checkbox
              :disabled="!cloudHostNodeRight"
              :model-value="cloudHostNodeSelection === 'right'"
              @change="onToggleCloudHostRight"
              class="config-checkbox"
            >
              <span class="label"
                ><b>云主机：</b>
                <selectCloudHost
                  disabled
                  :model-value="cloudHostNodeRightStr"
                  placeholder="请选择云主机"
                  style="width: 85%"
                />

              </span>
            </el-checkbox>
          </div>
        </div> -->
      </div>
      <!-- Git 仓库 -->
      <div class="section-title section-git" @click="toggleSection('git')">
        <el-icon class="collapse-arrow">
          <CaretBottom v-if="!collapsedSections.git" />
          <CaretRight v-else />
        </el-icon>
        <span>Git 仓库</span>
      </div>
      <div v-show="!collapsedSections.git">
        <div v-for="field in gitRepoPairs" :key="field.id" class="pair-row">
          <div class="cell left">
            <el-checkbox
              :disabled="!field.node?.left"
              :model-value="field.node?.selection === 'left'"
              @change="(val: boolean) => onToggleGitLeft(field.id, val)"
            >
              <span class="label"><b>{{ field.label }}：</b>{{ field.leftVal }}</span>
            </el-checkbox>
          </div>
          <div class="cell right">
            <el-checkbox
              :disabled="!field.node?.right"
              :model-value="field.node?.selection === 'right'"
              @change="(val: boolean) => onToggleGitRight(field.id, val)"
            >
              <span class="label"><b>{{ field.label }}：</b>{{ field.rightVal }}</span>
            </el-checkbox>
          </div>
        </div>
      </div>

      <div class="section-title section-tags" v-if="tagPairs.length > 0" @click="toggleSection('tags')">
        <el-icon class="collapse-arrow">
          <CaretBottom v-if="!collapsedSections.tags" />
          <CaretRight v-else />
        </el-icon>
        <span>标签</span>
      </div>
      <div v-if="tagPairs.length > 0" v-show="!collapsedSections.tags">
        <div v-for="tag in tagPairs" :key="tag.id" class="pair-row">
          <div class="cell left">
            <el-checkbox
              :disabled="!tag.left"
              :model-value="tag.selection === 'left'"
              @change="(val: boolean) => onToggleLeft(tag, val)"
            >
              <span class="label">{{ displayPayload(tag.left) }}</span>
            </el-checkbox>
          </div>
          <div class="cell right">
            <el-checkbox
              :disabled="!tag.right"
              :model-value="tag.selection === 'right'"
              @change="(val: boolean) => onToggleRight(tag, val)"
            >
              <span class="label">{{ displayPayload(tag.right) }}</span>
            </el-checkbox>
          </div>
        </div>
      </div>

      <div class="section-title section-resources" @click="toggleSection('resources')">
        <el-icon class="collapse-arrow">
          <CaretBottom v-if="!collapsedSections.resources" />
          <CaretRight v-else />
        </el-icon>
        <span>资源配置</span>
      </div>
      <div v-show="!collapsedSections.resources">
        <div v-for="res in resourcePairs" :key="res.id" class="pair-row">
          <div class="cell left">
            <el-checkbox
              :disabled="!res.left"
              :model-value="res.selection === 'left'"
              @change="(val: boolean) => onToggleLeft(res, val)"
            >
              <span class="label">{{ formatResourceLabel(res.left) }}</span>
            </el-checkbox>
          </div>
          <div class="cell right">
            <el-checkbox
              :disabled="!res.right"
              :model-value="res.selection === 'right'"
              @change="(val: boolean) => onToggleRight(res, val)"
            >
              <span class="label">{{ formatResourceLabel(res.right) }}</span>
            </el-checkbox>
          </div>
        </div>
      </div>
      <div class="section-title section-config" @click="toggleSection('config')">
        <el-icon class="collapse-arrow">
          <CaretBottom v-if="!collapsedSections.config" />
          <CaretRight v-else />
        </el-icon>
        <span>配置参数</span>
      </div>
      <div v-show="!collapsedSections.config">
        <div v-for="grp in configGroupPairs" :key="grp.name" class="group-block">
          <div class="pair-row group">
            <div class="cell left">
              <span class="collapse-toggle" @click.stop="toggleConfigGroupCollapse(grp.name)">
                <el-icon class="collapse-arrow small">
                  <CaretBottom v-if="!isConfigGroupCollapsed(grp.name)" />
                  <CaretRight v-else />
                </el-icon>
              </span>
              <el-checkbox
                :disabled="grp.nodes.every(n => !n.left)"
                :model-value="isConfigGroupLeftChecked(grp)"
                :indeterminate="isConfigGroupSideIndeterminate(grp, 'left')"
                @change="(val: boolean) => onToggleConfigGroupLeft(grp, val)"
              >
                <span class="label">分组：{{ grp.name }}</span>
              </el-checkbox>
            </div>
            <div class="cell right">
              <span class="collapse-toggle" @click.stop="toggleConfigGroupCollapse(grp.name)">
                <el-icon class="collapse-arrow small">
                  <CaretBottom v-if="!isConfigGroupCollapsed(grp.name)" />
                  <CaretRight v-else />
                </el-icon>
              </span>
              <el-checkbox
                :disabled="grp.nodes.every(n => !n.right)"
                :model-value="isConfigGroupRightChecked(grp)"
                :indeterminate="isConfigGroupSideIndeterminate(grp, 'right')"
                @change="(val: boolean) => onToggleConfigGroupRight(grp, val)"
              >
                <span class="label">分组：{{ grp.name }}</span>
              </el-checkbox>
            </div>
          </div>
          <div
            v-for="cfg in grp.nodes"
            :key="cfg.id"
            class="pair-row script"
            v-show="!isConfigGroupCollapsed(grp.name)"
          >
            <div class="cell left start">
              <el-checkbox
                :disabled="!cfg.left"
                :model-value="cfg.selection === 'left'"
                @change="(val: boolean) => onToggleLeft(cfg, val)"
                class="config-checkbox"
              >
                <DataEditor
                  @click.stop
                  displayModel
                  :showFormConfig="false"
                  :model-value="formatConfigForSide(cfg, 'left')"
                  style="width: 100%"
                />
              </el-checkbox>
            </div>
            <div class="cell right start">
              <el-checkbox
                :disabled="!cfg.right"
                :model-value="cfg.selection === 'right'"
                @change="(val: boolean) => onToggleRight(cfg, val)"
                class="config-checkbox"
              >
                <DataEditor
                  displayModel
                  :showFormConfig="false"
                  :model-value="formatConfigForSide(cfg, 'right')"
                  style="width: 100%"
                />
              </el-checkbox>
            </div>
          </div>
        </div>
      </div>

      <div class="section-title section-groups" @click="toggleSection('groups')">
        <el-icon class="collapse-arrow">
          <CaretBottom v-if="!collapsedSections.groups" />
          <CaretRight v-else />
        </el-icon>
        <span>分组与脚本</span>
      </div>
      <div v-show="!collapsedSections.groups">
        <!-- 分组与脚本树形对比 -->
        <div v-for="group in groupPairs" :key="group.id" class="group-block">
          <div class="pair-row group">
            <div class="cell left">
              <span class="collapse-toggle" @click.stop="toggleGroupCollapse(group.id)">
                <el-icon class="collapse-arrow small">
                  <CaretBottom v-if="!isGroupCollapsed(group.id)" />
                  <CaretRight v-else />
                </el-icon>
              </span>
              <el-checkbox
                :disabled="!group.left"
                :model-value="group.selection === 'left'"
                :indeterminate="isGroupSideIndeterminate(group, 'left')"
                @change="(val: boolean) => onToggleGroupLeft(group, val)"
              >
                <span class="label">分组名称：{{ displayPayload(group.left) }}</span>
              </el-checkbox>
            </div>
            <div class="cell right">
              <span class="collapse-toggle" @click.stop="toggleGroupCollapse(group.id)">
                <el-icon class="collapse-arrow small">
                  <CaretBottom v-if="!isGroupCollapsed(group.id)" />
                  <CaretRight v-else />
                </el-icon>
              </span>
              <el-checkbox
                :disabled="!group.right"
                :model-value="group.selection === 'right'"
                :indeterminate="isGroupSideIndeterminate(group, 'right')"
                @change="(val: boolean) => onToggleGroupRight(group, val)"
              >
                <span class="label">分组名称：{{ displayPayload(group.right) }}</span>
              </el-checkbox>
            </div>
          </div>

          <!-- 脚本列表 -->
          <div
            v-for="script in group.children"
            :key="script.id"
            class="pair-row script"
            v-show="!isGroupCollapsed(group.id)"
          >
            <div class="cell left start">
              <span class="collapse-toggle" @click.stop="toggleScriptCollapse(script.id)">
                <el-icon class="collapse-arrow small">
                  <CaretBottom v-if="!isScriptCollapsed(script.id)" />
                  <CaretRight v-else />
                </el-icon>
              </span>
              <el-checkbox
                :disabled="!script.left"
                :model-value="script.selection === 'left'"
                @change="(val: boolean) => onToggleScriptLeft(group, script, val)"
                class="config-checkbox"
              >
                <span class="label" v-if="script.left && isScriptCollapsed(script.id)"
                  >脚本：{{ scriptTitle(script.left) }}</span
                >
                <scriptItem v-if="script.left && !isScriptCollapsed(script.id)" :script="displayScript(script.left)" />
              </el-checkbox>
            </div>
            <div class="cell right start">
              <span class="collapse-toggle" @click.stop="toggleScriptCollapse(script.id)">
                <el-icon class="collapse-arrow small">
                  <CaretBottom v-if="!isScriptCollapsed(script.id)" />
                  <CaretRight v-else />
                </el-icon>
              </span>
              <el-checkbox
                :disabled="!script.right"
                :model-value="script.selection === 'right'"
                @change="(val: boolean) => onToggleScriptRight(group, script, val)"
                class="config-checkbox"
              >
                <span class="label" v-if="script.right && isScriptCollapsed(script.id)"
                  >脚本：{{ scriptTitle(script.right) }}</span
                >
                <scriptItem
                  v-if="script.right && !isScriptCollapsed(script.id)"
                  :script="displayScript(script.right)"
                />
              </el-checkbox>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="visible = false">取消</el-button>
        <el-button :loading="overrideLoading" :disabled="isProcessing" @click="confirmSelection(false)"
          >覆盖旧项目</el-button
        >
        <el-button type="primary" :loading="createLoading" :disabled="isProcessing" @click="confirmSelection(true)"
          >新建项目</el-button
        >
      </div>
    </template>
  </el-dialog>
</template>
<script lang="ts" setup>
import { computed, ref, watch } from 'vue';
import { buildProjectDiff, toggleLeft, toggleRight, displayLabel } from '@renderer/utils/diffTree';
import { CaretBottom, CaretRight } from '@element-plus/icons-vue';
import type {
  ProjectDiffData,
  DiffNode,
  FieldNodeData,
  NodePayload,
  ScriptNodeData,
  ScriptData,
  GroupNodeData,
  ScriptGroupData,
  ResourceMappingItem,
  ConfigParamItem,
} from '@renderer/types/diff-model';
import DataEditor from '@/components/DataEditor/index.vue';
import scriptItem from '@/views/templateManagement/components/scriptItem.vue';


import { project } from '@renderer/api';
import { ElMessage } from 'element-plus';
import { Param } from '@renderer/types/indexApi';

const emit = defineEmits<{
  (e: 'confirm'): void;
}>();

const visible = defineModel('visible', {
  default: false,
  type: Boolean,
});

const oldProject = ref<ProjectDiffData | null>(null);
const newProject = ref<ProjectDiffData | null>(null);
const diffRoot = ref<DiffNode | null>(null);
const headerSelectLeft = ref<boolean>(false);
const headerSelectRight = ref<boolean>(false);

const open = async (obj: { oldData: ProjectDiffData; newData: ProjectDiffData }) => {
  // const [oldRes, newRes] = (await Promise.all([project.detail(obj.old), project.detail(obj.new)])) as [
  //   ProjectDiffData,
  //   ProjectDiffData,
  // ];
  oldProject.value = obj.oldData;
  console.log('oldProject.value', oldProject.value);
  newProject.value = obj.newData;
  diffRoot.value = buildProjectDiff(obj.oldData, obj.newData, { prefer: 'right' });
  updateHeaderSelectState();
  visible.value = true;
};

watch(
  () => visible.value,
  async newVal => {
    if (!newVal) {
      diffRoot.value = null;
    }
  }
);
function updateHeaderSelectState(): void {
  const root = diffRoot.value;
  if (!root) {
    headerSelectLeft.value = false;
    headerSelectRight.value = false;
    return;
  }
  const allLeft = root.children.every(n => (!n.left ? true : n.selection === 'left'));
  const allRight = root.children.every(n => (!n.right ? true : n.selection === 'right'));
  headerSelectLeft.value = allLeft;
  headerSelectRight.value = allRight;
  if (allLeft) headerSelectRight.value = false;
  if (allRight) headerSelectLeft.value = false;
}
function applySelect(root: DiffNode, side: 'left' | 'right'): void {
  for (const node of root.children) {
    if (side === 'right') {
      if (node.type === 'group') {
        toggleRight(node, true);
        for (const s of node.children) if (s.right) toggleRight(s, true);
      } else if (node.right) {
        toggleRight(node, true);
      } else if (node.left) {
        toggleLeft(node, true);
      }
    } else {
      if (node.type === 'group') {
        toggleLeft(node, true);
        for (const s of node.children) if (s.left) toggleLeft(s, true);
      } else if (node.left) {
        toggleLeft(node, true);
      } else if (node.right) {
        toggleRight(node, true);
      }
    }
  }
}
function onSelectAllSide(side: 'left' | 'right', checked: boolean): void {
  if (!checked) return;
  const root = diffRoot.value;
  if (!root) return;
  applySelect(root, side);
  updateHeaderSelectState();
}
// 名称节点处理
const nameNode = computed<DiffNode | null>(() => {
  return diffRoot.value?.children.find(c => c.id === 'field:name') ?? null;
});
const nameNodeLeft = computed<string | ''>(() => {
  const payload = nameNode.value?.left as FieldNodeData | undefined;
  return payload ? String(payload.value) : '';
});
const nameNodeRight = computed<string | ''>(() => {
  const payload = nameNode.value?.right as FieldNodeData | undefined;
  return payload ? String(payload.value) : '';
});
const nameNodeSelection = computed<'left' | 'right' | 'none'>(() => nameNode.value?.selection ?? 'none');
const onToggleNameLeft = (checked: boolean): void => {
  if (!nameNode.value) return;
  toggleLeft(nameNode.value, checked);
  updateHeaderSelectState();
};
const onToggleNameRight = (checked: boolean): void => {
  if (!nameNode.value) return;
  toggleRight(nameNode.value, checked);
  updateHeaderSelectState();
};

// 描述节点处理
const descNode = computed<DiffNode | null>(() => {
  return diffRoot.value?.children.find(c => c.id === 'field:description') ?? null;
});

const descNodeLeft = computed<string | ''>(() => {
  const payload = descNode.value?.left as FieldNodeData | undefined;
  return payload ? String(payload.value) : '';
});
const descNodeRight = computed<string | ''>(() => {
  const payload = descNode.value?.right as FieldNodeData | undefined;
  return payload ? String(payload.value) : '';
});
const descNodeSelection = computed<'left' | 'right' | 'none'>(() => descNode.value?.selection ?? 'none');
const onToggleDescLeft = (checked: boolean): void => {
  if (!descNode.value) return;
  toggleLeft(descNode.value, checked);
  updateHeaderSelectState();
};
const onToggleDescRight = (checked: boolean): void => {
  if (!descNode.value) return;
  toggleRight(descNode.value, checked);
  updateHeaderSelectState();
};
const cloudHostNodeLeft = computed<ReadonlyArray<number>>(() => {
  const payload = cloudHostNode.value?.left as FieldNodeData | undefined;
  try {
    return payload ? (JSON.parse(String(payload.value)) as ReadonlyArray<number>) : [];
  } catch {
    return [];
  }
});
const cloudHostNodeRight = computed<ReadonlyArray<number>>(() => {
  const payload = cloudHostNode.value?.right as FieldNodeData | undefined;
  try {
    return payload ? (JSON.parse(String(payload.value)) as ReadonlyArray<number>) : [];
  } catch {
    return [];
  }
});
const cloudHostNodeSelection = computed<'left' | 'right' | 'none'>(() => cloudHostNode.value?.selection ?? 'none');
const cloudHostNode = computed<DiffNode | null>(() => {
  return diffRoot.value?.children.find(c => c.id === 'field:cloud_host') ?? null;
});
const onToggleCloudHostLeft = (checked: boolean): void => {
  if (!cloudHostNode.value) return;
  toggleLeft(cloudHostNode.value, checked);
  updateHeaderSelectState();
};
const onToggleCloudHostRight = (checked: boolean): void => {
  if (!cloudHostNode.value) return;
  toggleRight(cloudHostNode.value, checked);
  updateHeaderSelectState();
};

const serverNodeLeft = computed<ReadonlyArray<number>>(() => {
  const payload = serverNode.value?.left as FieldNodeData | undefined;
  try {
    return payload ? (JSON.parse(String(payload.value)) as ReadonlyArray<number>) : [];
  } catch {
    return [];
  }
});
const serverNodeRight = computed<ReadonlyArray<number>>(() => {
  const payload = serverNode.value?.right as FieldNodeData | undefined;
  try {
    return payload ? (JSON.parse(String(payload.value)) as ReadonlyArray<number>) : [];
  } catch {
    return [];
  }
});
const serverNodeSelection = computed<'left' | 'right' | 'none'>(() => serverNode.value?.selection ?? 'none');
const serverNode = computed<DiffNode | null>(() => {
  return diffRoot.value?.children.find(c => c.id === 'field:host') ?? null;
});
const onToggleServerLeft = (checked: boolean): void => {
  if (!serverNode.value) return;
  toggleLeft(serverNode.value, checked);
  updateHeaderSelectState();
};
const onToggleServerRight = (checked: boolean): void => {
  if (!serverNode.value) return;
  toggleRight(serverNode.value, checked);
  updateHeaderSelectState();
};

// 分组与脚本
const groupPairs = computed<ReadonlyArray<DiffNode>>(() => {
  return diffRoot.value?.children.filter(c => c.type === 'group') ?? [];
});

// 标签
const tagPairs = computed<ReadonlyArray<DiffNode>>(() => {
  return diffRoot.value?.children.filter(c => c.id.startsWith('tag:')) ?? [];
});

// 资源映射
const resourcePairs = computed<ReadonlyArray<DiffNode>>(() => {
  return diffRoot.value?.children.filter(c => c.id.startsWith('resource:')) ?? [];
});

// 配置参数
const configPairs = computed<ReadonlyArray<DiffNode>>(() => {
  return diffRoot.value?.children.filter(c => c.id.startsWith('config:')) ?? [];
});
const configGroupPairs = computed<ReadonlyArray<{ name: string; order: number; nodes: ReadonlyArray<DiffNode> }>>(
  () => {
    const nodes = diffRoot.value?.children.filter(c => c.id.startsWith('config:')) ?? [];
    const groupMap = new Map<string, DiffNode[]>();
    const orderMap = new Map<string, number>();
    for (const n of nodes) {
      const key =
        (n.left ?? n.right) && 'label' in (n.left ?? (n.right as any))
          ? (n.left ?? (n.right as FieldNodeData)).label
          : '';
      const rightItem = lookupParamItem('right', key);
      const leftItem = lookupParamItem('left', key);
      const gname = rightItem?.param_group || leftItem?.param_group || '默认分组';
      const order =
        typeof (rightItem?.sort ?? leftItem?.sort) === 'number'
          ? ((rightItem?.sort ?? leftItem?.sort) as number)
          : 9999;
      if (!groupMap.has(gname)) groupMap.set(gname, []);
      groupMap.get(gname)!.push(n);
      if (!orderMap.has(gname)) orderMap.set(gname, order);
    }
    return Array.from(groupMap.entries())
      .map(([name, arr]) => ({ name, order: orderMap.get(name) ?? 9999, nodes: arr }))
      .sort((a, b) => a.order - b.order);
  }
);

// git_repo 三个字段的元数据，用于模板循环
const GIT_REPO_FIELDS = [
  { key: 'branch', label: 'Git 分支' },
  { key: 'repository', label: 'Git 仓库地址' },
  { key: 'authorization', label: 'Git 授权 Token' },
] as const;

const gitRepoPairs = computed(() =>
  GIT_REPO_FIELDS.map(({ key, label }) => {
    const node = diffRoot.value?.children.find(c => c.id === `git_repo:${key}`) ?? null;
    const leftPayload = node?.left as FieldNodeData | undefined;
    const rightPayload = node?.right as FieldNodeData | undefined;
    return {
      id: `git_repo:${key}`,
      label,
      node,
      leftVal: leftPayload ? String(leftPayload.value) : '',
      rightVal: rightPayload ? String(rightPayload.value) : '',
    };
  })
);

const onToggleGitLeft = (nodeId: string, checked: boolean): void => {
  const node = diffRoot.value?.children.find(c => c.id === nodeId);
  if (!node) return;
  toggleLeft(node, checked);
  updateHeaderSelectState();
};

const onToggleGitRight = (nodeId: string, checked: boolean): void => {
  const node = diffRoot.value?.children.find(c => c.id === nodeId);
  if (!node) return;
  toggleRight(node, checked);
  updateHeaderSelectState();
};

type SectionKey = 'basic' | 'git' | 'tags' | 'resources' | 'config' | 'groups';
const collapsedSections = ref<Record<SectionKey, boolean>>({
  basic: false,
  git: false,
  tags: false,
  resources: false,
  config: false,
  groups: false,
});
const toggleSection = (key: SectionKey): void => {
  collapsedSections.value[key] = !collapsedSections.value[key];
};

const collapsedGroups = ref<Record<string, boolean>>({});
const isGroupCollapsed = (id: string): boolean => !!collapsedGroups.value[id];
const toggleGroupCollapse = (id: string): void => {
  collapsedGroups.value[id] = !collapsedGroups.value[id];
};

const collapsedScripts = ref<Record<string, boolean>>({});
const isScriptCollapsed = (id: string): boolean => !!collapsedScripts.value[id];
const toggleScriptCollapse = (id: string): void => {
  collapsedScripts.value[id] = !collapsedScripts.value[id];
};

const collapsedConfigGroups = ref<Record<string, boolean>>({});
const isConfigGroupCollapsed = (name: string): boolean => !!collapsedConfigGroups.value[name];
const toggleConfigGroupCollapse = (name: string): void => {
  collapsedConfigGroups.value[name] = !collapsedConfigGroups.value[name];
};

const configGroupSideCounts = (
  grp: { name: string; order: number; nodes: ReadonlyArray<DiffNode> },
  side: 'left' | 'right'
): { total: number; selected: number } => {
  const total = grp.nodes.filter(n => (side === 'left' ? !!n.left : !!n.right)).length;
  const selected = grp.nodes.filter(n => n.selection === side && (side === 'left' ? !!n.left : !!n.right)).length;
  return { total, selected };
};

const isConfigGroupSideIndeterminate = (
  grp: { name: string; order: number; nodes: ReadonlyArray<DiffNode> },
  side: 'left' | 'right'
): boolean => {
  const { total, selected } = configGroupSideCounts(grp, side);
  return selected > 0 && selected < total;
};

const isConfigGroupLeftChecked = (grp: { name: string; order: number; nodes: ReadonlyArray<DiffNode> }): boolean => {
  const { total, selected } = configGroupSideCounts(grp, 'left');
  return total > 0 && selected === total;
};

const isConfigGroupRightChecked = (grp: { name: string; order: number; nodes: ReadonlyArray<DiffNode> }): boolean => {
  const { total, selected } = configGroupSideCounts(grp, 'right');
  return total > 0 && selected === total;
};

const onToggleConfigGroupLeft = (
  grp: { name: string; order: number; nodes: ReadonlyArray<DiffNode> },
  checked: boolean
): void => {
  for (const s of grp.nodes) {
    if (s.left) toggleLeft(s, checked);
  }
};

const onToggleConfigGroupRight = (
  grp: { name: string; order: number; nodes: ReadonlyArray<DiffNode> },
  checked: boolean
): void => {
  for (const s of grp.nodes) {
    if (s.right) toggleRight(s, checked);
  }
};

const isProcessing = ref<boolean>(false);
const overrideLoading = ref<boolean>(false);
const createLoading = ref<boolean>(false);

const groupSideCounts = (g: DiffNode, side: 'left' | 'right'): { total: number; selected: number } => {
  const total = g.children.filter(s => (side === 'left' ? !!s.left : !!s.right)).length;
  const selected = g.children.filter(s => s.selection === side && (side === 'left' ? !!s.left : !!s.right)).length;
  return { total, selected };
};

const isGroupSideIndeterminate = (g: DiffNode, side: 'left' | 'right'): boolean => {
  const { total, selected } = groupSideCounts(g, side);
  return selected > 0 && selected < total;
};

const onToggleGroupLeft = (g: DiffNode, checked: boolean): void => {
  toggleLeft(g, checked);
  for (const s of g.children) {
    if (s.left) toggleLeft(s, checked);
  }
  updateHeaderSelectState();
};

const onToggleGroupRight = (g: DiffNode, checked: boolean): void => {
  toggleRight(g, checked);
  for (const s of g.children) {
    if (s.right) toggleRight(s, checked);
  }
  updateHeaderSelectState();
};

const onToggleScriptLeft = (g: DiffNode, s: DiffNode, checked: boolean): void => {
  toggleLeft(s, checked);
  const { total, selected } = groupSideCounts(g, 'left');
  if (total > 0 && selected === total) {
    toggleLeft(g, true);
  } else {
    toggleLeft(g, false);
  }
  updateHeaderSelectState();
};

const onToggleScriptRight = (g: DiffNode, s: DiffNode, checked: boolean): void => {
  toggleRight(s, checked);
  const { total, selected } = groupSideCounts(g, 'right');
  if (total > 0 && selected === total) {
    toggleRight(g, true);
  } else {
    toggleRight(g, false);
  }
  updateHeaderSelectState();
};

const scriptTitle = (payload: NodePayload | undefined): string => {
  const sd = parseScriptData(payload);
  const name = sd?.script_entity?.name;
  return name ? String(name) : '脚本';
};

const onToggleLeft = (node: DiffNode, checked: boolean): void => {
  toggleLeft(node, checked);
  updateHeaderSelectState();
};
const onToggleRight = (node: DiffNode, checked: boolean): void => {
  toggleRight(node, checked);
  updateHeaderSelectState();
};

const displayPayload = (payload: NodePayload | undefined): string => displayLabel(payload);

const parseScriptData = (payload: NodePayload | undefined): ScriptData | null => {
  if (!payload || !('json' in payload)) return null;
  try {
    return JSON.parse((payload as ScriptNodeData).json) as ScriptData;
  } catch {
    return null;
  }
};

// 供 scriptItem 组件展示用，满足其 prop 类型（Record<string, unknown> | undefined）
const displayScript = (payload: NodePayload | undefined): Record<string, unknown> | undefined => {
  const sd = parseScriptData(payload);
  return sd ? (sd as unknown as Record<string, unknown>) : undefined;
};

const formatResourceLabel = (payload: NodePayload | undefined): string => {
  if (!payload) return '';
  const p = payload as FieldNodeData;
  return `${p.label} -> ${String(p.value)}`;
};

const lookupParamItem = (side: 'left' | 'right', key: string): ConfigParamItem | undefined => {
  const arr = side === 'left' ? oldProject.value?.params || [] : newProject.value?.params || [];
  return arr.find(x => x.param_key === key);
};

const formatConfigForSide = (node: DiffNode, side: 'left' | 'right'): Record<string, unknown> | undefined => {
  const payload = side === 'left' ? node.left : node.right;
  if (!payload || !('label' in payload)) return undefined;
  const p = payload as FieldNodeData;
  const item = lookupParamItem(side, p.label);
  let value: unknown;
  try {
    value = JSON.parse(String(p.value)) as unknown;
  } catch {
    value = p.value as unknown;
  }
  return {
    form_str: item?.form_str || '',
    content: value,
    description: item?.description || '',
  } as Record<string, unknown>;
};

function selectedFieldValue(root: DiffNode, fieldId: string): string {
  const node = root.children.find(c => c.id === fieldId);
  if (!node) return '';
  const chosen = node.selection === 'left' ? node.left : node.right;
  if (!chosen) return '';
  const p = chosen as FieldNodeData;
  return String(p.value);
}

function selectedArrayNumbers(root: DiffNode, fieldId: string): ReadonlyArray<number> {
  const raw = selectedFieldValue(root, fieldId);
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed.filter(v => typeof v === 'number') as number[]) : [];
  } catch {
    return [];
  }
}

function selectedHostNames(root: DiffNode): ReadonlyArray<string> {
  const node = root.children.find(c => c.id === 'field:host');
  const side = node?.selection === 'left' ? 'left' : node?.selection === 'right' ? 'right' : 'right';
  const proj = side === 'left' ? oldProject.value : newProject.value;
  const arr = (proj as unknown as { hosts_name?: ReadonlyArray<string> })?.hosts_name;
  return Array.isArray(arr) ? arr : [];
}

function selectedCloudHostNames(root: DiffNode): ReadonlyArray<string> {
  const node = root.children.find(c => c.id === 'field:cloud_host');
  const side = node?.selection === 'left' ? 'left' : node?.selection === 'right' ? 'right' : 'right';
  const proj = side === 'left' ? oldProject.value : newProject.value;
  const arr = (proj as unknown as { cloud_hosts_name?: ReadonlyArray<string> })?.cloud_hosts_name;
  return Array.isArray(arr) ? arr : [];
}

function extractSelectedConfig(root: DiffNode): ReadonlyArray<ConfigParamItem> {
  const out: ConfigParamItem[] = [];
  for (const c of root.children.filter(n => n.id.startsWith('config:'))) {
    const side: 'left' | 'right' = c.selection === 'left' ? 'left' : c.selection === 'right' ? 'right' : 'left';
    const chosen = side === 'left' ? c.left : c.right;
    if (!chosen) continue;
    const p = chosen as FieldNodeData;
    let val: unknown;
    try {
      val = JSON.parse(String(p.value)) as unknown;
    } catch {
      val = p.value as unknown;
    }
    const item = lookupParamItem(side, p.label);
    out.push({
      param_key: p.label,
      param_value: val,
      param_group: item?.param_group || '',
      description: item?.description || '',
      param_type: item?.param_type || 'constant',
      security_level: item?.security_level || 'NORMAL',
      sort: typeof item?.sort === 'number' ? (item?.sort as number) : 0,
      form_str: item?.form_str || '',
    });
  }
  return out;
}

function extractSelectedResources(root: DiffNode): ReadonlyArray<ResourceMappingItem> {
  const out: ResourceMappingItem[] = [];
  for (const r of root.children.filter(c => c.id.startsWith('resource:'))) {
    const chosen = r.selection === 'left' ? r.left : r.right;
    if (!chosen) continue;
    const p = chosen as FieldNodeData;
    out.push({ id: p.label, mapping_path: p.label, mapping_target: String(p.value), auto_sync: false });
  }
  return out;
}

function extractSelectedGroups(root: DiffNode): ReadonlyArray<ScriptGroupData> {
  const out: ScriptGroupData[] = [];
  let idx = 0;
  for (const g of root.children.filter(c => c.type === 'group')) {
    if (g.selection === 'none') continue;
    const groupPayload = (g.selection === 'left' ? g.left : g.right) as GroupNodeData | undefined;
    if (!groupPayload) continue;
    const side: 'left' | 'right' = g.selection === 'left' ? 'left' : 'right';
    const proj = side === 'left' ? oldProject.value : newProject.value;
    const fromGroups = (proj?.script_groups ?? []) as ReadonlyArray<ScriptGroupData>;
    const groupFull =
      fromGroups.find(it => (groupPayload.uuid ? it._uuid === groupPayload.uuid : it.name === groupPayload.name)) ||
      null;
    const scripts: ScriptData[] = [];
    for (const s of g.children) {
      const chosen = s.selection === 'left' ? s.left : s.right;
      if (!chosen) continue;
      const sd = parseScriptData(chosen);
      if (sd) scripts.push(sd);
    }
    if (scripts.length === 0) continue;
    const scriptHosts = Array.from(new Set(scripts.flatMap(sc => (Array.isArray(sc.hosts) ? sc.hosts : []))));
    const scriptCloudHosts = Array.from(
      new Set(scripts.flatMap(sc => (Array.isArray(sc.cloud_hosts) ? sc.cloud_hosts : [])))
    );
    const scriptHostsName = Array.from(
      new Set(scripts.flatMap(sc => (Array.isArray(sc.hosts_name) ? sc.hosts_name : [])))
    );
    const scriptCloudHostsName = Array.from(
      new Set(scripts.flatMap(sc => (Array.isArray(sc.cloud_hosts_name) ? sc.cloud_hosts_name : [])))
    );

    const groupHosts = Array.isArray(groupFull?.hosts)
      ? ((groupFull?.hosts ?? []).filter(v => typeof v === 'number') as number[])
      : [];
    const groupCloudHosts = Array.isArray(groupFull?.cloud_hosts)
      ? ((groupFull?.cloud_hosts ?? []).filter(v => typeof v === 'number') as number[])
      : [];
    const groupHostsName = Array.isArray(groupFull?.hosts_name)
      ? ((groupFull?.hosts_name ?? []).filter(v => typeof v === 'string') as string[])
      : [];
    const groupCloudHostsName = Array.isArray(groupFull?.cloud_hosts_name)
      ? ((groupFull?.cloud_hosts_name ?? []).filter(v => typeof v === 'string') as string[])
      : [];

    const hosts = groupHosts.length > 0 ? groupHosts : scriptHosts;
    const cloud_hosts = groupCloudHosts.length > 0 ? groupCloudHosts : scriptCloudHosts;
    const hosts_name =
      hosts.length > 0
        ? groupHostsName.length > 0
          ? groupHostsName
          : scriptHostsName.length > 0
            ? scriptHostsName
            : []
        : [];
    const cloud_hosts_name =
      cloud_hosts.length > 0
        ? groupCloudHostsName.length > 0
          ? groupCloudHostsName
          : scriptCloudHostsName.length > 0
            ? scriptCloudHostsName
            : []
        : [];
    out.push({
      name: groupPayload.name,
      _uuid: groupPayload.uuid,
      hosts,
      index: idx++,
      scripts,
      cloud_hosts,
      hosts_name,
      cloud_hosts_name,
    });
  }
  return out;
}

// 供选择器组件的只读视图数据（string[]），避免 v-model 类型冲突
const serverNodeLeftStr = computed<number[]>(() => serverNodeLeft.value.map(n => Number(n)));
const serverNodeRightStr = computed<number[]>(() => serverNodeRight.value.map(n => Number(n)));
const cloudHostNodeLeftStr = computed<number[]>(() => cloudHostNodeLeft.value.map(n => Number(n)));
const cloudHostNodeRightStr = computed<number[]>(() => cloudHostNodeRight.value.map(n => Number(n)));

// 输出选择结果（保持与原始项目数据结构一致）
const confirmSelection = async (isCreate = false): void => {
  if (isProcessing.value) return;
  if (!diffRoot.value) {
    visible.value = false;
    return;
  }
  const root = diffRoot.value;
  const nameNode = root.children.find(c => c.id === 'field:name');
  const base = nameNode?.selection === 'right' ? newProject.value : oldProject.value;
  const nameVal = selectedFieldValue(root, 'field:name');
  const descVal = selectedFieldValue(root, 'field:description');
  const tags: ReadonlyArray<string> = root.children
    .filter(c => c.id.startsWith('tag:'))
    .map(c => (c.selection === 'left' ? c.left : c.right))
    .filter((p): p is FieldNodeData => !!p)
    .map(p => p.label);
  const resource_mapping = extractSelectedResources(root);
  const paramsArr = extractSelectedConfig(root);
  const hosts = selectedArrayNumbers(root, 'field:host');
  const cloud_hosts = selectedArrayNumbers(root, 'field:cloud_host');
  const script_groups = extractSelectedGroups(root);

  // 从选择结果还原 git_repo 对象（三个子字段各自独立选择）
  const gitRepo: Record<string, string> = {};
  for (const { key } of GIT_REPO_FIELDS) {
    const val = selectedFieldValue(root, `git_repo:${key}`);
    if (val) gitRepo[key] = val;
  }

  const output: ProjectDiffData = {
    name: nameVal,
    params: paramsArr,
    hosts,
    cloud_hosts,
    script_groups,
    form_str: base?.form_str ?? '',
    description: descVal,
    tags,
    files: base?.files ?? [],
    resource_mapping,
    git_repo: Object.keys(gitRepo).length > 0 ? gitRepo : undefined,
  };
  const maybeCfg = (base as unknown as { config?: unknown })?.config;
  const hasCfg = (() => {
    if (!maybeCfg) return false;
    if (Array.isArray(maybeCfg)) return maybeCfg.length > 0;
    if (typeof maybeCfg === 'object') return Object.keys(maybeCfg as object).length > 0;
    return true;
  })();
  const payload: Record<string, unknown> = hasCfg ? { ...output, config: maybeCfg } : { ...output };

  try {
    isProcessing.value = true;
    if (isCreate) {
      createLoading.value = true;
      await project.create(payload as unknown as Param.createProjectRequest);
    } else {
      overrideLoading.value = true;
      const upd: Record<string, unknown> = { ...payload, id: oldProject.value?.id ?? '' };
      await project.update(upd as unknown as Param.updateProjectRequest);
    }
    visible.value = false;
    emit('confirm');
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    ElMessage.error(message || '操作失败');
  } finally {
    isProcessing.value = false;
    overrideLoading.value = false;
    createLoading.value = false;
  }
};

defineExpose({
  open,
});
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
    margin-right: 4px;
  }
}
.dialog-title {
  font-weight: 600;
}
.diff-container {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 170px);
  overflow: auto;
  gap: 8px;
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
.section-git {
  background: #e6f4ff;
}
.section-tags {
  background: #f0f9eb;
}
.section-resources {
  background: #fdf6ec;
}
.section-config {
  background: #eef3ff;
}
.config-group-title {
  font-weight: 600;
  margin: 8px 0 6px;
  background: #f5f7fa;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 6px 10px;
}
.config-group-block {
  margin-bottom: 8px;
}
.section-groups {
  background: #f5f3ff;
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
.group-block {
  margin-bottom: 12px;
}
.pair-row.group {
  background-color: var(--el-fill-color-light);
  padding: 8px 6px;
}
.pair-row.script .label {
  padding-left: 16px;
}
.collapse-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 14px;
  border-radius: 4px;
  cursor: pointer;
}
.collapse-arrow.small {
  font-size: 14px;
}
.cell {
  display: flex;
  align-items: center;
  &.start {
    align-items: start;
  }
}
.label {
  margin-left: 6px;
  word-break: break-all;
}
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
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
