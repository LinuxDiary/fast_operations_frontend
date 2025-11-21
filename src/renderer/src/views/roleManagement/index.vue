<template>
  <div class="role-management">
    <el-form :inline="true" :model="queryForm" class="search-form">
      <el-form-item label="角色名称">
        <el-input style="width: 200px" v-model="queryForm.role_name" placeholder="请输入角色名称" clearable />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch(true)">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <div class="table-toolbar">
      <el-button type="primary" @click="handleAdd">新建角色</el-button>

      <el-button @click="openImportDialog" style="margin-left: 8px">导入角色数据</el-button>
      <el-button type="success" @click="handleExport" :loading="exportLoading" style="margin-left: auto"
        >批量导出 ({{ selectedRoleIds.length }})</el-button
      >
      <el-button type="danger" @click="handleBatchDelete" :loading="batchDeleteLoading" style="margin-left: 8px"
        >批量删除 ({{ selectedRoleIds.length }})</el-button
      >
    </div>

    <el-table
      style="height: calc(100vh - 300px); overflow: auto"
      :data="tableData"
      v-loading="loading"
      @selection-change="handleSelectionChange"
      :row-key="row => row.role_id"
    >
      <el-table-column type="selection" width="48" />
      <el-table-column prop="role_name" label="角色名称" />
      <el-table-column prop="role_description" label="角色描述" min-width="120" />
      <el-table-column prop="param_security_level" label="参数安全等级" width="260">
        <template #default="{ row }">
          <el-tag :type="getLevelTagType(row.param_security_level)">{{
            securityLevelLabel(row.param_security_level)
          }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="weight" label="权重" />
      <el-table-column prop="create_time" label="创建时间" sortable min-width="120">
        <template #default="{ row }">
          {{ formatDate(row.create_time) }}
        </template>
      </el-table-column>
      <el-table-column prop="update_time" label="更新时间" sortable min-width="120">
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

    <editRole ref="editRoleRef" @close="getCloseCallBack" />

    <el-dialog v-model="importDialogVisible" title="导入角色数据" width="900px">
      <div style="margin-bottom: 12px">
        <el-button @click="triggerFileInput">导入JSON文件</el-button>
        <input
          ref="fileInputRef"
          type="file"
          accept=".json,application/json"
          style="display: none"
          @change="handleFileChange"
        />
      </div>

      <codeEdit ref="codeEditRef" v-model="importJsonText" :options="{ language: 'json' }" :codeHeight="'400px'" />

      <div style="margin-top: 12px">
        <span style="margin-right: 12px">是否覆盖已存在的角色</span>
        <el-switch v-model="importOverwrite" />
      </div>

      <template #footer>
        <el-button @click="importDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="importLoading" @click="handleImportConfirm">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>
<script setup lang="ts">
import { formatDate } from '@/utils/date';
import { ref, reactive, onMounted, nextTick } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { roleApi } from '@/api/permission';
import type { Param } from '@/types/permission';
import type { RoleItem, RoleEditData } from '@/types/permission';
import editRole from './edit.vue';
import codeEdit from '@/components/codeEdit/index.vue';

const queryForm = reactive<Param.GetRoleListParam>({
  role_name: '',
  page: 1,
  pageSize: 10,
});

const tableData = ref<RoleItem[]>([]);
const total = ref<number>(0);
const loading = ref<boolean>(false);
const exportLoading = ref<boolean>(false);
const selectedRoleIds = ref<number[]>([]);
const batchDeleteLoading = ref<boolean>(false);

const importDialogVisible = ref<boolean>(false);
const importJsonText = ref<string>('');
const importOverwrite = ref<boolean>(false);
const importLoading = ref<boolean>(false);
const fileInputRef = ref<HTMLInputElement | null>(null);
interface CodeEditExpose {
  setEditValue: (value: string) => void;
}
const codeEditRef = ref<CodeEditExpose | null>(null);

const editRoleRef = ref<{ open: (row?: RoleEditData) => void }>();

const securityLevels: Record<'CRITICAL' | 'SENSITIVE' | 'NORMAL', string> = {
  NORMAL: 'NORMAL - 普通开发人员可改',
  SENSITIVE: 'SENSITIVE - 运维/TeamLeader可改',
  CRITICAL: 'CRITICAL - 只有Admin可改',
};

const securityLevelLabel = (level: 'CRITICAL' | 'SENSITIVE' | 'NORMAL'): string => securityLevels[level] || level;
const getLevelTagType = (level: 'CRITICAL' | 'SENSITIVE' | 'NORMAL') => {
  if (level === 'CRITICAL') return 'danger';
  if (level === 'SENSITIVE') return 'warning';
  return 'success';
};

const buildQueryData = (): Param.GetRoleListParam => {
  const q: Param.GetRoleListParam = {};
  const name = queryForm.role_name?.trim();
  if (name) q.role_name = name;
  q.page = queryForm.page;
  q.pageSize = queryForm.pageSize;
  return q;
};

const handleSearch = async (isResetting?: boolean) => {
  if (loading.value) return;
  loading.value = true;
  if (isResetting) queryForm.page = 1;
  const res = (await roleApi.getRoleList(buildQueryData())) as unknown as { data: RoleItem[]; total: number };
  tableData.value = res.data;
  total.value = res.total;
  loading.value = false;
};

const handleReset = () => {
  queryForm.role_name = '';
  handleSearch(true);
};

const handleAdd = () => {
  editRoleRef.value?.open();
};

const handleEdit = (row: RoleItem) => {
  editRoleRef.value?.open({
    role_id: row.role_id,
    role_name: row.role_name,
    role_description: row.role_description ?? '',
    param_security_level: row.param_security_level,
  });
};

const handleDelete = async (row: RoleItem) => {
  const isdel = await ElMessageBox.confirm('确定要删除该角色吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => true)
    .catch(() => false);
  if (!isdel) return;
  await roleApi.deleteRole({ role_ids: [row.role_id] });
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

const getCloseCallBack = () => {
  handleSearch();
};

const handleSelectionChange = (selection: RoleItem[]) => {
  selectedRoleIds.value = selection.map(s => s.role_id);
};

const handleExport = async () => {
  if (exportLoading.value) return;
  if (!selectedRoleIds.value.length) {
    ElMessage.warning('请先选择要导出的角色');
    return;
  }
  try {
    exportLoading.value = true;
    const res = (await roleApi.exportRoleData({ role_ids: selectedRoleIds.value })) as unknown as Param.RoleConfig;
    const json = JSON.stringify(res, null, 2);
    if (window.electronAPI) {
      const result = await window.electronAPI.saveScriptFile({ defaultName: 'roles_export.json', content: json });
      if (result.success) {
        ElMessage.success('导出成功');
      } else if (!result.canceled) {
        ElMessage.warning(result.error || '导出失败');
      }
    } else {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'roles_export.json';
      a.click();
      URL.revokeObjectURL(url);
      ElMessage.success('导出成功');
    }
  } catch (error) {
    ElMessage.error('导出失败');
  } finally {
    exportLoading.value = false;
  }
};

const handleBatchDelete = async () => {
  if (batchDeleteLoading.value) return;
  if (!selectedRoleIds.value.length) {
    ElMessage.warning('请先选择要删除的角色');
    return;
  }
  const isdel = await ElMessageBox.confirm('确定要批量删除所选角色吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => true)
    .catch(() => false);
  if (!isdel) return;
  try {
    batchDeleteLoading.value = true;
    await roleApi.deleteRole({ role_ids: selectedRoleIds.value });
    ElMessage.success('批量删除成功');
    selectedRoleIds.value = [];
    await handleSearch();
  } catch (error) {
    ElMessage.error('批量删除失败');
  } finally {
    batchDeleteLoading.value = false;
  }
};

const openImportDialog = () => {
  importDialogVisible.value = true;
};

const triggerFileInput = () => {
  fileInputRef.value?.click();
};

const handleFileChange = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files && input.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    importJsonText.value = text;
    ElMessage.success('JSON文件已加载');
    await nextTick();
    codeEditRef.value?.setEditValue(importJsonText.value);
  } catch (error) {
    ElMessage.error('读取文件失败');
  } finally {
    input.value = '';
  }
};

const handleImportConfirm = async () => {
  if (importLoading.value) return;
  let payload: Param.RoleConfig | null = null;
  try {
    if (!importJsonText.value || !importJsonText.value.trim()) {
      ElMessage.warning('请先导入或填写JSON');
      return;
    }
    const obj = JSON.parse(importJsonText.value);
    payload = { ...(obj as Param.RoleConfig), overwrite: importOverwrite.value };
  } catch (error) {
    ElMessage.error('JSON格式不正确');
    return;
  }
  try {
    importLoading.value = true;
    await roleApi.importRoleData(payload as Param.RoleConfig);
    ElMessage.success('导入成功');
    importDialogVisible.value = false;
    handleSearch();
  } catch (error) {
    ElMessage.error('导入失败');
  } finally {
    importLoading.value = false;
  }
};

onMounted(async () => {
  await handleSearch();
});
</script>
<style scoped lang="scss">
.role-management {
  .table-toolbar {
    display: flex;
    margin-bottom: 20px;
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
