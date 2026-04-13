<template>
  <el-card class="toolbar-card" shadow="never">
    <template #header>
      <div class="toolbar-header">
        <div class="title">K8s 管理</div>
        <div class="meta">基于 K8sApiServer 原始数据展示</div>
      </div>
    </template>

    <div class="toolbar">
      <el-select
        v-model="clusterId"
        filterable
        :clearable="!clusters || clusters.length === 0"
        placeholder="选择集群"
        style="width: 280px"
        @change="emitRemember"
      >
        <template v-if="clusters && clusters.length">
          <el-option v-for="c in clusters" :key="c.cluster_id" :label="c.cluster_name" :value="c.cluster_id" />
        </template>
        <template v-else>
          <el-option v-for="id in recentClusterIds" :key="id" :label="id" :value="id" />
        </template>
      </el-select>

      <el-radio-group v-model="activeTab" size="small" class="tab-group" @change="handleTabChange">
        <el-radio-button label="nodes">节点</el-radio-button>
        <el-radio-button label="namespaces">命名空间</el-radio-button>
        <el-radio-button label="yaml-editor">YAML 编辑器</el-radio-button>
        <!-- <el-radio-button label="pvs">PV</el-radio-button> -->
        <el-radio-button label="hosts">云主机列表</el-radio-button>
      </el-radio-group>

      <template v-if="activeTab !== 'yaml-editor'">
        <el-input v-model="keyword" clearable placeholder="搜索 name / namespace / node" style="width: 260px" />
        <el-button type="primary" :loading="loading" @click="$emit('refreshCurrent')">刷新</el-button>
        <el-button :loading="loadingAll" @click="$emit('refreshAll')">刷新全部</el-button>
        <el-button type="primary" @click="$emit('addNodes', clusters?.[0])">添加节点</el-button>
        <el-switch v-model="autoRefresh" inline-prompt active-text="自动刷新" inactive-text="手动" />
        <el-select v-model="autoRefreshIntervalMs" style="width: 120px" :disabled="!autoRefresh">
          <el-option label="30s" :value="30_000" />
          <el-option label="1m" :value="60_000" />
          <el-option label="5m" :value="300_000" />
        </el-select>
        <div class="last-updated">上次更新：{{ lastUpdatedText }}</div>
      </template>
    </div>
  </el-card>
</template>

<script setup lang="ts">
import type { ResourceTab } from '../composables/useK8sExplorer';

const clusterId = defineModel<string>('clusterId', { required: true });
const activeTab = defineModel<ResourceTab>('activeTab', { required: true });
const keyword = defineModel<string>('keyword', { required: true });
const autoRefresh = defineModel<boolean>('autoRefresh', { required: true });
const autoRefreshIntervalMs = defineModel<number>('autoRefreshIntervalMs', { required: true });

type ClusterOption = { cluster_id: string; cluster_name: string };

const props = defineProps<{
  recentClusterIds: string[];
  clusters?: ClusterOption[];
  loading: boolean;
  loadingAll: boolean;
  lastUpdatedText: string;
}>();

const emit = defineEmits<{
  refreshCurrent: [];
  refreshAll: [];
  rememberClusterId: [val: unknown];
  addNodes: [cluster: ClusterOption | undefined];
}>();

const emitRemember = (val: unknown) => {
  emit('rememberClusterId', val);
  emit('refreshCurrent');
};

// YAML 编辑器标签不需要触发集群刷新
const handleTabChange = (val: string) => {
  if (val !== 'yaml-editor') {
    emit('refreshCurrent');
  }
};
</script>

<style scoped>
.toolbar-card {
  border-radius: 10px;
}

.toolbar-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}
.toolbar-header .title {
  font-weight: 700;
  color: #303133;
}
.toolbar-header .meta {
  font-size: 12px;
  color: #909399;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.tab-group {
  flex: 1;
  min-width: 340px;
}
.last-updated {
  font-size: 12px;
  color: #909399;
  margin-left: auto;
}
</style>
