vue
<template>
  <div class="push-management">
    <!-- 搜索栏 -->
    <el-form :inline="true" :model="queryForm" class="search-form">
      <el-form-item label="项目名称">
        <el-input style="width: 200px" v-model="queryForm.project_title" placeholder="请输入项目名称" clearable />
      </el-form-item>
      <el-form-item label="服务名称">
        <el-input style="width: 200px" v-model="queryForm.server_title" placeholder="请输入服务名称" clearable />
      </el-form-item>
      <el-form-item label="事件名">
        <el-select style="width: 200px" v-model="queryForm.event_name" placeholder="请选择事件名" clearable>
          <el-option label="已发送" value="1" />
          <el-option label="未发送" value="0" />
        </el-select>
      </el-form-item>
      <el-form-item label="类型">
        <el-select style="width: 200px" v-model="queryForm.type" placeholder="请选择服务类型" clearable>
          <el-option label="已发送" value="1" />
          <el-option label="未发送" value="0" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch"
          ><el-icon><Search /></el-icon> 搜索</el-button
        >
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
      <el-table-column prop="id" label="项目id" />
      <el-table-column prop="title" label="项目名称" />
      <el-table-column prop="type" label="服务类型" />
      <el-table-column prop="event_name" label="事件名">
        <!-- <template #default="{ row }">
          <el-tag :type="row.status === '1' ? 'success' : 'info'">
            {{ row.status === '1' ? '已发送' : '未发送' }}
          </el-tag>
        </template> -->
      </el-table-column>
      <el-table-column prop="server_name" label="服务名称" />
      <el-table-column prop="server_type" label="服务类型" />
      <el-table-column prop="push_time" label="推送时间" />
      <el-table-column prop="configured" label="调用配置" />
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
  <editPush ref="editPushRef" @close="getCloseCallBack" />
</template>
<script setup lang="ts">
import { ref, reactive } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import editPush from './edit.vue';
const editPushRef = ref();
// 查询表单
const queryForm = reactive({
  project_title: '',
  server_title: '',
  event_name: '',
  type: '',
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
  queryForm.project_title = '';
  queryForm.server_title = '';
  queryForm.event_name = '';
  queryForm.type = '';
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
