<template>
  <div class="workflow-runtime">
    <div class="workflow-runtime__toolbar">
      <div class="workflow-runtime__summary">
        <el-tag :type="statusTagType">{{ runtime?.status || 'idle' }}</el-tag>
        <span>进度 {{ runtime?.progress || 0 }}%</span>
        <span v-if="runtime?.currentNodeId">当前节点：{{ currentNodeName }}</span>
      </div>
      <div class="workflow-runtime__actions">
        <el-button size="small" @click="fitView">适应画布</el-button>
        <el-button type="primary" size="small" @click="$emit('run')">运行工作流</el-button>
        <el-button
          v-if="selectedNode && selectedNode.type === ProjectWorkflowNodeType.TASK_GROUP"
          type="primary"
          plain
          size="small"
          @click="$emit('run-node', selectedNode.id)"
        >
          从当前节点运行
        </el-button>
      </div>
    </div>
    <div class="workflow-runtime__body">
      <div class="workflow-runtime__canvas">
        <WorkflowCanvas
          ref="canvasRef"
          :model-value="workflow"
          :runtime="runtime"
          readonly
          :selected-id="selectedId"
          @select="handleSelect"
        />
      </div>
      <div class="workflow-runtime__side">
        <el-card shadow="never" class="workflow-runtime__card">
          <template #header>运行概览</template>
          <div class="runtime-metrics">
            <div>运行 ID：{{ runtime?.runId || '-' }}</div>
            <div>运行状态：{{ runtime?.status || '-' }}</div>
            <div>完成节点：{{ runtime?.completedNodes || 0 }}/{{ runtime?.totalNodes || workflow.nodes.length }}</div>
          </div>
        </el-card>
        <el-card shadow="never" class="workflow-runtime__card">
          <template #header>节点详情</template>
          <template v-if="selectedNode">
            <div class="node-detail">
              <div class="node-detail__title">{{ getWorkflowNodeTitle(selectedNode) }}</div>
              <div>类型：{{ selectedNode.type }}</div>
              <div>状态：{{ selectedNodeRuntime?.status || 'pending' }}</div>
              <div v-if="selectedNodeRuntime?.error" class="node-detail__error">
                错误：{{ selectedNodeRuntime.error }}
              </div>
              <div
                v-if="selectedNode.type === ProjectWorkflowNodeType.TASK_GROUP"
                class="node-detail__scripts"
              >
                <div
                  v-for="(script, index) in (selectedNode.data as any).scripts || []"
                  :key="script._uuid || script.script_id || index"
                  class="node-script"
                >
                  <span>{{ Number(index) + 1 }}. {{ script.name || script.remark || script.script_entity?.name || script.script_name || '未命名脚本' }}</span>
                </div>
              </div>
            </div>
          </template>
          <el-empty v-else description="请选择节点"></el-empty>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import WorkflowCanvas from './WorkflowCanvas.vue';
import {
  ProjectWorkflowNodeType,
  getWorkflowNodeTitle,
  type ProjectWorkflowDefinition,
  type ProjectWorkflowNode,
  type WorkflowRuntimeSnapshot,
} from '@/types/project-workflow';

const props = defineProps<{
  workflow: ProjectWorkflowDefinition;
  runtime?: WorkflowRuntimeSnapshot | null;
}>();

defineEmits<{
  (e: 'run'): void;
  (e: 'run-node', nodeId: string): void;
}>();

const canvasRef = ref<InstanceType<typeof WorkflowCanvas> | null>(null);
const selectedId = ref('');

const selectedNode = computed<ProjectWorkflowNode | null>(() => {
  return props.workflow.nodes.find(node => node.id === selectedId.value) || null;
});

const selectedNodeRuntime = computed(() => {
  return props.runtime?.steps.find(step => step.nodeId === selectedId.value);
});

const currentNodeName = computed(() => {
  const current = props.workflow.nodes.find(node => node.id === props.runtime?.currentNodeId);
  return current ? getWorkflowNodeTitle(current) : '-';
});

const statusTagType = computed(() => {
  const status = props.runtime?.status;
  if (status === 'success') return 'success';
  if (status === 'failed') return 'danger';
  if (status === 'running') return 'primary';
  return 'info';
});

const handleSelect = (payload: { type: 'node' | 'edge' | null; id: string }) => {
  if (payload.type === 'node') {
    selectedId.value = payload.id;
    return;
  }
  selectedId.value = '';
};

const fitView = () => {
  canvasRef.value?.fitView();
};
</script>

<style scoped lang="scss">
.workflow-runtime {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  min-height: 620px;
}

.workflow-runtime__toolbar {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}

.workflow-runtime__summary {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.workflow-runtime__actions {
  display: flex;
  gap: 8px;
}

.workflow-runtime__body {
  display: flex;
  gap: 12px;
  flex: 1;
  min-height: 0;
}

.workflow-runtime__canvas {
  flex: 1;
  min-width: 0;
}

.workflow-runtime__side {
  width: 360px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.workflow-runtime__card {
  border-radius: 12px;
}

.runtime-metrics,
.node-detail {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.node-detail__title {
  font-size: 16px;
  font-weight: 600;
}

.node-detail__error {
  color: #f56c6c;
}

.node-detail__scripts {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 4px;
}

.node-script {
  padding: 8px 10px;
  border-radius: 8px;
  background: #f5f7fa;
  font-size: 13px;
}
</style>
