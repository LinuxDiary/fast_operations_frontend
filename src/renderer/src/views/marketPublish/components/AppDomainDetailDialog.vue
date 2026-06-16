<template>
  <el-dialog
    v-model="visible"
    title="应用域名详情"
    width="min(960px, 92vw)"
    :close-on-click-modal="false"
    append-to-body
  >
    <template v-if="row">
      <div class="domain-detail-head">
        <div>
          <div class="domain-detail-title">{{ row.app.name || row.app.appId }}</div>
          <div class="domain-detail-sub">{{ row.slotTitle }} · {{ row.app.defaultDomain || '暂无默认域名' }}</div>
        </div>
        <el-tag size="small" type="info">{{ domains.length }} 个域名</el-tag>
      </div>

      <div v-if="accountGroups.length" class="account-groups">
        <div v-for="group in accountGroups" :key="group.key" class="account-group">
          <div class="account-group-head">
            <div>
              <span class="account-name">{{ group.name }}</span>
              <span v-if="group.email" class="account-email">({{ group.email }})</span>
            </div>
            <div class="account-metrics">
              <el-tag size="small" type="info">域名 {{ group.domains.length }}</el-tag>
              <el-tag size="small" type="success">可用 {{ activeDomainCount(group.domains) }}</el-tag>
              <el-tag size="small">DNS {{ dnsRecordCount(group.domains) }}</el-tag>
              <el-tag size="small" type="warning">待处理 {{ pendingDomainCount(group.domains) }}</el-tag>
            </div>
          </div>

          <div v-for="domain in group.domains" :key="domainKey(domain)" class="domain-card">
            <div class="domain-card-head">
              <div class="domain-title">
                <span>{{ domain.domainName }}</span>
                <el-tag size="small">{{ domain.rootDomain || domain.domainName }}</el-tag>
                <el-tag size="small" :type="statusType(domain.domainStatus || domain.status)">
                  {{ domain.domainStatus || domain.status || 'UNKNOWN' }}
                </el-tag>
                <el-tag size="small" :type="statusType(domain.cloudflareStatus)">
                  CF {{ domain.cloudflareStatus || '未关联' }}
                </el-tag>
              </div>
              <div class="domain-actions">
                <el-button
                  size="small"
                  :disabled="!domain.cloudflareZoneId"
                  @click="emit('toggle-dns-records', domain.cloudflareZoneId || domain.domainName)"
                >
                  {{ isDnsRecordsVisible(domain.cloudflareZoneId || domain.domainName) ? '隐藏 DNS' : '查看 DNS' }}
                </el-button>
                <el-button
                  size="small"
                  type="primary"
                  plain
                  :disabled="!domain.cloudflareAccountId || !(domain.rootDomain || domain.domainName)"
                  @click="emit('add-subdomain', domain)"
                >
                  添加子域名
                </el-button>
                <el-button
                  size="small"
                  type="primary"
                  plain
                  :disabled="!domain.cloudflareZoneId || !domain.cloudflareAccountId"
                  @click="emit('start-inline-dns-record', toDnsDomain(domain))"
                >
                  添加 DNS 记录
                </el-button>
              </div>
            </div>

            <div v-if="domain.cloudflareNameServers?.length" class="ns-row">
              <span class="ns-label">NS</span>
              <el-tag v-for="ns in domain.cloudflareNameServers" :key="ns" size="small">{{ ns }}</el-tag>
              <el-button size="small" text @click="emit('copy-ns-list', domain.cloudflareNameServers)"
                >复制 NS</el-button
              >
            </div>

            <div
              v-if="domain.certificateVerificationDNSRecord || domain.certificateVerificationCname"
              class="verify-row"
            >
              <span class="verify-label">验证记录</span>
              <span class="verify-value">{{
                domain.certificateVerificationDNSRecord || domain.certificateVerificationCname
              }}</span>
              <el-button
                size="small"
                text
                @click="
                  emit(
                    'copy-text',
                    domain.certificateVerificationDNSRecord || domain.certificateVerificationCname || ''
                  )
                "
              >
                复制
              </el-button>
            </div>

            <div v-if="inlineDnsRecordForm.zone_id === domain.cloudflareZoneId" class="inline-dns-editor">
              <el-select v-model="inlineDnsRecordForm.type" size="small" style="width: 100px">
                <el-option label="CNAME" value="CNAME" />
                <el-option label="A" value="A" />
                <el-option label="TXT" value="TXT" />
                <el-option label="MX" value="MX" />
              </el-select>
              <el-input v-model="inlineDnsRecordForm.name" size="small" placeholder="记录名，如 www" />
              <el-input v-model="inlineDnsRecordForm.content" size="small" placeholder="记录值" />
              <el-input-number
                v-model="inlineDnsRecordForm.ttl"
                size="small"
                :min="1"
                :controls="false"
                style="width: 90px"
              />
              <el-switch v-model="inlineDnsRecordForm.proxied" size="small" active-text="代理" />
              <el-button
                size="small"
                type="primary"
                :loading="inlineDnsSubmitting"
                @click="emit('submit-inline-dns-record')"
              >
                提交
              </el-button>
              <el-button size="small" @click="emit('cancel-inline-dns-record')">取消</el-button>
            </div>

            <el-table
              v-if="isDnsRecordsVisible(domain.cloudflareZoneId || domain.domainName)"
              :data="domain.dnsRecords || []"
              size="small"
              border
              empty-text="暂无 DNS 记录"
            >
              <el-table-column prop="type" label="类型" width="80">
                <template #default="{ row: record }">
                  <el-tag size="small">{{ record.type || '—' }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="name" label="名称" min-width="150" show-overflow-tooltip />
              <el-table-column prop="content" label="内容" min-width="220" show-overflow-tooltip />
              <el-table-column prop="ttl" label="TTL" width="80" />
              <el-table-column label="代理" width="80">
                <template #default="{ row: record }">
                  <el-tag :type="record.proxied ? 'success' : 'info'" size="small">{{
                    record.proxied ? '是' : '否'
                  }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="80" fixed="right">
                <template #default="{ row: record }">
                  <el-button
                    type="danger"
                    size="small"
                    text
                    :disabled="!record.id || !domain.cloudflareZoneId"
                    @click="emit('delete-dns-record', toDnsDomain(domain), record)"
                  >
                    删除
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </div>

      <el-empty v-else description="暂无绑定域名" :image-size="70" />
    </template>
    <el-empty v-else description="请选择应用" :image-size="70" />
    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { AmplifyCustomDomainSnapshot } from '@/types/market-publish';
import type { DnsDomain, DnsRecord } from '@/types/dns';
import type { AppListRow } from '../types';

type InlineDnsRecordForm = {
  account_id: number;
  zone_id: string;
  type: string;
  name: string;
  content: string;
  ttl: number;
  proxied: boolean;
};

const props = defineProps<{
  modelValue: boolean;
  row: AppListRow | null;
  domains: AmplifyCustomDomainSnapshot[];
  inlineDnsRecordForm: InlineDnsRecordForm;
  inlineDnsSubmitting: boolean;
  isDnsRecordsVisible: (domainId: string) => boolean;
}>();

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void;
  (event: 'toggle-dns-records', domainId: string): void;
  (event: 'copy-text', text: string): void;
  (event: 'copy-ns-list', nameServers: string[] | undefined): void;
  (event: 'add-subdomain', domain: AmplifyCustomDomainSnapshot): void;
  (event: 'start-inline-dns-record', domain: DnsDomain): void;
  (event: 'submit-inline-dns-record'): void;
  (event: 'cancel-inline-dns-record'): void;
  (event: 'delete-dns-record', domain: DnsDomain, record: DnsRecord): void;
}>();

const visible = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value),
});

const accountGroups = computed(() => {
  const map = new Map<string, { key: string; name: string; email?: string; domains: AmplifyCustomDomainSnapshot[] }>();
  props.domains.forEach(domain => {
    const key = String(domain.cloudflareAccountId || domain.cloudflareAccountName || 'manual');
    const group = map.get(key) || {
      key,
      name:
        domain.cloudflareAccountName ||
        (domain.cloudflareAccountId ? `账号 ${domain.cloudflareAccountId}` : '未关联账号'),
      email: domain.cloudflareAccountEmail,
      domains: [],
    };
    group.domains.push(domain);
    map.set(key, group);
  });
  return Array.from(map.values());
});

const domainKey = (domain: AmplifyCustomDomainSnapshot) =>
  `${domain.cloudflareAccountId || 'manual'}:${domain.cloudflareZoneId || domain.domainName}`;

const activeDomainCount = (domains: AmplifyCustomDomainSnapshot[]) =>
  domains.filter(domain => String(domain.cloudflareStatus || '').toLowerCase() === 'active').length;

const dnsRecordCount = (domains: AmplifyCustomDomainSnapshot[]) =>
  domains.reduce((total, domain) => total + (domain.dnsRecords?.length || 0), 0);

const pendingDomainCount = (domains: AmplifyCustomDomainSnapshot[]) =>
  domains.filter(domain => {
    const status = String(domain.domainStatus || domain.status || '').toUpperCase();
    return status.includes('PENDING') || status.includes('IN_PROGRESS') || !domain.cloudflareZoneId;
  }).length;

const statusType = (status?: string): 'info' | 'success' | 'warning' | 'danger' => {
  const value = String(status || '').toUpperCase();
  if (value.includes('ACTIVE') || value.includes('AVAILABLE') || value.includes('VERIFIED')) return 'success';
  if (value.includes('PENDING') || value.includes('IN_PROGRESS')) return 'warning';
  if (value.includes('ERROR') || value.includes('FAILED')) return 'danger';
  return 'info';
};

const toDnsDomain = (domain: AmplifyCustomDomainSnapshot): DnsDomain => ({
  account_id: Number(domain.cloudflareAccountId || 0),
  id: domain.cloudflareZoneId || '',
  cfid: domain.cloudflareZoneId || '',
  name: domain.rootDomain || domain.domainName,
  status: domain.cloudflareStatus || domain.status || '',
  name_servers: domain.cloudflareNameServers || [],
  original_name_servers: [],
  create_time: '',
  update_time: '',
  records: (domain.dnsRecords || []) as DnsRecord[],
  account_name: domain.cloudflareAccountName || '',
});
</script>

<style scoped lang="scss">
.domain-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.domain-detail-title {
  color: #303133;
  font-size: 16px;
  font-weight: 600;
}

.domain-detail-sub,
.account-email {
  margin-top: 4px;
  color: #909399;
  font-size: 12px;
}

.account-groups {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.account-group {
  padding: 12px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: #fafafa;
}

.account-group-head,
.domain-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.account-name {
  color: #303133;
  font-weight: 600;
}

.account-metrics,
.domain-title,
.domain-actions,
.ns-row,
.verify-row,
.inline-dns-editor {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.domain-card {
  margin-top: 12px;
  padding: 12px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  background: #fff;
}

.domain-title {
  min-width: 0;
  font-weight: 600;
}

.ns-row,
.verify-row,
.inline-dns-editor {
  margin-top: 10px;
}

.ns-label,
.verify-label {
  color: #909399;
  font-size: 12px;
}

.verify-value {
  min-width: 0;
  max-width: 680px;
  padding: 3px 6px;
  border-radius: 4px;
  background: #f5f7fa;
  color: #606266;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace;
  font-size: 12px;
  overflow-wrap: anywhere;
}

.inline-dns-editor {
  padding: 8px;
  border-radius: 6px;
  background: #f8f9fa;
}

.inline-dns-editor .el-input {
  width: 180px;
}

.domain-card :deep(.el-table) {
  margin-top: 10px;
}
</style>
