<template>
  <div class="page_client_config cloud-host-container">
    <div class="table_date host-list">
      <div class="host-search">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="名称">
            <el-input
              style="width: 200px"
              v-model="searchForm.name"
              placeholder="请输入名称"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item label="标签">
            <TagSelector style="width: 200px" v-model="searchForm.tags" type="cloudHost" />
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="create_btn host-actions">
        <el-button id="create-host-btn" type="primary" @click="createClientHandler" style="text-align: right"
          >创建开机模板</el-button
        >
      </div>
      <div>
        <el-table
          height="calc(100vh - 300px)"
          :data="listData"
          ref="tableRef"
          row-key="id"
          v-loading="tableLoading"
          class="host-table"
          @cell-dblclick="updateClientConfigHandler"
        >
          <el-table-column prop="id" label="ID" width="180">
            <template #default="{ row }">
              <el-tag style="cursor: pointer" size="small" @click="handleCopyInstanceId(row.id)" title="点击复制实例ID">
                {{ row.id }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="name" label="名称"></el-table-column>
          <!-- <el-table-column prop="create_time" label="创建时间">
            <template #default="{ row }">
              <EasyTime :time="row.create_time" />
            </template>
          </el-table-column>
          <el-table-column prop="update_time" label="更新时间">
            <template #default="{ row }">
              <EasyTime :time="row.update_time" />
            </template>
          </el-table-column> -->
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
          <el-table-column label="操作" :width="140" fixed="right">
            <template #default="{ row }">
              <div class="host-operation-buttons">
                <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
                <el-button type="danger" plain size="small" @click="deleteClientConfigHandler(row)">删除</el-button>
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
        v-model:page-size="query.size"
        :total="total"
        background
        layout="->,total, sizes, prev, pager, next, jumper"
        :page-sizes="[10, 20, 30, 50]"
        @change="getData"
      />
    </div>
  </div>
  <editHost ref="editHostRef" @close="getCloseCallBack" />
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
import { ref, onMounted, nextTick, reactive } from 'vue';
import { account, hostTemplate, updateCloudHost } from '@/api';
import TagSelector from '@/components/TagSelector/index.vue';
// import EasyTime from '@/components/tooltipEasyTime/index.vue';
import editHost from './edit.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
const tableRef = ref();
const tableLoading = ref(false);
const total = ref(0);
const query = ref({
  page: 1,
  size: 10,
});
const editHostRef = ref();
const listData = ref<any>([]);

//默认查询
const getData = () => {
  getList();
};
const getList = async () => {
  tableLoading.value = true;
  await hostTemplate.getList({ page: query.value.page, page_size: query.value.size, ...searchForm }).then(res => {
    listData.value = res.list;
    total.value = res.total;
  });
  tableLoading.value = false;
};
//创建项目
const createClientHandler = () => {
  editHostRef.value.open();
};
//修改项目主机
const updateClientConfigHandler = (row: any) => {
  editHostRef.value.open(row);
  // serverData.value = row
  // editDialogVisible.value = true
};
const deleteClientConfigHandler = async (row: any) => {
  try {
    // await terminateServer({ instanceIds: [row.instance_id], aws_account_id: row.aws_account_id })
    await ElMessageBox.confirm('确认删除吗？', '删除确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    await hostTemplate.delete(row.id);
    ElMessage.success('删除成功');
    getData();
  } catch {}
};

// 创建项目回调
const getCloseCallBack = () => {
  getData();
};

onMounted(async () => {
  getData();
});

/**
 * 复制实例ID到剪贴板
 * @param instanceId 实例ID
 */
const handleCopyInstanceId = async (instanceId: string) => {
  try {
    await navigator.clipboard.writeText(instanceId);
    ElMessage.success('复制到剪贴板');
  } catch {
    // 降级方案：使用传统的复制方法
    const textArea = document.createElement('textarea');
    textArea.value = instanceId;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('复制到剪贴板');
    } catch (fallbackError) {
      ElMessage.error('复制失败，请手动复制');
      console.error('复制失败:', fallbackError);
    } finally {
      document.body.removeChild(textArea);
    }
  }
};

const rules = {
  ssh_user: [{ required: true, message: '请输入ssh_user', trigger: 'blur' }],
};
const serverData = ref<any>({});
const editDialogVisible = ref(false);

const handleEditSubmit = async () => {
  const params = {
    ssh_user: serverData.value.ssh_user,
    id: serverData.value.id,
  };
  try {
    await updateCloudHost(params);
    editDialogVisible.value = false;
    getData();
  } catch {}
};
const searchForm = reactive({
  name: '',
  email: '',
  mark: '',
  key: '',
  tags: [],
  ip: '',
});
const handleSearchClick = () => {
  query.value.page = 1;
  getData();
};
const handleResetClick = () => {
  query.value.page = 1;
  searchForm.name = '';
  searchForm.email = '';
  searchForm.mark = '';
  searchForm.key = '';
  searchForm.tags = [];
  searchForm.ip = '';
  getData();
};
const accountList = ref<any>([]);
const filteredAccountList = ref<any>([]);
const getAccountList = async () => {
  const res = await account.getList({ page: 1, page_size: 999, type: 'aws' });
  accountList.value = res.list;
  filteredAccountList.value = res.list;
};
getAccountList();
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

.account-name {
  display: flex;
  align-items: center;

  .el-icon {
    cursor: pointer;
    margin-left: 4px;
  }
}
</style>
