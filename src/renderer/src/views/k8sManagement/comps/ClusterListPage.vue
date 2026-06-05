<template>
  <div class="page">
    <div class="page-header">
      <div class="left">
        <div class="title">集群</div>
        <div class="sub">选择一个集群进入详情（kuboard 风格浏览）</div>
      </div>
      <div class="right">
        <el-button :loading="loading" @click="$emit('refresh')">刷新</el-button>
        <el-button type="primary" plain @click="$emit('import')">导入集群</el-button>
        <el-button type="primary" @click="$emit('create')">创建集群</el-button>
      </div>
    </div>

    <el-skeleton :loading="loading" animated>
      <template #template>
        <div class="grid">
          <el-card v-for="i in 6" :key="i" class="card" shadow="never">
            <el-skeleton :rows="6" animated />
          </el-card>
        </div>
      </template>
      <template #default>
        <el-empty v-if="clusters.length === 0" description="暂无集群" :image-size="100" />

        <div v-else class="grid">
          <el-card v-for="c in clusters" :key="c.cluster_id" class="card" shadow="hover" @click="$emit('open', c)">
            <template #header>
              <div class="card-head">
                <div class="name" :title="c.cluster_name">{{ c.cluster_name }}</div>
                <div class="actions">

                  <el-button size="small" type="danger" @click.stop="$emit('delete', c)">删除</el-button>
                  <el-button size="small" type="success" @click.stop="$emit('addNodes', c)">添加节点</el-button>
                  <el-button size="small" type="primary" @click.stop="$emit('open', c)">详情</el-button>
                </div>
              </div>
            </template>

            <div class="meta-tags">
              <el-tag size="small" type="info">ID: {{ shortId(c.cluster_id) }}</el-tag>
              <el-tag v-if="c.cluster_version" size="small" type="success">v{{ c.cluster_version }}</el-tag>
              <el-tag v-if="c.network_plugin" size="small" type="info">{{ c.network_plugin }}</el-tag>
            </div>

            <div class="kv">
              <div class="kv-row"><span class="k">Pod CIDR</span><span class="v">{{ c.pod_cidr || '-' }}</span></div>
              <div class="kv-row"><span class="k">Service CIDR</span><span class="v">{{ c.service_cidr || '-' }}</span></div>
              <div class="kv-row"><span class="k">节点</span><span class="v">{{ nodeSummary(c) }}</span></div>
            </div>

            <div class="node-status">
              <el-tag v-for="t in nodeStatusTags(c)" :key="t.label" size="small" :type="t.type">
                {{ t.label }}
              </el-tag>
            </div>
          </el-card>
        </div>
      </template>
    </el-skeleton>
  </div>
</template>

<script setup lang="ts">
import type { ClusterInfo } from '../composables/useK8sClusterList';

defineProps<{
  loading: boolean;
  clusters: ClusterInfo[];
}>();

defineEmits<{
  refresh: [];
  create: [];
  import: [];
  open: [cluster: ClusterInfo];
  delete: [cluster: ClusterInfo];
  shell: [cluster: ClusterInfo];
  addNodes: [cluster: ClusterInfo];
}>();

const shortId = (id: string) => (id ? `${id.slice(0, 8)}…${id.slice(-6)}` : '-');

const nodeSummary = (c: ClusterInfo) => {
  const nodes = c.nodes || [];
  const total = nodes.length;
  const master = nodes.filter(n => String(n.node_role || '').toLowerCase().includes('master')).length;
  const worker = nodes.filter(n => String(n.node_role || '').toLowerCase().includes('worker')).length;
  return `${total}（master ${master} / worker ${worker}）`;
};

const nodeStatusTags = (c: ClusterInfo) => {
  const nodes = c.nodes || [];
  const map = new Map<string, number>();
  nodes.forEach(n => {
    const s = String(n.status || 'unknown');
    map.set(s, (map.get(s) || 0) + 1);
  });
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([status, count]) => ({
      label: `${status}: ${count}`,
      type: status === 'running' ? ('success' as const) : status === 'initializing' ? ('warning' as const) : ('info' as const),
    }));
};
</script>

<style scoped>
.page {
  display: flex;
  gap: 12px;
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.title {
  font-size: 18px;
  font-weight: 800;
  color: #303133;
}

.sub {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.right {
  display: flex;
  gap: 10px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: 12px;
}

.card {
  border-radius: 10px;
  cursor: pointer;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.name {
  font-weight: 800;
  color: #303133;
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.meta-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

.kv {
  display: grid;
  gap: 6px;
  margin-bottom: 10px;
}

.kv-row {
  display: grid;
  grid-template-columns: 90px 1fr;
  gap: 8px;
  font-size: 12px;
}

.kv-row .k {
  color: #909399;
}
.kv-row .v {
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.node-status {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
</style>

