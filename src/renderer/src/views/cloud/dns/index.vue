<template>
  <div class="page_client_config dns-container">
    <div class="table_date dns-records">
      <div class="host-search">
        <el-form :inline="true" :model="query" class="demo-form-inline">
          <el-form-item label="账号">
            <SelectAccount v-model="query.id" :accountType="'cloudflare'" type="id" @change="handleAccountChange" />
          </el-form-item>
          <el-form-item label="域名" width="200">
            <el-input style="width: 200px" v-model="query.name" placeholder="请输入域名" clearable />
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
        <!-- <el-input v-model="searchText" placeholder="请输入实例ID或名称" clearable @keyup.enter="handleSearch"></el-input>
        <el-button type="primary" @click="handleSearch">搜索</el-button> -->
      </div>
      <div class="create_btn dns-actions">
        <el-button id="create-dns-btn" type="primary" @click="createDnsHandler">创建域名解析</el-button>
        <el-button id="set-rule-btn" :disabled="selectedDomains.length === 0" @click="openBulkDialog">
          批量设置ssl模式 https模式 waf规则模板({{ selectedDomains.length }})
        </el-button>
        <el-button :disabled="selectedDomains.length === 0" @click="openBatchCertDialog">
          批量申请域名证书({{ selectedDomains.length }})
        </el-button>
      </div>
      <div>
        <el-table
          style="height: calc(100vh - 300px); overflow: auto"
          :data="listData"
          ref="tableRef"
          row-key="id"
          v-loading="tableLoading"
          class="dns-table"
          :expand-row-keys="expandedRows"
          @row-click="handleRowClick"
          @selection-change="onSelectionChange"
        >
          <el-table-column type="selection" width="48" />
          <el-table-column type="expand">
            <template #default="{ row }">
              <!-- :style="{ width: parentTableViewportWidth + 'px' }" -->
              <div class="nested-table-container">
                <div class="nested-search-container">
                  <el-form :inline="true" class="nested-search-form">
                    <el-form-item label="类型">
                      <el-select
                        v-model="getSearchFilter(row.id).type"
                        placeholder="选择类型"
                        clearable
                        size="small"
                        style="width: 100px"
                      >
                        <el-option label="A" value="A"></el-option>
                        <el-option label="AAAA" value="AAAA"></el-option>
                        <el-option label="CNAME" value="CNAME"></el-option>
                        <el-option label="MX" value="MX"></el-option>
                        <el-option label="TXT" value="TXT"></el-option>
                        <el-option label="NS" value="NS"></el-option>
                        <el-option label="PTR" value="PTR"></el-option>
                      </el-select>
                    </el-form-item>
                    <el-form-item label="名称">
                      <el-input
                        v-model="getSearchFilter(row.id).name"
                        placeholder="输入名称"
                        clearable
                        size="small"
                        style="width: 150px"
                      ></el-input>
                    </el-form-item>
                    <el-form-item label="IP">
                      <el-input
                        v-model="getSearchFilter(row.id).content"
                        placeholder="输入IP地址"
                        clearable
                        size="small"
                        style="width: 150px"
                      ></el-input>
                    </el-form-item>
                    <el-form-item>
                      <el-button type="primary" size="small" @click="handleNestedSearch(row.id)">搜索</el-button>
                      <el-button size="small" @click="handleNestedReset(row.id)">重置</el-button>
                    </el-form-item>
                    <el-form-item style="margin-left: 20px">
                      <el-button size="small" type="primary" @click="handleAddDnsRecord(row)">添加DNS记录</el-button>
                    </el-form-item>
                  </el-form>
                </div>
                <!-- :style="{ width: parentTableViewportWidth + 'px' }" -->
                <el-table
                  v-if="row.records && row.records.length > 0"
                  :data="getFilteredRecords(row.id, row.records)"
                  class="nested-table"
                  size="small"
                >
                  <el-table-column prop="id" label="记录ID" width="270" show-overflow-tooltip>
                    <template #default="{ row: record }">
                      <el-tag
                        size="small"
                        style="cursor: pointer"
                        @click="handleCopyInstanceId(record.id)"
                        title="点击复制记录ID"
                      >
                        {{ record.id }}
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="name" label="名称" min-width="200" max-width="240" show-overflow-tooltip>
                    <template #default="{ row: record }">
                      <el-tag
                        size="small"
                        style="cursor: pointer"
                        @click="handleCopyInstanceId(record.name)"
                        title="点击复制记录名称"
                      >
                        {{ record.name }}
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="type" label="类型" min-width="100">
                    <template #default="{ row: record }">
                      <el-tag :type="getRecordTypeColor(record.type)" size="small">
                        {{ record.type }}
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="content" label="IP" min-width="100" show-overflow-tooltip></el-table-column>
                  <el-table-column prop="ttl" label="TTL" width="80"></el-table-column>
                  <el-table-column prop="proxied" label="代理状态" width="80">
                    <template #default="{ row: record }">
                      <el-tag :type="record.proxied ? 'success' : 'info'" size="small">
                        {{ record.proxied ? '已代理' : '未代理' }}
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="priority" label="优先级" width="80" v-if="hasRecordWithPriority(row.records)">
                    <template #default="{ row: record }">
                      {{ record.priority || '-' }}
                    </template>
                  </el-table-column>
                  <el-table-column prop="created_on" label="创建时间" width="160">
                    <template #default="{ row: record }">
                      {{ new Date(record.created_on).toLocaleString() }}
                    </template>
                  </el-table-column>
                  <el-table-column prop="modified_on" label="更新时间" width="160">
                    <template #default="{ row: record }">
                      {{ new Date(record.modified_on).toLocaleString() }}
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="200" fixed="right">
                    <template #default="{ row: record }">
                      <div class="dns-operation-buttons">
                        <el-button type="default" plain size="small" @click="handleEditDnsRecord(row, record)"
                          >编辑</el-button
                        >
                        <el-button type="danger" plain size="small" @click="handleDeleteDnsRecord(row, record)"
                          >删除</el-button
                        >
                      </div>
                    </template>
                  </el-table-column>
                </el-table>
                <div v-else class="no-records">
                  <!-- <el-empty description="暂无DNS记录" :image-size="20"></el-empty> -->
                  <div>暂无DNS记录</div>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="account_id" label="账号ID" width="100" />
          <el-table-column prop="name" label="域名" width="140">
            <template #default="{ row }">
              <el-tag
                style="cursor: pointer"
                size="small"
                @click="handleCopyInstanceId(row.name)"
                title="点击复制实例ID"
              >
                {{ row.name }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="name_servers" label="服务器名称" min-width="170">
            <template #default="{ row }">
              <div style="display: flex; flex-wrap: wrap; gap: 5px">
                <el-tag v-for="item in row.name_servers" :key="item" @click="handleCopyInstanceId(item)">
                  {{ item }}
                </el-tag>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="original_name_servers" label="原始服务器名称" min-width="200">
            <template #default="{ row }">
              <div style="display: flex; flex-wrap: wrap; gap: 5px">
                <el-tag v-for="item in row.original_name_servers" :key="item" @click="handleCopyInstanceId(item)">
                  {{ item }}
                </el-tag>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="id" label="id" min-width="270" show-overflow-tooltip>
            <template #default="{ row }">
              <el-tag style="cursor: pointer" size="small" @click="handleCopyInstanceId(row.id)" title="点击复制实例ID">
                {{ row.id }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="cfid" label="cfid" min-width="270" show-overflow-tooltip>
            <template #default="{ row }">
              <el-tag
                style="cursor: pointer"
                size="small"
                @click="handleCopyInstanceId(row.cfid)"
                title="点击复制实例ID"
              >
                {{ row.cfid }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="account_name" label="账户名" width="140">
            <template #default="{ row }">
              <el-tag
                style="cursor: pointer"
                size="small"
                @click="handleCopyInstanceId(row.account_name)"
                title="点击复制实例ID"
              >
                {{ row.account_name }}
              </el-tag>
            </template>
          </el-table-column>

          <el-table-column prop="status" label="是否可用" width="85">
            <template #default="{ row }">
              <el-tag :type="row.status == 'active' ? 'success' : 'danger'">
                {{ row.status == 'active' ? '可用' : '不可用' }}
              </el-tag>
            </template>
          </el-table-column>

          <el-table-column prop="create_time" label="注册时间" min-width="110">
            <template #default="{ row }">
              {{ new Date(Number(row.create_time)).toLocaleString() }}
            </template>
          </el-table-column>
          <el-table-column prop="update_time" label="更新时间" min-width="110">
            <template #default="{ row }">
              {{ new Date(Number(row.update_time)).toLocaleString() }}
            </template>
          </el-table-column>
          <el-table-column prop="type" label="SSL模式" width="100">
            <template #default="{ row }">
              <div style="display: flex; align-items: center; gap: 8px" @click.stop @mousedown.stop>
                <!-- <el-tag size="small">{{ getSslModeLabel(row.ssl_mode ?? row.type) }}</el-tag> -->
                <el-select
                  v-model="sslModeMap[row.id]"
                  placeholder="选择模式"
                  size="small"
                  @change="val => setSslModeHandler(row, val)"
                  @click.stop
                  @mousedown.stop
                  style="width: 120px"
                >
                  <el-option label="灵活" value="flexible" />
                  <el-option label="完全" value="full" />
                  <el-option label="严格" value="strict" />
                  <el-option label="源拉取" value="origin_pull" />
                  <el-option label="关闭" value="off" />
                </el-select>
              </div>
            </template> </el-table-column
          ><el-table-column prop="ssl_automatic_mode" label="HTTPS" width="80">
            <template #default="{ row }">
              <div style="display: flex; align-items: center; gap: 8px" @click.stop @mousedown.stop>
                <!-- <el-tag :type="httpsSwitchMap[row.id] ? 'success' : 'info'" size="small">
                  {{ httpsSwitchMap[row.id] ? '已开启' : '未开启' }}
                </el-tag> -->
                <el-switch
                  v-model="httpsSwitchMap[row.id]"
                  inline-prompt
                  active-text="开启"
                  inactive-text="关闭"
                  @change="val => switchHttpsHandler(row, val)"
                  @click.stop
                  @mousedown.stop
                />
              </div>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="560" fixed="right">
            <template #default="{ row }">
              <div class="dns-operation-buttons">
                <el-button type="primary" plain size="small" @click.stop="openWafRuleSetDrawer(row)"
                  >WAF规则集</el-button
                >
                <el-button type="primary" plain size="small" @click.stop="openClientCertDialog(row)"
                  >创建客户端证书</el-button
                >
                <el-button type="primary" plain size="small" @click.stop="openCertStatusDialog(row)"
                  >查看证书状态</el-button
                >
                <el-button
                  type="success"
                  plain
                  size="small"
                  :loading="certApplyingMap[row.id]"
                  @click.stop="applyCertForRow(row, true)"
                  >申请证书</el-button
                >
                <el-button
                  type="warning"
                  plain
                  size="small"
                  :loading="certApplyingMap[row.id]"
                  @click.stop="applyCertForRow(row, false)"
                  >关闭证书</el-button
                >
                <el-button
                  v-if="row.status == 'active'"
                  type="danger"
                  plain
                  size="small"
                  @click.stop="clearCacheHandler(row)"
                  >清缓存</el-button
                >
                <el-button type="danger" plain size="small" @click.stop="handleDeleteDomain(row)">删除</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页器 -->
      <el-pagination
        class="dns-pagination"
        style="margin-top: 10px"
        v-model:currentPage="query.page"
        v-model:page-size="query.size"
        :total="total"
        background
        layout="->,total, sizes, prev, pager, next, jumper"
        :page-sizes="[10, 20, 30, 50]"
        @change="getData"
      />
    </div>
  </div>
  <editDns ref="editDnsRef" @close="getCloseCallBack" />
  <detailDns ref="detailDnsRef" />
  <DnsRecordDialog
    v-model:visible="dnsRecordDialogVisible"
    :params="dnsRecordDialogParams"
    :edit-data="dnsRecordEditData"
    @submit="handleDnsRecordSubmit"
  />

  <!-- WAF规则集侧边弹窗组件 -->
  <WafRuleSetDrawer v-model:visible="wafRuleSetDrawerVisible" :domain="currentDomain" @changed="getData" />
  <ClientCertDialog
    v-model:visible="clientCertDialogVisible"
    :domain="clientCertDomain"
    @created="onClientCertCreated"
  />

  <BulkRuleSetDialog v-model:visible="bulkDialogVisible" :domains="selectedDomains" @submitted="onBulkSubmitted" />
  <BatchCertDialog v-model:visible="batchCertDialogVisible" :domains="selectedDomains" @submitted="onBatchCertSubmitted" />
  <CertStatusDialog v-model:visible="certStatusDialogVisible" :domain="certStatusDomain" />

  <!-- WAF规则集配置弹窗由组件内部管理，这里移除内联弹窗 -->
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, watch, nextTick } from 'vue';
// import { useElementWidth } from '@/utils/useElementWidth';
// import { formatTime } from '@/utils';
import editDns from './edit.vue';
import detailDns from './detail.vue';
import DnsRecordDialog from './DnsRecordDialog.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
// import { getDnsList, deleteDns } from '@/api';
import { cloudflare, cfRules } from '@/api/index';
import SelectAccount from '@/components/selectAccount/index.vue';
import { searchParams } from '@/utils';
import WafRuleSetDrawer from './comps/WafRuleSetDrawer.vue';
import ClientCertDialog from './comps/ClientCertDialog.vue';
import BulkRuleSetDialog from './comps/BulkRuleSetDialog.vue';
import BatchCertDialog from './comps/BatchCertDialog.vue';
import CertStatusDialog from './comps/CertStatusDialog.vue';
import type { DnsDomain, DnsRecord, DnsRecordForm, DnsRecordDialogParams } from '@/types/dns';
import type { Param } from '@/types/indexApi';
import { bindElTableDragScroll } from '@/utils/dragScroll';
import type { DragCleanupFunction } from '@/types/typeTeam/table-drag';

const tableRef = ref();
let tableDragCleanup: DragCleanupFunction | undefined;
// // 监听父表视口（滚动容器）宽度，并实时应用给子表
// const parentViewportEl = ref<HTMLElement | null>(null);
// const { width: parentTableViewportWidth } = useElementWidth(parentViewportEl);
const tableLoading = ref(false);
const total = ref(0);
// const searchName = ref('');
const query = ref({
  page: 1,
  size: 10,
  name: '',
  id: '',
});
const editDnsRef = ref();
const detailDnsRef = ref();
const listData = ref<DnsDomain[]>([]);
const expandedRows = ref<string[]>([]);
const selectedDomains = ref<DnsDomain[]>([]);
const bulkDialogVisible = ref(false);

// DNS记录弹窗相关
const dnsRecordDialogVisible = ref(false);
const dnsRecordDialogParams = ref<DnsRecordDialogParams>();
const dnsRecordEditData = ref<DnsRecord>();

// 嵌套搜索过滤器接口
interface NestedSearchFilter {
  type: string;
  name: string;
  content: string;
}

// 每个域名的搜索过滤器
const nestedSearchFilters = ref<Record<string, NestedSearchFilter>>({});
// 每个域名的过滤后记录
const filteredRecordsMap = ref<Record<string, DnsRecord[]>>({});

// WAF规则集相关数据
const wafRuleSetDrawerVisible = ref(false);
// const wafRuleSetLoading = ref(false);
// const wafRuleSetList = ref<any[]>([]);
const currentDomain = ref<DnsDomain | null>(null);

// 客户端证书弹窗相关
const clientCertDialogVisible = ref(false);
const clientCertDomain = ref<DnsDomain | null>(null);
// WAF规则集表单相关
// const wafRuleSetFormVisible = ref(false);
// const wafRuleSetFormMode = ref<'add' | 'edit'>('add');
// const wafRuleSetFormRef = ref();
// const wafRuleSetForm = ref({
//   id: '',
//   name: '',
//   description: '',
//   status: 'active',
// });

// const wafRuleSetFormRules = {
//   name: [{ required: true, message: '请输入规则集名称', trigger: 'blur' }],
//   description: [{ required: true, message: '请输入规则集描述', trigger: 'blur' }],
//   status: [{ required: true, message: '请选择状态', trigger: 'change' }],
// };
// 处理账号选择变化
const handleAccountChange = (selectedAccount: Record<string, any>) => {
  if (selectedAccount) {
    console.log('选中的账号:', selectedAccount);
    // 可以在这里处理账号选择后的逻辑
    handleSearchClick();
  }
};
const handleSearchClick = () => {
  query.value.page = 1;
  getData();
};

const onSelectionChange = (rows: DnsDomain[]) => {
  selectedDomains.value = rows;
};
const openBulkDialog = () => {
  if (selectedDomains.value.length === 0) return;
  const ids = Array.from(new Set(selectedDomains.value.map(d => String(d.account_id))));
  if (ids.length !== 1) {
    ElMessage.error('请选择同一账号下的域名进行批量设置');
    return;
  }
  bulkDialogVisible.value = true;
};
const onBulkSubmitted = () => {
  bulkDialogVisible.value = false;
  setTimeout(() => {
    getData();
  }, 800);
};

const batchCertDialogVisible = ref(false);
const certStatusDialogVisible = ref(false);
const certStatusDomain = ref<DnsDomain | null>(null);

const openBatchCertDialog = () => {
  const ids = Array.from(new Set(selectedDomains.value.map(d => String(d.account_id))));
  if (ids.length !== 1) {
    ElMessage.error('请选择同一账号下的域名');
    return;
  }
  batchCertDialogVisible.value = true;
};
const onBatchCertSubmitted = () => {
  batchCertDialogVisible.value = false;
};

const openCertStatusDialog = (row: DnsDomain) => {
  certStatusDomain.value = row;
  certStatusDialogVisible.value = true;
};

// key 为 domain.id，记录单行证书操作的加载状态
const certApplyingMap = ref<Record<string, boolean>>({});

const applyCertForRow = async (row: DnsDomain, enabled: boolean) => {
  certApplyingMap.value[row.id] = true;
  try {
    await cloudflare.batchApplyCertificate({
      account_id: row.account_id,
      enabled,
      zone_ids: [row.id],
    });
    ElMessage.success(enabled ? '证书申请成功' : '证书已关闭');
  } catch {
    ElMessage.error(enabled ? '证书申请失败' : '关闭证书失败');
  } finally {
    certApplyingMap.value[row.id] = false;
  }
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

// const getSslModeLabel = (mode?: string) => {
//   const map: Record<string, string> = {
//     flexible: '灵活',
//     full: '完全',
//     strict: '严格',
//     origin_pull: '源拉取',
//   };
//   return (mode && map[mode]) || mode || '-';
// };

/**
 * 获取域名解析列表数据
 */
const getData = () => {
  getList();
};

/**
 * 获取域名解析列表
 */
const getList = async () => {
  tableLoading.value = true;
  try {
    const params = searchParams({ ...query.value });
    const updatedParams = Object.fromEntries(
      Object.entries(params).map(([key, value]) => (key === 'id' ? ['account_id', value] : [key, value]))
    );
    // const response = await getDnsList({ params });
    const response = await cloudflare.getList(updatedParams);
    listData.value = response.list || [];
    total.value = response.total;

    // 初始化每个域的SSL模式选中值与HTTPS开关状态
    sslModeMap.value = {};
    httpsSwitchMap.value = {};
    (listData.value || []).forEach((domain: any) => {
      const mode = domain?.ssl_automatic_mode ?? domain?.ssl_automatic_mode ?? '';
      if (mode) {
        sslModeMap.value[domain.id] = mode;
      }
      const httpsOn = domain?.always_use_https === 'on' || domain?.always_use_https === true;
      httpsSwitchMap.value[domain.id] = !!httpsOn;
    });
  } catch (error) {
    console.error('获取域名解析列表失败:', error);
  } finally {
    tableLoading.value = false;
  }
};
const handleResetClick = () => {
  query.value.page = 1;
  query.value.name = '';
  query.value.id = '';
  getData();
};
/**
 * 创建域名解析
 */
const createDnsHandler = () => {
  // ElMessage.warning('暂不支持创建');
  editDnsRef.value.open();
};

/**
 * 修改域名解析
 * @param row 域名解析记录
 */
// const updateDnsHandler = (row: DnsDomain) => {
//   editDnsRef.value.open(row);
// };

/**
 * 删除域名解析记录
 * @param id 记录ID
 */
// const handleDelete = async (id: number) => {
//   await ElMessageBox.confirm('确定要删除吗?', '删除提示', {
//     confirmButtonText: '确定',
//     cancelButtonText: '取消',
//     type: 'warning',
//   });

//   try {
//     await deleteDns(id);
//     ElMessage.success('删除成功');
//     getData();
//   } catch (error) {}
// };

/**
 * 编辑页面关闭回调
 */
const getCloseCallBack = () => {
  getData();
};
/**
 * 复制实例ID到剪贴板
 * @param instanceId 实例ID
 */
const handleCopyInstanceId = async (instanceId: string) => {
  try {
    await navigator.clipboard.writeText(instanceId);
    ElMessage.success('实例ID已复制到剪贴板');
  } catch {
    // 降级方案：使用传统的复制方法
    const textArea = document.createElement('textarea');
    textArea.value = instanceId;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('实例ID已复制到剪贴板');
    } catch (fallbackError) {
      ElMessage.error('复制失败，请手动复制');
      console.error('复制失败:', fallbackError);
    } finally {
      document.body.removeChild(textArea);
    }
  }
};
/**
 * 查看域名详情
 * @param row 域名记录
 */
// const handleDetail = (row: DnsDomain) => {
//   detailDnsRef.value.open(row);
// };

/**
 * 处理表格行点击事件
 * @param row 点击的行数据
 */
const handleRowClick = (row: DnsDomain) => {
  const rowId = row.id;
  const index = expandedRows.value.indexOf(rowId);

  if (index > -1) {
    // 如果已展开，则收起
    expandedRows.value.splice(index, 1);
  } else {
    // 如果未展开，则展开
    expandedRows.value.push(rowId);
  }
};

/**
 * 获取指定域名的搜索过滤器
 * @param domainId 域名ID
 * @returns 搜索过滤器
 */
const getSearchFilter = (domainId: string): NestedSearchFilter => {
  if (!nestedSearchFilters.value[domainId]) {
    nestedSearchFilters.value[domainId] = {
      type: '',
      name: '',
      content: '',
    };
  }
  return nestedSearchFilters.value[domainId];
};

/**
 * 获取过滤后的DNS记录
 * @param domainId 域名ID
 * @param records 原始记录列表
 * @returns 过滤后的记录列表
 */
const getFilteredRecords = (domainId: string, records: DnsRecord[]): DnsRecord[] => {
  // 如果有缓存的过滤结果，直接返回
  if (filteredRecordsMap.value[domainId]) {
    return filteredRecordsMap.value[domainId];
  }
  // 否则返回原始记录
  return records;
};

/**
 * 处理嵌套搜索
 * @param domainId 域名ID
 */
const handleNestedSearch = (domainId: string) => {
  const filter = getSearchFilter(domainId);
  const domain = listData.value.find(d => d.id === domainId);

  if (!domain || !domain.records) {
    return;
  }

  let filteredRecords = domain.records;

  // 根据类型过滤
  if (filter.type) {
    filteredRecords = filteredRecords.filter(record => record.type.toLowerCase() === filter.type.toLowerCase());
  }

  // 根据名称过滤
  if (filter.name) {
    filteredRecords = filteredRecords.filter(record => record.name.toLowerCase().includes(filter.name.toLowerCase()));
  }

  // 根据内容(IP)过滤
  if (filter.content) {
    filteredRecords = filteredRecords.filter(record =>
      record.content.toLowerCase().includes(filter.content.toLowerCase())
    );
  }

  // 更新过滤结果
  filteredRecordsMap.value[domainId] = filteredRecords;
};

/**
 * 重置嵌套搜索
 * @param domainId 域名ID
 */
const handleNestedReset = (domainId: string) => {
  // 重置搜索条件
  nestedSearchFilters.value[domainId] = {
    type: '',
    name: '',
    content: '',
  };

  // 清除过滤结果，显示所有记录
  delete filteredRecordsMap.value[domainId];
};

/**
 * 处理添加DNS记录
 * @param domain 域名数据
 */
const handleAddDnsRecord = (domain: DnsDomain) => {
  // 这里需要根据实际情况获取account_id，暂时使用domain的相关字段
  dnsRecordDialogParams.value = {
    account_id: domain.account_id,
    zone_id: domain.id,
  };
  dnsRecordEditData.value = undefined;
  dnsRecordDialogVisible.value = true;
};

/**
 * 处理编辑DNS记录
 * @param domain 域名数据
 * @param record DNS记录数据
 */
const handleEditDnsRecord = (domain: DnsDomain, record: DnsRecord) => {
  dnsRecordDialogParams.value = {
    account_id: domain.account_id,
    zone_id: domain.id,
    record_id: record.id,
  };
  dnsRecordEditData.value = record;
  dnsRecordDialogVisible.value = true;
};

/**
 * 处理DNS记录提交
 * @param data 提交的数据
 */
const handleDnsRecordSubmit = (data: DnsRecordForm & DnsRecordDialogParams) => {
  console.log('提交DNS记录数据:', data);

  // 确保对应域名保持展开状态
  const zoneId = data.zone_id;
  if (zoneId && !expandedRows.value.includes(zoneId)) {
    expandedRows.value.push(zoneId);
  }

  // 等待3秒后刷新数据
  setTimeout(() => {
    getData();
  }, 3000);
};

/**
 * 删除域名
 * @param row 域名信息
 */
const handleDeleteDomain = async (row: DnsDomain) => {
  try {
    await ElMessageBox.confirm(`确定要删除域 "${row.name}" 吗？此操作不可撤销。`, '删除确认', {
      confirmButtonText: '确定删除',
      cancelButtonText: '取消',
      type: 'warning',
      confirmButtonClass: 'el-button--danger',
    });

    const params: Param.cloudflareDeleteDomainReq = {
      account_id: Number(row.account_id),
      domain_id: row.id,
    };

    await cloudflare.deleteDomain(params);
    ElMessage.success('域名删除成功');

    // 等待一段时间后刷新数据，避免后端延迟导致列表未更新
    setTimeout(() => {
      getData();
    }, 1000);
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除域名失败:', error);
      ElMessage.error('删除域名失败');
    }
  }
};

/**
 * 处理DNS记录删除
 * @param domain 域名信息
 * @param record DNS记录信息
 */
const handleDeleteDnsRecord = async (domain: DnsDomain, record: DnsRecord) => {
  try {
    await ElMessageBox.confirm(`确定要删除DNS记录 "${record.name}" (${record.type}) 吗？此操作不可撤销。`, '删除确认', {
      confirmButtonText: '确定删除',
      cancelButtonText: '取消',
      type: 'warning',
      confirmButtonClass: 'el-button--danger',
    });

    const deleteData = {
      account_id: Number(domain.account_id),
      zone_id: domain.id,
      record_id: record.id,
    };

    await cloudflare.deleteDnsRecord(deleteData);
    ElMessage.success('DNS记录删除成功');

    // 确保对应域名保持展开状态
    const zoneId = domain.id;
    if (zoneId && !expandedRows.value.includes(zoneId)) {
      expandedRows.value.push(zoneId);
    }

    // 等待3秒后刷新数据
    setTimeout(() => {
      getData();
    }, 3000);
  } catch (error) {
    if (error !== 'cancel') {
      console.error('DNS记录删除失败:', error);
      ElMessage.error('DNS记录删除失败');
    }
  }
};

/**
 * 检查DNS记录列表中是否有包含优先级字段的记录
 * @param records DNS记录列表
 * @returns 是否有优先级字段
 */
const hasRecordWithPriority = (records: DnsRecord[]): boolean => {
  return records.some(record => record.priority !== undefined && record.priority !== null);
};

const sslModeMap = ref<Record<string, string>>({});
const httpsSwitchMap = ref<Record<string, boolean>>({});

const setSslModeHandler = async (domain: any, mode: string) => {
  if (!domain?.account_id || !domain?.id) {
    ElMessage.error('缺少必要的域名信息');
    return;
  }
  try {
    tableLoading.value = true;
    await cloudflare.setSslMode({ account_id: Number(domain.account_id), zone_id: domain.id, mode });
    ElMessage.success('SSL模式已更新');
    getData();
  } catch (error) {
    console.error('更新SSL模式失败:', error);
    ElMessage.error('更新SSL模式失败');
  } finally {
    tableLoading.value = false;
  }
};

const toggleHttpsHandler = async (domain: any, value: 'on' | 'off') => {
  if (!domain?.account_id || !domain?.id) {
    ElMessage.error('缺少必要的域名信息');
    return;
  }
  try {
    tableLoading.value = true;
    await cloudflare.toggleHttps({ account_id: Number(domain.account_id), zone_id: domain.id, value });
    ElMessage.success(value === 'on' ? '已开启HTTPS' : '已关闭HTTPS');
    getData();
  } catch (error) {
    console.error('切换HTTPS失败:', error);
    ElMessage.error('切换HTTPS失败');
  } finally {
    tableLoading.value = false;
  }
};

const clearCacheHandler = async (domain: any) => {
  if (!domain?.account_id || !domain?.id) {
    ElMessage.error('缺少必要的域名信息');
    return;
  }
  try {
    tableLoading.value = true;
    await cloudflare.clearCache({ account_id: Number(domain.account_id), zone_id: domain.id });
    ElMessage.success('缓存已清除');
  } catch (error) {
    console.error('清除缓存失败:', error);
    ElMessage.error('清除缓存失败');
  } finally {
    tableLoading.value = false;
  }
};

// 打开客户端证书创建弹窗
const openClientCertDialog = (domain: DnsDomain) => {
  clientCertDomain.value = domain;
  clientCertDialogVisible.value = true;
};

// 客户端证书创建成功回调
const onClientCertCreated = () => {
  ElMessage.success('客户端证书创建成功');
  clientCertDialogVisible.value = false;
  clientCertDomain.value = null;
  setTimeout(() => {
    getData();
  }, 1500);
};
const switchHttpsHandler = async (domain: any, isOn: boolean) => {
  await toggleHttpsHandler(domain, isOn ? 'on' : 'off');
};

// WAF规则集相关方法
const openWafRuleSetDrawer = async (domain: DnsDomain) => {
  currentDomain.value = domain;
  wafRuleSetDrawerVisible.value = true;
};

// const handleWafDrawerClose = () => {
//   wafRuleSetDrawerVisible.value = false;
//   currentDomain.value = null;
//   wafRuleSetList.value = [];
// };

// const getWafRuleSetList = async () => {
//   if (!currentDomain.value) return;

//   wafRuleSetLoading.value = true;
//   try {
//     const params: Param.cfRulesGetListReq = {
//       zone_id: currentDomain.value.id,
//       account_id: currentDomain.value.account_id,
//     };
//     const response = await cfRules.getList(params);
//     wafRuleSetList.value = response.data || [];
//   } catch (error) {
//     console.error('获取WAF规则集列表失败:', error);
//     ElMessage.error('获取WAF规则集列表失败');
//   } finally {
//     wafRuleSetLoading.value = false;
//   }
// };

// const refreshWafRuleSetList = () => {
//   getWafRuleSetList();
// };

// const openWafRuleSetForm = (mode: 'add' | 'edit', row?: any) => {
//   wafRuleSetFormMode.value = mode;
//   if (mode === 'edit' && row) {
//     wafRuleSetForm.value = {
//       id: row.id,
//       name: row.name,
//       description: row.description,
//       status: row.status,
//     };
//   } else {
//     wafRuleSetForm.value = {
//       id: '',
//       name: '',
//       description: '',
//       status: 'active',
//     };
//   }
//   wafRuleSetFormVisible.value = true;
// };

// const handleWafFormClose = () => {
//   wafRuleSetFormVisible.value = false;
//   wafRuleSetFormRef.value?.resetFields();
// };

// const submitWafRuleSetForm = async () => {
//   if (!wafRuleSetFormRef.value) return;

//   try {
//     await wafRuleSetFormRef.value.validate();

//     const params: Param.cfRulesSetRuleSetReq = {
//       zone_id: currentDomain.value?.id,
//       account_id: currentDomain.value?.account_id,
//       rule: {
//         id: wafRuleSetForm.value.id,
//         name: wafRuleSetForm.value.name,
//         description: wafRuleSetForm.value.description,
//         status: wafRuleSetForm.value.status,
//       },
//     };

//     await cfRules.setRuleSet(params);
//     ElMessage.success(wafRuleSetFormMode.value === 'add' ? '添加成功' : '更新成功');
//     handleWafFormClose();
//     await refreshWafRuleSetList();
//   } catch (error) {
//     console.error('提交WAF规则集失败:', error);
//     ElMessage.error('提交失败');
//   }
// };

// const deleteWafRuleSet = async (row: any) => {
//   try {
//     await ElMessageBox.confirm('确定要删除这个WAF规则集吗？', '提示', {
//       confirmButtonText: '确定',
//       cancelButtonText: '取消',
//       type: 'warning',
//     });

//     const params: Param.cfRulesDeleteRuleSetReq = {
//       zone_id: currentDomain.value?.id,
//       account_id: currentDomain.value?.account_id,
//       rulesetId: row.id,
//     };

//     await cfRules.deleteRuleSet(params);
//     ElMessage.success('删除WAF规则集成功');
//     await getWafRuleSetList();
//   } catch (error) {
//     if (error !== 'cancel') {
//       console.error('删除WAF规则集失败:', error);
//       ElMessage.error('删除WAF规则集失败');
//     }
//   }
// };

onMounted(async () => {
  getData();
  // // 绑定父表滚动容器（Element Plus: .el-table__body-wrapper）
  // const tableEl = (tableRef.value && (tableRef.value.$el as HTMLElement)) || null;
  // const bodyWrapper = tableEl ? (tableEl.querySelector('.el-table__body-wrapper') as HTMLElement | null) : null;
  // parentViewportEl.value = bodyWrapper;
  await nextTick();
  const tableEl = (tableRef.value && (tableRef.value.$el as HTMLElement)) || null;
  if (tableEl) {
    tableDragCleanup =
      bindElTableDragScroll(tableEl, {
        longPressDelay: 200,
        dragSpeed: 1,
        excludeSelectors: [
          'button',
          'input',
          'select',
          'textarea',
          'a',
          '.el-button',
          '.el-input',
          '.el-select',
          '.el-switch',
          '.el-tag',
          '.nested-table-container',
          '.nested-search-container',
          '.nested-table',
        ],
      }) || undefined;
  }
});

onUnmounted(() => {
  if (tableDragCleanup) {
    tableDragCleanup();
  }
});
</script>

<style lang="scss" scoped>
.page_client_config {
  .table_date {
    .create_btn {
      display: flex;
      align-items: center;
      margin-bottom: 20px;
    }
  }
}

// 嵌套表格样式
.nested-table-container {
  padding: 10px;
  background-color: #f8f9fa;
  border-radius: 8px;
  margin-top: -7px;

  .nested-table-title {
    margin: 0 0 15px 0;
    color: #409eff;
    font-size: 16px;
    font-weight: 600;
  }

  .nested-search-container {
    // margin-bottom: 15px;
    padding: 5px;
    // background-color: #ffffff;
    // border-radius: 6px;
    // border: 1px solid #e4e7ed;

    .nested-search-form {
      display: flex;
      margin: 0;

      .el-form-item {
        margin-bottom: 0;
        margin-right: 15px;

        &:last-child {
          margin-right: 0;
        }
      }

      .el-form-item__label {
        font-size: 12px;
        color: #606266;
      }
    }
  }

  .nested-table {
    width: 100%;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    // 避免固定列因外层裁剪失效，保留内部滚动容器控制滚动
    overflow: hidden;
    height: auto;
    // min-height: 300px;

    :deep(.el-table__header) {
      background-color: #fff;
    }

    :deep(.el-table__row) {
      background-color: #ffffff;

      &:hover {
        background-color: #f5f7fa;
      }
    }

    :deep(.el-table__body-wrapper) {
      max-height: 410px;
      overflow-y: auto;
      // 横向滚动由 Element Plus 控制，此处不强制隐藏
    }
  }
}

.no-records {
  text-align: center;
  background-color: #f8f9fa;
  border-radius: 8px;
  margin: 15px 0;
  // margin: -20px 0;
  max-height: 200px;
}

// 主表格行点击样式
.dns-table {
  :deep(.el-table__row) {
    cursor: pointer;

    &:hover {
      background-color: #f5f7fa;
    }
  }

  :deep(.el-table__expand-icon) {
    color: #409eff;
  }

  // 主表body拖拽样式
  :deep(.el-table__body-wrapper),
  :deep(.el-table__inner-wrapper),
  :deep(.dns-table) {
    cursor: grab;

    &.dragging {
      cursor: grabbing;
      user-select: none;
    }
  }
}
</style>
