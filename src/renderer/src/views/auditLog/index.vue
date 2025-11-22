<template>
  <div class="audit-log">
    <el-form :inline="true" :model="queryForm" class="search-form">
      <el-form-item label="用户名">
        <el-input v-model="queryForm.username" placeholder="请输入用户名" clearable style="width: 180px" />
      </el-form-item>
      <el-form-item label="方法">
        <el-select v-model="queryForm.method" placeholder="请选择方法" clearable style="width: 140px">
          <el-option label="GET" value="GET" />
          <el-option label="POST" value="POST" />
          <el-option label="PUT" value="PUT" />
          <el-option label="DELETE" value="DELETE" />
        </el-select>
      </el-form-item>
      <el-form-item label="路径">
        <el-input v-model="queryForm.path" placeholder="请输入路径" clearable style="width: 240px" />
      </el-form-item>
      <el-form-item label="IP">
        <el-input v-model="queryForm.ip" placeholder="请输入IP" clearable style="width: 160px" />
      </el-form-item>
      <el-form-item label="是否成功">
        <el-select v-model="queryForm.success" placeholder="全部" clearable style="width: 120px">
          <el-option label="是" :value="true" />
          <el-option label="否" :value="false" />
        </el-select>
      </el-form-item>
      <el-form-item label="时间">
        <el-date-picker
          v-model="dateRange"
          type="datetimerange"
          range-separator="至"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          style="width: 380px"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch(true)">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button type="danger" @click="handleBatchDelete" :loading="batchDeleteLoading" style="margin-left: 15px"
          >批量删除 ({{ selectedIds.length }})</el-button
        >
      </el-form-item>
    </el-form>

    <el-table
      :data="tableData"
      v-loading="loading"
      style="height: calc(100vh - 300px); overflow: auto"
      @selection-change="handleSelectionChange"
      :row-key="row => row.audit_log_id"
    >
      <el-table-column type="selection" width="48" />
      <el-table-column prop="audit_log_id" label="ID" width="80" />
      <el-table-column prop="username" label="用户名" />
      <el-table-column label="方法" min-width="100">
        <template #default="{ row }">
          <el-tag :type="methodTagType(row.method)">{{ row.method }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="path" label="路径" min-width="200">
        <template #default="{ row }">
          <el-tag style="cursor: pointer" size="small" @click="handleCopyInstanceId(row.path)" title="点击复制路径">
            {{ row.path }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" />
      <el-table-column prop="isSuccess" label="结果">
        <template #default="{ row }">
          <el-tag :type="row.isSuccess ? 'success' : 'danger'">{{ row.isSuccess ? '成功' : '失败' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="ip" label="IP" min-width="120">
        <template #default="{ row }">
          <el-tag style="cursor: pointer" size="small" @click="handleCopyInstanceId(row.ip)" title="点击复制路径">
            {{ row.ip }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="duration" label="耗时(ms)" />
      <el-table-column prop="create_time" label="时间" sortable min-width="120">
        <template #default="{ row }">
          {{ formatDate(row.create_time) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="{ row }">
          <el-button type="danger" link @click="handleDelete(row)" class="but-operation" style="border-color: #f5414f"
            >删除</el-button
          >
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      v-model:current-page="queryForm.page"
      v-model:page-size="queryForm.pageSize"
      :total="total"
      :page-sizes="[10, 20, 50, 100]"
      layout="total, sizes, prev, pager, next, jumper"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
    />
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { formatDate } from '@/utils/date';
import { auditLogApi } from '@/api/permission';
import type { Param, AuditLogItem } from '@/types/permission';

const queryForm = reactive<Param.GetAuditLogListParam>({
  page: 1,
  pageSize: 10,
});
const dateRange = ref<[Date, Date] | null>(null);

const tableData = ref<AuditLogItem[]>([]);
const total = ref<number>(0);
const loading = ref<boolean>(false);
const selectedIds = ref<number[]>([]);
const batchDeleteLoading = ref<boolean>(false);

const buildQueryData = (): Param.GetAuditLogListParam => {
  const q: Param.GetAuditLogListParam = {};
  if (queryForm.username && queryForm.username.trim()) q.username = queryForm.username.trim();
  if (queryForm.method && queryForm.method.trim()) q.method = queryForm.method.trim();
  if (queryForm.path && queryForm.path.trim()) q.path = queryForm.path.trim();
  if (queryForm.ip && queryForm.ip.trim()) q.ip = queryForm.ip.trim();
  if (typeof queryForm.success === 'boolean') q.success = queryForm.success;
  if (dateRange.value && dateRange.value.length === 2) {
    q.startTime = String(dateRange.value[0].getTime());
    q.endTime = String(dateRange.value[1].getTime());
  }
  q.page = queryForm.page;
  q.pageSize = queryForm.pageSize;
  return q;
};

const handleSearch = async (isResetting?: boolean) => {
  if (loading.value) return;
  loading.value = true;
  if (isResetting) queryForm.page = 1;
  const res = (await auditLogApi.getAuditLogList(buildQueryData())) as unknown;
  if (Array.isArray(res)) {
    tableData.value = res as AuditLogItem[];
    total.value = (res as AuditLogItem[]).length;
  } else {
    const obj = res as { data: AuditLogItem[]; total: number };
    tableData.value = Array.isArray(obj.data) ? obj.data : [];
    total.value = Number(obj.total) || 0;
  }
  loading.value = false;
};

const handleReset = () => {
  queryForm.username = '';
  queryForm.method = '';
  queryForm.path = '';
  queryForm.ip = '';
  queryForm.success = undefined;
  dateRange.value = null;
  handleSearch(true);
};

const handleSelectionChange = (selection: AuditLogItem[]) => {
  selectedIds.value = selection.map(s => s.audit_log_id);
};

const handleBatchDelete = async () => {
  if (batchDeleteLoading.value) return;
  if (!selectedIds.value.length) {
    ElMessage.warning('请先选择要删除的日志');
    return;
  }
  const isdel = await ElMessageBox.confirm('确定要批量删除所选日志吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => true)
    .catch(() => false);
  if (!isdel) return;
  try {
    batchDeleteLoading.value = true;
    await auditLogApi.deleteAuditLog({ ids: selectedIds.value });
    ElMessage.success('批量删除成功');
    selectedIds.value = [];
    await handleSearch();
  } catch (error) {
    ElMessage.error('批量删除失败');
  } finally {
    batchDeleteLoading.value = false;
  }
};

const handleDelete = async (row: AuditLogItem) => {
  const isdel = await ElMessageBox.confirm('确定要删除该日志吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => true)
    .catch(() => false);
  if (!isdel) return;
  await auditLogApi.deleteAuditLog({ ids: [row.audit_log_id] });
  ElMessage.success('删除成功');
  handleSearch();
};

const handleSizeChange = (val: number) => {
  queryForm.pageSize = val;
  handleSearch();
};
const handleCurrentChange = (val: number) => {
  queryForm.page = val;
  handleSearch();
};
const methodTagType = (method: string): 'success' | 'info' | 'warning' | 'danger' => {
  const m = method?.toUpperCase();
  if (m === 'GET') return 'info';
  if (m === 'POST') return 'success';
  if (m === 'PUT') return 'warning';
  if (m === 'DELETE') return 'danger';
  return 'info';
};
/**
 * 复制实例ID到剪贴板
 * @param instanceId 实例ID
 */
const handleCopyInstanceId = async (instanceId: string) => {
  try {
    await navigator.clipboard.writeText(instanceId);
    ElMessage.success('已复制到剪贴板');
  } catch {
    // 降级方案：使用传统的复制方法
    const textArea = document.createElement('textarea');
    textArea.value = instanceId;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('已复制到剪贴板');
    } catch (fallbackError) {
      ElMessage.error('复制失败，请手动复制');
      console.error('复制失败:', fallbackError);
    } finally {
      document.body.removeChild(textArea);
    }
  }
};
onMounted(async () => {
  await handleSearch();
});
</script>
<style scoped lang="scss">
.audit-log {
  .search-form {
    margin-bottom: 12px;
  }
  :deep(.el-pagination) {
    margin-top: 12px;
    justify-content: flex-end;
  }
}
.but-operation {
  padding: 5px;
}
</style>
