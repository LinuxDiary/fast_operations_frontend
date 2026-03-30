<template>
  <div class="lf-canvas-outer">
    <div ref="containerRef" class="lf-canvas-container" />
    <div class="lf-toolbar">
      <el-button-group size="small">
        <el-button @click="fitView" title="适应画布">
          <el-icon><FullScreen /></el-icon>
        </el-button>
        <el-button @click="() => (lfRef as any)?.zoom(true)" title="放大">
          <el-icon><ZoomIn /></el-icon>
        </el-button>
        <el-button @click="() => (lfRef as any)?.zoom(false)" title="缩小">
          <el-icon><ZoomOut /></el-icon>
        </el-button>
        <el-button v-if="!readonly" @click="undo" title="撤销">
          <el-icon><RefreshLeft /></el-icon>
        </el-button>
        <el-button v-if="!readonly" @click="redo" title="重做">
          <el-icon><RefreshRight /></el-icon>
        </el-button>
      </el-button-group>
    </div>
  </div>
</template>

<script setup lang="ts">
import '@logicflow/core/dist/index.css';
import LogicFlow from '@logicflow/core';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { FullScreen, ZoomIn, ZoomOut, RefreshLeft, RefreshRight } from '@element-plus/icons-vue';
import {
  WfStartNodeModel,
  WfStartNodeView,
  WfEndNodeModel,
  WfEndNodeView,
  WfTaskNodeModel,
  WfTaskNodeView,
  WfConditionNodeModel,
  WfConditionNodeView,
} from './lf-node-models';
import {
  ProjectWorkflowBranchKey,
  ProjectWorkflowNodeType,
  createWorkflowNode,
  getWorkflowNodeTitle,
  type ProjectWorkflowDefinition,
  type ProjectWorkflowEdge,
  type ProjectWorkflowNode,
} from '@/types/project-workflow';

// ── Props / Emits ────────────────────────────────────────────────────────
const props = withDefaults(
  defineProps<{
    modelValue: ProjectWorkflowDefinition;
    readonly?: boolean;
    nodeStatuses?: Record<string, string>;
  }>(),
  { readonly: false, nodeStatuses: () => ({}) },
);

const emit = defineEmits<{
  (e: 'update:modelValue', val: ProjectWorkflowDefinition): void;
  (e: 'select-node', node: ProjectWorkflowNode): void;
  (e: 'select-edge', edge: ProjectWorkflowEdge): void;
  (e: 'deselect'): void;
}>();

// ── Internal state ───────────────────────────────────────────────────────
const containerRef = ref<HTMLDivElement>();
let lfRef: LogicFlow | null = null;
let syncing = false;
let syncTimer: ReturnType<typeof setTimeout> | null = null;

// ── Type mapping ─────────────────────────────────────────────────────────
const TO_LF: Record<string, string> = {
  [ProjectWorkflowNodeType.START]: 'wf-start',
  [ProjectWorkflowNodeType.END]: 'wf-end',
  [ProjectWorkflowNodeType.TASK_GROUP]: 'wf-task',
  [ProjectWorkflowNodeType.CONDITION]: 'wf-condition',
};
const FROM_LF: Record<string, string> = Object.fromEntries(
  Object.entries(TO_LF).map(([k, v]) => [v, k]),
);

// ── Branch edge labels ───────────────────────────────────────────────────
const BRANCH_LABELS: Record<string, string> = {
  [ProjectWorkflowBranchKey.DEFAULT]: '',
  [ProjectWorkflowBranchKey.SUCCESS]: '成功',
  [ProjectWorkflowBranchKey.FAILURE]: '失败',
  [ProjectWorkflowBranchKey.TRUE]: '真',
  [ProjectWorkflowBranchKey.FALSE]: '假',
};


// ── Convert: our definition → LF data ───────────────────────────────────
const toLFData = (workflow: ProjectWorkflowDefinition) => ({
  nodes: workflow.nodes.map(node => ({
    id: node.id,
    type: TO_LF[node.type] || 'wf-task',
    x: node.position.x,
    y: node.position.y,
    text: buildNodeText(node),
    properties: { nodeType: node.type, nodeData: node.data },
  })),
  edges: workflow.edges.map(edge => ({
    id: edge.id,
    type: 'polyline',
    sourceNodeId: edge.source,
    targetNodeId: edge.target,
    text: (edge.branchKey ? BRANCH_LABELS[edge.branchKey] : undefined) ?? edge.label ?? '',
    properties: {
      branchKey: edge.branchKey,
      label: edge.label,
      priority: edge.priority,
      conditionExpr: edge.conditionExpr,
    },
  })),
});

const buildNodeText = (node: ProjectWorkflowNode): string => {
  const title = getWorkflowNodeTitle(node);
  const d = node.data as any;
  if (node.type === ProjectWorkflowNodeType.TASK_GROUP && d?.scripts?.length > 0) {
    return `${title}\n(${d.scripts.length} 个脚本)`;
  }
  return title;
};

// ── Convert: LF data → our definition ───────────────────────────────────
const fromLFData = (graphData: any): ProjectWorkflowDefinition => {
  const nodes: ProjectWorkflowNode[] = graphData.nodes.map((n: any) => ({
    id: n.id,
    type: FROM_LF[n.type] || n.properties?.nodeType || ProjectWorkflowNodeType.TASK_GROUP,
    position: { x: n.x, y: n.y },
    data: n.properties?.nodeData || {},
  }));
  const edges: ProjectWorkflowEdge[] = graphData.edges.map((e: any) => ({
    id: e.id,
    source: e.sourceNodeId,
    target: e.targetNodeId,
    branchKey: e.properties?.branchKey || ProjectWorkflowBranchKey.DEFAULT,
    label: e.properties?.label ?? (e.text?.value || ''),
    priority: e.properties?.priority ?? 0,
    conditionExpr: e.properties?.conditionExpr ?? '',
  }));
  const startNode = nodes.find(n => n.type === ProjectWorkflowNodeType.START);
  return {
    version: props.modelValue.version ?? 1,
    entryNodeId: startNode?.id ?? props.modelValue.entryNodeId ?? '',
    layout: props.modelValue.layout ?? {},
    nodes,
    edges,
  };
};

// ── Schedule debounced sync back to parent ───────────────────────────────
const scheduleSync = () => {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    if (!lfRef || syncing) return;
    const data = lfRef.getGraphData();
    emit('update:modelValue', fromLFData(data));
  }, 200);
};

// ── Render graph from current modelValue ─────────────────────────────────
const renderGraph = () => {
  if (!lfRef) return;
  syncing = true;
  lfRef.render(toLFData(props.modelValue));
  syncing = false;
};

// ── Public: add a new node to the canvas ─────────────────────────────────
const addNode = (type: ProjectWorkflowNodeType, position?: { x: number; y: number }) => {
  if (!lfRef) return;
  const lfType = TO_LF[type] || 'wf-task';
  const defaultData: Record<string, any> = {
    [ProjectWorkflowNodeType.TASK_GROUP]: {
      name: '工作流节点',
      description: '',
      continueOnError: false,
      scripts: [],
    },
    [ProjectWorkflowNodeType.CONDITION]: { name: '条件判断', mode: 'result', expression: '' },
    [ProjectWorkflowNodeType.START]: { name: '开始' },
    [ProjectWorkflowNodeType.END]: { name: '结束' },
  };
  const center = getCenter();
  const offset = props.modelValue.nodes.length * 20;
  const node = createWorkflowNode(type, defaultData[type] || { name: type });
  lfRef.addNode({
    id: node.id,
    type: lfType,
    x: position?.x ?? center.x + offset,
    y: position?.y ?? center.y + offset,
    text: buildNodeText(node),
    properties: { nodeType: type, nodeData: node.data },
  });
};

// ── Public: start DnD from palette ──────────────────────────────────────
const startDrag = (type: ProjectWorkflowNodeType) => {
  if (!lfRef) return;
  const lfType = TO_LF[type] || 'wf-task';
  const names: Partial<Record<ProjectWorkflowNodeType, string>> = {
    [ProjectWorkflowNodeType.TASK_GROUP]: '工作流节点',
    [ProjectWorkflowNodeType.CONDITION]: '条件判断',
    [ProjectWorkflowNodeType.START]: '开始',
    [ProjectWorkflowNodeType.END]: '结束',
  };
  const defaultData: Record<string, any> = {
    [ProjectWorkflowNodeType.TASK_GROUP]: {
      name: '工作流节点',
      description: '',
      continueOnError: false,
      scripts: [],
    },
    [ProjectWorkflowNodeType.CONDITION]: { name: '条件判断', mode: 'result', expression: '' },
    [ProjectWorkflowNodeType.START]: { name: '开始' },
    [ProjectWorkflowNodeType.END]: { name: '结束' },
  };
  lfRef.dnd.startDrag({
    type: lfType,
    text: names[type] || type,
    properties: { nodeType: type, nodeData: defaultData[type] },
  });
};

// ── Public: update a node's data (after drawer edits) ───────────────────
const updateNodeData = (nodeId: string, nodeData: any) => {
  if (!lfRef) return;
  const model = lfRef.getNodeModelById(nodeId);
  if (!model) return;
  const existingProps = model.getProperties() as any;
  model.setProperties({ ...existingProps, nodeData });
  // Update text label
  const node = props.modelValue.nodes.find(n => n.id === nodeId);
  if (node) {
    const updated = { ...node, data: nodeData };
    lfRef.updateText(nodeId, buildNodeText(updated as ProjectWorkflowNode));
  }
};

// ── Public: update an edge's branch key / label ──────────────────────────
const updateEdgeData = (edgeId: string, partial: Partial<ProjectWorkflowEdge>) => {
  if (!lfRef) return;
  const model = (lfRef as any).getEdgeModelById?.(edgeId);
  if (!model) return;
  const existingProps = model.getProperties() as any;
  model.setProperties({ ...existingProps, ...partial });
  if (partial.branchKey !== undefined) {
    lfRef.updateText(edgeId, BRANCH_LABELS[partial.branchKey] ?? '');
  }
};

// ── Public: delete selected element ─────────────────────────────────────
const removeSelected = () => {
  if (!lfRef) return;
  const selectedElements = lfRef.getSelectElements(true);
  selectedElements.nodes?.forEach((n: any) => lfRef!.deleteNode(n.id));
  selectedElements.edges?.forEach((e: any) => lfRef!.deleteEdge(e.id));
};

const fitView = () => lfRef?.fitView();
const undo = () => (lfRef as any)?.undo?.();
const redo = () => (lfRef as any)?.redo?.();
const getCenter = () => {
  if (!containerRef.value) return { x: 300, y: 250 };
  const transform = (lfRef as any)?.graphModel?.transformModel;
  const el = containerRef.value;
  const w = el.offsetWidth / 2;
  const h = el.offsetHeight / 2;
  if (transform) {
    return { x: (w - transform.TRANSLATE_X) / transform.SCALE_X, y: (h - transform.TRANSLATE_Y) / transform.SCALE_Y };
  }
  return { x: 300, y: 250 };
};

// ── 原生 DOM 事件处理（模块级，供 onMounted/onBeforeUnmount 共享）────────
let mouseDownX = 0;
let mouseDownY = 0;
let movedWhileDown = false;
const DRAG_THRESHOLD = 6;

const onContainerMouseDown = (e: MouseEvent) => {
  mouseDownX = e.clientX;
  mouseDownY = e.clientY;
  movedWhileDown = false;
};
const onContainerMouseMove = (e: MouseEvent) => {
  if (e.buttons !== 1) return;
  if (
    Math.abs(e.clientX - mouseDownX) > DRAG_THRESHOLD ||
    Math.abs(e.clientY - mouseDownY) > DRAG_THRESHOLD
  ) {
    movedWhileDown = true;
  }
};

// ── Init ─────────────────────────────────────────────────────────────────
onMounted(() => {
  if (!containerRef.value) return;

  const lf = new LogicFlow({
    container: containerRef.value,
    background: { color: '#f8fafc' },
    grid: { size: 10, visible: true, type: 'dot' as any },
    keyboard: { enabled: !props.readonly },
    edgeType: 'polyline',
    isSilentMode: props.readonly,
    stopZoomGraph: false,
    stopScrollGraph: false,
    multipleSelectKey: 'shift',
    adjustEdge: !props.readonly,
    adjustNodePosition: !props.readonly,
    allowResize: !props.readonly,
    nodeTextDraggable: false,
    edgeTextDraggable: false,
    nodeTextEdit: false,
    edgeTextEdit: false,
  } as any);

  // Register custom node types
  lf.register({ type: 'wf-start', view: WfStartNodeView, model: WfStartNodeModel });
  lf.register({ type: 'wf-end', view: WfEndNodeView, model: WfEndNodeModel });
  lf.register({ type: 'wf-task', view: WfTaskNodeView, model: WfTaskNodeModel });
  lf.register({ type: 'wf-condition', view: WfConditionNodeView, model: WfConditionNodeModel });

  lfRef = lf;
  renderGraph();

  // 绑定原生 DOM 事件，用于区分拖拽与单击
  containerRef.value.addEventListener('mousedown', onContainerMouseDown);
  containerRef.value.addEventListener('mousemove', onContainerMouseMove);

  // Events
  lf.on('node:click', ({ data }: any) => {
    if (movedWhileDown) return; // 本次按下期间有位移 → 是拖拽，非点击
    const node = props.modelValue.nodes.find(n => n.id === data.id);
    if (node) emit('select-node', node);
  });

  // 连线不弹抽屉，点击连线仅高亮，不触发编辑

  lf.on('blank:click', () => emit('deselect'));

  const onChange = () => {
    if (!syncing) scheduleSync();
  };
  lf.on('history:change', onChange);
  lf.on('node:add', onChange);
  lf.on('node:delete', onChange);
  lf.on('node:dragend', onChange);
  lf.on('edge:add', onChange);
  lf.on('edge:delete', onChange);
  lf.on('edge:update', onChange);
});

// ── 计算工作流的"签名"用于精确对比 ─────────────────────────────────────────
const workflowSignature = (w: ProjectWorkflowDefinition): string => {
  const nodeIds = w.nodes.map(n => n.id).sort().join(',');
  const edgeIds = w.edges.map(e => `${e.source}->${e.target}`).sort().join(',');
  return `${nodeIds}|${edgeIds}`;
};

// Watch for external modelValue changes (e.g., first load from API)
watch(
  () => props.modelValue,
  (newVal) => {
    if (!lfRef || syncing) return;
    const current = fromLFData(lfRef.getGraphData());
    const curSig = workflowSignature(current);
    const newSig = workflowSignature(newVal);
    console.log('[WorkflowCanvas] watch 触发, 当前签名:', curSig, '新签名:', newSig, '需要重渲染:', curSig !== newSig);
    // 比较节点 ID 集合，避免只比较数量遗漏节点内容变化（如重新加载时 ID 不同）
    if (curSig !== newSig) {
      renderGraph();
    }
  },
  { deep: false },
);

onBeforeUnmount(() => {
  if (syncTimer) clearTimeout(syncTimer);
  containerRef.value?.removeEventListener('mousedown', onContainerMouseDown);
  containerRef.value?.removeEventListener('mousemove', onContainerMouseMove);
  lfRef?.destroy?.();
  lfRef = null;
});

// ── Public: 直接读取画布当前状态（保存时使用，绕过 debounce）────────────
const getWorkflowData = (): ProjectWorkflowDefinition | null => {
  if (!lfRef) {
    console.warn('[WorkflowCanvas] getWorkflowData: lfRef 为 null，返回 null');
    return null;
  }
  const graphData = lfRef.getGraphData();
  console.log('[WorkflowCanvas] getWorkflowData 画布节点数:', graphData?.nodes?.length, '节点类型:', graphData?.nodes?.map((n: any) => n.type));
  return fromLFData(graphData);
};

// ── Expose ───────────────────────────────────────────────────────────────
defineExpose({ addNode, startDrag, fitView, removeSelected, updateNodeData, updateEdgeData, getWorkflowData });
</script>

<style scoped lang="scss">
.lf-canvas-outer {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 400px;
}

.lf-canvas-container {
  width: 100%;
  height: 100%;
}

.lf-toolbar {
  position: absolute;
  bottom: 14px;
  right: 14px;
  z-index: 10;

  .el-button-group .el-button {
    padding: 6px 8px;
  }
}
</style>
