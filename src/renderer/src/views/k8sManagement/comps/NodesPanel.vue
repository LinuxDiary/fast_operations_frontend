<template>
  <div class="grid">
    <el-card v-for="n in items" :key="n?.metadata?.uid || n?.metadata?.name" class="item-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <div class="card-title">
            <span class="name">{{ n?.metadata?.name || '-' }}</span>
            <el-tag size="small" :type="nodeReadyTagType(n)">{{ nodeReadyText(n) }}</el-tag>
          </div>
          <div class="card-actions">
            <el-button size="small" type="danger" @click="$emit('delete', n)" v-if="nodeReadyText(n) === 'Ready'">删除</el-button>
            <!-- <el-button size="small" @click="$emit('openRaw', 'Node', n)">原始数据</el-button> -->
          </div>
        </div>
      </template>

      <div class="kv">
        <div class="kv-row"><span class="k">InternalIP</span><span class="v">{{ nodeInternalIP(n) }}</span></div>
        <div class="kv-row"><span class="k">Kubelet</span><span class="v">{{ n?.status?.nodeInfo?.kubeletVersion || '-' }}</span></div>
        <div class="kv-row"><span class="k">OS</span><span class="v">{{ n?.status?.nodeInfo?.osImage || '-' }}</span></div>
        <div class="kv-row"><span class="k">CPU</span><span class="v">{{ n?.status?.capacity?.cpu || '-' }}</span></div>
        <div class="kv-row"><span class="k">Memory</span><span class="v">{{ n?.status?.capacity?.memory || '-' }}</span></div>
      </div>

      <div class="tags">
        <el-tag v-for="r in nodeRoles(n)" :key="r" size="small" type="info">{{ r }}</el-tag>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
defineProps<{ items: any[] }>();

defineEmits<{
  openRaw: [kind: string, obj: any];  
  delete: [node: any];
}>();

const nodeInternalIP = (n: any): string => {
  const addrs = Array.isArray(n?.status?.addresses) ? n.status.addresses : [];
  return addrs.find((a: any) => a?.type === 'InternalIP')?.address || '-';
};

const nodeReadyText = (n: any): string => {
  const conds = Array.isArray(n?.status?.conditions) ? n.status.conditions : [];
  const ready = conds.find((c: any) => c?.type === 'Ready')?.status;
  return ready === 'True' ? 'Ready' : 'NotReady';
};

const nodeReadyTagType = (n: any): 'success' | 'danger' => (nodeReadyText(n) === 'Ready' ? 'success' : 'danger');

const nodeRoles = (n: any): string[] => {
  const labels = n?.metadata?.labels || {};
  if (!labels || typeof labels !== 'object') return [];
  return Object.keys(labels)
    .filter(k => k.startsWith('node-role.kubernetes.io/'))
    .map(k => k.replace('node-role.kubernetes.io/', '') || 'role');
};
</script>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 12px;
}

.item-card {
  border-radius: 10px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.card-title .name {
  font-weight: 700;
  color: #303133;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.kv {
  display: grid;
  gap: 6px;
}
.kv-row {
  display: grid;
  grid-template-columns: 90px 1fr;
  gap: 10px;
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

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}
</style>
