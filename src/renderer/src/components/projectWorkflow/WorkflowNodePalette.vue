<template>
  <div class="node-palette">
    <div class="palette-title">节点类型</div>
    <div
      v-for="item in nodeTypes"
      :key="item.type"
      class="palette-item"
      :class="`palette-item--${item.colorClass}`"
      @mousedown.stop="handleDragStart(item.type)"
      @click.stop="$emit('add-node', item.type)"
    >
      <div class="palette-item__icon">{{ item.icon }}</div>
      <div class="palette-item__meta">
        <div class="palette-item__name">{{ item.name }}</div>
        <div class="palette-item__desc">{{ item.desc }}</div>
      </div>
    </div>
    <div class="palette-hint">拖拽或点击添加</div>
  </div>
</template>

<script setup lang="ts">
import { ProjectWorkflowNodeType } from '@/types/project-workflow';

const emit = defineEmits<{
  (e: 'add-node', type: ProjectWorkflowNodeType): void;
  (e: 'drag-start', type: ProjectWorkflowNodeType): void;
}>();

const nodeTypes = [
  {
    type: ProjectWorkflowNodeType.START,
    icon: '▶',
    name: '开始',
    desc: '工作流入口',
    colorClass: 'start',
  },
  {
    type: ProjectWorkflowNodeType.TASK_GROUP,
    icon: '⚙',
    name: '任务节点',
    desc: '执行脚本任务',
    colorClass: 'task',
  },
  {
    type: ProjectWorkflowNodeType.CONDITION,
    icon: '◆',
    name: '条件节点',
    desc: '条件分支判断',
    colorClass: 'condition',
  },
  {
    type: ProjectWorkflowNodeType.END,
    icon: '■',
    name: '结束',
    desc: '工作流出口',
    colorClass: 'end',
  },
];

const handleDragStart = (type: ProjectWorkflowNodeType) => {
  emit('drag-start', type);
};
</script>

<style scoped lang="scss">
.node-palette {
  width: 130px;
  min-width: 130px;
  height: 100%;
  background: #fff;
  border-right: 1px solid #e8edf3;
  padding: 12px 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
}

.palette-title {
  font-size: 11px;
  font-weight: 600;
  color: #909399;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 4px;
  padding: 0 4px;
}

.palette-hint {
  font-size: 10px;
  color: #c0c4cc;
  text-align: center;
  margin-top: auto;
  padding-top: 8px;
}

.palette-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border-radius: 8px;
  border: 1.5px solid transparent;
  cursor: grab;
  user-select: none;
  transition: all 0.15s ease;

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 3px 8px rgba(0, 0, 0, 0.1);
  }

  &:active {
    cursor: grabbing;
    transform: translateY(0);
  }
}

.palette-item__icon {
  font-size: 16px;
  line-height: 1;
  flex-shrink: 0;
}

.palette-item__meta {
  min-width: 0;
}

.palette-item__name {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
}

.palette-item__desc {
  font-size: 10px;
  color: #909399;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

// Color variants
.palette-item--start {
  background: #f0fdf4;
  border-color: #86efac;
  .palette-item__icon { color: #16a34a; }
  .palette-item__name { color: #15803d; }
}

.palette-item--task {
  background: #eff6ff;
  border-color: #93c5fd;
  .palette-item__icon { color: #2563eb; }
  .palette-item__name { color: #1d4ed8; }
}

.palette-item--condition {
  background: #fffbeb;
  border-color: #fcd34d;
  .palette-item__icon { color: #d97706; }
  .palette-item__name { color: #b45309; }
}

.palette-item--end {
  background: #f9fafb;
  border-color: #d1d5db;
  .palette-item__icon { color: #6b7280; }
  .palette-item__name { color: #374151; }
}
</style>
