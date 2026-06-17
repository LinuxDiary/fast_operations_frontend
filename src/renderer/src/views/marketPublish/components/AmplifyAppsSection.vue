<template>
  <div class="section-block">
    <div class="section-header">
      <span class="section-title">Amplify 应用</span>
      <div class="section-actions">
        <el-button size="small" :disabled="!appRows.length || isAllExpanded" @click="expandAllRows">
          展开全部
        </el-button>
        <el-button size="small" :disabled="!expandedRowKeys.length" @click="collapseAllRows">收起全部</el-button>
      </div>
    </div>

    <div class="amplify-toolbar">
      <AwsRegionTemplateSelector
        v-model:aws-account-id="awsAccountId"
        v-model:region="region"
        @change="emit('aws-region-change', $event)"
      />
      <div class="amplify-toolbar-actions">
        <el-button-group v-for="slot in appSlots" :key="slot.key">
          <el-button size="small" :disabled="isActionDisabled" @click="emit('open-picker', slot.key)">
            选择{{ slot.title }}
          </el-button>
          <el-button
            size="small"
            type="primary"
            :loading="slot.creating"
            :disabled="isActionDisabled || isAnyAppCreating"
            @click="emit('open-create', slot.key)"
          >
            新建{{ slot.title }}
          </el-button>
        </el-button-group>
      </div>
    </div>

    <div v-if="visibleOperations.length" class="operation-strip">
      <div
        v-for="slot in visibleOperations"
        :key="slot.key"
        class="slot-operation"
        :class="`is-${slot.operation.status}`"
      >
        <div class="slot-operation-head">
          <div class="slot-operation-title-row">
            <span class="slot-operation-title">{{ slot.title }} · {{ slot.operation.title }}</span>
            <el-tag size="small" :type="slotOperationTagType(slot.operation.status)">
              {{ slotOperationTagText(slot.operation.status) }}
            </el-tag>
          </div>
          <span class="slot-operation-stage">{{ slot.operation.stage }}</span>
        </div>
        <el-progress
          :percentage="slot.operation.progress"
          :status="slotOperationProgressStatus(slot.operation.status)"
          :stroke-width="6"
        />
        <div class="slot-operation-detail">{{ slot.operation.detail }}</div>
        <div
          v-if="slot.operation.messages.length > 1"
          class="slot-operation-events"
          :class="{ 'is-expanded': isOperationLogExpanded(slot.key) }"
        >
          <div class="slot-operation-events-head">
            <span>运行日志（{{ slot.operation.messages.length }}）</span>
            <el-button size="small" type="primary" link @click="toggleOperationLog(slot.key)">
              {{ isOperationLogExpanded(slot.key) ? '收起' : '展开' }}
            </el-button>
          </div>
          <div class="slot-operation-events-list">
            <span v-for="(message, index) in displayedOperationMessages(slot)" :key="`${slot.key}-${index}-${message}`">
              {{ message }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <el-table
      ref="appTableRef"
      :data="appRows"
      class="amplify-app-table"
      stripe
      row-key="rowKey"
      empty-text="暂无应用，请从上方选择或新建"
      @expand-change="handleExpandChange"
    >
      <el-table-column type="expand" width="42">
        <template #default="{ row }">
          <div class="domains-expand" v-loading="Boolean(appDomainLoadingMap[row.rowKey])">
            <div class="domains-expand-head">
              <div>
                <span class="domains-expand-title">自定义域</span>
                <el-tag size="small" type="info">{{ domainList(row).length }}</el-tag>
              </div>
              <el-button
                size="small"
                :icon="Refresh"
                :loading="Boolean(appDomainLoadingMap[row.rowKey])"
                @click="emit('refresh-domains', row)"
              >
                刷新
              </el-button>
            </div>
            <div v-if="domainAccountGroups(row).length" class="cf-account-strip">
              <div v-for="group in domainAccountGroups(row)" :key="group.key" class="cf-account-line">
                <div class="cf-account-main">
                  <span class="cf-account-label">CF 账号</span>
                  <span class="cf-account-name">{{ group.name }}</span>
                  <span v-if="group.email" class="cf-account-email">({{ group.email }})</span>
                  <span class="cf-ns-label">NS</span>
                  <template v-if="group.nameServers.length">
                    <el-tag v-for="ns in group.nameServers" :key="ns" size="small" effect="plain">{{ ns }}</el-tag>
                  </template>
                  <span v-else class="text-muted">暂无 NS</span>
                </div>
                <div class="cf-account-actions">
                  <el-button
                    size="small"
                    link
                    type="primary"
                    :disabled="!group.nameServers.length"
                    @click="emit('copy-ns-list', group.nameServers)"
                  >
                    复制 NS
                  </el-button>
                  <el-button size="small" link type="primary" @click="emit('open-domain-detail', row)">详情</el-button>
                </div>
              </div>
            </div>
            <el-table v-if="domainList(row).length" :data="domainList(row)" size="small" border>
              <el-table-column prop="domainName" label="自定义域名" min-width="180" show-overflow-tooltip />
              <el-table-column label="根域名" min-width="160" show-overflow-tooltip>
                <template #default="{ row: domain }">
                  {{ rootDomainText(domain) }}
                </template>
              </el-table-column>
              <el-table-column label="Amplify 状态" width="140">
                <template #default="{ row: domain }">
                  <el-tag size="small" :type="domainStatusTagType(domain)">
                    {{ domain.domainStatus || domain.status || 'UNKNOWN' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="CF 状态" width="130">
                <template #default="{ row: domain }">
                  <el-tag size="small" :type="cloudflareStatusTagType(domain)">
                    {{ domain.cloudflareStatus || (domain.cloudflareZoneId ? 'active' : '未关联') }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="DNS 情况" width="130">
                <template #default="{ row: domain }">
                  <el-tag size="small" :type="dnsStatusTagType(domain)">
                    {{ dnsStatusText(domain) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="更新时间" width="170">
                <template #default="{ row: domain }">
                  {{ formatTime(domain.updateTime || domain.createTime) }}
                </template>
              </el-table-column>
            </el-table>
            <el-empty v-else description="暂无自定义域" :image-size="48" />
          </div>
        </template>
      </el-table-column>
      <el-table-column label="类型" width="100">
        <template #default="{ row }">
          <el-tag size="small" :type="row.slot === 'frontend_app' ? 'primary' : 'success'">{{ row.slotTitle }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="应用名称" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">
          {{ row.app.name || '—' }}
        </template>
      </el-table-column>
      <el-table-column label="App ID" min-width="140" show-overflow-tooltip>
        <template #default="{ row }">
          {{ row.app.appId || '—' }}
        </template>
      </el-table-column>
      <el-table-column label="默认域名" min-width="220" show-overflow-tooltip>
        <template #default="{ row }">
          {{ row.app.defaultDomain || '—' }}
        </template>
      </el-table-column>
      <el-table-column label="域名" width="130">
        <template #default="{ row }">
          <div class="domain-count-cell">
            <el-tag size="small" type="info">{{ domainList(row).length }}</el-tag>
            <el-button
              v-if="domainList(row).length"
              size="small"
              link
              type="primary"
              @click="emit('open-domain-detail', row)"
            >
              详情
            </el-button>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="Tag" min-width="180">
        <template #default="{ row }">
          <div v-if="appTagList(row.app).length" class="app-tags">
            <el-tag v-for="tag in appTagList(row.app)" :key="tag" size="small" type="info">{{ tag }}</el-tag>
          </div>
          <span v-else class="text-muted">—</span>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" width="170">
        <template #default="{ row }">
          {{ formatTime(row.app.updateTime || row.app.createTime) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="230" fixed="right">
        <template #default="{ row }">
          <div class="row-actions">
            <el-button size="small" link type="primary" @click="emit('open-update', row.slot, row.app)">更新</el-button>
            <el-button size="small" link type="primary" @click="emit('create-custom-domain', row.slot, row.app)">
              添加域名
            </el-button>
            <el-button size="small" link type="danger" @click="emit('clear-slot', row.slot, row.app)">删除</el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { TableInstance } from 'element-plus';
import { Refresh } from '@element-plus/icons-vue';
import type { AmplifyAppSnapshot, AmplifyCustomDomainSnapshot } from '@/types/market-publish';
import type { AppListRow, AppSlotKey, AppSlotView, SlotOperationStatus } from '../types';
import AwsRegionTemplateSelector from './AwsRegionTemplateSelector.vue';

const props = defineProps<{
  ctx: { aws_account_id: string; region: string };
  appSlots: AppSlotView[];
  appRows: AppListRow[];
  appDomainMap: Record<string, AmplifyCustomDomainSnapshot[]>;
  appDomainLoadingMap: Record<string, boolean>;
  getAppDomains: (row: AppListRow) => AmplifyCustomDomainSnapshot[];
  isAnyAppCreating: boolean;
}>();

const emit = defineEmits<{
  (event: 'aws-region-change', value: { awsAccountId: string; region: string }): void;
  (event: 'open-picker', slot: AppSlotKey): void;
  (event: 'open-create', slot: AppSlotKey): void;
  (event: 'open-update', slot: AppSlotKey, app: AmplifyAppSnapshot): void;
  (event: 'clear-slot', slot: AppSlotKey, app: AmplifyAppSnapshot): void;
  (event: 'create-custom-domain', slot: AppSlotKey, app: AmplifyAppSnapshot): void;
  (event: 'open-domain-detail', row: AppListRow): void;
  (event: 'copy-ns-list', nameServers: string[] | undefined): void;
  (event: 'app-row-expand', row: AppListRow, expanded: boolean): void;
  (event: 'refresh-domains', row: AppListRow): void;
}>();

const isActionDisabled = computed(() => !props.ctx.aws_account_id || !props.ctx.region);
const visibleOperations = computed(() => props.appSlots.filter(slot => slot.operation.visible));
const appTableRef = ref<TableInstance>();
const expandedRowKeys = ref<string[]>([]);
const expandedRowKeySet = computed(() => new Set(expandedRowKeys.value));
const isAllExpanded = computed(() => props.appRows.length > 0 && expandedRowKeys.value.length === props.appRows.length);
const awsAccountId = computed({
  get: () => props.ctx.aws_account_id,
  set: (value: string) => emit('aws-region-change', { awsAccountId: value, region: props.ctx.region }),
});
const region = computed({
  get: () => props.ctx.region,
  set: (value: string) => emit('aws-region-change', { awsAccountId: props.ctx.aws_account_id, region: value }),
});

const slotOperationTagType = (status: SlotOperationStatus): 'info' | 'primary' | 'success' | 'warning' | 'danger' => {
  if (status === 'running') return 'primary';
  if (status === 'success') return 'success';
  if (status === 'warning') return 'warning';
  if (status === 'error') return 'danger';
  return 'info';
};

const slotOperationTagText = (status: SlotOperationStatus) => {
  if (status === 'running') return '进行中';
  if (status === 'success') return '成功';
  if (status === 'warning') return '待确认';
  if (status === 'error') return '失败';
  return '待开始';
};

const slotOperationProgressStatus = (status: SlotOperationStatus): '' | 'success' | 'warning' | 'exception' => {
  if (status === 'success') return 'success';
  if (status === 'warning') return 'warning';
  if (status === 'error') return 'exception';
  return '';
};

const expandedOperationLogs = ref<Record<AppSlotKey, boolean>>({
  frontend_app: false,
  backend_app: false,
});

const isOperationLogExpanded = (slot: AppSlotKey) => expandedOperationLogs.value[slot];

const toggleOperationLog = (slot: AppSlotKey) => {
  expandedOperationLogs.value[slot] = !expandedOperationLogs.value[slot];
};

const displayedOperationMessages = (slot: AppSlotView) => {
  if (isOperationLogExpanded(slot.key)) return slot.operation.messages;
  return slot.operation.messages.slice(-3);
};

const handleExpandChange = (row: AppListRow, expandedRows: AppListRow[]) => {
  expandedRowKeys.value = expandedRows.map(item => item.rowKey);
  emit(
    'app-row-expand',
    row,
    expandedRows.some(item => item.rowKey === row.rowKey)
  );
};

const expandAllRows = async () => {
  const rows = props.appRows;
  if (!rows.length) return;
  await nextTick();
  rows.forEach(row => {
    appTableRef.value?.toggleRowExpansion(row, true);
  });
  expandedRowKeys.value = rows.map(row => row.rowKey);
};

const collapseAllRows = async () => {
  const expandedRows = props.appRows.filter(row => expandedRowKeySet.value.has(row.rowKey));
  if (!expandedRows.length) return;
  await nextTick();
  expandedRows.forEach(row => {
    appTableRef.value?.toggleRowExpansion(row, false);
  });
  expandedRowKeys.value = [];
};

watch(
  () => props.appRows.map(row => row.rowKey),
  rowKeys => {
    const rowKeySet = new Set(rowKeys);
    expandedRowKeys.value = expandedRowKeys.value.filter(rowKey => rowKeySet.has(rowKey));
  }
);

const domainList = (row: AppListRow) => props.getAppDomains(row);

type DomainAccountGroup = {
  key: string;
  name: string;
  email?: string;
  nameServers: string[];
  domains: AmplifyCustomDomainSnapshot[];
};

const domainAccountGroups = (row: AppListRow): DomainAccountGroup[] => {
  const map = new Map<string, DomainAccountGroup>();
  domainList(row).forEach(domain => {
    if (!domain.cloudflareAccountId && !domain.cloudflareAccountName && !domain.cloudflareZoneId) return;
    const key = String(
      domain.cloudflareAccountId || domain.cloudflareAccountName || domain.cloudflareZoneId || domain.domainName
    );
    const group = map.get(key) || {
      key,
      name:
        domain.cloudflareAccountName ||
        (domain.cloudflareAccountId ? `账号 ${domain.cloudflareAccountId}` : '未关联账号'),
      email: domain.cloudflareAccountEmail,
      nameServers: [],
      domains: [],
    };
    group.domains.push(domain);
    if (!group.email && domain.cloudflareAccountEmail) group.email = domain.cloudflareAccountEmail;
    (domain.cloudflareNameServers || []).forEach(ns => {
      if (ns && !group.nameServers.includes(ns)) group.nameServers.push(ns);
    });
    map.set(key, group);
  });
  return Array.from(map.values());
};

const appTagList = (app: AmplifyAppSnapshot) => {
  const tags = app.tags || {};
  return Object.entries(tags)
    .map(([key, value]) => (value ? `${key}:${value}` : key))
    .filter(Boolean);
};

const formatTime = (value?: number) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

const domainStatusTagType = (
  domain: AmplifyCustomDomainSnapshot
): 'info' | 'primary' | 'success' | 'warning' | 'danger' => {
  const status = String(domain.domainStatus || domain.status || '').toUpperCase();
  if (status.includes('AVAILABLE') || status.includes('VERIFIED')) return 'success';
  if (status.includes('PENDING') || status.includes('IN_PROGRESS')) return 'warning';
  if (status.includes('FAILED') || status.includes('ERROR')) return 'danger';
  return 'info';
};

const cloudflareStatusTagType = (domain: AmplifyCustomDomainSnapshot): 'info' | 'success' | 'warning' | 'danger' => {
  const status = String(domain.cloudflareStatus || '').toUpperCase();
  if (!domain.cloudflareZoneId) return 'info';
  if (status.includes('ACTIVE')) return 'success';
  if (status.includes('PENDING') || status.includes('MOVED')) return 'warning';
  if (status.includes('ERROR') || status.includes('FAILED')) return 'danger';
  return 'info';
};

const rootDomainText = (domain: AmplifyCustomDomainSnapshot) => domain.rootDomain || domain.domainName || '—';

const dnsStatusText = (domain: AmplifyCustomDomainSnapshot) => {
  if (!domain.cloudflareZoneId) return '未关联';
  const status = String(domain.domainStatus || domain.status || '').toUpperCase();
  if (status.includes('FAILED') || status.includes('ERROR')) return '异常';
  if (status.includes('PENDING') || status.includes('IN_PROGRESS')) return '待处理';
  return '正常';
};

const dnsStatusTagType = (domain: AmplifyCustomDomainSnapshot): 'info' | 'success' | 'warning' | 'danger' => {
  const text = dnsStatusText(domain);
  if (text === '正常') return 'success';
  if (text === '待处理') return 'warning';
  if (text === '异常') return 'danger';
  return 'info';
};
</script>

<style scoped lang="scss">
.section-block {
  margin-bottom: 8px;

  .section-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;

    .section-title {
      font-size: 16px;
      font-weight: 600;
    }

    .section-actions {
      margin-left: auto;
      display: flex;
      align-items: center;
      gap: 8px;
    }
  }
}

.amplify-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  padding: 10px 12px;
  background: #f8f9fa;
  border-radius: 6px;
}

.amplify-toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.operation-strip {
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}

.slot-operation {
  min-width: 0;
  max-width: 100%;
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  background: #fff;
  overflow: hidden;

  &.is-running {
    border-color: #a0cfff;
    background: #f5faff;
  }

  &.is-success {
    border-color: #b3e19d;
    background: #f6ffed;
  }

  &.is-warning {
    border-color: #f3d19e;
    background: #fff8ed;
  }

  &.is-error {
    border-color: #fab6b6;
    background: #fff5f5;
  }
}

.slot-operation-head {
  margin-bottom: 8px;
}

.slot-operation-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.slot-operation-title {
  min-width: 0;
  overflow: hidden;
  color: #303133;
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.slot-operation-stage,
.slot-operation-detail {
  min-width: 0;
  margin-top: 4px;
  color: #606266;
  font-size: 12px;
  line-height: 18px;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.slot-operation-events {
  max-width: 100%;
  margin-top: 8px;
  padding: 8px;
  border-radius: 6px;
  background: rgb(255 255 255 / 70%);
  overflow: hidden;

  &.is-expanded {
    max-height: 260px;
    overflow: auto;
  }
}

.slot-operation-events-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: #606266;
  font-size: 12px;
}

.slot-operation-events-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 6px;
  max-width: 100%;
  max-height: 90px;
  overflow: auto;
  color: #606266;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace;
  font-size: 12px;
  line-height: 18px;

  span {
    display: block;
    min-width: 0;
    max-width: 100%;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
}

.slot-operation-events.is-expanded .slot-operation-events-list {
  max-height: 220px;
}

.amplify-app-table {
  width: 100%;
}

.app-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.row-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.domain-count-cell {
  display: flex;
  align-items: center;
  gap: 6px;
}

.domains-expand {
  padding: 10px 12px 12px 42px;
  background: #fafafa;
}

.domains-expand-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.domains-expand-title {
  margin-right: 8px;
  color: #303133;
  font-size: 13px;
  font-weight: 600;
}

.cf-account-strip {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 10px;
}

.cf-account-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  background: #fff;
}

.cf-account-main {
  min-width: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.cf-account-label,
.cf-ns-label {
  color: #303133;
  font-size: 13px;
  font-weight: 600;
}

.cf-account-name {
  color: #303133;
}

.cf-account-email {
  color: #909399;
  font-size: 12px;
}

.cf-account-actions {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;
}

.text-muted {
  color: #c0c4cc;
}

@media (max-width: 980px) {
  .amplify-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .amplify-toolbar-actions,
  .operation-strip {
    grid-template-columns: 1fr;
    justify-content: flex-start;
  }
}
</style>
