<template>
  <div class="user-management">
    <!-- 搜索栏 -->
    <el-form :inline="true" :model="queryForm" class="search-form">
      <el-form-item label="工单标题">
        <el-input style="width: 200px" v-model="queryForm.ao_title" placeholder="请输入工单标题" clearable />
      </el-form-item>
      <el-form-item label="状态">
        <el-select style="width: 200px" v-model="queryForm.ao_status" placeholder="请选择工单状态" clearable>
          <el-option label="待处理" value="pending" />
          <el-option label="处理中" value="processing" />
          <el-option label="已解决" value="resolved" />
          <el-option label="已关闭" value="closed" />
        </el-select>
      </el-form-item>
      <!-- <el-form-item label="创建人">
        <el-input style="width: 200px" v-model="queryForm.ao_category" placeholder="创建人" clearable />
      </el-form-item> -->
      <el-form-item>
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>
    <!-- 表格工具栏 -->
    <!-- <div class="table-toolbar">
      <el-button type="primary" @click="handleAdd">创建工单</el-button>
    </div> -->
    <!-- 用户表格 -->
    <el-table
      style="height: calc(100vh - 270px); overflow: auto"
      :data="tableData"
      v-loading="loading"
      border
      @row-click="handleView"
    >
      <!-- <el-table-column type="index" label="序号" width="60" /> -->
      <el-table-column prop="ao_title" label="工单标题" />

      <el-table-column prop="ao_status" label="状态">
        <template #default="{ row }">
          <div class="status-indicator" :class="[`status-${row.ao_status.toLowerCase()}`]">
            ● {{ getStatusText(row.ao_status) }}
          </div>
          <!-- <el-tag :type="getStatusType(row.ao_status)">
            {{ getStatusText(row.ao_status) }}
          </el-tag> -->
        </template>
      </el-table-column>
      <el-table-column prop="ao_description" label="描述" />
      <el-table-column prop="ao_priority" label="优先级">
        <template #default="{ row }">
          <el-tag :type="getOrderType(row.ao_priority)">
            {{ getOrderText(row.ao_priority) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="ao_assignee_name" label="负责人" />
      <el-table-column prop="ao_category" label="分类" />
      <el-table-column prop="ao_creator_name" label="创建人" />
      <el-table-column prop="ao_tags" label="标签">
        <template #default="{ row }">
          <div style="display: flex; flex-wrap: wrap; gap: 5px">
            <el-tag v-for="item in row.ao_tags" :key="item">
              {{ item }}
            </el-tag>
          </div>
        </template>
      </el-table-column>
      <!-- <el-table-column prop="create_time" label="创建时间" sortable>
        <template #default="{ row }">
          {{ formatDate(row.create_time) }}
        </template>
      </el-table-column> -->
      <el-table-column prop="update_time" label="更新时间" sortable>
        <template #default="{ row }">
          <!-- {{ new Date(Number(row.updatedAt)).toLocaleString() }} -->
          {{ formatDate(row.update_time) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="300" fixed="right">
        <template #default="{ row }">
          <el-button
            type="danger"
            link
            @click.stop="handleDelete(row)"
            class="but-operation"
            style="border-color: #f5414f"
            >删除</el-button
          >
          <el-button
            type="primary"
            link
            @click.stop="handleEdit(row)"
            class="but-operation"
            style="border-color: #03bf8a"
            >编辑</el-button
          >
          <el-button link @click.stop="handleAdd(row)" class="but-operation" style="border-color: #6a6a6a"
            >详情</el-button
          >
          <el-button link class="but-operation" style="border-color: #6a6a6a" @click.stop="assignOwner(row)"
            >指派负责人</el-button
          >
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页器 -->
    <el-pagination
      v-model:current-page="queryForm.page"
      v-model:page-size="queryForm.size"
      :total="total"
      :page-sizes="[10, 20, 50, 100]"
      layout="total, sizes, prev, pager, next, jumper"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
    />
  </div>

  <editAccount ref="editAccountRef" @close="getCloseCallBack" />
  <comments ref="commentsRef" @closeComments="getCloseCommentsCallBack" />
  <!-- 指派负责人 -->
  <el-dialog v-model="dialogVisible" title="指派负责人" width="500">
    <div>
      <el-select v-model="currentAdmin" placeholder="请选择负责人" clearable style="min-height: 80px">
        <el-option v-for="item in adminList" :key="item" :label="item.username" :value="item.id">
          <div class="vpc-option">
            <span>{{ item.username }}</span>
          </div>
        </el-option>
      </el-select>
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmeAdmin">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import { formatDate } from '@/utils/date';
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import comments from './comments.vue';
import editAccount from './edit.vue';
import { workOrder, administrator } from '@/api/internal';
import { getStatusText, getOrderType, getOrderText } from './type';
import type { WorkOrderItem } from '@/types/typeTeam/work-order';
const editAccountRef = ref();
const commentsRef = ref();
// 查询表单
const queryForm = reactive({
  ao_title: '',
  ao_status: '',
  ao_category: '',
  page: 1,
  size: 10,
});

// 表格数据
const tableData = ref([]);
const total = ref(0);
const loading = ref(false);
// 查询方法
const handleSearch = async (isResetting?: boolean | undefined) => {
  if (loading.value) {
    return;
  }
  loading.value = true;
  if (isResetting) {
    queryForm.page = 1;
  }
  const querydata = {
    ...queryForm,
  };
  Object.keys(querydata).forEach(key => {
    if (querydata[key] === '' || querydata[key]?.length === 0) {
      delete querydata[key];
    }
  });
  const res = await workOrder.getWorkOrderList(querydata);
  tableData.value = res.data;
  total.value = res.total;
  loading.value = false;
};
// 重置查询
const handleReset = () => {
  queryForm.ao_title = '';
  queryForm.ao_status = '';
  // queryForm.ao_category = '';
  handleSearch();
};
// 详情
const handleAdd = (row: WorkOrderItem) => {
  editAccountRef.value.open('info', row);
};
// 编辑用户
const handleEdit = (row: WorkOrderItem) => {
  editAccountRef.value.open('edit', row);
};
// 删除工单
const handleDelete = async (row: WorkOrderItem) => {
  const isdel = await ElMessageBox.confirm('确定要删除该工单吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      return true;
    })
    .catch(() => {
      return false;
    });
  if (!isdel) {
    return;
  }
  try {
    await workOrder.deleteJob(row.ao_id);
    ElMessage.success('删除成功');
    handleSearch();
  } catch (error) {
    console.error('请求失败:', error);
  }
};
const dialogVisible = ref(false);
const currentAdmin = ref();
const adminList = ref<any>([]);
const currentRow = ref(); // 当前工单信息
// 指派工单负责人
const assignOwner = async (row: WorkOrderItem) => {
  currentRow.value = row;
  currentAdmin.value = row.ao_assignee;
  dialogVisible.value = true;
  console.log(row.ao_id);
  administrator.getAListOfAdmins({}).then(res => {
    adminList.value = res.data;
  });

  // console.log(res, '555');
};
// 确认提交
const confirmeAdmin = async () => {
  // console.log(currentRow);

  if (!currentAdmin.value) {
    ElMessage.error('请选择负责人');
    return;
  }
  try {
    await workOrder.assignWorkOrderOwner(currentRow.value.ao_id, {
      assignee: currentAdmin.value,
    });
    dialogVisible.value = false;
    ElMessage.success('指派负责人成功');
    handleSearch();
  } catch (error) {
    ElMessage.error('指派负责人失败');
  }
};
// 工单评论
const handleView = (row: WorkOrderItem) => {
  // TODO: 实现查看逻辑
  commentsRef.value.open(row);
};
// 分页方法
const handleSizeChange = (val: number) => {
  queryForm.size = val;
  handleSearch();
};
const handleCurrentChange = (val: number) => {
  queryForm.page = val;
  handleSearch();
};

// 创建用户回调
const getCloseCallBack = () => {
  handleSearch();
};
// 创建评论回调
const getCloseCommentsCallBack = () => {
  handleSearch();
};
onMounted(async () => {
  await handleSearch();
});
</script>
<style scoped lang="scss">
.user-management {
  // padding: 20px;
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
.but-operation {
  padding: 5px;
}
.status-indicator {
  display: flex;
  align-items: center;
  gap: 8px;

  &.status-pending {
    color: #4f9cee;
  }

  &.status-processing {
    color: #034ebf;
  }

  &.status-resolved {
    color: #03bf8a;
  }
  &.status-closed {
    color: gray;
  }
}
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
