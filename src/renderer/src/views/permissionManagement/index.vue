<template>
  <div class="permission-management">
    <el-form :inline="true" :model="queryForm" class="search-form">
      <el-form-item label="权限名称">
        <el-input style="width: 200px" v-model="queryForm.permission_name" placeholder="请输入权限名称" clearable />
      </el-form-item>
      <el-form-item label="权限键">
        <el-input style="width: 200px" v-model="queryForm.permission_key" placeholder="请输入权限键" clearable />
      </el-form-item>
      <el-form-item label="权限组">
        <el-input style="width: 200px" v-model="queryForm.permission_group" placeholder="请输入权限组" clearable />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch(true)">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <div class="table-toolbar">
      <el-button type="primary" @click="handleAdd">新建权限</el-button>
      <el-button type="danger" @click="handleBatchDelete" :loading="batchDeleteLoading" style="margin-left: auto"
        >批量删除 ({{ selectedPermissionIds.length }})</el-button
      >
    </div>

    <el-table
      style="height: calc(100vh - 300px); overflow: auto"
      :data="tableData"
      v-loading="loading"
      @selection-change="handleSelectionChange"
      :row-key="row => row.permission_id"
    >
      <el-table-column type="selection" width="48" />
      <el-table-column prop="permission_name" label="权限名称" />
      <el-table-column prop="permission_key" label="权限键" width="280"
        ><template #default="{ row }">
          <el-tag
            style="cursor: pointer"
            size="small"
            @click="handleCopyInstanceId(row.permission_key)"
            title="点击复制权限键"
          >
            {{ row.permission_key }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="permission_group" label="权限组" />
      <el-table-column prop="permission_description" label="描述" />
      <el-table-column prop="create_time" label="创建时间" sortable>
        <template #default="{ row }">
          {{ formatDate(row.create_time) }}
        </template>
      </el-table-column>
      <el-table-column prop="update_time" label="更新时间" sortable>
        <template #default="{ row }">
          {{ formatDate(row.update_time) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="danger" link @click="handleDelete(row)" class="but-operation" style="border-color: #f5414f"
            >删除</el-button
          >
          <el-button type="primary" link @click="handleEdit(row)" class="but-operation" style="border-color: #03bf8a"
            >编辑</el-button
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

    <editPermission ref="editPermissionRef" @close="getCloseCallBack" />
  </div>
</template>
<script setup lang="ts">
import { formatDate } from '@/utils/date';
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { permissionApi } from '@/api/permission';
import type { Param } from '@/types/permission';
import type { PermissionItem } from '@/types/permission';
import type { PermissionEditData } from '@/types/permission';
import editPermission from './edit.vue';

const queryForm = reactive<Param.GetPermissionListParam>({
  permission_name: '',
  permission_key: '',
  permission_group: '',
  page: 1,
  pageSize: 10,
});

const tableData = ref<PermissionItem[]>([]);
const total = ref<number>(0);
const loading = ref<boolean>(false);
const selectedPermissionIds = ref<number[]>([]);
const batchDeleteLoading = ref<boolean>(false);

const editPermissionRef: any = ref<{ open: (row?: PermissionEditData) => void }>();

const buildQueryData = (): Param.GetPermissionListParam => {
  const q: Param.GetPermissionListParam = {};
  const name = queryForm.permission_name?.trim();
  const key = queryForm.permission_key?.trim();
  const group = queryForm.permission_group?.trim();
  if (name) q.permission_name = name;
  if (key) q.permission_key = key;
  if (group) q.permission_group = group;
  q.page = queryForm.page;
  q.pageSize = queryForm.pageSize;
  return q;
};

const handleSearch = async (isResetting?: boolean) => {
  if (loading.value) return;
  loading.value = true;
  if (isResetting) queryForm.page = 1;
  const res: any = await permissionApi.getPermissionList(buildQueryData());
  tableData.value = res.list;
  total.value = res.total;
  loading.value = false;
};

const handleReset = () => {
  queryForm.permission_name = '';
  queryForm.permission_key = '';
  queryForm.permission_group = '';
  handleSearch(true);
};

const handleAdd = () => {
  editPermissionRef.value.open();
};

const handleEdit = (row: PermissionItem) => {
  editPermissionRef.value.open({
    permission_id: row.permission_id,
    permission_name: row.permission_name,
    permission_key: row.permission_key,
    permission_group: row.permission_group,
    permission_description: row.permission_description ?? '',
  });
};

const handleDelete = async (row: PermissionItem) => {
  const isdel = await ElMessageBox.confirm('确定要删除该权限吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => true)
    .catch(() => false);
  if (!isdel) return;
  await permissionApi.deletePermission({ ids: [row.permission_id] });
  ElMessage.success('删除成功');
  handleSearch();
};

const handleSelectionChange = (selection: PermissionItem[]) => {
  selectedPermissionIds.value = selection.map(s => s.permission_id);
};

const handleBatchDelete = async () => {
  if (batchDeleteLoading.value) return;
  if (!selectedPermissionIds.value.length) {
    ElMessage.warning('请先选择要删除的权限');
    return;
  }
  const isdel = await ElMessageBox.confirm('确定要批量删除所选权限吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => true)
    .catch(() => false);
  if (!isdel) return;
  try {
    batchDeleteLoading.value = true;
    await permissionApi.deletePermission({ ids: selectedPermissionIds.value });
    ElMessage.success('批量删除成功');
    selectedPermissionIds.value = [];
    await handleSearch();
  } catch (error) {
    ElMessage.error('批量删除失败');
  } finally {
    batchDeleteLoading.value = false;
  }
};

const handleSizeChange = (val: number) => {
  queryForm.pageSize = val;
  handleSearch();
};
const handleCurrentChange = (val: number) => {
  queryForm.page = val;
  handleSearch();
};

const getCloseCallBack = () => {
  handleSearch();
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
.permission-management {
  .table-toolbar {
    margin-bottom: 20px;
    display: flex;
  }
  :deep(.el-pagination) {
    margin-top: 20px;
    justify-content: flex-end;
  }
}
.but-operation {
  padding: 5px;
}
</style>
