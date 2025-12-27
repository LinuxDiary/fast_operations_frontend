<template>
  <div class="page_client_config cloud-host-container">
    <div class="table_date host-list">
      <div class="host-search">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="名称">
            <el-input
              style="width: 200px"
              v-model="searchForm.task_name"
              placeholder="请输入名称"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item label="描述">
            <el-input
              style="width: 200px"
              v-model="searchForm.description"
              placeholder="请输入描述"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item label="标签">
            <TagSelector style="width: 200px" v-model="searchForm.tags" type="task" />
          </el-form-item>
          <el-form-item label="脚本">
            <SelectScript style="width: 200px" v-model:objValue="searchForm.script_id" />
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="create_btn host-actions">
        <div class="left-actions">
          <el-button id="create-host-btn" type="primary" @click="createScriptHandler"> 创建任务 </el-button>
        </div>
        <div class="right-actions">
          <el-checkbox v-model="isAllSelected" :indeterminate="isIndeterminate" @change="handleSelectAllChange">
            全选
          </el-checkbox>
          <el-button type="danger" :disabled="selectedIds.length === 0" @click="handleBatchDelete">
            批量删除 ({{ selectedIds.length }})
          </el-button>
        </div>
      </div>
      <div>
        <el-table
          height="calc(100vh - 350px)"
          :data="listData"
          ref="tableRef"
          row-key="task_id"
          v-loading="tableLoading"
          class="host-table"
          @cell-dblclick="updateClientConfigHandler"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="55"></el-table-column>
          <el-table-column prop="task_id" label="id" width="320">
            <template #default="{ row }">
              <el-tooltip :content="row.task_id">
                <el-tag
                  style="cursor: pointer"
                  size="small"
                  @click="handleCopyInstanceId(row.task_id)"
                  title="点击复制实例ID"
                >
                  {{ row.task_id }}
                </el-tag>
              </el-tooltip>
            </template>
          </el-table-column>
          <el-table-column prop="task_name" label="名称"></el-table-column>
          <el-table-column prop="description" label="描述"></el-table-column>
          <el-table-column prop="category" label="脚本分类"></el-table-column>
          <el-table-column label="标签">
            <template #default="{ row }">
              <div>
                <el-tag v-for="tag in row.tags" :key="tag">
                  {{ tag }}
                </el-tag>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="create_time" label="创建时间" sortable>
            <template #default="{ row }">
              {{ formatDate(row.create_time) }}
            </template>
          </el-table-column>
          <el-table-column prop="update_time" label="更新时间" sortable>
            <template #default="{ row }">
              <!-- {{ new Date(Number(row.updatedAt)).toLocaleString() }} -->
              {{ formatDate(row.update_time) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" :width="160" fixed="right">
            <template #default="{ row }">
              <div class="host-operation-buttons">
                <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
                <el-button type="danger" plain size="small" @click="handleDeleteClick(row)">删除</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页器 -->
      <el-pagination
        class="host-pagination"
        style="margin-top: 10px"
        v-model:currentPage="query.page"
        v-model:page-size="query.pageSize"
        :total="total"
        background
        layout="->,total, sizes, prev, pager, next, jumper"
        :page-sizes="[10, 20, 30, 50]"
        @change="getData"
      />
    </div>
  </div>
  <editScript ref="editScriptRef" @close="getCloseCallBack" />
  <el-dialog v-model="editDialogVisible" title="修改ssh_user" width="500px">
    <el-form :model="serverData" :rules="rules" ref="formRef" label-width="120px">
      <el-form-item label="ssh_user" prop="ssh_user">
        <el-input v-model="serverData.ssh_user" clearable />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="editDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleEditSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import { formatDate } from '@/utils/date';
import { ref, onMounted, reactive, computed } from 'vue';
import { script, task } from '@/api';
import SelectScript from '@/components/selectScript/index.vue';
import editScript from './edit.vue';
import { ElMessage, ElMessageBox } from 'element-plus';

const tableRef = ref<any>();
const tableLoading = ref(false);
const total = ref(0);
const query = ref<TaskQueryParams>({
  page: 1,
  pageSize: 10,
});
const editScriptRef = ref<{ open: (row?: TaskInfo) => void }>();
const listData = ref<TaskInfo[]>([]);

// 批量选择相关
const selectedIds = ref<string[]>([]);
const selectedTasks = ref<TaskInfo[]>([]);

// 全选状态
const isAllSelected = computed({
  get() {
    return listData.value.length > 0 && selectedIds.value.length === listData.value.length;
  },
  set(value: boolean) {
    if (value) {
      selectedIds.value = listData.value.map(item => item.task_id);
      selectedTasks.value = [...listData.value];
      tableRef.value?.toggleAllSelection();
    } else {
      selectedIds.value = [];
      selectedTasks.value = [];
      tableRef.value?.clearSelection();
    }
  },
});

// 半选状态
const isIndeterminate = computed(() => {
  return selectedIds.value.length > 0 && selectedIds.value.length < listData.value.length;
});

//默认查询
const getData = async (): Promise<void> => {
  tableLoading.value = true;
  const params: Record<string, unknown> = {
    ...query.value,
    ...searchForm,
  };
  Object.keys(params).forEach(key => {
    if (params[key] === '' || params[key]?.length === 0) {
      delete params[key];
    }
  });
  try {
    const res: PaginatedResponse<TaskInfo> = await task.getList(params);
    listData.value = res.data || res.list || [];
    total.value = res.total;
  } catch (error) {
    console.error('Failed to fetch task list:', error);
  } finally {
    tableLoading.value = false;
  }
};
//创建项目
const createScriptHandler = (): void => {
  editScriptRef.value?.open();
};
//修改项目主机
const updateClientConfigHandler = (row: TaskInfo): void => {
  editScriptRef.value?.open(row);
};
const handleDeleteClick = (row: TaskInfo): void => {
  ElMessageBox.confirm('确定删除吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await task.delete(row.task_id);
      getData();
    })
    .catch(() => {
      // 取消删除
    });
};

// 处理表格选择变化
const handleSelectionChange = (selection: TaskInfo[]): void => {
  selectedTasks.value = selection;
  selectedIds.value = selection.map(item => item.task_id);
};

// 处理全选变化
const handleSelectAllChange = (value: boolean): void => {
  isAllSelected.value = value;
};

// 批量删除
const handleBatchDelete = async (): Promise<void> => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要删除的任务');
    return;
  }

  try {
    await ElMessageBox.confirm(`确定要删除选中的 ${selectedIds.value.length} 个任务吗？`, '批量删除确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });

    // 使用 Promise.all 并发删除
    await Promise.all(selectedIds.value.map(id => task.delete(id)));

    ElMessage.success(`成功删除 ${selectedIds.value.length} 个任务`);

    // 清空选择并刷新列表
    selectedIds.value = [];
    selectedTasks.value = [];
    getData();
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量删除失败，请重试');
    }
  }
};
// 创建项目回调
const getCloseCallBack = (): void => {
  getData();
};

onMounted(async (): Promise<void> => {
  await getData();
});

const rules = {
  ssh_user: [{ required: true, message: '请输入ssh_user', trigger: 'blur' }],
};

const serverData = ref<TaskServerData>({});
const editDialogVisible = ref(false);

const handleEditSubmit = async (): Promise<void> => {
  const params = {
    ssh_user: serverData.value.ssh_user,
    id: serverData.value.id,
  };
  try {
    // TODO: 实现updateCloudHost函数或从API导入
    // await updateCloudHost(params);
    console.log('Update cloud host params:', params);
    editDialogVisible.value = false;
    await getData();
  } catch (error) {
    console.error('Failed to update cloud host:', error);
  }
};

const searchForm = reactive<TaskSearchForm>({
  task_name: '',
  description: '',
  tags: [],
  script_id: '',
});

const handleSearchClick = (): void => {
  query.value.page = 1;
  getData();
};

const handleResetClick = (): void => {
  query.value.page = 1;
  searchForm.task_name = '';
  searchForm.description = '';
  searchForm.tags = [];
  searchForm.script_id = '';
  getData();
};
/**
 * 复制实例ID到剪贴板
 * @param instanceId 实例ID
 */
const handleCopyInstanceId = async (instanceId: string) => {
  try {
    await navigator.clipboard.writeText(instanceId);
    ElMessage.success('复制成功');
  } catch {
    // 降级方案：使用传统的复制方法
    const textArea = document.createElement('textarea');
    textArea.value = instanceId;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('复制成功');
    } catch (fallbackError) {
      ElMessage.error('复制失败，请手动复制');
      console.error('复制失败:', fallbackError);
    } finally {
      document.body.removeChild(textArea);
    }
  }
};
</script>
<style lang="scss" scoped>
.log-warp {
  height: 380px;
  margin-top: 20px;

  .log-box {
    height: 285px;
    overflow: auto;
    background: #1e1e1e;
  }
}

.page_client_config {
  .page_search {
    display: flex;
    // margin: 40px 0;

    .search_div {
      display: flex;
      margin-right: 20px;
      white-space: nowrap;

      > span {
        line-height: 32px;
        margin-right: 5px;
        font-size: 14px;
      }

      .el-select {
        width: 200px;
        vertical-align: middle;
      }

      .el-input {
        width: 200px;
      }
    }
  }

  .table_date {
    .create_btn {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;

      .left-actions {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .right-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .left_buttons {
        margin-left: 10px;
        display: flex;
        align-items: center;
        // gap: 10px;

        .selected_count {
          color: #409eff;
          font-size: 14px;
          font-weight: 500;
          margin-left: 10px;
        }
      }
    }
  }
}

.el-badge {
  margin: 0 20px 0 5px;

  .el-radio {
    margin-right: 0px;
  }
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 6px;
  max-width: 200px;
  line-height: 1.2;
}

.security-group-dialog {
  .security-group-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    padding-bottom: 10px;
    border-bottom: 1px solid #ebeef5;

    .rule-count {
      color: #909399;
      font-size: 14px;
    }
  }

  .security-group-content {
    max-height: 500px;
    overflow-y: auto;

    .security-rule-card {
      border: 1px solid #ebeef5;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 16px;
      background-color: #fafafa;

      .rule-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 16px;

        .rule-title {
          font-weight: 600;
          color: #303133;
          font-size: 16px;
        }
      }

      .rule-form {
        .el-form-item {
          margin-bottom: 16px;
        }
      }
    }

    .empty-state {
      text-align: center;
      padding: 40px 0;
    }
  }
}

.host-operation-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;

  .el-button {
    margin: 0;
  }
}

.host-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.host-pagination {
  display: flex;
  justify-content: flex-end;
}
</style>
