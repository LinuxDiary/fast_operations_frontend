<template>
  <div class="aws-statement">
    <!-- 搜索栏 -->
    <el-form :inline="true" :model="queryForm" class="search-form">
      <el-form-item label="账户名称">
        <el-input style="width: 200px" v-model="queryForm.accountName" placeholder="请输入账户名称" clearable />
      </el-form-item>
      <el-form-item label="账单状态">
        <el-select style="width: 200px" v-model="queryForm.status" placeholder="请选择账单状态" clearable>
          <el-option label="已生成" value="1" />
          <el-option label="未生成" value="0" />
        </el-select>
      </el-form-item>
      <el-form-item label="账单月份">
        <el-date-picker
          style="width: 200px"
          v-model="queryForm.billMonth"
          type="month"
          placeholder="请选择账单月份"
          clearable
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">
          <el-icon><Search /></el-icon>搜索
        </el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>
    <!-- 表格工具栏 -->
    <div class="table-toolbar">
      <el-button type="primary" @click="handleAdd">新增账单</el-button>
    </div>
    <!-- AWS账单表格 -->
    <el-table :data="tableData" style="height: calc(100vh - 370px); overflow: auto" v-loading="loading">
      <el-table-column prop="accountName" label="账户名称" />
      <el-table-column prop="accountId" label="账户ID" />
      <el-table-column prop="billMonth" label="账单月份" />
      <el-table-column prop="totalAmount" label="总金额($)">
        <template #default="{ row }">
          <span class="amount">${{ row.totalAmount }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="账单状态">
        <template #default="{ row }">
          <el-tag :type="row.status === '1' ? 'success' : 'info'">
            {{ row.status === '1' ? '已生成' : '未生成' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createTime" label="创建时间" />
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
          <el-button type="primary" link @click="handleView(row)">查看详情</el-button>
          <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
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
  <editStatement ref="editStatementRef" @close="getCloseCallBack" />
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import editStatement from './edit.vue';

const editStatementRef = ref();

// 查询表单
const queryForm = reactive({
  accountName: '',
  status: '',
  billMonth: '',
  page: 1,
  pageSize: 10,
});

// 表格数据
const tableData = ref([]);
const total = ref(0);
const loading = ref(false);

// 查询方法
const handleSearch = async () => {
  loading.value = true;
  try {
    // TODO: 实现查询逻辑
    // const response = await getAwsStatements(queryForm);
    // tableData.value = response.data.list;
    // total.value = response.data.total;

    // 模拟数据
    tableData.value = [
      // {
      //   id: 1,
      //   accountName: 'AWS Production',
      //   accountId: '123456789012',
      //   billMonth: '2024-01',
      //   totalAmount: '1,234.56',
      //   status: '1',
      //   createTime: '2024-01-15 10:30:00',
      // },
      // {
      //   id: 2,
      //   accountName: 'AWS Development',
      //   accountId: '123456789013',
      //   billMonth: '2024-01',
      //   totalAmount: '567.89',
      //   status: '0',
      //   createTime: '2024-01-15 11:00:00',
      // },
    ];
    total.value = 2;
  } catch (error) {
    console.error('查询失败:', error);
    ElMessage.error('查询失败');
  } finally {
    loading.value = false;
  }
};

// 重置查询
const handleReset = () => {
  queryForm.accountName = '';
  queryForm.status = '';
  queryForm.billMonth = '';
  handleSearch();
};

// 新增账单
const handleAdd = () => {
  editStatementRef.value.open();
};

// 编辑账单
const handleEdit = (row: any) => {
  editStatementRef.value.open(row);
};

// 查看详情
const handleView = (row: any) => {
  // TODO: 实现查看详情逻辑
  ElMessage.info('查看详情功能待实现');
};

// 删除账单
const handleDelete = (row: any) => {
  ElMessageBox.confirm('确定要删除该账单吗？', '提示', {
    type: 'warning',
  }).then(async () => {
    try {
      // TODO: 实现删除逻辑
      // await deleteAwsStatement(row.id);
      ElMessage.success('删除成功');
      handleSearch();
    } catch (error) {
      console.error('删除失败:', error);
      ElMessage.error('删除失败');
    }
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

// 创建/编辑账单回调
const getCloseCallBack = () => {
  handleSearch();
};

// 页面加载时获取数据
onMounted(() => {
  handleSearch();
});
</script>

<style scoped lang="scss">
.aws-statement {
  padding: 20px;

  .search-form {
    margin-bottom: 20px;
  }

  .table-toolbar {
    margin-bottom: 20px;
  }

  .amount {
    font-weight: bold;
    color: #409eff;
  }

  :deep(.el-pagination) {
    margin-top: 20px;
    justify-content: flex-end;
  }
}
</style>
