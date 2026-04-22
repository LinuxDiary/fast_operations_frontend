<template>
  <div class="page_client_config cloud-host-container">
    <div class="table_date host-list">
      <div class="host-search">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="账号">
            <SelectAccount v-model="searchForm.aws_account_id" @change="handleAccountChange" type="id" />
          </el-form-item>
          <!-- <el-form-item label="名称">
            <el-input
              style="width: 200px"
              v-model="searchForm.name"
              placeholder="请输入名称"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item> -->
          <el-form-item label="地区">
            <el-select
              v-model="searchForm.region"
              placeholder="请选择区域"
              style="width: 200px"
              :disabled="!searchForm.aws_account_id"
              :loading="loadRegion"
              @visible-change="handleRegionVisibleChange"
              clearable
            >
              <el-option v-for="region in regionList" :key="region.value" :label="region.label" :value="region.value" />
            </el-select>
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
            <TagSelector style="width: 200px" v-model="searchForm.tags" type="securityGroup" clearable />
          </el-form-item>
          <el-form-item label="状态">
            <el-radio-group v-model="searchForm.active" @change="handleSearchClick">
              <el-radio label="">全部</el-radio>
              <el-radio :label="true">可用</el-radio>
              <el-radio :label="false">不可用</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="create_btn host-actions">
        <div class="action-flex">
          <el-button id="create-host-btn" type="primary" @click="createClientHandler" style="text-align: right"
            >创建安全组</el-button
          >
        </div>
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
          <el-table-column prop="group_id" label="ID" width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <el-tag
                style="cursor: pointer"
                size="small"
                @click="handleCopyInstanceId(row.group_id)"
                title="点击复制ID"
                type="primary"
                >{{ row.group_id }}</el-tag
              >
            </template>
          </el-table-column>
          <el-table-column prop="description" label="描述" show-overflow-tooltip></el-table-column>
          <!-- <el-table-column prop="name" label="创建时间">
            <template #default="{ row }">
              <EasyTime :time="row.create_time" />
            </template>
          </el-table-column>
          <el-table-column prop="name" label="修改时间">
            <template #default="{ row }">
              <EasyTime :time="row.update_time" />
            </template>
          </el-table-column> -->
          <el-table-column prop="active" label="状态">
            <template #default="{ row }">
              <el-tag :type="row.active ? 'success' : 'danger'">{{ row.active ? '可用' : '不可用' }}</el-tag>
            </template>
          </el-table-column>
          <!-- <el-table-column prop="access_key_id" label="access_key_id"></el-table-column>-->
          <el-table-column prop="region" label="地区" width="140">
            <template #default="{ row }">
              {{ getRegionDisplayName(row.region) }}
            </template>
          </el-table-column>
          <el-table-column prop="vpc_id" label="vpc_id" :width="180">
            <template #default="{ row }">
              <el-tag style="cursor: pointer" size="small" @click="handleCopyInstanceId(row.vpc_id)" title="点击复制ID" type="primary">{{ row.vpc_id }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="tags" label="标签">
            <template #default="{ row }">
              <el-tag style="margin: 5px" v-for="tag in row.tags" :key="tag">{{ tag }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="create_time" label="创建时间" sortable>
            <template #default="{ row }">
              {{ formatDate(row.create_time) }}
            </template>
          </el-table-column>
          <el-table-column prop="update_time" label="更新时间" sortable >
            <template #default="{ row }">
              <!-- {{ new Date(Number(row.updatedAt)).toLocaleString() }} -->
              {{ formatDate(row.update_time) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" :width="280" fixed="right">
            <template #default="{ row }">
              <div class="host-operation-buttons" v-if="row.active">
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
import { formatDate } from '@/utils/date';
import { ref, onMounted, reactive } from 'vue';
import { security, syncAwsAccount, updateCloudHost, ec2instance } from '@/api';
// import EasyTime from '@/components/tooltipEasyTime/index.vue';
import editAccount from './edit.vue';
import SelectAccount from '@/components/selectAccount/index.vue';

import { ElMessage, ElMessageBox } from 'element-plus';
import { getRegionDisplayName, convertRegionsToOptions } from '@/utils/aws-regions';
import type { Param } from '@/types/indexApi';

const tableRef = ref();
const tableLoading = ref(false);
const total = ref(0);
const query = ref({
  page: 1,
  pageSize: 10,
});
import TagSelector from '@/components/TagSelector/index.vue';
import { useRouter } from 'vue-router';
const editAccountRef = ref();
const listData = ref<any>([]);

//默认查询
const getData = async () => {
  tableLoading.value = true;
  const params: Param.securityGetListReq = {
    ...query.value,
    ...searchForm,
  };
  Object.keys(params).forEach(key => {
    if (params[key] === '' || params[key]?.length === 0) {
      delete params[key];
    }
  });
  await security.getList(params).then(res => {
    listData.value = res.list;
    total.value = res.total;
  });
  tableLoading.value = false;
};
//创建项目
const createClientHandler = () => {
  editAccountRef.value.open();
};
//修改项目主机
const updateClientConfigHandler = (row: any) => {
  if (row.active) {
    editAccountRef.value.open(row);
  }
};
const handleDeleteClick = (row: any) => {
  ElMessageBox.confirm('确定删除吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      tableLoading.value = true;
      try {
        await security.delete(row.aws_account_id, row.group_id);
        ElMessage.success('删除成功');
        getData();
      } finally {
        tableLoading.value = false;
      }
    })
    .catch(() => {
      // 取消删除
    });
};
const handleSyncClick = async (row: any) => {
  try {
    tableLoading.value = true;
    await syncAwsAccount(row.id);
    ElMessage.success('同步成功');
    getData();
  } catch (error) {
    console.error(error);
    tableLoading.value = false;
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
  tags: [],
  type: '',
  aws_account_id: '',
  region: '',
  active: '',
  description: '',
});
const handleSearchClick = () => {
  query.value.page = 1;
  getData();
};
const regionList = ref<UI.Option[]>([]);
const loadRegion = ref(false);
const regionCache = ref<Record<string, UI.Option[]>>({});
const getRegionList = async (withLoading = false) => {
  if (!searchForm.aws_account_id) return;
  const id = String(searchForm.aws_account_id);
  const cached = regionCache.value[id];
  if (cached && cached.length > 0) {
    regionList.value = cached;
    return;
  }
  if (withLoading) loadRegion.value = true;
  try {
    const res = await ec2instance.regionList(id);
    const opts = convertRegionsToOptions(res.regions);
    regionCache.value[id] = opts;
    regionList.value = opts;
  } finally {
    if (withLoading) loadRegion.value = false;
  }
};
const handleRegionVisibleChange = async (visible: boolean) => {
  if (visible) {
    if (!regionList.value || regionList.value.length === 0) {
      await getRegionList(true);
    }
  }
};
const handleAccountChange = () => {
  searchForm.region = '';
  regionList.value = [];
  query.value.page = 1;
  getData();
};
const handleResetClick = () => {
  query.value.page = 1;
  searchForm.name = '';
  searchForm.email = '';
  searchForm.key = '';
  searchForm.tags = [];
  searchForm.type = '';
  searchForm.aws_account_id = '';
  searchForm.region = '';
  searchForm.description = '';
  searchForm.active = '';
  getData();
};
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
</style>
