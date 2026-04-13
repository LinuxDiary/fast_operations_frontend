<template>
  <div class="cloud-hosts-panel">
    <!-- 搜索栏 -->
    <div class="panel-search">
      <el-form :inline="true" class="search-form">
        <el-form-item label="名称">
          <el-input v-model="filterName" placeholder="请输入名称" clearable style="width: 180px" @keyup.enter="applyFilter" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filterState" placeholder="请选择状态" style="width: 160px" @change="applyFilter">
            <el-option label="全部" value="" />
            <el-option label="运行中" value="running" />
            <el-option label="已停止" value="stopped" />
            <el-option label="停止中" value="stopping" />
            <el-option label="启动中" value="pending" />
            <el-option label="关闭中" value="shutting-down" />
            <el-option label="终止中" value="terminating" />
            <el-option label="重启中" value="rebooting" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button @click="resetFilter">重置</el-button>
          <el-button type="primary" @click="applyFilter">搜索</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 批量操作按钮 -->
    <div class="panel-actions">
      <div>
        <el-button type="default" plain @click="handleBatchCommand" :disabled="selectedServers.length === 0">
          批量发送命令 ({{ selectedServers.length }})
        </el-button>
        <el-button type="default" plain @click="handleBatchTask" :disabled="selectedServers.length === 0">
          批量执行任务 ({{ selectedServers.length }})
        </el-button>
        <el-button type="default" plain @click="handleBatchMap" :disabled="selectedServers.length === 0">
          批量映射到服务器 ({{ selectedServers.length }})
        </el-button>
        <el-button type="default" plain @click="handleBatchSecurityGroup" :disabled="selectedServers.length === 0">
          开启安全门 ({{ selectedServers.length }})
        </el-button>
        <el-button type="default" plain @click="handleBatchSecurityGroupClose" :disabled="selectedServers.length === 0">
          关闭安全门 ({{ selectedServers.length }})
        </el-button>
      </div>
      <div style="margin-left: auto">
        <el-button type="success" plain @click="handleBatchStart" :disabled="selectedServers.length === 0">
          开机 ({{ selectedServers.length }})
        </el-button>
        <el-button type="danger" plain @click="handleBatchStop" :disabled="selectedServers.length === 0">
          关机 ({{ selectedServers.length }})
        </el-button>
        <el-button type="warning" plain @click="handleBatchRestart" :disabled="selectedServers.length === 0">
          重启 ({{ selectedServers.length }})
        </el-button>
        <el-button type="danger" plain @click="handleBatchTerminate" :disabled="selectedServers.length === 0">
          终止 ({{ selectedServers.length }})
        </el-button>
      </div>
    </div>

    <!-- 表格 -->
    <div class="panel-table">
      <vxe-table
        ref="tableRef"
        :data="filteredData"
        :row-config="{ keyField: 'id', isHover: true }"
        :column-config="{ resizable: true }"
        :loading="tableLoading"
        height="100%"
        @checkbox-change="handleSelectionChange"
        @checkbox-all="handleSelectionChange"
        @toggle-row-expand="handleToggleRowExpand"
      >
        <vxe-column type="checkbox" width="55" fixed="left" />
        <vxe-column type="expand" width="60" title="监控">
          <template #content="{ row }">
            <div class="monitor-sticky">
              <div class="monitor-panel">
                <div class="monitor-head">
                  <div class="left">
                    <div class="title">
                      <span>运行监控</span>
                      <el-button
                        size="small"
                        style="margin-left: 10px"
                        :loading="metricsMap[row.instance_id]?.loading"
                        @click.stop="refreshHostMetrics(row)"
                      >
                        刷新
                      </el-button>
                    </div>
                    <div class="meta">
                      <span class="k">实例：</span>
                      <span class="v">{{ row.instance_id }}</span>
                      <span v-if="metricsMap[row.instance_id]?.data?.updatedAt" class="sep">·</span>
                      <span v-if="metricsMap[row.instance_id]?.data?.updatedAt" class="t">
                        更新时间：{{ metricsMap[row.instance_id]?.data?.updatedAt }}
                      </span>
                    </div>
                  </div>
                </div>

                <el-skeleton v-if="metricsMap[row.instance_id]?.loading && !metricsMap[row.instance_id]?.data" animated>
                  <template #template>
                    <div class="monitor-cards">
                      <div class="m-card" v-for="i in 5" :key="i">
                        <el-skeleton-item variant="text" style="width: 60%; height: 14px" />
                        <el-skeleton-item variant="h3" style="width: 40%; height: 22px; margin-top: 8px" />
                      </div>
                    </div>
                  </template>
                </el-skeleton>

                <el-alert
                  v-else-if="metricsMap[row.instance_id]?.error"
                  type="error"
                  show-icon
                  :title="metricsMap[row.instance_id]?.error"
                />

                <div v-else class="monitor-cards">
                  <div class="m-card" v-for="m in metricsToList(row.instance_id)" :key="m.id">
                    <div class="m-top">
                      <div class="m-label">{{ m.label }}</div>
                      <el-tag v-if="m.display === '-'" size="small" type="info">无数据</el-tag>
                    </div>
                    <div class="m-value">{{ m.display }}</div>
                    <div v-if="m.sub" class="m-sub">{{ m.sub }}</div>
                    <div class="m-time">{{ m.ts ? `采样时间：${m.ts}` : '采样时间：-' }}</div>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </vxe-column>

        <vxe-column field="instance_id" title="ID" width="180" sortable>
          <template #default="{ row }">
            <el-tag style="cursor: pointer" size="small" @click="handleCopy(row.instance_id)" title="点击复制实例ID">
              {{ row.instance_id }}
            </el-tag>
          </template>
        </vxe-column>
        <vxe-column field="name" title="名称" sortable width="160" />
        <vxe-column field="instance.State.Name" title="实例状态" sortable width="120">
          <template #default="{ row }">
            <el-tooltip :content="row.instance?.State?.Name">
              <el-tag :type="getStatusType(row.instance?.State?.Name)" size="small" v-if="row.active">
                {{ getStatusText(row.instance?.State?.Name) }}
              </el-tag>
              <el-tag type="danger" size="small" v-else>已终止</el-tag>
            </el-tooltip>
            <el-button @click="handleRefreshRow(row)" icon="refresh" circle size="small" :loading="row.loading" />
          </template>
        </vxe-column>
        <vxe-column field="ssh_user" title="ssh_user" sortable width="120" />
        <vxe-column field="account_name" title="账户名" width="150" sortable>
          <template #default="{ row }">
            <div class="account-name">
              <div>{{ row.account_name }}</div>
            </div>
          </template>
        </vxe-column>
        <vxe-column field="instance.PublicIpAddress" title="公有IPv4 地址" width="140" show-overflow="tooltip" sortable>
          <template #default="{ row }">
            <el-tag style="cursor: pointer" size="small" @click="handleCopy(row.instance?.PublicIpAddress)" type="primary">
              {{ row.instance?.PublicIpAddress || '-' }}
            </el-tag>
          </template>
        </vxe-column>
        <vxe-column field="instance.PrivateIpAddress" title="私有IPv4 地址" width="140" show-overflow="tooltip" sortable>
          <template #default="{ row }">
            <el-tag style="cursor: pointer" size="small" @click="handleCopy(row.instance?.PrivateIpAddress)" type="primary">
              {{ row.instance?.PrivateIpAddress || '-' }}
            </el-tag>
          </template>
        </vxe-column>
        <vxe-column field="instance.KeyName" title="密钥名称" sortable width="110" />
        <vxe-column field="security_gate" title="安全门" width="100">
          <template #default="{ row }">
            <el-switch v-model="row.has_22" @change="handleSecurityGroupChange(row)" />
          </template>
        </vxe-column>
        <vxe-column field="region" title="地区" width="140">
          <template #default="{ row }">
            {{ getRegionDisplayName(row.region) }}
          </template>
        </vxe-column>
        <vxe-column field="tags" title="标签" min-width="120">
          <template #default="{ row }">
            <el-tag v-for="tag in row.tags" :key="tag">{{ tag }}</el-tag>
          </template>
        </vxe-column>
        <vxe-column field="desc" title="备注" min-width="120">
          <template #default="{ row }">
            <RemarkTag :text="row.desc || row.description" />
          </template>
        </vxe-column>
        <vxe-column field="update_time" title="更新时间" width="150" sortable>
          <template #default="{ row }">
            {{ formatDate(row.update_time) }}
          </template>
        </vxe-column>
        <vxe-column field="instance.InstanceType" title="实例" sortable width="100" />
        <vxe-column field="instance.Architecture" title="架构" sortable width="80" />
        <vxe-column field="memory" title="内存" sortable width="80">
          <template #default="{ row }">
            {{ Math.round((row.typeInfo?.MemoryInfo?.SizeInMiB || 0) / 1024) }}GB
          </template>
        </vxe-column>
        <vxe-column field="core_count" title="核心" sortable width="80">
          <template #default="{ row }">
            {{ row.instance?.CpuOptions?.CoreCount || 0 }}
          </template>
        </vxe-column>
        <vxe-column field="instance.LaunchTime" title="启动时间" sortable width="110">
          <template #default="{ row }">
            <EasyTime :time="row.instance?.LaunchTime" />
          </template>
        </vxe-column>
        <vxe-column field="operations" title="操作" :width="160" fixed="right">
          <template #default="{ row }">
            <div class="operation-buttons">
              <template v-if="row.instance?.State?.Code !== 48">
                <el-button
                  type="success" plain size="small"
                  v-if="row.instance?.State?.Code === 80"
                  @click="handleStart(row)"
                >启动</el-button>
                <el-button
                  type="danger" plain size="small"
                  v-else-if="row.instance?.State?.Code === 16"
                  @click="handleStop(row)"
                >关闭</el-button>
                <el-dropdown @click="handleConfig(row)" split-button type="primary" size="small">
                  配置
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item @click="handleShell(row)">Shell</el-dropdown-item>
                      <el-dropdown-item @click="openEditSecurity(row)">编辑安全组</el-dropdown-item>
                      <el-dropdown-item @click="handleCreateSubnet(row)">新建子网</el-dropdown-item>
                      <el-dropdown-item @click="openEdit(row)">修改</el-dropdown-item>
                      <el-dropdown-item @click="handleSaveTemplate(row)">保存为模板</el-dropdown-item>
                      <el-dropdown-item @click="handleRestart(row)">重启</el-dropdown-item>
                      <el-dropdown-item @click="handleTerminate(row)">终止</el-dropdown-item>
                      <el-dropdown-item @click="handleViewStatus(row)">查看状态</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </template>
            </div>
          </template>
        </vxe-column>
      </vxe-table>
    </div>

    <!-- 修改弹窗 -->
    <el-dialog v-model="editVisible" title="修改主机信息" width="500px">
      <el-form :model="editData" label-width="120px">
        <el-form-item label="名称">
          <el-input v-model="editData.name" clearable />
        </el-form-item>
        <el-form-item label="ssh_user">
          <el-input v-model="editData.ssh_user" clearable />
        </el-form-item>
        <el-form-item label="标签">
          <TagSelector style="width: 200px" v-model="editData.tags" type="cloudHost" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="editData.desc" type="textarea" rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" @click="handleEditSubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 编辑安全组弹窗 -->
    <el-dialog v-model="securityVisible" title="编辑安全组" width="600px">
      <el-form>
        <el-form-item label="安全组">
          <selectSecurityGroup
            style="width: 80%"
            v-model="securityData.security_groups"
            :account-id="securityData.account_id"
            :vpcId="securityData.instance?.VpcId"
            :region="securityData.region"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="securityVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSecuritySubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 批量命令弹窗 -->
    <BatchCommandDialog
      v-model="commandVisible"
      :selected-servers="selectedServers"
      @send-command="handleSendCommand"
    />

    <!-- 批量任务弹窗 -->
    <el-dialog v-model="taskVisible" title="批量执行任务" width="500px">
      <el-form :model="taskData" label-width="120px">
        <el-form-item label="任务名称">
          <selectTask v-model="taskData.task_id" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="taskVisible = false">取消</el-button>
        <el-button type="primary" @click="handleTaskSubmit">确定</el-button>
      </template>
    </el-dialog>

    <hostConfig ref="hostConfigRef" />
    <AddView ref="addRef" @close="loadData" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, reactive } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { VxeTable, VxeColumn, type VxeTableInstance } from 'vxe-table';
import {
  ec2instance,
  mapToServer,
  restartServer,
  startServer,
  stopServer,
  terminateServer,
  updateCloudHost,
} from '@renderer/api';
import { getRegionDisplayName } from '@renderer/utils/aws-regions';
import { formatDate } from '@renderer/utils/date';
import { createCloudHostShellManager, type BatchCommandData } from '@renderer/utils/shellManager';
import EasyTime from '@renderer/components/tooltipEasyTime/index.vue';
import RemarkTag from '@renderer/components/RemarkTag/index.vue';
import TagSelector from '@renderer/components/TagSelector/index.vue';
import selectSecurityGroup from '@renderer/components/selectSecurityGroup/index.vue';
import BatchCommandDialog from '@renderer/views/cloud/host/components/BatchCommandDialog.vue';
import selectTask from '@renderer/components/selectTask/index.vue';
import hostConfig from '@renderer/views/cloud/host/config.vue';
import AddView from '@renderer/views/internalNetworkManagement/add.vue';

const props = defineProps<{
  instanceIds: string[];
}>();

const tableRef = ref<VxeTableInstance>();
const tableLoading = ref(false);
const allData = ref<any[]>([]);
const selectedServers = ref<any[]>([]);
const hostConfigRef = ref<any>();
const addRef = ref<any>();

// 本地过滤条件
const filterName = ref('');
const filterState = ref('');
const activeFilterName = ref('');
const activeFilterState = ref('');

// 先按集群 instanceIds 过滤，再按搜索条件过滤
const filteredData = computed(() => {
  let list = allData.value.filter(h => props.instanceIds.includes(h.instance_id));
  if (activeFilterName.value) {
    const kw = activeFilterName.value.toLowerCase();
    list = list.filter(h => (h.name || '').toLowerCase().includes(kw));
  }
  if (activeFilterState.value) {
    list = list.filter(h => h.instance?.State?.Name === activeFilterState.value);
  }
  return list;
});

const applyFilter = () => {
  activeFilterName.value = filterName.value;
  activeFilterState.value = filterState.value;
};

const resetFilter = () => {
  filterName.value = '';
  filterState.value = '';
  activeFilterName.value = '';
  activeFilterState.value = '';
};

const loadData = async () => {
  tableLoading.value = true;
  try {
    const res = await ec2instance.getList({ size: 1000 });
    allData.value = Array.isArray(res?.list) ? res.list : Array.isArray(res) ? res : [];
  } catch (e: any) {
    ElMessage.error(e?.message || '加载云主机列表失败');
  } finally {
    tableLoading.value = false;
  }
};

onMounted(() => {
  loadData();
});

// ===== 监控相关 =====
type MetricId = 'cpu' | 'mem' | 'disk' | 'netIn' | 'netOut';
type LatestMetric = { id: MetricId; label: string; ts: string | null; value: number | null; display: string; sub?: string };
type HostMetricsData = { updatedAt: string | null; metrics: Record<MetricId, LatestMetric> };
type HostMetricsState = { loading: boolean; error: string; fetchedAt: number; data: HostMetricsData | null };

const metricsMap = reactive<Record<string, HostMetricsState>>({});

const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes < 0) return '-';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let v = bytes, i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
};
const fmtBps = (n: number) => (Number.isFinite(n) && n >= 0 ? `${formatBytes(n)}/s` : '-');
const fmtPct = (v: number) => (Number.isFinite(v) ? `${v.toFixed(2)}%` : '-');
const fmtTs = (ts: string | null): string | null => {
  if (!ts) return null;
  const d = new Date(ts);
  return Number.isFinite(d.getTime()) ? d.toLocaleString() : ts;
};

const ensureMetrics = (id: string): HostMetricsState => {
  if (!metricsMap[id]) metricsMap[id] = { loading: false, error: '', fetchedAt: 0, data: null };
  return metricsMap[id]!;
};

const pickLatest = (raw: any): any => {
  const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : null;
  if (!list) return raw;
  let best: any = null, bestTime = -1;
  for (const it of list) {
    const t = new Date(it?.timestamp as any).getTime();
    if (Number.isFinite(t) && t > bestTime) { bestTime = t; best = it; }
  }
  return best || (list.length ? list[0] : raw);
};

const normalizeMetrics = (raw: any): HostMetricsData => {
  const def = (id: MetricId, label: string): LatestMetric => ({ id, label, ts: null, value: null, display: '-' });
  const d: Record<MetricId, LatestMetric> = {
    cpu: def('cpu', 'CPU 使用率'), mem: def('mem', '内存使用率'),
    disk: def('disk', '磁盘使用率'), netIn: def('netIn', '网络入站'), netOut: def('netOut', '网络出站'),
  };
  const sample = pickLatest(raw);
  const tsText = fmtTs(sample?.timestamp ? String(sample.timestamp) : null);
  const v = sample?.values;
  const cpu = Number(v?.cpu_usage_percent ?? sample?.cpu?.usage_percent);
  if (Number.isFinite(cpu)) d.cpu = { ...d.cpu, ts: tsText, value: cpu, display: fmtPct(cpu) };
  else d.cpu = { ...d.cpu, ts: tsText };
  const memPct = Number(v?.memory_usage_percent ?? sample?.memory?.usage_percent);
  if (Number.isFinite(memPct)) {
    const sub = [Number(sample?.memory?.used_bytes), Number(sample?.memory?.total_bytes)].every(Number.isFinite)
      ? `${formatBytes(sample.memory.used_bytes)} / ${formatBytes(sample.memory.total_bytes)}` : '';
    d.mem = { ...d.mem, ts: tsText, value: memPct, display: fmtPct(memPct), sub: sub || undefined };
  } else d.mem = { ...d.mem, ts: tsText };
  const diskPct = Number(v?.disk_usage_percent ?? sample?.disk?.usage_percent);
  if (Number.isFinite(diskPct)) {
    d.disk = { ...d.disk, ts: tsText, value: diskPct, display: fmtPct(diskPct) };
  } else d.disk = { ...d.disk, ts: tsText };
  const rx = Number(v?.network_rx_bytes_per_sec ?? sample?.network?.rx_bytes_per_sec);
  if (Number.isFinite(rx)) d.netIn = { ...d.netIn, ts: tsText, value: rx, display: fmtBps(rx) };
  else d.netIn = { ...d.netIn, ts: tsText };
  const tx = Number(v?.network_tx_bytes_per_sec ?? sample?.network?.tx_bytes_per_sec);
  if (Number.isFinite(tx)) d.netOut = { ...d.netOut, ts: tsText, value: tx, display: fmtBps(tx) };
  else d.netOut = { ...d.netOut, ts: tsText };
  return { updatedAt: tsText, metrics: d };
};

const fetchMetrics = async (row: any, force = false) => {
  const id = String(row?.instance_id || '');
  if (!id) return;
  const st = ensureMetrics(id);
  if (st.loading) return;
  if (!force && st.fetchedAt && Date.now() - st.fetchedAt < 30_000) return;
  st.loading = true; st.error = '';
  try {
    const res = await ec2instance.getEc2Metrics(id, { statMinutes: 10 });
    st.data = normalizeMetrics(res);
    st.fetchedAt = Date.now();
  } catch (e: any) {
    st.error = e?.message || '获取监控失败';
  } finally {
    st.loading = false;
  }
};

const refreshHostMetrics = (row: any) => fetchMetrics(row, true);

const handleToggleRowExpand = async (params: any) => {
  if (params?.expanded && params.row?.instance_id) {
    ensureMetrics(String(params.row.instance_id));
    await fetchMetrics(params.row);
  }
};

const metricsToList = (instanceId: string): LatestMetric[] => {
  const d = metricsMap[instanceId]?.data;
  if (!d) return [
    { id: 'cpu', label: 'CPU 使用率', ts: null, value: null, display: '-' },
    { id: 'mem', label: '内存使用率', ts: null, value: null, display: '-' },
    { id: 'disk', label: '磁盘使用率', ts: null, value: null, display: '-' },
    { id: 'netIn', label: '网络入站', ts: null, value: null, display: '-' },
    { id: 'netOut', label: '网络出站', ts: null, value: null, display: '-' },
  ];
  return [d.metrics.cpu, d.metrics.mem, d.metrics.disk, d.metrics.netIn, d.metrics.netOut];
};

// ===== 状态辅助 =====
const getStatusType = (s: string) =>
  ({ running: 'success', stopped: 'info', stopping: 'warning', pending: 'warning', 'shutting-down': 'warning', terminated: 'danger', terminating: 'danger', rebooting: 'warning' } as any)[s] || 'info';

const getStatusText = (s: string) =>
  ({ running: '运行中', stopped: '已停止', stopping: '停止中', pending: '启动中', 'shutting-down': '关闭中', terminated: '已终止', terminating: '终止中', rebooting: '重启中' } as any)[s] || s;

// ===== 行操作 =====
const shellManager = createCloudHostShellManager();

const handleShell = (row: any) => shellManager.handleShell(row);

const handleConfig = (row: any) => hostConfigRef.value?.open(row);

const handleStart = async (row: any) => {
  try { await startServer({ instanceIds: [row.instance_id] }); ElMessage.success('命令发送成功'); loadData(); } catch {}
};
const handleStop = async (row: any) => {
  try { await stopServer({ instanceIds: [row.instance_id], aws_account_id: row.aws_account_id }); ElMessage.success('命令发送成功'); loadData(); } catch {}
};
const handleRestart = async (row: any) => {
  try { await restartServer({ instanceIds: [row.instance_id], aws_account_id: row.aws_account_id }); ElMessage.success('命令发送成功'); loadData(); } catch {}
};
const handleTerminate = async (row: any) => {
  try {
    await ElMessageBox.confirm('确定终止该主机吗？', '提示', { type: 'warning' });
    await terminateServer({ instanceIds: [row.instance_id], aws_account_id: row.account_id });
    ElMessage.success('终止成功'); loadData();
  } catch {}
};
const handleRefreshRow = async (row: any) => {
  try {
    row.loading = true;
    const res = await ec2instance.instanceDetail({ instanceId: row?.instance_id });
    if (res && Object.keys(res).length > 0) row.instance = res;
    ElMessage.success('刷新成功');
  } catch { console.error('刷新主机详情失败'); }
  finally { row.loading = false; }
};
const handleSaveTemplate = (row: any) => {
  ElMessageBox.prompt('请输入模板名称', '保存模板', { confirmButtonText: '确定', cancelButtonText: '取消', inputValue: row.name })
    .then(async ({ value }) => { await ec2instance.toTemplate({ id: row.id, name: value }); ElMessage.success('保存成功'); });
};
const handleViewStatus = async (row: any) => {
  tableRef.value?.setRowExpand?.(row, true);
  ensureMetrics(String(row?.instance_id || ''));
  await nextTick();
  await fetchMetrics(row, true);
};
const handleCreateSubnet = (row: any) => addRef.value?.open({ aws_account_id: row.account_id });

// ===== 安全门 =====
const handleSecurityGroupChange = async (row: any) => {
  try {
    if (row.has_22) await ec2instance.enableSsh({ instanceIds: [row.id] });
    else await ec2instance.disableSsh({ instanceIds: [row.id] });
    ElMessage.success(row.has_22 ? '开启成功' : '关闭成功');
  } catch {} finally { loadData(); }
};

const securityVisible = ref(false);
const securityData = ref<any>({});
const openEditSecurity = (row: any) => { securityVisible.value = true; securityData.value = JSON.parse(JSON.stringify(row)); };
const handleSecuritySubmit = async () => {
  try {
    await ec2instance.modifySecurityGroups({ instanceId: securityData.value.id, securityGroupIds: securityData.value.security_groups });
    ElMessage.success('修改成功'); securityVisible.value = false;
  } catch {}
};

// ===== 修改主机信息 =====
const editVisible = ref(false);
const editData = ref<any>({});
const openEdit = (row: any) => { editData.value = { ...row, desc: row?.desc ?? row?.description ?? '' }; editVisible.value = true; };
const handleEditSubmit = async () => {
  if (!String(editData.value.ssh_user ?? '').trim()) { ElMessage.warning('请输入ssh_user'); return; }
  try {
    await updateCloudHost({ ssh_user: editData.value.ssh_user, id: editData.value.id, name: editData.value.name, tags: editData.value.tags, desc: String(editData.value.desc ?? '').trim() });
    editVisible.value = false; loadData();
  } catch {}
};

// ===== 批量操作 =====
const handleSelectionChange = ({ records }: { records: any[] }) => { selectedServers.value = records; };

const commandVisible = ref(false);
const handleBatchCommand = () => {
  if (!selectedServers.value.length) { ElMessage.warning('请先选择要发送命令的云主机'); return; }
  commandVisible.value = true;
};
const handleSendCommand = async (data: { servers: any[]; command: string }) => {
  const batchData: BatchCommandData = {
    servers: data.servers.map(s => ({ id: s.id, name: s.name, instance_id: s.instance_id, instance: s.instance })),
    command: data.command,
  };
  await shellManager.handleSendCommand(batchData);
};

const taskVisible = ref(false);
const taskData = ref({ task_id: '' });
const handleBatchTask = () => {
  if (!selectedServers.value.length) { ElMessage.warning('请先选择要执行任务的云主机'); return; }
  taskVisible.value = true;
};
const handleTaskSubmit = async () => {
  if (!taskData.value.task_id) { ElMessage.warning('请选择任务'); return; }
  try {
    await ec2instance.runTask({ instanceIds: selectedServers.value.map(i => i.id), taskId: taskData.value.task_id });
    ElMessage.success('任务执行成功'); taskVisible.value = false;
  } catch {}
};

const handleBatchMap = async () => {
  await ElMessageBox.confirm('确定映射选中的主机吗？', '提示', { type: 'warning' });
  try {
    await mapToServer({ ids: selectedServers.value.map(i => i.id) });
    ElMessage.success('映射成功'); loadData();
  } catch {}
};
const handleBatchSecurityGroup = async () => {
  await ElMessageBox.confirm('确定批量开启安全门吗？', '提示', { type: 'warning' });
  try {
    await ec2instance.enableSsh({ instanceIds: selectedServers.value.map((i: any) => i.id) });
    ElMessage.success('开启成功');
  } catch {} finally { loadData(); }
};
const handleBatchSecurityGroupClose = async () => {
  await ElMessageBox.confirm('确定批量关闭安全门吗？', '提示', { type: 'warning' });
  try {
    await ec2instance.disableSsh({ instanceIds: selectedServers.value.map((i: any) => i.id) });
    ElMessage.success('关闭成功');
  } catch {} finally { loadData(); }
};
const handleBatchStart = async () => {
  await ElMessageBox.confirm('确定启动选中的主机吗？', '提示', { type: 'warning' });
  try {
    await startServer({ instanceIds: selectedServers.value.map(i => i.instance_id) });
    ElMessage.success('启动成功'); loadData();
  } catch {}
};
const handleBatchStop = async () => {
  await ElMessageBox.confirm('确定停止选中的主机吗？', '提示', { type: 'warning' });
  try {
    await stopServer({ instanceIds: selectedServers.value.map(i => i.instance_id) });
    ElMessage.success('停止成功'); loadData();
  } catch {}
};
const handleBatchRestart = async () => {
  await ElMessageBox.confirm('确定重启选中的主机吗？', '提示', { type: 'warning' });
  try {
    await restartServer({ instanceIds: selectedServers.value.map(i => i.instance_id) });
    ElMessage.success('重启成功'); loadData();
  } catch {}
};
const handleBatchTerminate = async () => {
  await ElMessageBox.confirm('确定终止选中的主机吗？', '提示', { type: 'warning' });
  try {
    await terminateServer({ instanceIds: selectedServers.value.map(i => i.instance_id) });
    ElMessage.success('终止成功'); loadData();
  } catch {}
};

// ===== 复制到剪贴板 =====
const handleCopy = async (text: string) => {
  if (!text) return;
  try { await navigator.clipboard.writeText(text); ElMessage.success('复制到剪贴板'); }
  catch { ElMessage.error('复制失败，请手动复制'); }
};
</script>

<style scoped>
.cloud-hosts-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 10px;
}
.panel-search {
  flex-shrink: 0;
}
.panel-actions {
  flex-shrink: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.panel-table {
  flex: 1;
  overflow: hidden;
  min-height: 0;
}
.operation-buttons {
  display: flex;
  align-items: center;
  gap: 4px;
}
.account-name {
  display: flex;
  align-items: center;
  gap: 4px;
}
.monitor-sticky {
  position: sticky;
  left: 0;
}
.monitor-panel {
  padding: 10px 8px;
  background: #f8fafc;
  border: 1px solid #ebeef5;
  border-radius: 10px;
}
.monitor-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 8px;
}
.monitor-head .title {
  display: flex;
  align-items: center;
  font-weight: 600;
  font-size: 13px;
}
.monitor-head .meta {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}
.monitor-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.m-card {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 10px 14px;
  min-width: 140px;
}
.m-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.m-label {
  font-size: 12px;
  color: #909399;
}
.m-value {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin-top: 4px;
}
.m-sub {
  font-size: 11px;
  color: #909399;
  margin-top: 2px;
}
.m-time {
  font-size: 11px;
  color: #c0c4cc;
  margin-top: 4px;
}
</style>
