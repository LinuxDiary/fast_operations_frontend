<template>
  <div class="workflow-canvas">
    <div ref="containerRef" class="workflow-canvas__inner"></div>
  </div>
</template>

<script setup lang="ts">
import { Graph, Shape } from '@antv/x6';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  ProjectWorkflowBranchKey,
  ProjectWorkflowNodeType,
  createWorkflowEdge,
  createWorkflowNode,
  getWorkflowNodeTitle,
  type ProjectWorkflowDefinition,
  type ProjectWorkflowEdge,
  type ProjectWorkflowNode,
  type WorkflowRuntimeSnapshot,
} from '@/types/project-workflow';

type SelectionPayload =
  | { type: 'node'; id: string }
  | { type: 'edge'; id: string }
  | { type: null; id: '' };

const props = withDefaults(
  defineProps<{
    modelValue: ProjectWorkflowDefinition;
    readonly?: boolean;
    selectedId?: string;
    runtime?: WorkflowRuntimeSnapshot | null;
  }>(),
  {
    readonly: false,
    selectedId: '',
    runtime: null,
  },
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: ProjectWorkflowDefinition): void;
  (e: 'select', value: SelectionPayload): void;
}>();

const containerRef = ref<HTMLDivElement | null>(null);
let graph: Graph | null = null;
let syncing = false;

const runtimeStepMap = computed(() => {
  const map = new Map<string, WorkflowRuntimeSnapshot['steps'][number]>();
  (props.runtime?.steps || []).forEach(step => {
    map.set(step.nodeId, step);
  });
  return map;
});

const getNodePorts = (type: ProjectWorkflowNodeType) => {
  if (type === ProjectWorkflowNodeType.START) {
    return [{ id: 'out', group: 'right' }];
  }
  if (type === ProjectWorkflowNodeType.END) {
    return [{ id: 'in', group: 'left' }];
  }
  return [
    { id: 'in', group: 'left' },
    { id: 'out', group: 'right' },
    { id: 'top', group: 'top' },
    { id: 'bottom', group: 'bottom' },
  ];
};

const getNodeStyle = (node: ProjectWorkflowNode) => {
  const runtime = runtimeStepMap.value.get(node.id);
  const status = runtime?.status || '';
  if (status === 'running') {
    return { stroke: '#409eff', fill: '#ecf5ff' };
  }
  if (status === 'success') {
    return { stroke: '#67c23a', fill: '#f0f9eb' };
  }
  if (status === 'failed') {
    return { stroke: '#f56c6c', fill: '#fef0f0' };
  }
  if (status === 'skipped' || status === 'cancelled') {
    return { stroke: '#909399', fill: '#f4f4f5' };
  }
  if (node.type === ProjectWorkflowNodeType.CONDITION) {
    return { stroke: '#e6a23c', fill: '#fdf6ec' };
  }
  return { stroke: '#5f95ff', fill: '#eff4ff' };
};

const toGraphNode = (node: ProjectWorkflowNode) => {
  const style = getNodeStyle(node);
  const runtime = runtimeStepMap.value.get(node.id);
  const labelSuffix = runtime?.progress ? `\n${runtime.progress}%` : '';
  const label = `${getWorkflowNodeTitle(node)}${labelSuffix}`;
  const common = {
    id: node.id,
    x: node.position.x,
    y: node.position.y,
    label,
    data: node.data,
    ports: {
      groups: {
        top: { position: 'top', attrs: { circle: { r: 4, magnet: !props.readonly, stroke: '#5f95ff', strokeWidth: 1, fill: '#fff' } } },
        right: { position: 'right', attrs: { circle: { r: 4, magnet: !props.readonly, stroke: '#5f95ff', strokeWidth: 1, fill: '#fff' } } },
        bottom: { position: 'bottom', attrs: { circle: { r: 4, magnet: !props.readonly, stroke: '#5f95ff', strokeWidth: 1, fill: '#fff' } } },
        left: { position: 'left', attrs: { circle: { r: 4, magnet: !props.readonly, stroke: '#5f95ff', strokeWidth: 1, fill: '#fff' } } },
      },
      items: getNodePorts(node.type),
    },
    attrs: {
      body: {
        stroke: style.stroke,
        fill: style.fill,
        strokeWidth: props.selectedId === node.id ? 2 : 1,
        rx: 10,
        ry: 10,
      },
      label: {
        fontSize: 13,
        fill: '#303133',
        whiteSpace: 'pre-line',
      },
    },
  };

  if (node.type === ProjectWorkflowNodeType.START || node.type === ProjectWorkflowNodeType.END) {
    return {
      ...common,
      shape: 'ellipse',
      width: 96,
      height: 48,
    };
  }

  if (node.type === ProjectWorkflowNodeType.CONDITION) {
    return {
      ...common,
      shape: 'polygon',
      width: 120,
      height: 70,
      attrs: {
        ...common.attrs,
        body: {
          ...common.attrs.body,
          refPoints: '0,10 10,0 20,10 10,20',
        },
      },
    };
  }

  return {
    ...common,
    shape: 'rect',
    width: 180,
    height: 84,
  };
};

const toGraphEdge = (edge: ProjectWorkflowEdge) => {
  const isActive = props.runtime?.steps.some(step => step.branchKey && step.branchKey === edge.branchKey) ?? false;
  return {
    id: edge.id,
    shape: 'edge',
    source: edge.source,
    target: edge.target,
    labels: edge.label
      ? [
          {
            attrs: {
              label: {
                text: edge.label,
                fill: '#606266',
                fontSize: 12,
              },
            },
          },
        ]
      : [],
    attrs: {
      line: {
        stroke: isActive ? '#67c23a' : '#c0c4cc',
        strokeWidth: props.selectedId === edge.id ? 2 : 1,
        targetMarker: {
          name: 'block',
          width: 10,
          height: 6,
        },
      },
    },
  };
};

const syncWorkflowFromGraph = () => {
  if (!graph || syncing || props.readonly) return;
  const nodeCells = graph.getNodes();
  const edgeCells = graph.getEdges();
  const nextValue: ProjectWorkflowDefinition = {
    ...props.modelValue,
    nodes: nodeCells.map(cell => {
      const original = props.modelValue.nodes.find(node => node.id === cell.id);
      return {
        id: cell.id,
        type: (original?.type || ProjectWorkflowNodeType.TASK_GROUP) as ProjectWorkflowNodeType,
        position: cell.position(),
        data: (cell.getData() || original?.data || {}) as any,
      } as ProjectWorkflowNode;
    }),
    edges: edgeCells.map(cell => {
      const original = props.modelValue.edges.find(edge => edge.id === cell.id);
      const labels = cell.getLabels();
      const source = cell.getSourceCellId() || '';
      const target = cell.getTargetCellId() || '';
      return {
        id: cell.id,
        source,
        target,
        branchKey: (original?.branchKey || ProjectWorkflowBranchKey.DEFAULT) as any,
        label: original?.label || (labels?.[0]?.attrs?.label?.text as string) || '',
        priority: original?.priority || 0,
        conditionExpr: original?.conditionExpr || '',
      };
    }),
  };
  emit('update:modelValue', nextValue);
};

const renderGraph = () => {
  if (!graph) return;
  syncing = true;
  graph.clearCells();
  graph.fromJSON({
    nodes: props.modelValue.nodes.map(toGraphNode),
    edges: props.modelValue.edges.map(toGraphEdge),
  });
  if (props.selectedId) {
    const cell = graph.getCellById(props.selectedId);
    if (cell) {
      graph.select(cell);
    }
  }
  syncing = false;
};

const initGraph = () => {
  if (!containerRef.value) return;
  graph = new Graph({
    container: containerRef.value,
    grid: {
      size: 10,
      visible: true,
    },
    panning: true,
    mousewheel: {
      enabled: true,
      modifiers: ['ctrl', 'meta'],
    },
    selecting: {
      enabled: true,
      multiple: false,
      rubberband: false,
      showNodeSelectionBox: true,
    },
    interacting: {
      nodeMovable: !props.readonly,
      edgeMovable: !props.readonly,
      vertexMovable: !props.readonly,
      arrowheadMovable: !props.readonly,
    },
    connecting: {
      allowBlank: false,
      allowLoop: false,
      allowNode: false,
      snap: true,
      createEdge() {
        return new Shape.Edge({
          ...toGraphEdge(createWorkflowEdge('', '')),
        });
      },
      validateConnection({ sourceCell, targetCell }) {
        return Boolean(sourceCell && targetCell && sourceCell.id !== targetCell.id);
      },
    },
  } as any);

  graph.on('node:moved', syncWorkflowFromGraph);
  graph.on('edge:connected', ({ edge }) => {
    if (!edge.getSourceCellId() || !edge.getTargetCellId()) return;
    syncWorkflowFromGraph();
  });
  graph.on('cell:removed', syncWorkflowFromGraph);
  graph.on('selection:changed', ({ selected }) => {
    const cell = selected?.[0];
    if (!cell) {
      emit('select', { type: null, id: '' });
      return;
    }
    if (cell.isNode()) {
      emit('select', { type: 'node', id: cell.id });
      return;
    }
    emit('select', { type: 'edge', id: cell.id });
  });

  renderGraph();
  nextTick(() => {
    graph?.centerContent();
  });
};

const addNode = (type: ProjectWorkflowNodeType) => {
  const node = createWorkflowNode(type, 180 + props.modelValue.nodes.length * 40, 140 + props.modelValue.nodes.length * 20);
  emit('update:modelValue', {
    ...props.modelValue,
    nodes: [...props.modelValue.nodes, node],
  });
  nextTick(renderGraph);
};

const removeSelected = () => {
  if (!graph || props.readonly) return;
  const selected = graph.getSelectedCells();
  if (selected.length === 0) return;
  const ids = new Set(selected.map(cell => cell.id));
  emit('update:modelValue', {
    ...props.modelValue,
    nodes: props.modelValue.nodes.filter(node => !ids.has(node.id)),
    edges: props.modelValue.edges.filter(edge => !ids.has(edge.id) && !ids.has(edge.source) && !ids.has(edge.target)),
  });
  emit('select', { type: null, id: '' });
  nextTick(renderGraph);
};

const fitView = () => graph?.zoomToFit({ padding: 24, maxScale: 1 });
const centerContent = () => graph?.centerContent();

defineExpose({
  addNode,
  removeSelected,
  fitView,
  centerContent,
});

onMounted(initGraph);

watch(
  () => [props.modelValue, props.runtime, props.selectedId],
  () => {
    renderGraph();
  },
  { deep: true },
);

onBeforeUnmount(() => {
  graph?.dispose();
  graph = null;
});
</script>

<style scoped lang="scss">
.workflow-canvas {
  width: 100%;
  height: 100%;
  min-height: 520px;
  background: #fafafa;
  border: 1px solid #ebeef5;
  border-radius: 12px;
  overflow: hidden;
}

.workflow-canvas__inner {
  width: 100%;
  height: 100%;
  min-height: 520px;
}
</style>
