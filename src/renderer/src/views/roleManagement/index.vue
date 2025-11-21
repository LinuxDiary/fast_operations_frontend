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
    </div>

    <el-table style="height: calc(100vh - 300px); overflow: auto" :data="tableData" v-loading="loading">
      <el-table-column prop="role_name" label="角色名称" />
      <el-table-column prop="role_description" label="角色描述" />
      <el-table-column prop="param_security_level" label="参数安全等级">
        <template #default="{ row }">
          <el-tag :type="getLevelTagType(row.param_security_level)">{{
            securityLevelLabel(row.param_security_level)
          }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="weight" label="权重" />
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
      <el-table-column label="操作" width="300" fixed="right">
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
  </div>
</template>
<script setup lang="ts">
import { formatDate } from '@/utils/date';
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { roleApi } from '@/api/permission';
import type { Param } from '@/types/permission';
import type { RoleItem, RoleEditData } from '@/types/permission';
import editRole from './edit.vue';

const queryForm = reactive<Param.GetRoleListParam>({
  role_name: '',
  page: 1,
  pageSize: 10,
});

const tableData = ref<RoleItem[]>([]);
const total = ref<number>(0);
const loading = ref<boolean>(false);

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

onMounted(async () => {
  await handleSearch();
});
</script>
<style scoped lang="scss">
.role-management {
  .table-toolbar {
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
