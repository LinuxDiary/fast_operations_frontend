<template>
  <div class="page_client_config cloud-host-container">
    <el-tabs v-model="activeTab" @tab-change="handleTabChange" class="account-tabs">
      <el-tab-pane label="AWS 账号" name="aws" />
      <el-tab-pane label="Cloudflare 账号" name="cloudflare" />
      <el-tab-pane label="S3 账号" name="aws_s3" />
    </el-tabs>

    <div class="table_date host-list">
      <div class="host-search">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="用户名">
            <el-input
              style="width: 200px"
              v-model="searchForm.name"
              placeholder="请输入用户名"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item label="邮箱">
            <el-input
              style="width: 200px"
              v-model="searchForm.email"
              placeholder="请输入邮箱"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item label="标签">
            <TagSelector style="width: 200px" v-model="searchForm.tags" type="account" />
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="create_btn host-actions">
        <el-button id="create-host-btn" type="primary" @click="createClientHandler">添加账号</el-button>
      </div>
      <div>
        <el-table
          height="calc(100vh - 340px)"
          :data="listData"
          ref="tableRef"
          row-key="id"
          v-loading="tableLoading"
          class="host-table"
          @cell-dblclick="updateClientConfigHandler"
        >
          <el-table-column prop="name" label="名称"></el-table-column>
          <el-table-column prop="type" label="账号类型"></el-table-column>
          <el-table-column prop="email" label="邮箱"></el-table-column>
          <el-table-column prop="remark" label="备注"></el-table-column>
          <el-table-column prop="tags" label="标签">
            <template #default="{ row }">
              <el-tag style="margin: 5px" v-for="tag in row.tags" :key="tag">{{ tag }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="附带信息">
            <template #default="{ row }">
              <div v-if="row.extra_info" class="extra-info-container">
                <el-tooltip placement="top">
                  <template #content>
                    <div v-for="(value, key) in parseExtraInfo(row.extra_info)" :key="key" class="info-item">
                      <span class="info-key">{{ key }}:</span>
                      <span class="info-value">{{ value }}</span>
                    </div>
                  </template>
                  <div class="extra-info">
                    <div v-for="(value, key) in parseExtraInfo(row.extra_info)" :key="key" class="info-item">
                      <span class="info-key">{{ key }}:</span>
                      <span class="info-value">{{ value }}</span>
                    </div>
                  </div>
                </el-tooltip>
              </div>
              <span v-else class="no-info">-</span>
            </template>
          </el-table-column>

          <el-table-column label="操作" :width="220" fixed="right">
            <template #default="{ row }">
              <div class="host-operation-buttons">
                <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
                <el-button type="danger" plain size="small" @click="handleDeleteClick(row)">删除</el-button>
                <!-- aws_s3 不支持同步云主机 -->
                <el-button v-if="row.type !== 'aws_s3'" type="default" plain size="small" @click="handleSyncClick(row)">同步</el-button>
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
  <editAccount ref="editAccountRef" @close="getCloseCallBack" />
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
import { ref, onMounted, reactive } from 'vue';
import { account, syncAwsAccount, updateCloudHost, cloudflare } from '@/api';
import editAccount from './edit.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { Param } from '@/types/indexApi';
const tableRef = ref();
const tableLoading = ref(false);
const total = ref(0);
const query = ref({ page: 1, size: 10 });
// 当前激活的账号类型 Tab
const activeTab = ref<'aws' | 'cloudflare' | 'aws_s3'>('aws');
import TagSelector from '@/components/TagSelector/index.vue';
import { useRouter } from 'vue-router';
const editAccountRef = ref();
const listData = ref<any>([]);

//默认查询，始终以当前 Tab 类型过滤
const getData = async () => {
  tableLoading.value = true;
  const params: Param.accountGetListReq = {
    page: query.value.page,
    page_size: query.value.size,
    ...searchForm,
    type: activeTab.value,
  };
  Object.keys(params).forEach(key => {
    if (params[key] === '' || (params[key] as any)?.length === 0) {
      delete params[key];
    }
  });
  await account.getList(params).then(res => {
    listData.value = res.list;
    total.value = res.total;
  });
  tableLoading.value = false;
};

// Tab 切换：重置到第 1 页并按新类型查询
const handleTabChange = () => {
  query.value.page = 1;
  getData();
};

// 新建时预设当前 Tab 类型
const createClientHandler = () => {
  editAccountRef.value.open(null, activeTab.value);
};
//修改项目主机
const updateClientConfigHandler = (row: any) => {
  editAccountRef.value.open(row);
};
const handleDeleteClick = (row: any) => {
  ElMessageBox.confirm('确定删除吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await account.delete(row.id, row.type ?? activeTab.value);
      getData();
    })
    .catch(() => {
      // 取消删除
    });
};
const handleSyncClick = async (row: any) => {
  if (row.type == 'aws') {
    try {
      tableLoading.value = true;
      await syncAwsAccount(row.id);
      ElMessage.success('同步成功');
      getData();
    } catch (error) {
      console.error(error);
      ElMessage.error('接口请求超时，同步失败');
      tableLoading.value = false;
    }
  } else if (row.type == 'cloudflare') {
    try {
      tableLoading.value = true;
      await cloudflare.refreshAccount(row.id);
      ElMessage.success('同步成功');
      getData();
    } catch (error) {
      console.error(error);
      ElMessage.error('接口请求超时，同步失败');
      tableLoading.value = false;
    }
  }
};
const createHostRef = ref();
const handleCreateHostClick = (row: any) => {
  // console.log(row)
  createHostRef.value.accoundOpen({ aws_account_id: row.id });
};
// 创建项目回调
const getCloseCallBack = () => {
  getData();
};

onMounted(async () => {
  getData();
});

const rules = {
  ssh_user: [{ required: true, message: '请输入ssh_user', trigger: 'blur' }],
};
const serverData = ref<any>({});
const editDialogVisible = ref(false);
const router = useRouter();
const createCloseCallBack = () => {
  ElMessageBox.confirm('创建完成，是否进入云主机页面查看', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'success',
  })
    .then(() => {
      router.push({ path: '/cloudHost' });
    })
    .catch(() => {
      // 取消创建
    });
};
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
  key: '',
  tags: [] as string[],
});
const handleSearchClick = () => {
  query.value.page = 1;
  getData();
};
const handleResetClick = () => {
  query.value.page = 1;
  searchForm.name = '';
  searchForm.email = '';
  searchForm.key = '';
  searchForm.tags = [];
  getData();
};

// 解析附带信息JSON对象
const parseExtraInfo = (extraInfo: any) => {
  if (!extraInfo) return {};

  try {
    // 如果是字符串，尝试解析为JSON
    if (typeof extraInfo === 'string') {
      return JSON.parse(extraInfo);
    }
    // 如果已经是对象，直接返回
    if (typeof extraInfo === 'object' && extraInfo !== null) {
      return extraInfo;
    }
    return {};
  } catch (error) {
    console.warn('解析附带信息失败:', error);
    // 如果解析失败，返回原始值作为单个键值对
    return { 原始数据: extraInfo };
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

    .action-flex {
      display: flex;
      align-items: center;
      justify-content: space-between;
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

.extra-info-container {
  .extra-info {
    height: 50px;
    overflow: hidden;
    margin-right: 20px;
    // overflow-y: auto
    // overflow-x: hidden;
  }
  .info-item {
    display: flex;
    align-items: center;
    margin-bottom: 4px;
    font-size: 12px;

    // word-wrap: no;
    &:last-child {
      margin-bottom: 0;
    }

    .info-key {
      font-weight: 500;
      color: #606266;
      margin-right: 6px;
      min-width: 0;
      flex-shrink: 0;
    }

    .info-value {
      color: #303133;
      word-break: nowrap;
      flex: 1;
    }
  }
}

.no-info {
  color: #c0c4cc;
  font-style: italic;
}

.account-tabs {
  padding: 0 16px;
  margin-bottom: 0;
}
</style>
