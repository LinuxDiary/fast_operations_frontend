<template>
  <div class="workloads">
    <el-card class="head" shadow="never">
      <div class="head-row">
        <div class="title">工作负载</div>
        <el-button size="small" :loading="loadingWorkloads" @click="$emit('refreshWorkloads')">刷新工作负载</el-button>
      </div>
      <div class="summary">
        <el-tag size="small" type="info">Deployments: {{ overviewStats.deployments.count }}</el-tag>
        <el-tag size="small" type="info">Pods: {{ overviewStats.pods.count }}</el-tag>
        <el-tag size="small" type="info">Services: {{ overviewStats.services.count }}</el-tag>
      </div>
    </el-card>

    <el-card class="table" shadow="never">
      <template #header>
        <div class="table-header">
          <div class="t">Deployments</div>
          <div class="m">共 {{ deployments.length }} 个</div>
        </div>
      </template>

      <el-skeleton :loading="loadingWorkloads" animated>
        <template #template>
          <el-skeleton :rows="6" animated />
        </template>
        <template #default>
          <el-table :data="deployments" size="small" border style="width: 100%" :max-height="420">
        <el-table-column label="名称" min-width="240">
          <template #default="{ row }">
            <div class="name-cell">
              <el-tooltip :content="row?.metadata?.name || '-'" placement="top" :disabled="!row?.metadata?.name">
                <div class="name ellipsis">{{ row?.metadata?.name || '-' }}</div>
              </el-tooltip>
              <div class="sub">{{ row?.metadata?.namespace || '-' }}</div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="Replicas" width="120">
          <template #default="{ row }">
            <span>{{ row?.spec?.replicas ?? 0 }} / {{ row?.status?.readyReplicas ?? 0 }}</span>
          </template>
        </el-table-column>

        <el-table-column label="Available" width="110">
          <template #default="{ row }">
            <span>{{ row?.status?.availableReplicas ?? 0 }}</span>
          </template>
        </el-table-column>

        <el-table-column label="Updated" width="110">
          <template #default="{ row }">
            <span>{{ row?.status?.updatedReplicas ?? 0 }}</span>
          </template>
        </el-table-column>

        <el-table-column label="创建时长" width="110">
          <template #default="{ row }">
            <span>{{ ageText(row?.metadata?.creationTimestamp) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="230" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link :loading="deploymentActionLoadingKey === deploymentKey(row, 'scale')" @click="$emit('scaleDeployment', row)">伸缩</el-button>
            <el-button size="small" type="warning" link :loading="deploymentActionLoadingKey === deploymentKey(row, 'restart')" @click="$emit('restartDeployment', row)">重启</el-button>
            <el-button size="small" @click="$emit('openRaw', 'Deployment', row)">原始</el-button>
          </template>
        </el-table-column>
          </el-table>
        </template>
      </el-skeleton>
    </el-card>

    <PodsTable :pods="pods" :loading="loadingWorkloads" @open-raw="$emit('openRaw', $event[0], $event[1])" @shell="$emit('shell', $event)" />
  </div>
</template>

<script setup lang="ts">
import PodsTable from './PodsTable.vue';

defineProps<{
  loadingWorkloads: boolean;
  deploymentActionLoadingKey?: string;
  deployments: any[];
  pods: any[];
  overviewStats: {
    deployments: { count: number; planned: number; ready: number; available: number };
    pods: { count: number; byPhase: Record<string, number> };
    services: { count: number };
  };
}>();

defineEmits<{
  refreshWorkloads: [];
  openRaw: [kind: string, obj: any];
  shell: [pod: any];
  scaleDeployment: [deployment: any];
  restartDeployment: [deployment: any];
}>();

const deploymentKey = (row: any, action: 'scale' | 'restart') => {
  const namespace = String(row?.metadata?.namespace || '');
  const name = String(row?.metadata?.name || '');
  return `${action}:${namespace}:${name}`;
};

const ageText = (ts?: string): string => {
  if (!ts) return '-';
  const t = new Date(ts).getTime();
  if (!Number.isFinite(t)) return '-';
  const diff = Math.max(0, Date.now() - t);
  const sec = Math.floor(diff / 1000);
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d${h}h`;
  if (h > 0) return `${h}h${m}m`;
  return `${m}m`;
};
</script>

<style scoped>
.workloads {
  display: grid;
  gap: 12px;
}

.head {
  border-radius: 10px;
}

.head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.title {
  font-weight: 700;
  color: #303133;
}

.summary {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.table {
  border-radius: 10px;
}

.table-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.table-header .t {
  font-weight: 700;
  color: #303133;
}

.table-header .m {
  font-size: 12px;
  color: #909399;
}

.name-cell {
  display: grid;
}

.name {
  font-weight: 600;
  color: #303133;
}

.ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 520px;
}

.sub {
  font-size: 12px;
  color: #909399;
}
</style>
