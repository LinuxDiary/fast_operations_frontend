<template>
  <div class="page_client_config">

    <div class="table_date">
      <div class="create_btn">
        <el-button type="primary" @click="createClientHandler" style="text-align: right;">创建服务器</el-button>
      </div>


      <el-table border style="height: calc(100vh - 240px);" :data="listData" ref="tableRef" row-key="key"
        v-loading="tableLoading">
        <el-table-column type="index" width="55" label="序号" fixed="left"></el-table-column>
        <el-table-column prop="id" label="ID" fixed="left">
          <template #default="{ row }">
            <el-tag type="primary" @click="handleCopy(row.id)">{{ row.id }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="名称"></el-table-column>
        <el-table-column prop="ip" label="IP"></el-table-column>
        <el-table-column prop="ports" label="端口"></el-table-column>
        <el-table-column prop="type" label="类型">
          <template #default="{ row }">
            {{ row.type === 0 ? '主机' : '集群' }}
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注"></el-table-column>
        <el-table-column label="操作" :width="380" fixed="right">
          <template #default="{ row }">
            <el-popconfirm title="你确定要删除吗?" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button type="primary" size="small">删除</el-button>
              </template>
            </el-popconfirm>
            <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
            <el-button type="primary" plain size="small" @click="handleRunClick(row)">执行脚本</el-button>
            <el-button type="primary" plain size="small" @click="handleUpload(row)">上传密钥</el-button>
            <!-- <el-button type="success" size="small" @click="handleCopyClient(row.key)">复制</el-button> -->
          </template>
        </el-table-column>
      </el-table>
      <!-- 分页器 -->
      <el-pagination style="margin-top: 10px;" v-model:currentPage="query.page" v-model:page-size="query.size"
        :total="total" background layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[100, 200, 300, 500]"
        @change="getData" />
    </div>
  </div>


  <el-dialog v-model="runDialogVisible" title="请选择要执行的脚本" width="500px">
    <el-form ref="runFormRef" label-width="100px">
      <el-form-item label="脚本内容" prop="scriptContent">
        <el-select v-model="scriptContent" placeholder="请选择脚本">
          <el-option v-for="item in selectConfigList" :key="item.id" :label="item.name" :value="item.id"></el-option>
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="" @click="runDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleRunConfrim">执行</el-button>
    </template>
  </el-dialog>
  <!-- 创建项目 -->
  <editClient ref="editClientConfigRef" @close="getCloseCallBack" />
  <UploadDialog v-model="uploadDialogVisible" :related-id="currentCheckId" />
</template>
<script setup lang="ts">
import UploadDialog from './components/UploadDialog.vue';
import { ref, reactive, onMounted, onUnmounted, watch, computed } from 'vue';
import editClient from './editClient.vue';
import {
  deleteServer,
  getConfigList,
  getServerList,
  runScript
} from '@/api';
import { useClipboard, useWebSocket } from '@vueuse/core'
import { ElMessage, ElMessageBox } from 'element-plus';

const tableRef = ref();
const tableLoading = ref(false);

const { copy } = useClipboard({ legacy: true });    // 复制
const total = ref(0);
const query = ref({
  page: 1,
  size: 100,
})
const editClientConfigRef = ref();

const listData = ref<any>([]);

const previewComponentRef = ref();

const copyClientRef = ref();
//默认查询
const getData = () => {
  getList()

};
const configList = ref<any>([])
const getConfigData = async () => {
  const res = await getConfigList({ page: 1, size: 999 })
  configList.value = res.data
}
const getList = async () => {
  tableLoading.value = true;
  await getServerList({ ...query.value }).then(res => {
    listData.value = res.data;
  })
  tableLoading.value = false;
}
const uploadDialogVisible = ref(false)
//创建项目
const createClientHandler = () => {
  editClientConfigRef.value.open()
};
//修改项目服务器
const updateClientConfigHandler = (row: any) => {
  editClientConfigRef.value.open(row)

};
// 创建项目回调
const getCloseCallBack = () => {
  getData()
};
const selectConfigList = computed(() => {
  return configList.value.filter((filter: { id: any; }) => {

    return serverConfigList.value.findIndex((find: any) => find === filter.id) > -1

  })
})
const runDialogVisible = ref(false)
const scriptContent = ref<any>()
const serverConfigList = ref<any>()
const handleDelete = async (key: string) => {
  await deleteServer(key)
  getData();
};

// 复制
const handleCopy = async (key: string) => {
  await copy(key);
  ElMessage.success("复制成功");
};
// 复制项目
const handleCopyClient = (key: string) => {
  copyClientRef.value.open(key, getList);
};

const handleRunClick = (row: any) => {
  scriptContent.value = undefined
  serverConfigList.value = row.configs
  currentCheckId.value = row.id
  runDialogVisible.value = true

}
const handleUpload = (row: any) => {
  currentCheckId.value = row.id
  uploadDialogVisible.value = true
}
const currentCheckId = ref()
onMounted(async () => {
  getData()
  getConfigData()
});


const handleRunConfrim = async () => {
  if (!scriptContent.value) {
    ElMessage.warning('请选择脚本')
    return
  }
  try {

    await runScript({ config_id: scriptContent.value, id: currentCheckId.value })
    ElMessage.success("执行成功");
    runDialogVisible.value = false
  } catch (error) {

  }
}
</script>
<style lang="scss" scoped>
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
      justify-content: space-between;
      margin-bottom: 20px;
    }
  }
}

.el-badge {
  margin: 0 20px 0 5px;

  .el-radio {
    margin-right: 0px;
  }
}
</style>