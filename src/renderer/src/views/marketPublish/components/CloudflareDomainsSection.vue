<template>
  <div class="section-block">
    <div class="section-header">
      <span class="section-title">Cloudflare 域名解析</span>
    </div>

    <div class="cf-account-select">
      <el-form :inline="true">
        <el-form-item label="Cloudflare 账号" required>
          <el-select
            v-model="selectedAccountIds"
            multiple
            placeholder="请选择 Cloudflare 账号（可多选）"
            style="width: 400px"
            :loading="cfAccountLoading"
            @change="emit('account-change')"
          >
            <el-option v-for="acc in cfAccountList" :key="acc.id" :label="`${acc.name} (${acc.email})`" :value="acc.id" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :disabled="selectedCfAccountIds.length === 0" @click="emit('open-create-domain')">
            新建域名
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-card v-if="createdDomains.length > 0" v-loading="domainLoading" class="cf-domains-card">
      <template #header>
        <div class="cf-domains-card-header">
          <span>已选择域名</span>
          <el-tag size="small" type="info">{{ createdDomains.length }}</el-tag>
        </div>
      </template>

      <div class="cf-domains-list">
        <div v-for="domain in createdDomains" :key="domain.id" class="cf-domain-item">
          <div class="domain-card-header">
            <div class="domain-info">
              <el-tag style="cursor: pointer" size="small" type="success" @click="emit('copy-text', domain.name)">
                {{ domain.name }}
              </el-tag>
              <el-tag v-if="domain.status === 'active'" size="small" type="success" style="margin-left: 8px">可用</el-tag>
              <el-tag v-else size="small" type="danger" style="margin-left: 8px">不可用</el-tag>
            </div>
            <div class="domain-actions">
              <el-button size="small" @click="emit('toggle-dns-records', domain.id)">
                {{ isDnsRecordsVisible(domain.id) ? '隐藏 DNS 记录' : '查看 DNS 记录' }}
              </el-button>
              <el-button size="small" type="primary" plain @click="emit('start-inline-dns-record', domain)">添加 DNS 记录</el-button>
              <el-button size="small" type="danger" text @click="emit('remove-domain', domain)">移除</el-button>
            </div>
          </div>

          <div v-if="domain.name_servers?.length" class="domain-ns">
            <span class="ns-label">名称服务器：</span>
            <el-tag v-for="ns in domain.name_servers" :key="ns" size="small" style="margin-right: 4px">
              {{ ns }}
            </el-tag>
            <el-button size="small" text @click="emit('copy-ns-list', domain.name_servers)">
              <template #icon>
                <el-icon><CopyDocument /></el-icon>
              </template>
              复制 NS
            </el-button>
          </div>

          <div v-if="inlineDnsRecordForm.zone_id === domain.id" class="inline-dns-editor">
            <el-select v-model="inlineDnsRecordForm.type" size="small" style="width: 100px">
              <el-option label="CNAME" value="CNAME" />
              <el-option label="A" value="A" />
              <el-option label="TXT" value="TXT" />
              <el-option label="MX" value="MX" />
            </el-select>
            <el-input v-model="inlineDnsRecordForm.name" size="small" placeholder="记录名，如 www" />
            <el-input v-model="inlineDnsRecordForm.content" size="small" placeholder="记录值，可粘贴上方 CNAME" />
            <el-input-number v-model="inlineDnsRecordForm.ttl" size="small" :min="1" :controls="false" style="width: 90px" />
            <el-switch v-model="inlineDnsRecordForm.proxied" size="small" active-text="代理" />
            <el-button size="small" type="primary" :loading="inlineDnsSubmitting" @click="emit('submit-inline-dns-record')">提交</el-button>
            <el-button size="small" @click="emit('cancel-inline-dns-record')">取消</el-button>
          </div>

          <div v-if="isDnsRecordsVisible(domain.id)" class="dns-records-panel">
            <div v-if="domain.records?.length" class="dns-records-table">
              <el-table :data="domain.records" size="small" stripe>
                <el-table-column prop="type" label="类型" width="80">
                  <template #default="{ row }">
                    <el-tag size="small">{{ row.type }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="name" label="名称" min-width="140" show-overflow-tooltip />
                <el-table-column prop="content" label="内容" min-width="160" show-overflow-tooltip />
                <el-table-column prop="ttl" label="TTL" width="60" />
                <el-table-column label="代理" width="60">
                  <template #default="{ row }">
                    <el-tag :type="row.proxied ? 'success' : 'info'" size="small">{{ row.proxied ? '是' : '否' }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="80" fixed="right">
                  <template #default="{ row }">
                    <el-button type="danger" size="small" text @click="emit('delete-dns-record', domain, row)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </div>
            <div v-else class="no-records-hint">暂无 DNS 记录</div>
          </div>
        </div>
      </div>
    </el-card>

    <el-empty
      v-else
      :description="selectedCfAccountIds.length ? '所选账号下暂无域名，可点击新建/选择域名创建' : '请先选择 Cloudflare 账号'"
      :image-size="60"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { CopyDocument } from '@element-plus/icons-vue';
import type { DnsDomain, DnsRecord } from '@/types/dns';

type CfAccountOption = { id: number; name: string; email: string };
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
  selectedCfAccountIds: number[];
  cfAccountList: CfAccountOption[];
  cfAccountLoading: boolean;
  createdDomains: DnsDomain[];
  domainLoading: boolean;
  inlineDnsRecordForm: InlineDnsRecordForm;
  inlineDnsSubmitting: boolean;
  isDnsRecordsVisible: (domainId: string) => boolean;
}>();

const emit = defineEmits<{
  (event: 'update:selectedCfAccountIds', value: number[]): void;
  (event: 'account-change'): void;
  (event: 'open-create-domain'): void;
  (event: 'toggle-dns-records', domainId: string): void;
  (event: 'copy-text', text: string): void;
  (event: 'copy-ns-list', nameServers: string[] | undefined): void;
  (event: 'start-inline-dns-record', domain: DnsDomain): void;
  (event: 'submit-inline-dns-record'): void;
  (event: 'cancel-inline-dns-record'): void;
  (event: 'delete-dns-record', domain: DnsDomain, record: DnsRecord): void;
  (event: 'remove-domain', domain: DnsDomain): void;
}>();

const selectedAccountIds = computed({
  get: () => props.selectedCfAccountIds,
  set: (value: number[]) => emit('update:selectedCfAccountIds', value),
});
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

.cf-account-select {
  margin-bottom: 16px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 6px;
}

.cf-domains-card {
  .cf-domains-card-header {
    display: flex;
    align-items: center;
    gap: 8px;
  }
}

.cf-domains-list {
  display: flex;
  flex-direction: column;
  gap: 12px;

  .cf-domain-item {
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    padding: 12px;
    background: #fff;

    .domain-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;

      .domain-info {
        display: flex;
        align-items: center;
      }

      .domain-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
    }

    .domain-ns {
      margin-bottom: 10px;
      font-size: 12px;

      .ns-label {
        color: #909399;
        margin-right: 4px;
      }
    }

    .dns-records-panel {
      margin-top: 8px;
    }

    .dns-records-table {
      margin-top: 8px;
    }

    .no-records-hint {
      padding: 12px;
      text-align: center;
      color: #c0c4cc;
      font-size: 13px;
    }
  }
}

.inline-dns-editor {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
</style>
