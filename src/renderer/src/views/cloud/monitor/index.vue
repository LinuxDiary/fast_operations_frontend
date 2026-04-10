<template>
  <div class="cloud-monitor-container">
    <!-- 左侧主机列表 -->
    <div class="host-sidebar">
      <div class="sidebar-header">
        <span class="sidebar-title">云主机</span>
        <el-button size="small" :loading="hostListLoading" @click="loadHostList" circle>
          <el-icon><Refresh /></el-icon>
        </el-button>
      </div>
      <el-input
        v-model="hostKeyword"
        placeholder="搜索主机名 / IP"
        clearable
        size="small"
        class="sidebar-search"
        @input="filterHosts"
      />
      <div class="sidebar-list" v-loading="hostListLoading">
        <div
          v-for="host in filteredHosts"
          :key="host.id"
          class="host-item"
          :class="{ active: selectedHost?.id === host.id }"
          @click="selectHost(host)"
        >
          <div class="host-item-name" :title="host.name || host.instance_id">
            {{ host.name || host.instance_id }}
          </div>
          <div class="host-item-meta">
            <el-tag
              :type="getStatusType(host.instance?.State?.Name)"
              size="small"
              effect="plain"
            >
              {{ getStatusText(host.instance?.State?.Name) }}
            </el-tag>
            <span class="host-ip">{{ host.instance?.PublicIpAddress || '-' }}</span>
          </div>
        </div>
        <div v-if="!hostListLoading && filteredHosts.length === 0" class="empty-hosts">
          <el-empty description="暂无主机" :image-size="60" />
        </div>
      </div>
    </div>

    <!-- 右侧监控详情 -->
    <div class="monitor-main">
      <!-- 未选中主机 -->
      <div v-if="!selectedHost" class="no-host-placeholder">
        <el-empty description="请在左侧选择一台云主机查看监控" />
      </div>

      <template v-else>
        <!-- 主机信息栏 -->
        <div class="host-info-bar">
          <div class="host-info-left">
            <span class="host-info-name">{{ selectedHost.name || selectedHost.instance_id }}</span>
            <el-tag :type="getStatusType(selectedHost.instance?.State?.Name)" size="small" class="status-tag">
              {{ getStatusText(selectedHost.instance?.State?.Name) }}
            </el-tag>
            <span class="host-info-id">{{ selectedHost.instance_id }}</span>
            <span v-if="selectedHost.instance?.PublicIpAddress" class="host-info-ip">
              公网：{{ selectedHost.instance.PublicIpAddress }}
            </span>
            <span v-if="selectedHost.instance?.PrivateIpAddress" class="host-info-ip">
              私网：{{ selectedHost.instance.PrivateIpAddress }}
            </span>
          </div>
          <div class="host-info-right">
            <span v-if="metricsUpdatedAt" class="updated-at">采样时间：{{ metricsUpdatedAt }}</span>
            <el-button size="small" :loading="metricsLoading" @click="refreshMetrics">
              刷新监控
            </el-button>
            <el-switch
              v-model="autoRefresh"
              active-text="自动刷新(30s)"
              style="margin-left: 12px"
              @change="toggleAutoRefresh"
            />
          </div>
        </div>

        <!-- 实时指标卡片 -->
        <div class="metrics-section">
          <div class="section-title">实时指标</div>

          <el-skeleton v-if="metricsLoading && !metricsData" :rows="2" animated>
            <template #template>
              <div class="metric-cards">
                <div class="metric-card" v-for="i in 5" :key="i">
                  <el-skeleton-item variant="text" style="width: 60%; height: 14px" />
                  <el-skeleton-item variant="h3" style="width: 50%; height: 28px; margin-top: 10px" />
                  <el-skeleton-item variant="text" style="width: 80%; height: 12px; margin-top: 8px" />
                </div>
              </div>
            </template>
          </el-skeleton>

          <el-alert
            v-else-if="metricsError"
            type="warning"
            show-icon
            :title="metricsError"
            style="margin-bottom: 12px"
          />

          <div v-else class="metric-cards">
            <div
              v-for="card in metricCards"
              :key="card.id"
              class="metric-card"
              :class="card.level"
            >
              <div class="card-label">{{ card.label }}</div>
              <div class="card-value">{{ card.display }}</div>
              <div v-if="card.sub" class="card-sub">{{ card.sub }}</div>
              <div class="card-gauge" v-if="card.percent !== null">
                <div class="gauge-bar">
                  <div
                    class="gauge-fill"
                    :class="card.level"
                    :style="{ width: `${Math.min(card.percent, 100)}%` }"
                  />
                </div>
                <span class="gauge-text">{{ card.percent.toFixed(1) }}%</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 告警规则管理 -->
        <div class="rules-section">
          <div class="rules-header">
            <div class="section-title">告警规则</div>
            <el-button type="primary" size="small" @click="openCreateDialog">
              新建规则
            </el-button>
          </div>

          <el-table
            :data="ruleList"
            v-loading="ruleLoading"
            size="small"
            border
            class="rules-table"
          >
            <el-table-column prop="name" label="规则名称" min-width="140">
              <template #default="{ row }">
                <span>{{ row.name }}</span>
                <div v-if="row.description" class="rule-desc">{{ row.description }}</div>
              </template>
            </el-table-column>
            <el-table-column label="监控条件" min-width="200">
              <template #default="{ row }">
                <div class="conditions">
                  <el-tag
                    v-for="(r, i) in row.metric_rules"
                    :key="i"
                    size="small"
                    effect="plain"
                    class="condition-tag"
                  >
                    {{ metricLabel(r.metric) }} {{ r.operator }} {{ r.threshold }}{{ metricUnit(r.metric) }}
                  </el-tag>
                  <el-tag size="small" type="info" effect="plain" class="logic-tag">
                    {{ row.condition_logic === 'all' ? '全部满足' : '任一满足' }}
                  </el-tag>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="冷却时间" width="100" align="center">
              <template #default="{ row }">{{ formatCooldown(row.cooldown_seconds) }}</template>
            </el-table-column>
            <el-table-column label="状态" width="90" align="center">
              <template #default="{ row }">
                <el-switch
                  :model-value="row.enabled"
                  size="small"
                  @change="(val: boolean) => toggleRule(row, val)"
                />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="130" align="center" fixed="right">
              <template #default="{ row }">
                <el-button size="small" text type="primary" @click="openEditDialog(row)">编辑</el-button>
                <el-button size="small" text type="danger" @click="handleDeleteRule(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>

          <div class="rules-pagination">
            <el-pagination
              v-model:current-page="rulePage"
              v-model:page-size="rulePageSize"
              :total="ruleTotal"
              :page-sizes="[10, 20, 50]"
              layout="total, sizes, prev, pager, next"
              small
              @change="loadRules"
            />
          </div>
        </div>
      </template>
    </div>

    <!-- 新建/编辑规则对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingRule ? '编辑告警规则' : '新建告警规则'"
      width="620px"
      :close-on-click-modal="false"
      @close="resetForm"
    >
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="formRules" label-width="100px" size="default">
        <el-form-item label="规则名称" prop="name">
          <el-input v-model="ruleForm.name" placeholder="请输入规则名称" maxlength="100" show-word-limit />
        </el-form-item>

        <el-form-item label="描述">
          <el-input
            v-model="ruleForm.description"
            type="textarea"
            :rows="2"
            placeholder="可选，描述该规则的用途"
            maxlength="255"
          />
        </el-form-item>

        <el-form-item label="监控条件" prop="metric_rules">
          <div class="metric-rules-editor">
            <div
              v-for="(rule, i) in ruleForm.metric_rules"
              :key="i"
              class="metric-rule-row"
            >
              <el-select v-model="rule.metric" placeholder="指标" style="width: 160px">
                <el-option
                  v-for="m in metricOptions"
                  :key="m.value"
                  :label="m.label"
                  :value="m.value"
                />
              </el-select>
              <el-select v-model="rule.operator" placeholder="运算符" style="width: 90px">
                <el-option v-for="op in operatorOptions" :key="op.value" :label="op.label" :value="op.value" />
              </el-select>
              <el-input-number
                v-model="rule.threshold"
                :min="0"
                :max="metricMax(rule.metric)"
                :precision="1"
                :step="1"
                style="width: 110px"
              />
              <span class="metric-unit">{{ metricUnit(rule.metric) }}</span>
              <el-button
                v-if="ruleForm.metric_rules.length > 1"
                size="small"
                text
                type="danger"
                @click="removeMetricRule(i)"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
            <el-button size="small" text type="primary" @click="addMetricRule" :disabled="ruleForm.metric_rules.length >= 5">
              + 添加条件
            </el-button>
          </div>
        </el-form-item>

        <el-form-item label="触发逻辑">
          <el-radio-group v-model="ruleForm.condition_logic">
            <el-radio value="all">全部条件满足时触发</el-radio>
            <el-radio value="any">任一条件满足时触发</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="通知渠道" prop="notify_integration_ids">
          <el-select
            v-model="ruleForm.notify_integration_ids"
            multiple
            placeholder="请选择通知服务"
            style="width: 100%"
            :loading="integrationLoading"
          >
            <el-option
              v-for="item in integrationList"
              :key="item.isc_id"
              :label="`${item.isc_name} (${item.isc_type})`"
              :value="item.isc_id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="冷却时间">
          <el-input-number
            v-model="ruleForm.cooldown_seconds"
            :min="10"
            :max="86400"
            :step="60"
            style="width: 160px"
          />
          <span class="form-hint">秒（同一规则两次告警的最小间隔）</span>
        </el-form-item>

        <el-form-item label="启用规则">
          <el-switch v-model="ruleForm.enabled" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="submitRule">
          {{ editingRule ? '保存' : '创建' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Delete, Refresh } from '@element-plus/icons-vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ec2instance, monitor, integration as integrationApi } from '@/api/index';

// ====== 主机列表 ======
const hostListLoading = ref(false);
const hostList = ref<any[]>([]);
const hostKeyword = ref('');
const selectedHost = ref<any>(null);

const filteredHosts = computed(() => {
  const kw = hostKeyword.value.trim().toLowerCase();
  if (!kw) return hostList.value;
  return hostList.value.filter(h => {
    const name = (h.name || '').toLowerCase();
    const ip = (h.instance?.PublicIpAddress || '').toLowerCase();
    const id = (h.instance_id || '').toLowerCase();
    return name.includes(kw) || ip.includes(kw) || id.includes(kw);
  });
});

const filterHosts = () => {
  // 触发 computed 重新计算，无需额外操作
};

const loadHostList = async () => {
  hostListLoading.value = true;
  try {
    const res = await ec2instance.getList({ page: 1, size: 500, active: true });
    hostList.value = res.list || [];
  } catch {
    ElMessage.error('加载主机列表失败');
  } finally {
    hostListLoading.value = false;
  }
};

const selectHost = (host: any) => {
  if (selectedHost.value?.id === host.id) return;
  selectedHost.value = host;
  resetMetrics();
  refreshMetrics();
  loadRules();
};

const getStatusType = (state: string) => {
  const map: Record<string, string> = {
    running: 'success',
    stopped: 'danger',
    stopping: 'warning',
    pending: 'warning',
    'shutting-down': 'info',
    terminated: 'info',
    rebooting: 'warning',
  };
  return map[state] || 'info';
};

const getStatusText = (state: string) => {
  const map: Record<string, string> = {
    running: '运行中',
    stopped: '已停止',
    stopping: '停止中',
    pending: '启动中',
    'shutting-down': '关闭中',
    terminated: '已终止',
    rebooting: '重启中',
  };
  return map[state] || state || '未知';
};

// ====== 实时监控指标 ======
const metricsLoading = ref(false);
const metricsData = ref<any>(null);
const metricsError = ref('');
const metricsUpdatedAt = ref('');
const autoRefresh = ref(false);
let autoRefreshTimer: ReturnType<typeof setInterval> | null = null;

const resetMetrics = () => {
  metricsData.value = null;
  metricsError.value = '';
  metricsUpdatedAt.value = '';
};

const refreshMetrics = async () => {
  if (!selectedHost.value?.instance_id) return;
  metricsLoading.value = true;
  metricsError.value = '';
  try {
    const res = await monitor.getMetrics(selectedHost.value.instance_id);
    if (res) {
      metricsData.value = res;
      metricsUpdatedAt.value = formatTs(res.timestamp);
    } else {
      metricsError.value = '暂无监控数据，请确认云主机已安装监控 Agent';
    }
  } catch (e: any) {
    metricsError.value = e?.message || '获取监控数据失败';
  } finally {
    metricsLoading.value = false;
  }
};

const toggleAutoRefresh = (val: boolean) => {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer);
    autoRefreshTimer = null;
  }
  if (val) {
    autoRefreshTimer = setInterval(() => {
      if (selectedHost.value) refreshMetrics();
    }, 30_000);
  }
};

const formatTs = (ts: string | null): string => {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return ts;
  }
};

const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes)) return '-';
  if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(1)} GB`;
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
};

const formatBps = (bps: number): string => {
  if (!Number.isFinite(bps)) return '-';
  return `${formatBytes(bps)}/s`;
};

// 根据百分比判断告警级别
const getLevel = (percent: number | null): string => {
  if (percent === null) return '';
  if (percent >= 90) return 'danger';
  if (percent >= 75) return 'warning';
  return 'normal';
};

type MetricCard = {
  id: string;
  label: string;
  display: string;
  sub?: string;
  percent: number | null;
  level: string;
};

const metricCards = computed<MetricCard[]>(() => {
  const v = metricsData.value?.values;
  if (!v) {
    return [
      { id: 'cpu', label: 'CPU 使用率', display: '-', percent: null, level: '' },
      { id: 'mem', label: '内存使用率', display: '-', percent: null, level: '' },
      { id: 'disk', label: '磁盘使用率', display: '-', percent: null, level: '' },
      { id: 'netIn', label: '网络入站', display: '-', percent: null, level: '' },
      { id: 'netOut', label: '网络出站', display: '-', percent: null, level: '' },
    ];
  }

  const cpu = Number(v.cpu_usage_percent);
  const mem = Number(v.memory_usage_percent);
  const disk = Number(v.disk_usage_percent);
  const rx = Number(v.network_rx_bytes_per_sec);
  const tx = Number(v.network_tx_bytes_per_sec);

  return [
    {
      id: 'cpu',
      label: 'CPU 使用率',
      display: Number.isFinite(cpu) ? `${cpu.toFixed(1)}%` : '-',
      percent: Number.isFinite(cpu) ? cpu : null,
      level: getLevel(Number.isFinite(cpu) ? cpu : null),
    },
    {
      id: 'mem',
      label: '内存使用率',
      display: Number.isFinite(mem) ? `${mem.toFixed(1)}%` : '-',
      percent: Number.isFinite(mem) ? mem : null,
      level: getLevel(Number.isFinite(mem) ? mem : null),
    },
    {
      id: 'disk',
      label: '磁盘使用率',
      display: Number.isFinite(disk) ? `${disk.toFixed(1)}%` : '-',
      percent: Number.isFinite(disk) ? disk : null,
      level: getLevel(Number.isFinite(disk) ? disk : null),
    },
    {
      id: 'netIn',
      label: '网络入站',
      display: Number.isFinite(rx) ? formatBps(rx) : '-',
      percent: null,
      level: '',
    },
    {
      id: 'netOut',
      label: '网络出站',
      display: Number.isFinite(tx) ? formatBps(tx) : '-',
      percent: null,
      level: '',
    },
  ];
});

// ====== 监控规则 ======
const ruleLoading = ref(false);
const ruleList = ref<any[]>([]);
const ruleTotal = ref(0);
const rulePage = ref(1);
const rulePageSize = ref(10);

const loadRules = async () => {
  if (!selectedHost.value?.instance_id) return;
  ruleLoading.value = true;
  try {
    const res = await monitor.getRules({
      instance_id: selectedHost.value.instance_id,
      page: rulePage.value,
      pageSize: rulePageSize.value,
    });
    ruleList.value = res.data || [];
    ruleTotal.value = res.total || 0;
  } catch {
    ElMessage.error('加载告警规则失败');
  } finally {
    ruleLoading.value = false;
  }
};

const toggleRule = async (row: any, val: boolean) => {
  try {
    await monitor.updateRule(row.id, { enabled: val });
    row.enabled = val;
  } catch {
    ElMessage.error('操作失败');
  }
};

const handleDeleteRule = (row: any) => {
  ElMessageBox.confirm(`确定删除规则「${row.name}」吗？`, '删除确认', {
    type: 'warning',
    confirmButtonText: '删除',
    confirmButtonClass: 'el-button--danger',
  }).then(async () => {
    try {
      await monitor.deleteRule(row.id);
      ElMessage.success('已删除');
      loadRules();
    } catch {
      ElMessage.error('删除失败');
    }
  }).catch(() => {});
};

const metricLabel = (metric: string): string => {
  const map: Record<string, string> = {
    cpu_usage_percent: 'CPU',
    memory_usage_percent: '内存',
    disk_usage_percent: '磁盘',
    network_rx_bytes_per_sec: '网络入',
    network_tx_bytes_per_sec: '网络出',
  };
  return map[metric] || metric;
};

const metricUnit = (metric: string): string => {
  if (metric.endsWith('_percent')) return '%';
  if (metric.endsWith('_per_sec')) return 'B/s';
  return '';
};

const formatCooldown = (seconds: number): string => {
  if (seconds >= 3600) return `${(seconds / 3600).toFixed(0)}h`;
  if (seconds >= 60) return `${(seconds / 60).toFixed(0)}min`;
  return `${seconds}s`;
};

// ====== 规则对话框 ======
const dialogVisible = ref(false);
const submitLoading = ref(false);
const editingRule = ref<any>(null);
const ruleFormRef = ref<FormInstance>();

const metricOptions = [
  { value: 'cpu_usage_percent', label: 'CPU 使用率 (%)' },
  { value: 'memory_usage_percent', label: '内存使用率 (%)' },
  { value: 'disk_usage_percent', label: '磁盘使用率 (%)' },
  { value: 'network_rx_bytes_per_sec', label: '网络入站 (B/s)' },
  { value: 'network_tx_bytes_per_sec', label: '网络出站 (B/s)' },
];

const operatorOptions = [
  { value: '>', label: '>' },
  { value: '>=', label: '>=' },
  { value: '<', label: '<' },
  { value: '<=', label: '<=' },
  { value: '=', label: '=' },
  { value: '!=', label: '!=' },
];

const metricMax = (metric: string): number => {
  return metric.endsWith('_percent') ? 100 : 999999999;
};

const defaultForm = () => ({
  name: '',
  description: '',
  metric_rules: [{ metric: 'cpu_usage_percent', operator: '>', threshold: 80 }],
  condition_logic: 'all',
  notify_integration_ids: [] as string[],
  cooldown_seconds: 300,
  enabled: true,
});

const ruleForm = reactive(defaultForm());

const formRules: FormRules = {
  name: [{ required: true, message: '请输入规则名称', trigger: 'blur' }],
  metric_rules: [
    {
      validator: (_rule: any, _value: any, callback: any) => {
        if (!ruleForm.metric_rules.length) {
          callback(new Error('至少添加一条监控条件'));
        } else {
          callback();
        }
      },
      trigger: 'change',
    },
  ],
  notify_integration_ids: [{ required: true, message: '请选择至少一个通知渠道', trigger: 'change', type: 'array', min: 1 }],
};

const addMetricRule = () => {
  ruleForm.metric_rules.push({ metric: 'cpu_usage_percent', operator: '>', threshold: 80 });
};

const removeMetricRule = (i: number) => {
  ruleForm.metric_rules.splice(i, 1);
};

const openCreateDialog = () => {
  editingRule.value = null;
  Object.assign(ruleForm, defaultForm());
  dialogVisible.value = true;
  loadIntegrationList();
};

const openEditDialog = (row: any) => {
  editingRule.value = row;
  Object.assign(ruleForm, {
    name: row.name,
    description: row.description || '',
    metric_rules: row.metric_rules.map((r: any) => ({ ...r })),
    condition_logic: row.condition_logic,
    notify_integration_ids: [...(row.notify_integration_ids || [])],
    cooldown_seconds: row.cooldown_seconds,
    enabled: row.enabled,
  });
  dialogVisible.value = true;
  loadIntegrationList();
};

const resetForm = () => {
  ruleFormRef.value?.resetFields();
};

const submitRule = async () => {
  const valid = await ruleFormRef.value?.validate().catch(() => false);
  if (!valid) return;

  submitLoading.value = true;
  try {
    if (editingRule.value) {
      await monitor.updateRule(editingRule.value.id, { ...ruleForm });
      ElMessage.success('规则已更新');
    } else {
      await monitor.createRule({
        ...ruleForm,
        instance_id: selectedHost.value.instance_id,
        cloud_instance_id: selectedHost.value.id,
      });
      ElMessage.success('规则已创建');
    }
    dialogVisible.value = false;
    loadRules();
  } catch (e: any) {
    ElMessage.error(e?.message || '操作失败');
  } finally {
    submitLoading.value = false;
  }
};

// ====== 通知集成服务 ======
const integrationLoading = ref(false);
const integrationList = ref<any[]>([]);

const loadIntegrationList = async () => {
  if (integrationList.value.length) return;
  integrationLoading.value = true;
  try {
    const res = await integrationApi.getList({ page: 1, pageSize: 100 });
    integrationList.value = res?.data || [];
  } catch {
    // 加载失败不阻断流程
  } finally {
    integrationLoading.value = false;
  }
};

// ====== 生命周期 ======
onMounted(() => {
  loadHostList();
});

onUnmounted(() => {
  if (autoRefreshTimer) clearInterval(autoRefreshTimer);
});

watch(autoRefresh, (val) => toggleAutoRefresh(val));
</script>

<style scoped lang="scss">
.cloud-monitor-container {
  display: flex;
  height: 100%;
  overflow: hidden;
  background: #f5f7fa;
}

// 左侧主机列表
.host-sidebar {
  width: 240px;
  flex-shrink: 0;
  background: #fff;
  border-right: 1px solid #ebeef5;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  .sidebar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 14px 8px;
    border-bottom: 1px solid #f0f0f0;

    .sidebar-title {
      font-size: 14px;
      font-weight: 600;
      color: #303133;
    }
  }

  .sidebar-search {
    margin: 8px 10px;
    width: calc(100% - 20px);
  }

  .sidebar-list {
    flex: 1;
    overflow-y: auto;
    min-height: 0;
    padding: 4px 0;

    .empty-hosts {
      padding: 30px 0;
    }
  }
}

.host-item {
  padding: 8px 14px;
  cursor: pointer;
  transition: background 0.15s;
  border-left: 3px solid transparent;

  &:hover {
    background: #f5f7fa;
  }

  &.active {
    background: #ecf5ff;
    border-left-color: #409eff;
  }

  .host-item-name {
    font-size: 13px;
    color: #303133;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .host-item-meta {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 4px;

    .host-ip {
      font-size: 11px;
      color: #909399;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}

// 右侧主体
.monitor-main {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  min-width: 0;
}

.no-host-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

// 主机信息栏
.host-info-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-radius: 8px;
  padding: 12px 16px;
  margin-bottom: 14px;
  border: 1px solid #ebeef5;
  gap: 12px;
  flex-wrap: wrap;

  .host-info-left {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;

    .host-info-name {
      font-size: 15px;
      font-weight: 600;
      color: #303133;
    }

    .host-info-id {
      font-size: 12px;
      color: #909399;
    }

    .host-info-ip {
      font-size: 12px;
      color: #606266;
    }

    .status-tag {
      flex-shrink: 0;
    }
  }

  .host-info-right {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;

    .updated-at {
      font-size: 12px;
      color: #909399;
    }
  }
}

// section 通用标题
.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
}

// 指标区域
.metrics-section {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 14px;
  border: 1px solid #ebeef5;
}

.metric-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 12px;
}

.metric-card {
  background: #f8fafc;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 14px 16px;
  transition: box-shadow 0.2s;

  &.danger {
    border-color: #fab6b6;
    background: #fff5f5;
  }

  &.warning {
    border-color: #fcd3a0;
    background: #fffaf0;
  }

  &:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  }

  .card-label {
    font-size: 12px;
    color: #909399;
    margin-bottom: 6px;
  }

  .card-value {
    font-size: 22px;
    font-weight: 700;
    color: #303133;
    line-height: 1.2;
  }

  .card-sub {
    font-size: 11px;
    color: #909399;
    margin-top: 4px;
  }

  .card-gauge {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 8px;

    .gauge-bar {
      flex: 1;
      height: 4px;
      background: #e4e7ed;
      border-radius: 2px;
      overflow: hidden;

      .gauge-fill {
        height: 100%;
        border-radius: 2px;
        background: #409eff;
        transition: width 0.4s;

        &.warning {
          background: #e6a23c;
        }

        &.danger {
          background: #f56c6c;
        }
      }
    }

    .gauge-text {
      font-size: 11px;
      color: #606266;
      width: 38px;
      text-align: right;
      flex-shrink: 0;
    }
  }
}

// 告警规则区域
.rules-section {
  background: #fff;
  border-radius: 8px;
  padding: 16px;
  border: 1px solid #ebeef5;

  .rules-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .rules-table {
    width: 100%;
  }

  .rules-pagination {
    margin-top: 12px;
    display: flex;
    justify-content: flex-end;
  }
}

.rule-desc {
  font-size: 11px;
  color: #909399;
  margin-top: 2px;
}

.conditions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;

  .condition-tag,
  .logic-tag {
    flex-shrink: 0;
  }
}

// 规则表单
.metric-rules-editor {
  width: 100%;

  .metric-rule-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;

    .metric-unit {
      font-size: 12px;
      color: #909399;
      min-width: 28px;
    }
  }
}

.form-hint {
  margin-left: 8px;
  font-size: 12px;
  color: #909399;
}
</style>
