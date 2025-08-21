vue
<template>
  <div class="push-management">
    <!-- 搜索栏 -->
    <el-form :inline="true" :model="queryForm" class="search-form">
      <el-form-item label="服务名称">
        <el-input style="width: 200px" v-model="queryForm.title" placeholder="请输入服务名称" clearable />
      </el-form-item>
      <el-form-item label="状态">
        <el-select style="width: 200px" v-model="queryForm.status" placeholder="请选择服务状态" clearable>
          <el-option label="已发送" value="1" />
          <el-option label="未发送" value="0" />
        </el-select>
      </el-form-item>
      <el-form-item label="服务配置">
        <el-select style="width: 200px" placeholder="请选择服务配置" clearable>
          <el-option label="已发送" value="1" />
          <el-option label="未发送" value="0" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>
    <!-- 表格工具栏 -->
    <div class="table-toolbar">
      <el-button type="primary" @click="handleAdd">新增配置</el-button>
    </div>
    <!-- 推送表格 -->
    <el-table :data="tableData" v-loading="loading" border>
      <!-- <el-table-column type="index" label="序号" width="60" /> -->
      <el-table-column prop="title" label="服务名称" />

      <el-table-column prop="type" label="服务类型" />
      <el-table-column prop="status" label="服务状态">
        <template #default="{ row }">
          <el-tag :type="row.status === '1' ? 'success' : 'info'">
            {{ row.status === '1' ? '已发送' : '未发送' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="content" label="服务配置" show-overflow-tooltip />
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
          <el-button type="drak" link @click="handleDelete(row)">删除</el-button>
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
  <!-- <editPush ref="editPushRef" @close="getCloseCallBack" /> -->
</template>
<script setup lang="ts">
import { ref, reactive } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
// import editPush from './edit.vue';
const editPushRef = ref();
// 查询表单
const queryForm = reactive({
  title: '',
  status: '',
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
  queryForm.title = '';
  queryForm.status = '';
  handleSearch();
};
// 新增推送
const handleAdd = () => {
  editPushRef.value.open();
};
// 编辑推送
const handleEdit = (row: any) => {
  editPushRef.value.open(row);
};
// 删除推送
const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该推送吗？', '提示', {
    type: 'warning',
  }).then(() => {
    // TODO: 实现删除逻辑
    ElMessage.success('删除成功');
  });
};
// 发送推送
const handleSend = (row: any) => {
  ElMessageBox.confirm('确定要发送该推送吗？', '提示', {
    type: 'warning',
  }).then(() => {
    // TODO: 实现发送逻辑
    ElMessage.success('发送成功');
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
// 创建/编辑推送回调
const getCloseCallBack = () => {
  handleSearch();
};
</script>
<style scoped lang="scss">
.push-management {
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
