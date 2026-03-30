<template>
  <div class="workflow-editor-panel">
    <template v-if="selectedNode">
      <el-form label-width="90px" class="workflow-node-form">
        <el-form-item label="节点类型">
          <el-tag>{{ selectedNode.type }}</el-tag>
        </el-form-item>
        <el-form-item label="名称">
          <el-input :model-value="nodeName" @update:modelValue="updateNodeName" />
        </el-form-item>

        <template v-if="selectedNode.type === ProjectWorkflowNodeType.TASK_GROUP">
          <el-form-item label="描述">
            <el-input
              type="textarea"
              :rows="3"
              :model-value="taskNodeData.description"
              @update:modelValue="value => updateTaskNodeData({ description: value })"
            />
          </el-form-item>
          <el-form-item label="继续执行">
            <el-switch
              :model-value="Boolean(taskNodeData.continueOnError)"
              @change="value => updateTaskNodeData({ continueOnError: Boolean(value) })"
            />
          </el-form-item>
          <div class="task-toolbar">
            <el-button type="primary" size="small" @click="handleAddScript">添加脚本</el-button>
            <el-button size="small" @click="selectTaskDialogVisible = true">导入任务</el-button>
            <el-button
              size="small"
              type="danger"
              :disabled="selectedIndex < 0"
              @click="removeScript(selectedIndex)"
            >
              删除脚本
            </el-button>
          </div>
          <div class="task-layout">
            <div class="task-layout__left">
              <ScriptDraggable
                v-model:scriptList="taskScripts"
                v-model:selectedIndex="selectedIndex"
                @selectScript="selectScript"
                @handleScriptChange="handleScriptChange"
                @editScript="selectScript"
                @removeScript="removeScript"
                @changeIndex="handleScriptOrderChange"
              />
            </div>
            <div class="task-layout__right">
              <ScriptDetail
                ref="scriptDetailRef"
                v-model="taskScripts"
                v-model:selectedIndex="selectedIndex"
                :fieldGroups="fieldGroups"
                :isProject="true"
              />
            </div>
          </div>
        </template>

        <template v-else-if="selectedNode.type === ProjectWorkflowNodeType.CONDITION">
          <el-form-item label="判断模式">
            <el-select
              :model-value="conditionNodeData.mode || 'result'"
              @change="value => updateConditionData({ mode: value })"
            >
              <el-option label="根据上一步结果" value="result" />
              <el-option label="表达式" value="expression" />
            </el-select>
          </el-form-item>
          <el-form-item v-if="conditionNodeData.mode === 'expression'" label="表达式">
            <el-input
              type="textarea"
              :rows="4"
              :model-value="conditionNodeData.expression || ''"
              placeholder='请输入 JSON Logic，例如 {"==":[{"var":"env"},"prod"]}'
              @update:modelValue="value => updateConditionData({ expression: value })"
            />
          </el-form-item>

          <!-- 出口分支配置 -->
          <el-divider content-position="left" style="margin: 16px 0 12px;">出口分支</el-divider>
          <div v-if="outgoingEdges.length === 0" style="color: #909399; font-size: 13px; padding: 0 4px 8px;">
            暂无出口连线，请先从该节点向外连线
          </div>
          <div v-for="edge in outgoingEdges" :key="edge.id" class="branch-edge-row">
            <div class="branch-edge-row__label">
              <el-tag size="small" :type="branchTagType(edge.branchKey)" effect="plain">
                {{ branchLabel(edge.branchKey) }}
              </el-tag>
              <span class="branch-edge-row__target">→ {{ getNodeName(edge.target) }}</span>
            </div>
            <div class="branch-edge-row__fields">
              <el-select
                size="small"
                style="width: 130px"
                :model-value="edge.branchKey || 'default'"
                @change="(val: string) => updateOutgoingEdgeBranchKey(edge.id, val)"
              >
                <el-option label="默认" value="default" />
                <el-option label="成功" value="success" />
                <el-option label="失败" value="failure" />
                <el-option label="条件为真" value="true" />
                <el-option label="条件为假" value="false" />
              </el-select>
              <el-input
                size="small"
                style="flex: 1"
                placeholder="自定义标签（可选）"
                :model-value="edge.label || ''"
                @update:modelValue="(val: string) => updateOutgoingEdgeLabel(edge.id, val)"
              />
            </div>
          </div>
        </template>
      </el-form>
    </template>

    <!-- 连线选中：只编辑视觉标签 -->
    <template v-else-if="selectedEdge">
      <el-form label-width="72px" class="workflow-node-form">
        <el-form-item label="连线标签">
          <el-input
            :model-value="selectedEdge.label || ''"
            placeholder="留空则不显示标签"
            @update:modelValue="updateEdgeLabel"
          />
        </el-form-item>
        <div class="edge-tip">
          <el-icon style="color: #909399; margin-right: 4px;"><InfoFilled /></el-icon>
          <span>连线的逻辑条件请在源节点（条件节点）中配置</span>
        </div>
      </el-form>
    </template>

    <el-empty v-else description="请选择节点或连线"></el-empty>

    <el-dialog v-model="selectTaskDialogVisible" title="导入任务" width="520px">
      <el-form label-width="90px">
        <el-form-item label="任务">
          <SelectTask v-model="taskForm.task_id" placeholder="请选择任务" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="selectTaskDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="addTaskLoading" @click="handleImportTask">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { InfoFilled } from '@element-plus/icons-vue';
import ScriptDetail from '@/views/templateManagement/components/scriptDetail/index.vue';
import ScriptDraggable from '@/components/scriptDraggable/index.vue';
import SelectTask from '@/components/selectTask/index.vue';
import { task } from '@/api';
import { Handle } from 'fast-form';
import {
  ProjectWorkflowBranchKey,
  ProjectWorkflowNodeType,
  type ProjectWorkflowDefinition,
  type ProjectWorkflowEdge,
  type ProjectWorkflowNode,
  type WorkflowConditionNode,
  type WorkflowScriptBinding,
  type WorkflowTaskGroupNode,
} from '@/types/project-workflow';

const props = defineProps<{
  workflow: ProjectWorkflowDefinition;
  selectedNode?: ProjectWorkflowNode | null;
  selectedEdge?: ProjectWorkflowEdge | null;
  fieldGroups?: any;
}>();

const emit = defineEmits<{
  (e: 'update:workflow', value: ProjectWorkflowDefinition): void;
}>();

const scriptDetailRef = ref<any>();
const selectedIndex = ref(-1);
const selectTaskDialogVisible = ref(false);
const addTaskLoading = ref(false);
const taskForm = ref<{ task_id?: string }>({});

const nodeName = computed(() => {
  if (!props.selectedNode) return '';
  return (props.selectedNode.data as any)?.name || '';
});

const taskNodeData = computed(() => ((props.selectedNode?.data || {}) as WorkflowTaskGroupNode['data']));
const conditionNodeData = computed(
  () => ((props.selectedNode?.data || {}) as WorkflowConditionNode['data']),
);

const taskScripts = computed<WorkflowScriptBinding[]>({
  get: () => taskNodeData.value?.scripts || [],
  set: value => {
    updateTaskNodeData({ scripts: value });
  },
});

watch(
  () => props.selectedNode?.id,
  () => {
    selectedIndex.value = -1;
  },
);

const updateWorkflowNode = (nodeId: string, updater: (node: ProjectWorkflowNode) => ProjectWorkflowNode) => {
  emit('update:workflow', {
    ...props.workflow,
    nodes: props.workflow.nodes.map(node => (node.id === nodeId ? updater(node) : node)),
  });
};

const updateTaskNodeData = (partial: Partial<WorkflowTaskGroupNode['data']>) => {
  if (!props.selectedNode || props.selectedNode.type !== ProjectWorkflowNodeType.TASK_GROUP) return;
  updateWorkflowNode(
    props.selectedNode.id,
    node =>
      ({
        ...node,
        type: ProjectWorkflowNodeType.TASK_GROUP,
        data: {
          ...(node.data as WorkflowTaskGroupNode['data']),
          ...partial,
        },
      }) as WorkflowTaskGroupNode,
  );
};

const updateConditionData = (partial: Partial<WorkflowConditionNode['data']>) => {
  if (!props.selectedNode || props.selectedNode.type !== ProjectWorkflowNodeType.CONDITION) return;
  updateWorkflowNode(
    props.selectedNode.id,
    node =>
      ({
        ...node,
        type: ProjectWorkflowNodeType.CONDITION,
        data: {
          ...(node.data as WorkflowConditionNode['data']),
          ...partial,
        },
      }) as WorkflowConditionNode,
  );
};

const updateNodeName = (value: string) => {
  if (!props.selectedNode) return;
  if (props.selectedNode.type === ProjectWorkflowNodeType.TASK_GROUP) {
    updateTaskNodeData({ name: value });
    return;
  }
  if (props.selectedNode.type === ProjectWorkflowNodeType.CONDITION) {
    updateConditionData({ name: value });
    return;
  }
  updateWorkflowNode(props.selectedNode.id, node => ({
    ...node,
    data: {
      ...(node.data as any),
      name: value,
    },
  }));
};

const handleAddScript = () => {
  updateTaskNodeData({
    scripts: [
      ...taskScripts.value,
      {
        _uuid: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        params: {},
        parameters: {},
        hosts: [],
        cloud_hosts: [],
      },
    ],
  });
  nextTick(() => {
    selectedIndex.value = taskScripts.value.length - 1;
  });
};

const selectScript = (index: number) => {
  selectedIndex.value = index;
  scriptDetailRef.value?.scrollToScript(index);
};

const removeScript = (index: number) => {
  if (index < 0) return;
  updateTaskNodeData({
    scripts: taskScripts.value.filter((_, currentIndex) => currentIndex !== index),
  });
  if (selectedIndex.value >= index) {
    selectedIndex.value = Math.max(0, selectedIndex.value - 1);
  }
};

const handleScriptOrderChange = ({ newValue }: { newValue: WorkflowScriptBinding[] }) => {
  updateTaskNodeData({ scripts: [...newValue] });
};

const handleScriptChange = (index: number, value: any) => {
  const nextScripts = [...taskScripts.value];
  const current = nextScripts[index] || {};
  nextScripts[index] = {
    ...current,
    form_str: value.form_str,
    parameters: Handle.getDefault(Handle.parse(value.form_str)) || {},
    params: Handle.getDefault(Handle.parse(value.form_str)) || {},
    script_name: value.name,
    script_id: value.id,
    script_type: value.script_type,
    description: value.description,
    tags: value.tags,
  };
  updateTaskNodeData({ scripts: nextScripts });
};

const handleImportTask = async () => {
  if (!taskForm.value.task_id) return;
  try {
    addTaskLoading.value = true;
    const res = await task.detail({ task_id: taskForm.value.task_id });
    const importedScripts = (res.scripts || []).map((script: any) => ({
      _uuid: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name: script.name,
      script_name: script.scriptEntity?.name,
      parameters: script.params,
      params: script.params,
      form_str: script.scriptEntity?.form_str,
      script_type: script.scriptEntity?.script_type,
      description: script.scriptEntity?.description,
      tags: script.scriptEntity?.tags,
      script_id: script.script_id,
      hosts: [],
      cloud_hosts: [],
    }));
    updateTaskNodeData({
      scripts: [...taskScripts.value, ...importedScripts],
    });
    selectTaskDialogVisible.value = false;
  } finally {
    addTaskLoading.value = false;
  }
};

// ── 条件节点：出口连线 ─────────────────────────────────────────────────
const outgoingEdges = computed<ProjectWorkflowEdge[]>(() => {
  if (!props.selectedNode || props.selectedNode.type !== ProjectWorkflowNodeType.CONDITION) return [];
  return props.workflow.edges.filter(e => e.source === props.selectedNode!.id);
});

const BRANCH_LABEL_MAP: Record<string, string> = {
  [ProjectWorkflowBranchKey.DEFAULT]: '默认',
  [ProjectWorkflowBranchKey.SUCCESS]: '成功',
  [ProjectWorkflowBranchKey.FAILURE]: '失败',
  [ProjectWorkflowBranchKey.TRUE]: '条件为真',
  [ProjectWorkflowBranchKey.FALSE]: '条件为假',
};

const BRANCH_TAG_TYPE: Record<string, string> = {
  [ProjectWorkflowBranchKey.SUCCESS]: 'success',
  [ProjectWorkflowBranchKey.FAILURE]: 'danger',
  [ProjectWorkflowBranchKey.TRUE]: 'primary',
  [ProjectWorkflowBranchKey.FALSE]: 'warning',
  [ProjectWorkflowBranchKey.DEFAULT]: 'info',
};

const branchLabel = (key?: ProjectWorkflowBranchKey) =>
  key ? (BRANCH_LABEL_MAP[key] ?? key) : '默认';

const branchTagType = (key?: ProjectWorkflowBranchKey): any =>
  key ? (BRANCH_TAG_TYPE[key] ?? 'info') : 'info';

const getNodeName = (nodeId: string): string => {
  const node = props.workflow.nodes.find(n => n.id === nodeId);
  if (!node) return nodeId;
  return (node.data as any)?.name || node.type;
};

const updateOutgoingEdge = (edgeId: string, partial: Partial<ProjectWorkflowEdge>) => {
  emit('update:workflow', {
    ...props.workflow,
    edges: props.workflow.edges.map(e => (e.id === edgeId ? { ...e, ...partial } : e)),
  });
};

const updateOutgoingEdgeBranchKey = (edgeId: string, value: string) => {
  const branchKey = value as ProjectWorkflowBranchKey;
  const autoLabel = value === ProjectWorkflowBranchKey.DEFAULT ? '' : (BRANCH_LABEL_MAP[value] ?? value);
  updateOutgoingEdge(edgeId, { branchKey, label: autoLabel });
};

const updateOutgoingEdgeLabel = (edgeId: string, value: string) => {
  updateOutgoingEdge(edgeId, { label: value });
};

// ── 选中连线的通用 update ──────────────────────────────────────────────
const updateEdge = (partial: Partial<ProjectWorkflowEdge>) => {
  if (!props.selectedEdge) return;
  emit('update:workflow', {
    ...props.workflow,
    edges: props.workflow.edges.map(edge =>
      edge.id === props.selectedEdge!.id ? { ...edge, ...partial } : edge,
    ),
  });
};

const updateEdgeLabel = (value: string) => {
  updateEdge({ label: value });
};
</script>

<style scoped lang="scss">
// 条件节点出口分支行
.branch-edge-row {
  padding: 8px 10px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  margin-bottom: 8px;
  background: #fafafa;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.branch-edge-row__label {
  display: flex;
  align-items: center;
  gap: 6px;
}

.branch-edge-row__target {
  font-size: 12px;
  color: #606266;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.branch-edge-row__fields {
  display: flex;
  gap: 8px;
  align-items: center;
}

// 选中连线提示
.edge-tip {
  display: flex;
  align-items: center;
  font-size: 12px;
  color: #909399;
  padding: 4px 4px 0;
}

.workflow-editor-panel {
  height: 100%;
  min-height: 520px;
  padding: 12px;
  border: 1px solid #ebeef5;
  border-radius: 12px;
  background: #fff;
}

.workflow-node-form {
  height: 100%;
}

.task-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.task-layout {
  display: flex;
  gap: 12px;
  height: calc(100% - 170px);
  min-height: 420px;
}

.task-layout__left {
  width: 280px;
  min-width: 280px;
  border-right: 1px solid #ebeef5;
  padding-right: 12px;
  overflow: auto;
}

.task-layout__right {
  flex: 1;
  min-width: 0;
  overflow: auto;
}
</style>
