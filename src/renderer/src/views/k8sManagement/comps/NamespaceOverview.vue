<template>
  <div class="overview">
    <div class="overview-header">
      <div class="title-row">
        <div class="title">概览</div>
        <el-tooltip :content="health.detail" placement="top" :disabled="!health.detail">
          <el-tag size="small" :type="health.tagType">{{ health.text }}</el-tag>
        </el-tooltip>
      </div>
      <el-button size="small" :loading="loadingOverview" @click="$emit('refreshOverview')">刷新概览</el-button>
    </div>

    <el-skeleton :loading="loadingOverview" animated>
      <template #template>
        <div class="cards">
          <el-card class="card" shadow="never"><el-skeleton :rows="4" animated /></el-card>
          <el-card class="card" shadow="never"><el-skeleton :rows="4" animated /></el-card>
          <el-card class="card" shadow="never"><el-skeleton :rows="4" animated /></el-card>
        </div>
      </template>
      <template #default>
        <div class="cards">
          <el-card class="card" shadow="never">
            <div class="card-title">Deployment</div>
            <div class="card-main">
              <div class="num">{{ stats.deployments.count }}</div>
              <div class="desc">个</div>
            </div>
            <div class="kv">
              <div class="kv-row"><span class="k">Planned</span><span class="v">{{ stats.deployments.planned }}</span></div>
              <div class="kv-row"><span class="k">Ready</span><span class="v">{{ stats.deployments.ready }}</span></div>
              <div class="kv-row"><span class="k">Available</span><span class="v">{{ stats.deployments.available }}</span></div>
            </div>
          </el-card>

          <el-card class="card" shadow="never">
            <div class="card-title">Pod</div>
            <div class="card-main">
              <div class="num">{{ stats.pods.count }}</div>
              <div class="desc">个</div>
            </div>
            <div class="tags">
              <el-tag v-for="(v, k) in stats.pods.byPhase" :key="k" size="small" :type="podPhaseTagType(k)">
                {{ k }}: {{ v }}
              </el-tag>
            </div>
          </el-card>

          <el-card class="card" shadow="never">
            <div class="card-title">Service</div>
            <div class="card-main">
              <div class="num">{{ stats.services.count }}</div>
              <div class="desc">个</div>
            </div>
            <div class="hint">（按当前命名空间筛选）</div>
          </el-card>
        </div>
      </template>
    </el-skeleton>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  loadingOverview: boolean;
  health: { ok: boolean; tagType: 'success' | 'danger'; text: string; detail: string };
  stats: {
    deployments: { count: number; planned: number; ready: number; available: number };
    pods: { count: number; byPhase: Record<string, number> };
    services: { count: number };
  };
}>();

defineEmits<{
  refreshOverview: [];
}>();

const podPhaseTagType = (phase: string): 'success' | 'warning' | 'danger' | 'info' => {
  if (phase === 'Running') return 'success';
  if (phase === 'Pending') return 'warning';
  if (phase === 'Failed') return 'danger';
  return 'info';
};
</script>

<style scoped>
.overview {
  display: grid;
  gap: 10px;
}

.overview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.title {
  font-weight: 700;
  color: #303133;
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
}

.card {
  border-radius: 10px;
}

.card-title {
  font-weight: 700;
  color: #303133;
  margin-bottom: 6px;
}

.card-main {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-bottom: 10px;
}

.num {
  font-size: 28px;
  font-weight: 800;
  color: #03bf8a;
}

.desc {
  font-size: 12px;
  color: #909399;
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
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.hint {
  font-size: 12px;
  color: #909399;
}
</style>
