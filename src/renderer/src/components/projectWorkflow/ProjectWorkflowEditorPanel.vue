<template>
  <div class="workflow-panel">
    <div class="workflow-panel__toolbar">
      <el-button size="small" type="primary" @click="addNode(ProjectWorkflowNodeType.TASK_GROUP)">
        添加工作流节点
      </el-button>
      <el-button size="small" @click="addNode(ProjectWorkflowNodeType.CONDITION)">添加条件节点</el-button>
      <el-button size="small" @click="addNode(ProjectWorkflowNodeType.START)">添加开始节点</el-button>
      <el-button size="small" @click="addNode(ProjectWorkflowNodeType.END)">添加结束节点</el-button>
      <el-button size="small" @click="fitView">适应画布</el-button>
      <el-button size="small" type="danger" @click="removeSelected">删除选中</el-button>
    </div>
    <div class="workflow-panel__body">
      <div class="workflow-panel__canvas">
        <WorkflowCanvas
          ref="canvasRef"
          v-model="innerValue"
          :selected-id="selectedId"
          @select="handleSelect"
        />
      </div>
      <div class="workflow-panel__editor">
        <WorkflowNodeEditor
          :workflow="innerValue"
          :selected-node="selectedNode"
          :selected-edge="selectedEdge"
          :field-groups="fieldGroups"
          @update:workflow="value => (innerValue = value)"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import WorkflowCanvas from './WorkflowCanvas.vue';
import WorkflowNodeEditor from './WorkflowNodeEditor.vue';
import {
  ProjectWorkflowNodeType,
  createDefaultWorkflowDefinition,
  type ProjectWorkflowDefinition,
} from '@/types/project-workflow';

const props = defineProps<{
  modelValue?: ProjectWorkflowDefinition;
  fieldGroups?: any;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: ProjectWorkflowDefinition): void;
}>();

const canvasRef = ref<InstanceType<typeof WorkflowCanvas> | null>(null);
const selectedId = ref('');
const selectedType = ref<'node' | 'edge' | null>(null);

const innerValue = computed<ProjectWorkflowDefinition>({
  get: () => props.modelValue || createDefaultWorkflowDefinition(),
  set: value => emit('update:modelValue', value),
});

const selectedNode = computed(() =>
  selectedType.value === 'node'
    ? innerValue.value.nodes.find(node => node.id === selectedId.value) || null
    : null,
);

const selectedEdge = computed(() =>
  selectedType.value === 'edge'
    ? innerValue.value.edges.find(edge => edge.id === selectedId.value) || null
    : null,
);

const addNode = (type: ProjectWorkflowNodeType) => {
  canvasRef.value?.addNode(type);
};

const fitView = () => {
  canvasRef.value?.fitView();
};

const removeSelected = () => {
  canvasRef.value?.removeSelected();
};

const handleSelect = (payload: { type: 'node' | 'edge' | null; id: string }) => {
  selectedId.value = payload.id;
  selectedType.value = payload.type;
};
</script>

<style scoped lang="scss">
.workflow-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  min-height: 620px;
}

.workflow-panel__toolbar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.workflow-panel__body {
  display: flex;
  gap: 12px;
  flex: 1;
  min-height: 0;
}

.workflow-panel__canvas {
  flex: 1;
  min-width: 0;
}

.workflow-panel__editor {
  width: 46%;
  min-width: 520px;
}
</style>
