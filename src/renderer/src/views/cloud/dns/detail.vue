<template>
  <el-dialog v-model="dialogVisible" title="域名详情" width="800px" destroy-on-close @close="handleClose">
    <div v-loading="loading" class="detail-container">
      <div v-if="domainDetail" class="detail-content">
        <div class="detail-section">
          <h3 class="section-title">基本信息</h3>
          <div class="info-grid">
            <div class="info-item">
              <span class="label">域名：</span>
              <span class="value">{{ domainDetail.ym }}</span>
            </div>
            <div class="info-item">
              <span class="label">状态：</span>
              <el-tag :type="getStatusType(domainDetail.zttxt)">{{ domainDetail.zttxt }}</el-tag>
            </div>
            <div class="info-item">
              <span class="label">注册时间：</span>
              <span class="value">{{ domainDetail.zcsj }}</span>
            </div>
            <div class="info-item">
              <span class="label">到期时间：</span>
              <span class="value">{{ domainDetail.dqsj }}</span>
            </div>
            <div class="info-item">
              <span class="label">注册商：</span>
              <span class="value">{{ domainDetail.zcs2 || domainDetail.zcs }}</span>
            </div>
            <div class="info-item">
              <span class="label">DNS服务器：</span>
              <span class="value">{{ domainDetail.ymdns }}</span>
            </div>
            <div class="info-item">
              <span class="label">DNS服务商：</span>
              <span class="value">{{ domainDetail.dns_hao }}</span>
            </div>
            <div class="info-item">
              <span class="label">DNS状态：</span>
              <el-tag :type="getStatusType(domainDetail.dnszt_txt)" size="small">{{ domainDetail.dnszt_txt }}</el-tag>
            </div>
            <div class="info-item">
              <span class="label">WHOIS状态：</span>
              <el-tag :type="getStatusType(domainDetail.whoiszt_txt)" size="small">{{
                domainDetail.whoiszt_txt
              }}</el-tag>
            </div>
            <div class="info-item">
              <span class="label">注册描述：</span>
              <span class="value">{{ domainDetail.zcsj2 }}</span>
            </div>
            <div class="info-item">
              <span class="label">到期描述：</span>
              <span class="value">{{ domainDetail.dqsj2 }}</span>
            </div>
            <div class="info-item" v-if="domainDetail.bz">
              <span class="label">备注：</span>
              <span class="value">{{ domainDetail.bz }}</span>
            </div>
          </div>
        </div>

        <div class="detail-section" v-if="domainDetail.records && domainDetail.records.length > 0">
          <h3 class="section-title">DNS记录</h3>
          <el-table :data="domainDetail.records" stripe>
            <el-table-column prop="name" label="名称" show-overflow-tooltip />
            <el-table-column prop="type" label="类型" width="80">
              <template #default="{ row }">
                <el-tag :type="getRecordTypeColor(row.type)" size="small">{{ row.type }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="value" label="值" show-overflow-tooltip />
            <el-table-column prop="ttl" label="TTL" width="80" />
            <el-table-column prop="priority" label="优先级" width="80" />
          </el-table>
        </div>

        <div class="detail-section" v-if="domainDetail.whois && (domainDetail.whois.zcr || domainDetail.whois.email)">
          <h3 class="section-title">WHOIS信息</h3>
          <div class="info-grid">
            <div class="info-item" v-if="domainDetail.whois.zcr">
              <span class="label">注册人：</span>
              <span class="value">{{ domainDetail.whois.zcr }}</span>
            </div>
            <div class="info-item" v-if="domainDetail.whois.email">
              <span class="label">邮箱：</span>
              <span class="value">{{ domainDetail.whois.email }}</span>
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="!loading" class="no-data">
        <el-empty description="暂无数据" />
      </div>
    </div>

    <template #footer>
      <el-button @click="handleClose">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
// import { getDomainDetail } from '@/api';
import { cloudflare } from '@/api/index';

/**
 * 域名详情数据类型定义
 */
interface DomainDetail {
  id: string;
  ym: string; // 域名
  zt: string; // 状态
  zttxt: string; // 状态文本
  zcsj: string; // 注册时间
  dqsj: string; // 到期时间
  zcs: string; // 注册商
  zcs2: string; // 注册商名称
  ymdns: string; // DNS服务器
  dns_hao: string; // DNS服务商
  dnszt_txt: string; // DNS状态
  whoiszt_txt: string; // WHOIS状态
  zcsj2: string; // 注册时间描述
  dqsj2: string; // 到期时间描述
  whois: {
    zcr: string; // 注册人
    email: string; // 邮箱
  };
  bz?: string; // 备注
  records?: DnsRecord[];
}

/**
 * DNS记录类型定义
 */
interface DnsRecord {
  name: string;
  type: string;
  value: string;
  ttl: number;
  priority?: number;
}

/**
 * 组件事件定义
 */
interface Emits {
  (e: 'close'): void;
}

const emit = defineEmits<Emits>();

const dialogVisible = ref(false);
const loading = ref(false);
const domainDetail = ref<DomainDetail | null>(null);
const currentDomain = ref('');

/**
 * 获取状态类型
 * @param status 状态
 * @returns 状态类型
 */
const getStatusType = (status: string) => {
  if (!status) return 'info';

  const statusMap: Record<string, string> = {
    正常: 'success',
    已生效: 'success',
    未生效: 'warning',
    暂停: 'warning',
    过期: 'danger',
    失效: 'danger',
    active: 'success',
    inactive: 'danger',
    pending: 'warning',
    expired: 'danger',
    suspended: 'warning',
  };
  return statusMap[status] || statusMap[status.toLowerCase()] || 'info';
};

/**
 * 获取记录类型对应的颜色
 * @param type 记录类型
 * @returns 颜色类型
 */
const getRecordTypeColor = (type: string) => {
  const colorMap: Record<string, string> = {
    A: 'primary',
    AAAA: 'success',
    CNAME: 'warning',
    MX: 'info',
    TXT: 'danger',
    NS: 'primary',
    PTR: 'warning',
  };
  return colorMap[type] || 'info';
};

/**
 * 获取域名详情
 * @param domain 域名
 */
const fetchDomainDetail = async (cfid: string) => {
  loading.value = true;
  try {
    // const response = await cloudflare.getCloudflareDetail({ cfid });
    // domainDetail.value = response;
  } catch (error) {
    console.error('获取域名详情失败:', error);
    ElMessage.error('获取域名详情失败');
  } finally {
    loading.value = false;
  }
};

/**
 * 打开详情弹窗
 * @param row 域名数据
 */
const open = async (row: any) => {
  if (!row || !row.cfid) {
    ElMessage.error('域名信息不完整');
    return;
  }

  currentDomain.value = row.name;
  dialogVisible.value = true;

  await nextTick();
  await fetchDomainDetail(row.cfid);
};

/**
 * 关闭弹窗
 */
const handleClose = () => {
  dialogVisible.value = false;
  domainDetail.value = null;
  currentDomain.value = '';
  emit('close');
};

// 暴露方法给父组件
defineExpose({
  open,
});
</script>

<style lang="scss" scoped>
.detail-container {
  min-height: 400px;
}

.detail-content {
  .detail-section {
    margin-bottom: 24px;

    .section-title {
      font-size: 16px;
      font-weight: 600;
      color: #303133;
      margin-bottom: 16px;
      padding-bottom: 8px;
      border-bottom: 1px solid #ebeef5;
    }

    .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 12px;

      .info-item {
        display: flex;
        align-items: center;

        .label {
          font-weight: 500;
          color: #606266;
          min-width: 80px;
          margin-right: 8px;
        }

        .value {
          color: #303133;
          word-break: break-all;
        }
      }
    }
  }
}

.no-data {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 200px;
}
</style>
