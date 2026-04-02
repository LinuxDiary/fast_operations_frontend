<script setup lang="ts">
import { computed } from 'vue';
import type { ParsedDoc } from '../YamlEditorPanel.vue';

interface KindMeta {
  icon: string;
  group: string;
  color: string;
}

// 每种 kind 的显示配置
const KIND_META: Record<string, KindMeta> = {
  Namespace:               { icon: 'NS', group: 'Cluster',   color: '#56d4dd' },
  ResourceQuota:           { icon: 'RQ', group: 'Cluster',   color: '#e3b341' },
  LimitRange:              { icon: 'LR', group: 'Cluster',   color: '#e3b341' },
  ServiceAccount:          { icon: 'SA', group: 'RBAC',      color: '#8b95a8' },
  Role:                    { icon: 'Ro', group: 'RBAC',      color: '#8b95a8' },
  ClusterRole:             { icon: 'CR', group: 'RBAC',      color: '#8b95a8' },
  RoleBinding:             { icon: 'RB', group: 'RBAC',      color: '#8b95a8' },
  ClusterRoleBinding:      { icon: 'CB', group: 'RBAC',      color: '#8b95a8' },
  ConfigMap:               { icon: 'CM', group: 'Config',    color: '#e3b341' },
  Secret:                  { icon: 'Se', group: 'Config',    color: '#f85149' },
  Deployment:              { icon: 'D',  group: 'Workloads', color: '#3fb950' },
  StatefulSet:             { icon: 'SS', group: 'Workloads', color: '#bc8cff' },
  DaemonSet:               { icon: 'DS', group: 'Workloads', color: '#3fb950' },
  CronJob:                 { icon: 'CJ', group: 'Workloads', color: '#3fb950' },
  Job:                     { icon: 'Jb', group: 'Workloads', color: '#3fb950' },
  Service:                 { icon: 'Sv', group: 'Network',   color: '#58a6ff' },
  Ingress:                 { icon: 'Ig', group: 'Network',   color: '#56d4dd' },
  NetworkPolicy:           { icon: 'NP', group: 'Network',   color: '#e3b341' },
  HorizontalPodAutoscaler: { icon: 'HP', group: 'Scaling',   color: '#3fb950' },
  PodDisruptionBudget:     { icon: 'PD', group: 'Scaling',   color: '#bc8cff' },
  PersistentVolume:        { icon: 'PV', group: 'Storage',   color: '#58a6ff' },
  PersistentVolumeClaim:   { icon: 'PC', group: 'Storage',   color: '#58a6ff' },
  StorageClass:            { icon: 'SC', group: 'Storage',   color: '#58a6ff' },
};

const GROUP_ORDER = ['Cluster', 'Config', 'Workloads', 'Network', 'Scaling', 'Storage', 'RBAC', 'Other'];

interface GroupItem {
  doc: ParsedDoc;
  idx: number;
  meta: KindMeta;
}

const props = defineProps<{
  docs: ParsedDoc[];
  activeIdx: number;
}>();

const emit = defineEmits<{
  select: [idx: number];
}>();

// 按分组归类文档
const groups = computed(() => {
  const map: Record<string, GroupItem[]> = {};
  props.docs.forEach((doc, idx) => {
    const meta = KIND_META[doc.parsed.kind] ?? { icon: '?', group: 'Other', color: '#8b95a8' };
    const g = meta.group;
    if (!map[g]) map[g] = [];
    map[g].push({ doc, idx, meta });
  });

  return GROUP_ORDER.filter(g => map[g]).map(g => ({
    name: g,
    items: map[g],
  }));
});
</script>

<template>
  <div class="navigator">
    <div class="nav-head">
      Cluster Resources
      <span class="count">{{ docs.length }}</span>
    </div>

    <div v-if="docs.length === 0" class="nav-empty">
      <el-empty description="请加载 YAML 文件" :image-size="60" />
    </div>

    <div v-else class="nav-body">
      <el-collapse class="group-collapse" :model-value="groups.map(g => g.name)">
        <el-collapse-item v-for="group in groups" :key="group.name" :name="group.name">
          <template #title>
            <span class="group-title">{{ group.name }}</span>
            <span class="group-count">{{ group.items.length }}</span>
          </template>
          <div
            v-for="item in group.items"
            :key="item.idx"
            class="nav-item"
            :class="{ active: item.idx === activeIdx }"
            @click="emit('select', item.idx)"
          >
            <span class="item-icon" :style="{ background: item.meta.color + '22', color: item.meta.color }">
              {{ item.meta.icon }}
            </span>
            <span class="item-name">{{ item.doc.parsed.metadata?.name || '(unnamed)' }}</span>
            <span class="item-kind">{{ item.doc.parsed.kind }}</span>
          </div>
        </el-collapse-item>
      </el-collapse>
    </div>
  </div>
</template>

<style scoped>
.navigator {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #11151c;
  color: #e2e8f0;
}

.nav-head {
  padding: 10px 12px;
  font-size: 12px;
  font-weight: 600;
  color: #8b95a8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-bottom: 1px solid #2a3040;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.count {
  background: #232b3a;
  padding: 1px 7px;
  border-radius: 10px;
  font-size: 11px;
  color: #5c6578;
  font-weight: 400;
}

.nav-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-body {
  flex: 1;
  overflow-y: auto;
  padding: 4px 0;
}

/* 覆盖 el-collapse 样式以适配暗色主题 */
.group-collapse {
  border: none;
  background: transparent;
}

:deep(.el-collapse-item__header) {
  background: transparent;
  border: none;
  padding: 5px 12px;
  font-size: 11px;
  font-weight: 600;
  color: #5c6578;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  height: 28px;
  display: flex;
  align-items: center;
  gap: 6px;
}

:deep(.el-collapse-item__header:hover) {
  color: #8b95a8;
}

:deep(.el-collapse-item__arrow) {
  color: #5c6578;
  font-size: 10px;
}

:deep(.el-collapse-item__content) {
  padding: 0;
  background: transparent;
}

:deep(.el-collapse-item__wrap) {
  border: none;
  background: transparent;
}

:deep(.el-collapse-item) {
  border-bottom: none;
}

.group-title {
  flex: 1;
}

.group-count {
  color: #5c6578;
  font-weight: 400;
}

.nav-item {
  padding: 4px 12px 4px 24px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  border-left: 2px solid transparent;
  transition: background 0.1s;
}

.nav-item:hover {
  background: #1c2333;
}

.nav-item.active {
  background: #232b3a;
  border-left-color: #58a6ff;
}

.item-icon {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 9px;
  font-weight: 700;
  flex-shrink: 0;
}

.item-name {
  font-size: 12px;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #e2e8f0;
}

.item-kind {
  font-size: 10px;
  color: #5c6578;
  flex-shrink: 0;
}
</style>
