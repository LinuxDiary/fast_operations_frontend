<template>
  <div class="user-management">
    <!-- 搜索栏 -->
    <el-form :inline="true" :model="queryForm" class="search-form">
      <el-form-item label="用户名称">
        <el-input style="width: 200px" v-model="queryForm.username" placeholder="请输入用户名称" clearable />
      </el-form-item>
      <el-form-item label="状态">
        <el-select style="width: 200px" v-model="queryForm.status" placeholder="请选择用户状态" clearable>
          <el-option label="启用" value="1" />
          <el-option label="禁用" value="0" />
        </el-select>
      </el-form-item>
      <el-form-item label="用户手机号">
        <el-input style="width: 200px" v-model="queryForm.phone" placeholder="请输入用户手机号" clearable />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>
    <!-- 表格工具栏 -->
    <!-- <div class="table-toolbar">
      <el-button type="primary" @click="handleAdd">新增用户</el-button>
    </div> -->
    <!-- 用户表格 -->
    <el-table :data="tableData" v-loading="loading" border>
      <!-- <el-table-column type="index" label="序号" width="60" /> -->
      <el-table-column prop="username" label="用户名称" />

      <el-table-column prop="status" label="状态">
        <template #default="{ row }">
          <el-tag :type="row.status === '1' ? 'success' : 'danger'">
            {{ row.status === '1' ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="phone" label="用户手机号" />
      <el-table-column prop="verification_status" label="是否二次验证">
        <template #default="{ row }">
          <el-tag :type="row.verification_status === '1' ? 'success' : 'danger'">
            {{ row.status === '1' ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
          <el-button type="primary" link @click="handleDelete(row)">删除</el-button>
          <el-button type="primary" link>启用二次验证</el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页器 -->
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

  <!-- <editAccount ref="editAccountRef" @close="getCloseCallBack" /> -->
</template>
<script setup lang="ts">
import { ref, reactive } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
// import editAccount from './edit.vue';
const editAccountRef = ref();
// 查询表单
const queryForm = reactive({
  username: '',
  status: '',
  phone: '',
  page: 1,
  pageSize: 10,
});
// 表格数据
const tableData = ref([]);
const total = ref(0);
const loading = ref(false);
// 查询方法
const handleSearch = () => {
  // TODO: 实现查询逻辑
};
// 重置查询
const handleReset = () => {
  queryForm.username = '';
  queryForm.status = '';
  queryForm.phone = '';
  handleSearch();
};
// 新增用户
// const handleAdd = () => {
//   editAccountRef.value.open();
// };
// 编辑用户
const handleEdit = (row: any) => {
  editAccountRef.value.open(row);
};
// 删除用户
const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该用户吗？', '提示', {
    type: 'warning',
  }).then(() => {
    // TODO: 实现删除逻辑
    ElMessage.success('删除成功');
  });
};
// 分页方法
const handleSizeChange = (val: number) => {
  queryForm.pageSize = val;
  handleSearch();
};
const handleCurrentChange = (val: number) => {
  queryForm.page = val;
  handleSearch();
};

// 创建用户回调
// const getCloseCallBack = () => {
//   // getData()
// };
</script>
<style scoped lang="scss">
.user-management {
  padding: 20px;
  .search-form {
    margin-bottom: 20px;
  }
  .table-toolbar {
    margin-bottom: 20px;
  }
  :deep(.el-pagination) {
    margin-top: 20px;
    justify-content: flex-end;
  }
}
</style>
