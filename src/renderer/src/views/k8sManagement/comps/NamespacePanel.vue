<template>
  <div class="ns-layout">
    <el-card class="ns-sidebar" shadow="never">
      <div class="ns-sidebar-header">
        <div class="ns-sidebar-title">命名空间</div>
        <el-button size="small" :loading="loadingNamespaces" @click="$emit('refreshNamespaces')">刷新</el-button>
      </div>
      <el-input v-model="namespaceKeyword" clearable placeholder="搜索命名空间" />

      <el-scrollbar class="ns-scroll">
        <div class="ns-list">
          <div
            class="ns-item"
            :class="{ active: selectedNamespace === ALL_NAMESPACE }"
            @click="$emit('selectNamespace', ALL_NAMESPACE)"
          >
            <div class="ns-item-name">全部命名空间</div>
            <el-tag size="small" type="info">{{ allNamespaceCount }}</el-tag>
          </div>

          <div
            v-for="ns in filteredNamespaces"
            :key="ns?.metadata?.uid || ns?.metadata?.name"
            class="ns-item"
            :class="{ active: selectedNamespace === String(ns?.metadata?.name || '') }"
            @click="$emit('selectNamespace', String(ns?.metadata?.name || ''))"
          >
            <div class="ns-item-name">{{ ns?.metadata?.name || '-' }}</div>
            <div class="ns-item-right">
              <el-tag size="small" type="info">{{ namespaceCountMap[String(ns?.metadata?.name || '')] || 0 }}</el-tag>
              <el-button link type="primary" @click.stop="$emit('openRaw', 'Namespace', ns)">原始</el-button>
            </div>
          </div>
        </div>
      </el-scrollbar>
    </el-card>

    <div class="ns-main">
      <el-card class="ns-main-toolbar" shadow="never">
        <div class="ns-main-top">
          <div class="ns-selected">
            当前：<el-tag size="small" type="success">{{ selectedNamespaceLabel }}</el-tag>
          </div>
          <el-radio-group v-model="nsTab" size="small" @change="handleTabChange">
            <el-radio-button label="overview">概览</el-radio-button>
            <el-radio-button label="workloads">工作负载</el-radio-button>
            <el-radio-button label="deployments">部署</el-radio-button>
            <el-radio-button label="pods">Pod</el-radio-button>
            <el-radio-button label="services">服务</el-radio-button>
            <el-radio-button label="ingresses">Ingress</el-radio-button>
            <el-radio-button label="configmaps">ConfigMap</el-radio-button>
            <el-radio-button label="secrets">Secret</el-radio-button>
            <el-radio-button label="pvcs">PVC</el-radio-button>
          </el-radio-group>
        </div>
      </el-card>

      <NamespaceOverview
        v-if="nsTab === 'overview'"
        :loading-overview="loadingOverview"
        :health="overviewHealth"
        :stats="overviewStats"
        @refresh-overview="$emit('refreshOverview')"
      />

      <WorkloadsPanel
        v-else-if="nsTab === 'workloads'"
        :loading-workloads="loadingWorkloads"
        :deployment-action-loading-key="deploymentActionLoadingKey"
        :deployments="deploymentsInSelectedNamespace"
        :pods="podsInSelectedNamespace"
        :overview-stats="overviewStats"
        @refresh-workloads="$emit('refreshWorkloads')"
        @open-raw="$emit('openRaw', $event[0], $event[1])"
        @scale-deployment="$emit('scaleDeployment', $event)"
        @restart-deployment="$emit('restartDeployment', $event)"
      />

      <!-- Pods：无论是否“全部命名空间”，都使用同一套表格展示 -->
      <PodsTable
        v-else-if="nsTab === 'pods'"
        :pods="items"
        :loading="loadingWorkloads"
        @open-raw="$emit('openRaw', $event[0], $event[1])"
        @shell="$emit('shell', $event)"
      />

      <!-- 全部命名空间：按 namespace 分组 -->
      <div v-else-if="selectedNamespace === ALL_NAMESPACE" class="ns-groups">
        <el-empty v-if="groupedByNamespace.length === 0" description="暂无数据" :image-size="80" />
        <el-collapse v-model="openedNamespaces">
          <el-collapse-item v-for="g in groupedByNamespace" :key="g.namespace" :name="g.namespace">
            <template #title>
              <div class="ns-group-title">
                <span class="ns-name">{{ g.namespace }}</span>
                <el-tag size="small" type="info">{{ g.items.length }} 条</el-tag>
              </div>
            </template>

            <div class="grid">
              <NamespaceResourceCard
                v-for="item in g.items"
                :key="item?.metadata?.uid || item?.metadata?.name"
                :ns-tab="nsTab as Exclude<NsResourceTab, 'overview' | 'workloads'>"
                :item="item"
                :deployment-action-loading-key="deploymentActionLoadingKey"
                show-namespace-tag
                @open-raw="$emit('openRaw', $event[0], $event[1])"
                @scale-deployment="$emit('scaleDeployment', $event)"
                @restart-deployment="$emit('restartDeployment', $event)"
              />
            </div>
          </el-collapse-item>
        </el-collapse>
      </div>

      <div v-else class="grid">
        <el-empty v-if="items.length === 0" description="暂无数据" :image-size="80" />
        <NamespaceResourceCard
          v-for="item in items"
          :key="item?.metadata?.uid || item?.metadata?.name"
          :ns-tab="nsTab as Exclude<NsResourceTab, 'overview' | 'workloads' | 'pods'>"
          :item="item"
          :deployment-action-loading-key="deploymentActionLoadingKey"
          @open-raw="$emit('openRaw', $event[0], $event[1])"
          @scale-deployment="$emit('scaleDeployment', $event)"
          @restart-deployment="$emit('restartDeployment', $event)"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { NsResourceTab } from '../composables/useK8sExplorer';
import { ALL_NAMESPACE } from '../composables/useK8sExplorer';
import NamespaceResourceCard from './NamespaceResourceCard.vue';
import NamespaceOverview from './NamespaceOverview.vue';
import PodsTable from './PodsTable.vue';
import WorkloadsPanel from './WorkloadsPanel.vue';

const nsTab = defineModel<NsResourceTab>('nsTab', { required: true });
const namespaceKeyword = defineModel<string>('namespaceKeyword', { required: true });
const openedNamespaces = defineModel<string[]>('openedNamespaces', { required: true });

defineProps<{
  loadingNamespaces: boolean;
  loadingOverview: boolean;
  loadingWorkloads: boolean;
  deploymentActionLoadingKey?: string;
  selectedNamespace: string;
  selectedNamespaceLabel: string;
  allNamespaceCount: number;
  filteredNamespaces: any[];
  namespaceCountMap: Record<string, number>;
  groupedByNamespace: Array<{ namespace: string; items: any[] }>;
  items: any[];
  overviewHealth: { ok: boolean; tagType: 'success' | 'danger'; text: string; detail: string };
  overviewStats: {
    deployments: { count: number; planned: number; ready: number; available: number };
    pods: { count: number; byPhase: Record<string, number> };
    services: { count: number };
  };
  deploymentsInSelectedNamespace: any[];
  podsInSelectedNamespace: any[];
}>();

const emit = defineEmits<{
  refreshNamespaces: [];
  refreshCurrent: [];
  refreshOverview: [];
  refreshWorkloads: [];
  selectNamespace: [ns: string];
  openRaw: [kind: string, obj: any];
  shell: [pod: any];
  scaleDeployment: [deployment: any];
  restartDeployment: [deployment: any];
}>();

const handleTabChange = () => {
  // 统一交由上层：overview -> refreshOverview，其他 -> refreshCurrent
  if (nsTab.value === 'overview') emit('refreshOverview');
  else if (nsTab.value === 'workloads') emit('refreshWorkloads');
  else emit('refreshCurrent');
};
</script>

<style scoped>
.ns-layout {
  display: grid;
  grid-template-columns: 290px 1fr;
  gap: 12px;
}

.ns-sidebar {
  border-radius: 10px;
  overflow: hidden;
}

.ns-sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.ns-sidebar-title {
  font-weight: 700;
  color: #303133;
}

.ns-scroll {
  margin-top: 10px;
  max-height: 520px;
}

.ns-list {
  display: grid;
  gap: 6px;
}

.ns-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  cursor: pointer;
  background: #fff;
}

.ns-item.active {
  border-color: #03bf8a;
  box-shadow: 0 2px 10px rgba(3, 191, 138, 0.12);
}

.ns-item-name {
  font-weight: 600;
  color: #303133;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  width: 135px;
}
.ns-item-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ns-main {
  min-width: 0;
}

.ns-main-toolbar {
  border-radius: 10px;
  margin-bottom: 12px;
}

.ns-main-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.ns-selected {
  font-size: 12px;
  color: #606266;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 12px;
}

.ns-group-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ns-group-title .ns-name {
  font-weight: 700;
  color: #303133;
}
</style>
