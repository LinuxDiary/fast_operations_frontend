<template>
  <el-card class="wrap" shadow="never">
    <template #header>
      <div class="header">
        <div class="title">Pods</div>
        <div class="meta">共 {{ pods.length }} 个</div>
      </div>
    </template>

    <el-skeleton :loading="loading" animated>
      <template #template>
        <el-skeleton :rows="8" animated />
      </template>
      <template #default>
        <el-table :data="pods" size="small" border style="width: 100%" :max-height="520">
      <el-table-column label="名称" min-width="220">
        <template #default="{ row }">
          <div class="name-cell">
            <el-tooltip :content="row?.metadata?.name || '-'" placement="top" :disabled="!row?.metadata?.name">
              <div class="name ellipsis">{{ row?.metadata?.name || '-' }}</div>
            </el-tooltip>
            <div class="sub">{{ row?.metadata?.namespace || '-' }}</div>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="状态" width="120">
        <template #default="{ row }">
          <el-tag size="small" :type="podPhaseTagType(row?.status?.phase)">{{ row?.status?.phase || 'Unknown' }}</el-tag>
        </template>
      </el-table-column>

      <el-table-column label="Ready" width="110">
        <template #default="{ row }">
          <span>{{ podReadyText(row) }}</span>
        </template>
      </el-table-column>

      <el-table-column label="重启" width="80">
        <template #default="{ row }">
          <el-tag size="small" :type="podRestartCount(row) > 0 ? 'warning' : 'info'">{{ podRestartCount(row) }}</el-tag>
        </template>
      </el-table-column>

      <el-table-column label="节点" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">
          <span>{{ row?.spec?.nodeName || '-' }}</span>
        </template>
      </el-table-column>

      <el-table-column label="IP" width="140">
        <template #default="{ row }">
          <span>{{ row?.status?.podIP || '-' }}</span>
        </template>
      </el-table-column>

      <el-table-column label="创建时长" width="110">
        <template #default="{ row }">
          <span>{{ ageText(row?.metadata?.creationTimestamp) }}</span>
        </template>
      </el-table-column>

      <el-table-column label="操作" width="110" fixed="right">
        <template #default="{ row }">
          <!-- <el-button size="small" @click="$emit('openRaw', 'Pod', row)">原始</el-button> -->
          <el-button size="small" type="primary" @click="$emit('shell', row)">shell</el-button>
        </template>
      </el-table-column>
        </el-table>
      </template>
    </el-skeleton>
  </el-card>
</template>

<script setup lang="ts">
defineProps<{ pods: any[]; loading?: boolean }>();

defineEmits<{
  openRaw: [kind: string, obj: any];
  shell: [pod: any];
}>();

const podPhaseTagType = (phase: string): 'success' | 'warning' | 'danger' | 'info' => {
  if (phase === 'Running') return 'success';
  if (phase === 'Pending') return 'warning';
  if (phase === 'Failed') return 'danger';
  return 'info';
};

const podRestartCount = (pod: any): number => {
  const cs = Array.isArray(pod?.status?.containerStatuses) ? pod.status.containerStatuses : [];
  return cs.reduce((sum: number, c: any) => sum + (Number(c?.restartCount) || 0), 0);
};

const podReadyText = (pod: any): string => {
  const cs = Array.isArray(pod?.status?.containerStatuses) ? pod.status.containerStatuses : [];
  if (!cs.length) return '-';
  const ready = cs.filter((c: any) => c?.ready === true).length;
  return `${ready}/${cs.length}`;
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
.wrap {
  border-radius: 10px;
}

.header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.title {
  font-weight: 700;
  color: #303133;
}

.meta {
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

