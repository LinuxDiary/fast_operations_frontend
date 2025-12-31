<template>
  <div class="grid">
    <el-card v-for="pv in items" :key="pv?.metadata?.uid || pv?.metadata?.name" class="item-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <div class="card-title">
            <span class="name">{{ pv?.metadata?.name || '-' }}</span>
            <el-tag size="small" type="info">{{ pv?.status?.phase || '-' }}</el-tag>
          </div>
          <div class="card-actions">
            <el-button size="small" @click="$emit('openRaw', 'PersistentVolume', pv)">原始数据</el-button>
          </div>
        </div>
      </template>

      <div class="kv">
        <div class="kv-row"><span class="k">Capacity</span><span class="v">{{ pv?.spec?.capacity?.storage || '-' }}</span></div>
        <div class="kv-row"><span class="k">Reclaim</span><span class="v">{{ pv?.spec?.persistentVolumeReclaimPolicy || '-' }}</span></div>
        <div class="kv-row"><span class="k">Class</span><span class="v">{{ pv?.spec?.storageClassName || '-' }}</span></div>
        <div class="kv-row">
          <span class="k">Claim</span>
          <span class="v">{{ pv?.spec?.claimRef ? `${pv.spec.claimRef.namespace}/${pv.spec.claimRef.name}` : '-' }}</span>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
defineProps<{ items: any[] }>();

defineEmits<{
  openRaw: [kind: string, obj: any];
}>();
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
</style>
