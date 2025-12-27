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
          <el-form-item label="备注">
            <el-input
              style="width: 200px"
              v-model="searchForm.remark"
              placeholder="请输入备注"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item label="标签">
            <TagSelector style="width: 200px" v-model="searchForm.tags" type="startTask" />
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
        <el-button id="create-host-btn" type="primary" @click="createScriptHandler" style="text-align: right"
          >创建开机任务</el-button
        >
      </div>
      <div>
        <el-table
          height="calc(100vh - 350px)"
          :data="listData"
          ref="tableRef"
          row-key="id"
          v-loading="tableLoading"
          class="host-table"
          @cell-dblclick="updateClientConfigHandler"
        >
          <el-table-column prop="id" label="id">
            <template #default="{ row }">
              <el-tag style="cursor: pointer" size="small" @click="handleCopyInstanceId(row.id)" title="点击复制实例ID">
                {{ row.id }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="name" label="名称"></el-table-column>
          <el-table-column prop="description" label="描述"></el-table-column>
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
import { ref, onMounted, reactive } from 'vue';
import { startUp, task } from '@/api';
import SelectScript from '@/components/selectScript/index.vue';
import editScript from './edit.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Param } from '@/types/indexApi';
const tableRef = ref();
const tableLoading = ref(false);
const total = ref(0);

const query = ref<Param.startUpGetListReq>({
  page: 1,
  pageSize: 10,
});
const editScriptRef = ref<{ open: (row?: TaskInfo) => void }>();
const listData = ref<TaskInfo[]>([]);

//默认查询
const getData = async (): Promise<void> => {
  tableLoading.value = true;
  const params: Param.startUpGetListReq = {
    ...query.value,
    ...searchForm,
  };
  Object.keys(params).forEach(key => {
    if (params[key] === '' || params[key]?.length === 0) {
      delete params[key];
    }
  });
  try {
    const res: PaginatedResponse<TaskInfo> = await startUp.getList(params);
    listData.value = res.tasks || res.list || [];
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
      await startUp.delete(row.id);
      getData();
      ElMessage.success('删除成功');
    })
    .catch(() => {
      // 取消删除
    });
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
const searchForm = reactive({
  task_name: '',
  remark: '',
  tags: [],
  script_id: '',
});
const handleSearchClick = () => {
  query.value.page = 1;
  getData();
};
const handleResetClick = () => {
  query.value.page = 1;
  searchForm.task_name = '';
  searchForm.remark = '';
  searchForm.tags = [];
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
      // text-align: right;
      display: flex;
      // justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;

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
