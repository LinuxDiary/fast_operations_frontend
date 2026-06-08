<template>
  <el-card class="item-card" shadow="hover">
    <template #header>
      <div class="card-header">
        <div class="card-title">
          <span class="name">{{ item?.metadata?.name || '-' }}</span>
          <el-tag v-if="showNamespaceTag" size="small" type="info">{{ item?.metadata?.namespace }}</el-tag>

          <template v-if="nsTab === 'pods'">
            <el-tag size="small" type="info">{{ item?.status?.phase || '-' }}</el-tag>
          </template>
          <template v-else-if="nsTab === 'services'">
            <el-tag size="small" type="info">{{ item?.spec?.type || '-' }}</el-tag>
          </template>
          <template v-else-if="nsTab === 'deployments'">
            <el-tag size="small" type="info">{{ (item?.spec?.replicas ?? 0) }} / {{ item?.status?.readyReplicas ?? 0 }}</el-tag>
          </template>
        </div>
        <div class="card-actions">
          <template v-if="nsTab === 'deployments'">
            <el-button size="small" type="primary" link :loading="deploymentActionLoadingKey === deploymentKey('scale')" @click="$emit('scaleDeployment', item)">伸缩</el-button>
            <el-button size="small" type="warning" link :loading="deploymentActionLoadingKey === deploymentKey('restart')" @click="$emit('restartDeployment', item)">重启</el-button>
          </template>
          <el-button size="small" @click="$emit('openRaw', kindLabelNs(nsTab), item)">原始数据</el-button>
        </div>
      </div>
    </template>

    <template v-if="nsTab === 'services'">
      <div class="tags">
        <el-tag
          v-for="p in (item?.spec?.ports || [])"
          :key="`${p?.name || ''}_${p?.port || ''}_${p?.protocol || ''}`"
          size="small"
          type="success"
        >
          {{ p?.name ? `${p.name}:` : '' }}{{ p?.port }}/{{ p?.protocol || 'TCP' }}
          <template v-if="p?.nodePort"> → {{ p.nodePort }}</template>
        </el-tag>
      </div>
      <div class="kv">
        <div class="kv-row"><span class="k">ClusterIP</span><span class="v">{{ item?.spec?.clusterIP || '-' }}</span></div>
        <div class="kv-row"><span class="k">Selector</span><span class="v">{{ selectorText(item?.spec?.selector) }}</span></div>
      </div>
    </template>

    <template v-else-if="nsTab === 'pods'">
      <div class="kv">
        <div class="kv-row"><span class="k">Node</span><span class="v">{{ item?.spec?.nodeName || '-' }}</span></div>
        <div class="kv-row"><span class="k">Restarts</span><span class="v">{{ podRestartCount(item) }}</span></div>
        <div class="kv-row"><span class="k">IP</span><span class="v">{{ item?.status?.podIP || '-' }}</span></div>
      </div>
    </template>

    <template v-else-if="nsTab === 'deployments'">
      <div class="kv">
        <div class="kv-row"><span class="k">Planned</span><span class="v">{{ item?.spec?.replicas ?? 0 }}</span></div>
        <div class="kv-row"><span class="k">Available</span><span class="v">{{ item?.status?.availableReplicas ?? 0 }}</span></div>
        <div class="kv-row"><span class="k">Updated</span><span class="v">{{ item?.status?.updatedReplicas ?? 0 }}</span></div>
      </div>
    </template>

    <template v-else-if="nsTab === 'ingresses'">
      <div class="tags">
        <el-tag v-for="h in ingressHosts(item)" :key="h" size="small" type="info">{{ h }}</el-tag>
      </div>
    </template>

    <template v-else-if="nsTab === 'configmaps' || nsTab === 'secrets'">
      <div class="kv">
        <div class="kv-row"><span class="k">Keys</span><span class="v">{{ dataKeysCount(item) }}</span></div>
        <div class="kv-row"><span class="k">Type</span><span class="v">{{ item?.type || '-' }}</span></div>
      </div>
    </template>

    <template v-else-if="nsTab === 'pvcs'">
      <div class="kv">
        <div class="kv-row"><span class="k">Status</span><span class="v">{{ item?.status?.phase || '-' }}</span></div>
        <div class="kv-row"><span class="k">Storage</span><span class="v">{{ item?.spec?.resources?.requests?.storage || '-' }}</span></div>
        <div class="kv-row"><span class="k">Volume</span><span class="v">{{ item?.spec?.volumeName || '-' }}</span></div>
      </div>
    </template>
  </el-card>
</template>

<script setup lang="ts">
import type { NsResourceTab } from '../composables/useK8sExplorer';

type NsCardTab = Exclude<NsResourceTab, 'overview' | 'workloads'>;

const props = defineProps<{
  nsTab: NsCardTab;
  item: any;
  showNamespaceTag?: boolean;
  deploymentActionLoadingKey?: string;
}>();

defineEmits<{
  openRaw: [kind: string, obj: any];
  scaleDeployment: [deployment: any];
  restartDeployment: [deployment: any];
}>();

const deploymentKey = (action: 'scale' | 'restart') => {
  const namespace = String(props.item?.metadata?.namespace || '');
  const name = String(props.item?.metadata?.name || '');
  return `${action}:${namespace}:${name}`;
};

const kindLabelNs = (tab: NsCardTab): string => {
  const map: Record<NsCardTab, string> = {
    services: 'Service',
    deployments: 'Deployment',
    pods: 'Pod',
    ingresses: 'Ingress',
    configmaps: 'ConfigMap',
    secrets: 'Secret',
    pvcs: 'PersistentVolumeClaim',
  };
  return map[tab];
};

const selectorText = (selector: any): string => {
  if (!selector || typeof selector !== 'object') return '-';
  const entries = Object.entries(selector as Record<string, any>);
  if (!entries.length) return '-';
  return entries.map(([k, v]) => `${k}=${v}`).join(', ');
};

const podRestartCount = (pod: any): number => {
  const cs = Array.isArray(pod?.status?.containerStatuses) ? pod.status.containerStatuses : [];
  return cs.reduce((sum: number, c: any) => sum + (Number(c?.restartCount) || 0), 0);
};

const ingressHosts = (ing: any): string[] => {
  const rules = Array.isArray(ing?.spec?.rules) ? ing.spec.rules : [];
  return rules.map((r: any) => String(r?.host || '')).filter(Boolean);
};

const dataKeysCount = (item: any): number => {
  const data = item?.data;
  if (!data || typeof data !== 'object') return 0;
  return Object.keys(data).length;
};
</script>

<style scoped>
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

.card-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: flex-end;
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
