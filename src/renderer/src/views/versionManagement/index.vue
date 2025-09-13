<template>
  <div class="page_client_config">
    <div class="table_date">
      <!-- <div style="display: flex;justify-content: space-between;"> -->
      <div class="host-search">
        <el-form :inline="true" :model="query" class="demo-form-inline">
          <el-form-item label="名称">
            <el-input
              style="width: 200px"
              v-model="query.name"
              placeholder="请输入名称"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="create_btn server-actions">
        <el-button id="create-server-btn" type="primary" @click="createClientHandler" style="text-align: right"
          >创建版本</el-button
        >
      </div>
      <div class="server-filters" style="display: flex"></div>

      <!-- </div> -->
      <div style="height: calc(100vh - 300px); overflow: auto">
        <el-table
          :data="listData"
          ref="tableRef"
          row-key="id"
          v-loading="tableLoading"
          class="server-table"
          @cell-dblclick="updateClientConfigHandler"
        >
          <el-table-column prop="id" label="ID"> </el-table-column>
          <el-table-column prop="version" label="版本号" align="center"></el-table-column>
          <el-table-column label="是否启用" align="center">
            <template #default="{ row }">
              <el-switch v-model="row.available" @change="handleSwitchChange(row)" />
            </template>
          </el-table-column>
          <el-table-column prop="desc" label="描述" align="center"></el-table-column>
          <el-table-column label="操作" :width="140" fixed="right">
            <template #default="{ row }">
              <div class="server-operation-buttons">
                <el-button type="danger" plain size="small" @click="handleDelete(row.id)">删除</el-button>
                <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页器 -->
      <el-pagination
        style="margin-top: 10px"
        v-model:currentPage="query.page"
        v-model:page-size="query.size"
        :total="total"
        background
        layout="->,total, sizes, prev, pager, next, jumper"
        :page-sizes="[100, 200, 300, 500]"
        @change="getData"
      />
    </div>
  </div>
  <editClient ref="editClientConfigRef" @close="getCloseCallBack" />
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import editClient from './editClient.vue';

import { getProjectList, host, version } from '@/api';
import { ElMessageBox } from 'element-plus';

const tableRef = ref();
const tableLoading = ref(false);

const query = ref({
  name: '',
  size: 10,
  page: 1,
});
const total = ref(0);
const editClientConfigRef = ref();

const listData = ref<any>([]);

//默认查询
const getData = () => {
  getList();
};
const configList = ref<any>([]);
const getConfigData = async () => {
  const res = await getProjectList({ page: 1, size: 999 });
  configList.value = res.data;
};
const getList = async () => {
  tableLoading.value = true;
  await version.getList({ ...query.value }).then(res => {
    listData.value = res.list;
  });
  tableLoading.value = false;
};
//创建项目
const createClientHandler = () => {
  editClientConfigRef.value.open();
};
//修改项目服务器
const updateClientConfigHandler = (row: any) => {
  editClientConfigRef.value.open(row);
};
// 创建项目回调
const getCloseCallBack = () => {
  getData();
};
const handleDelete = async (key: string) => {
  ElMessageBox.confirm('确认删除该版本吗？', '删除版本', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    await version.delete(key);
    getData();
  });
};

const handleSearchClick = () => {
  getData();
};
const handleResetClick = () => {
  query.value = {
    name: '',
    size: 10,
    page: 1,
  };
  getData();
};

const handleSwitchChange = async (row: any) => {
  await version.update({
    ...row,
    available: row.available,
  });
};

onMounted(async () => {
  getData();
  getConfigData();
});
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
  // display: flex;
  // flex-wrap: wrap;
  // align-items: center;
  // gap: 6px 6px;
  // max-width: 200px;
  // line-height: 1.2;
}
</style>
