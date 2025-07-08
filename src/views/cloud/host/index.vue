<template>
  <div class="page_client_config">

    <div class="table_date">
      <div class="create_btn">
        <el-button type="primary" @click="createClientHandler" style="text-align: right;">创建云主机</el-button>
      </div>
      <el-table border style="height: calc(100vh - 250px);" :data="listData" ref="tableRef" row-key="id"
        v-loading="tableLoading">
        <el-table-column prop="id" label="ID"> </el-table-column>
        <el-table-column prop="name" label="实例状态"></el-table-column>
        <el-table-column prop="ip" label="示例类型"></el-table-column>
        <el-table-column prop="sshport" label="公有IPv4 DNS"></el-table-column>
        <el-table-column prop="remark" label="公有IPv4 地址"></el-table-column>
        <el-table-column prop="remark" label="IP6 IP"></el-table-column>
        <el-table-column prop="remark" label="密钥名称"></el-table-column>
        <el-table-column prop="remark" label="启动时间"></el-table-column>
        <el-table-column label="操作" :width="440" fixed="right">
          <template #default="{ row }">
            <el-popconfirm title="你确定要删除吗?" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button type="primary" size="small">删除</el-button>
              </template>
            </el-popconfirm>
            <el-button type="primary" size="small" plain @click="handleCloneClick(row)">克隆</el-button>

            <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
          </template>
        </el-table-column>
      </el-table>
      <!-- 分页器 -->
      <el-pagination style="margin-top: 10px;" v-model:currentPage="query.page" v-model:page-size="query.size"
        :total="total" background layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[10, 20, 30, 50]"
        @change="getData" />
    </div>
  </div>
  <editHost ref="editHostRef" @close="getCloseCallBack" />

</template>
<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, watch, computed, nextTick } from 'vue';
import {
  cloneServer,
  deleteServer,
  getProjectList,
  getServerList,
  updateServer
} from '@/api';
import editHost from './edit.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
const tableRef = ref();
const tableLoading = ref(false);
const total = ref(0);
const query = ref({
  page: 1,
  size:10
})
const editHostRef=ref()
const listData = ref<any>([]);

//默认查询
const getData = () => {
  getList()
};
const configList = ref<any>([])
const getConfigData = async () => {
  const res = await getProjectList({ page: 1, size: 999 })
  configList.value = res.data
}
const getList = async () => {
  tableLoading.value = true;
  // await getServerList({ ...query.value }).then(res => {
  //   listData.value = res.list;
  // })
  tableLoading.value = false;
}
const uploadDialogVisible = ref(false)
//创建项目
const createClientHandler = () => {
  editHostRef.value.open()
};
//修改项目主机
const updateClientConfigHandler = (row: any) => {
  editHostRef.value.open(row)

};
const handleDelete = async (key: string) => {
  await deleteServer(key)
  getData();
};
// 创建项目回调
const getCloseCallBack = () => {
  getData()
};


const handleCloneClick = (row:any) => {
  ElMessageBox.confirm('确认克隆该主机吗？', '克隆主机', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    // 克隆逻辑
    const res = await cloneServer(row.id);
    if (res) {
      ElMessage.success('主机克隆成功');
      getData();
    } else {
      // ElMessage.error('项目克隆失败');
    }
  }).catch(() => {
    // 用户取消操作
  });
}




onMounted(async () => {
  getData()
  getConfigData()
});

</script>
<style lang="scss" scoped>
.log-warp {
  height: 380px;
  margin-top: 20px;

  .log-box {
    height: 285px;
    overflow: auto;
    background: #1e1e1e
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

      >span {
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
</style>