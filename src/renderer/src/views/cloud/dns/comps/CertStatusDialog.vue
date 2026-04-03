<template>
  <el-dialog
    v-model="localVisible"
    :title="`证书状态 — ${certData?.zone_name ?? domain?.name ?? ''}`"
    width="860px"
    append-to-body
    destroy-on-close
  >
    <div v-loading="loading" class="cert-status-body">

      <!-- 顶部：Zone 概览 -->
      <template v-if="certData">
        <el-descriptions :column="3" size="small" border class="zone-desc">
          <el-descriptions-item label="域名">
            <span class="mono">{{ certData.zone_name }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="Universal SSL">
            <el-tag :type="certData.universal_ssl?.enabled ? 'success' : 'danger'" size="small">
              {{ certData.universal_ssl?.enabled ? '已启用' : '已禁用' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="证书机构">
            {{ certData.universal_ssl?.certificate_authority ?? '-' }}
          </el-descriptions-item>
        </el-descriptions>

        <!-- 证书包列表 -->
        <div
          v-for="pack in certData.certificate_packs"
          :key="pack.id"
          class="pack-card"
        >
          <div class="pack-header">
            <div class="pack-header-left">
              <el-tag size="small" type="info">{{ pack.type }}</el-tag>
              <el-tag size="small" :type="statusType(pack.status)">{{ statusLabel(pack.status) }}</el-tag>
              <el-tag v-if="pack.backup" size="small" type="warning">备份</el-tag>
              <span class="pack-ca">{{ pack.certificate_authority }}</span>
            </div>
            <div class="pack-header-right">
              <span class="pack-meta">有效期 {{ pack.validity_days }} 天</span>
              <span class="pack-meta">验证方式：{{ pack.validation_method }}</span>
              <span class="pack-meta">创建：{{ formatDate(pack.created_on) }}</span>
            </div>
          </div>

          <!-- hosts 标签 -->
          <div class="pack-hosts">
            <el-tag
              v-for="host in pack.hosts"
              :key="host"
              size="small"
              class="host-tag"
            >{{ host }}</el-tag>
          </div>

          <!-- 嵌套证书表格 -->
          <el-table
            v-if="pack.certificates?.length"
            :data="pack.certificates"
            size="small"
            class="cert-table"
          >
            <el-table-column label="颁发机构" prop="issuer" min-width="160" />
            <el-table-column label="签名算法" prop="signature" min-width="160" />
            <el-table-column label="状态" prop="status" width="120">
              <template #default="{ row: cert }">
                <el-tag :type="statusType(cert.status)" size="small">{{ statusLabel(cert.status) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="到期时间" prop="expires_on" min-width="180">
              <template #default="{ row: cert }">{{ formatDate(cert.expires_on) }}</template>
            </el-table-column>
            <el-table-column label="上传时间" prop="uploaded_on" min-width="180">
              <template #default="{ row: cert }">{{ formatDate(cert.uploaded_on) }}</template>
            </el-table-column>
          </el-table>
        </div>
      </template>

      <el-empty v-else-if="!loading" description="暂无证书状态信息" />
    </div>

    <template #footer>
      <el-button @click="localVisible = false">关闭</el-button>
      <el-button :loading="loading" @click="fetchStatus">刷新</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { cloudflare } from '@/api/index';
import type { DnsDomain } from '@/types/dns';

const props = defineProps<{
  visible: boolean;
  domain: DnsDomain | null;
}>();
const emit = defineEmits<{
  (e: 'update:visible', v: boolean): void;
}>();

const localVisible = computed({
  get: () => props.visible,
  set: v => emit('update:visible', v),
});

const loading = ref(false);
const certData = ref<any>(null);

const STATUS_LABEL: Record<string, string> = {
  active: '生效中',
  backup_issued: '备份已签发',
  expired: '已过期',
  revoked: '已吊销',
  pending: '待处理',
  initializing: '初始化中',
};

const STATUS_TYPE: Record<string, string> = {
  active: 'success',
  backup_issued: 'warning',
  expired: 'danger',
  revoked: 'danger',
  pending: 'warning',
  initializing: 'info',
};

const statusLabel = (s: string) => STATUS_LABEL[s] ?? s;
const statusType = (s: string) => STATUS_TYPE[s] ?? 'info';

const formatDate = (iso?: string) => {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('zh-CN', { hour12: false });
};

const fetchStatus = async () => {
  if (!props.domain) return;
  loading.value = true;
  certData.value = null;
  try {
    const res = await cloudflare.getCertificateStatus({
      account_id: props.domain.account_id,
      zone_id: props.domain.id,
    });
    certData.value = res?.data ?? res?.result ?? res;
  } catch {
    ElMessage.error('获取证书状态失败');
    localVisible.value = false;
  } finally {
    loading.value = false;
  }
};

watch(
  () => props.visible,
  v => { if (v) fetchStatus(); }
);
</script>

<style scoped>
.cert-status-body {
  max-height: 65vh;
  overflow-y: auto;
  padding-right: 4px;
}

.zone-desc {
  margin-bottom: 16px;
}

.mono {
  font-family: 'JetBrains Mono', Consolas, monospace;
  font-size: 12px;
}

.pack-card {
  border: 1px solid var(--el-border-color);
  border-radius: 6px;
  padding: 12px 14px;
  margin-bottom: 12px;
  background: var(--el-fill-color-extra-light);
}

.pack-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.pack-header-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.pack-ca {
  font-size: 13px;
  font-weight: 500;
  margin-left: 4px;
}

.pack-header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.pack-meta {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.pack-hosts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

.host-tag {
  font-family: 'JetBrains Mono', Consolas, monospace;
  font-size: 11px;
}

.cert-table {
  border-radius: 4px;
  overflow: hidden;
}
</style>
