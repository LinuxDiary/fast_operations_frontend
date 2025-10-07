<template>
  <iframe
    class="iframe-box"
    :src="url"
    allow="camera; microphone; geolocation; storage-access; clipboard-read; clipboard-write; fullscreen; payment; usb; midi; encrypted-media; autoplay; picture-in-picture; display-capture; web-share; accelerometer; gyroscope; magnetometer; ambient-light-sensor; battery; bluetooth; nfc; speaker-selection; sync-xhr; xr-spatial-tracking"
    sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals allow-orientation-lock allow-pointer-lock allow-presentation allow-storage-access-by-user-activation allow-top-navigation allow-top-navigation-by-user-activation"
    loading="lazy"
    referrerpolicy="no-referrer-when-downgrade"
  />
  <!-- <div class="page_client_config log-container">

    <div class="table_date log-filters">
      <div style="height: calc(100vh - 250px);overflow: auto;">
        <el-table :data="clientConfigDate" ref="tableRef" row-key="key" v-loading="tableLoading" class="log-table"
          @cell-dblclick="handleDetail">
          <el-table-column type="index" width="55" label="序号" fixed="left"></el-table-column>
          <el-table-column prop="id" label="ID" fixed="left" align="center">
          </el-table-column>
          <el-table-column prop="cmd" show-overflow-tooltip label="cmd"></el-table-column>
          <el-table-column prop="start_time" label="开始时间">
            <template #default="{ row }">
              {{ formatTime(row.start_time) }}
            </template>
          </el-table-column>
          <el-table-column prop="end_time" label="结束时间">
            <template #default="{ row }">
              {{ formatTime(row.end_time) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" :width="100" fixed="right">
            <template #default="{ row }">
              <div class="log-operation-buttons">
                <el-button type="" plain size="small" @click="handleDetail(row)">详情</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <el-pagination class="log-pagination" style="margin-top: 10px;" v-model:currentPage="query.page" v-model:page-size="query.size"
        :total="total" background layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[100, 200, 300, 500]"
        @change="getData" />
    </div>
  </div>

  <el-dialog v-model="dialogVisible" title="详情" width="900px" align-center>
    <el-descriptions :column="1" :border="true" label-width="100px" style="width: 100%">
      <el-descriptions-item label="cmd">
        <pre style="width: 750px;" class="stdout-pre">
                {{ rowDetail.cmd }}
            </pre>
      </el-descriptions-item>
      <el-descriptions-item label="开始时间">
        {{ formatTime(rowDetail.start_time) }}
      </el-descriptions-item>
      <el-descriptions-item label="结束时间">
        {{ formatTime(rowDetail.end_time) }}
      </el-descriptions-item>
      <el-descriptions-item label="更新时间">
        {{ formatTime(rowDetail.update_time) }}
      </el-descriptions-item>
      <el-descriptions-item label="errout">
        <pre style="width: 750px;" class="stdout-pre">
                {{ rowDetail.errout }}
            </pre>
      </el-descriptions-item>
      <el-descriptions-item label="stdout">
        <pre style="width: 750px;" class="stdout-pre">
                {{ rowDetail.stdout }}
            </pre>
      </el-descriptions-item>
    </el-descriptions>
  </el-dialog> -->
</template>
<script setup lang="ts">
import { routeInterceptor } from '@/utils/routeInterceptor';

const url = routeInterceptor.getBaseURL().replace('/api', '') + import.meta.env.VITE_LOG_URL;
console.log('url', url);
// import { ref, reactive, onMounted, onUnmounted, watch } from 'vue';
// import {
//   deleteProject,
//   getCommandDetail,
//   getCommandLogs,
//   getProjectList
// } from '@/api';
// import { useClipboard, useWebSocket } from '@vueuse/core'
// import { dayjs, ElMessage, ElMessageBox } from 'element-plus';

// const tableRef = ref();
// const tableLoading = ref(false);

// const formatTime = (time: string) => {
//   if (!time || time === '0') return ''
//   return dayjs(Number(time)).format('YYYY-MM-DD HH:mm:ss')
// }
// const { copy } = useClipboard({ legacy: true });    // 复制
// const total = ref(0);
// const query = ref({
//   page: 1,
//   size: 100,
// })
// const editClientConfigRef = ref();

// const clientConfigDate = ref<any>([]);

// const previewComponentRef = ref();

// const copyClientRef = ref();
// //默认查询
// const getData = () => {
//   getList()

// };
// const getList = async () => {
//   tableLoading.value = true;
//   await getCommandLogs({ ...query.value }).then(res => {
//     clientConfigDate.value = res.data;
//   })
//   tableLoading.value = false;
// }

// //创建项目
// const createClientHandler = () => {
//   editClientConfigRef.value.open()
// };
// //修改项目配置
// const updateClientConfigHandler = (row: any) => {
//   editClientConfigRef.value.open(row)

// };
// // 创建项目回调
// const getCloseCallBack = () => {
//   getData()
// };

// const handleDelete = async (key: string) => {
//   await deleteProject(key);
//   ElMessage.success("删除成功");
//   getData();
// };

// // 复制
// const handleCopy = async (key: string) => {
//   await copy(key);
//   ElMessage.success("复制成功");
// };
// // 复制项目
// const handleCopyClient = (key: string) => {
//   copyClientRef.value.open(key, getList);
// };
// const rowDetail = ref<any>({})
// const dialogVisible = ref(false)
// const currentRow = ref<any>({});
// const handleDetail = async (row:any) => {
//   currentRow.value = row;
//   const res = await getCommandDetail(
//     row.id
//   )
//   rowDetail.value = res
//   dialogVisible.value = true
// }

// onMounted(async () => {
//   getData()
// });
</script>
<style lang="scss" scoped>
.iframe-box {
  width: 100%;
  height: calc(100vh - 150px);
  border: 0;
}
.stdout-pre {
  white-space: pre-wrap;
  height: 200px;
  overflow: auto;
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
