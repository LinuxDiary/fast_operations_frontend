<template>
  <div class="section-block">
    <div class="section-header">
      <span class="section-title">Amplify 应用</span>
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
            <el-table v-if="domainList(row).length" :data="domainList(row)" size="small" border>
              <el-table-column prop="domainName" label="域名" min-width="180" show-overflow-tooltip />
              <el-table-column label="状态" width="150">
                <template #default="{ row: domain }">
                  <el-tag size="small" :type="domainStatusTagType(domain)">
                    {{ domain.domainStatus || domain.status || 'UNKNOWN' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="子域" min-width="180" show-overflow-tooltip>
                <template #default="{ row: domain }">
                  {{ subDomainText(domain) }}
                </template>
              </el-table-column>
              <el-table-column label="验证记录" min-width="260" show-overflow-tooltip>
                <template #default="{ row: domain }">
                  {{ verificationText(domain) }}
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
import { computed, ref } from 'vue';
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
  isAnyAppCreating: boolean;
}>();

const emit = defineEmits<{
  (event: 'aws-region-change', value: { awsAccountId: string; region: string }): void;
  (event: 'open-picker', slot: AppSlotKey): void;
  (event: 'open-create', slot: AppSlotKey): void;
  (event: 'open-update', slot: AppSlotKey, app: AmplifyAppSnapshot): void;
  (event: 'clear-slot', slot: AppSlotKey, app: AmplifyAppSnapshot): void;
  (event: 'create-custom-domain', slot: AppSlotKey, app: AmplifyAppSnapshot): void;
  (event: 'app-row-expand', row: AppListRow, expanded: boolean): void;
  (event: 'refresh-domains', row: AppListRow): void;
}>();

const isActionDisabled = computed(() => !props.ctx.aws_account_id || !props.ctx.region);
const visibleOperations = computed(() => props.appSlots.filter(slot => slot.operation.visible));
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
  emit(
    'app-row-expand',
    row,
    expandedRows.some(item => item.rowKey === row.rowKey)
  );
};

const domainList = (row: AppListRow) => props.appDomainMap[row.rowKey] || row.app.customDomains || [];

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

const subDomainText = (domain: AmplifyCustomDomainSnapshot) => {
  const list = Array.isArray(domain.subDomains) ? domain.subDomains : [];
  if (!list.length) return domain.subdomain || '—';
  return list
    .map(item => {
      const prefix = item.subDomainSetting?.prefix || '@';
      const branch = item.subDomainSetting?.branchName || '—';
      return `${prefix} -> ${branch}`;
    })
    .join('，');
};

const verificationText = (domain: AmplifyCustomDomainSnapshot) => {
  const direct = domain.certificateVerificationDNSRecord || domain.certificateVerificationCname;
  if (direct) return direct;
  const list = Array.isArray(domain.subDomains) ? domain.subDomains.map(item => item.dnsRecord).filter(Boolean) : [];
  return list.length ? list.join('；') : '—';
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
