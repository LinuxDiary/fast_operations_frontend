<template>
  <div class="page_client_config">
    <div class="table_date">
      <div class="create_btn">
        <el-button type="primary" @click="editTempHandler" style="text-align: right;">添加模板</el-button>
      </div>
      <el-table border :data="clientConfigTemplateData" style="height: calc(100vh - 240px);">
        <el-table-column prop="id" label="id"></el-table-column>
        <el-table-column prop="name" label="模板名称"></el-table-column>
        <el-table-column prop="version" label="版本"></el-table-column>
        <el-table-column prop="type" label="类型"></el-table-column>
        <el-table-column prop="config_template" label="模板类型"></el-table-column>
        <el-table-column prop="files.filename" label="上传文件"></el-table-column>
        <!-- <el-table-column prop="enable" label="是否开启" width="100">
          <template #default="{ row }">
            <el-switch v-model="row.enable" :active-value="1" :inactive-value="0"
              @change="changeEnableHandler(row)"></el-switch>
          </template>
</el-table-column> -->
        <el-table-column label="操作" width="230">
          <template #default="{ row }">
            <el-popconfirm title="你确定要删除吗?" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button type="primary" size="small">删除</el-button>
              </template>
            </el-popconfirm>
            <el-button type="primary" size="small" plain @click="updateClientConfigHandler(row)">修改</el-button>
            <el-button type="primary" size="small" plain @click="uploadFile(row.id)">上传</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

  </div>
  <!-- 分页器 -->
  <el-pagination style="margin-top: 10px;" v-model:currentPage="query.page" v-model:page-size="query.size"
    :total="total" background layout="->,total, sizes, prev, pager, next, jumper" @change="getData" />
  <!-- 添加模板 -->
  <editTemplate ref="editTemplateRef" @callback="getCloseCallBack" />

  <!-- 上传弹窗 -->
  <UploadDialog v-model="uploadDialogVisible" :related-id="currentUploadId" @success="handleUploadSuccess"
    @error="handleUploadError" />

</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import editTemplate from './editTemplate.vue';
import { getTemplateList, deleteTemplateList } from '@/api';
import { ElMessage, ElMessageBox } from "element-plus";
import UploadDialog from "./components/UploadDialog.vue";

const querySearch = reactive({
  username: '',
  type: '',
  key: '',
  name: '',
});
const query = ref({
  page: 1,
  size: 20,
})

const total = ref(0);
const editTemplateRef = ref();
const editClientRef = ref(null);
const clientConfigTemplateData = ref<any[]>([]);
//查询
const userSelect = () => {
  console.log('userSelect');
};
//
const getData = () => {

  getTemplateList(query.value).then(res => {
    console.log(res, 'res');
    clientConfigTemplateData.value = res.data;

  })
  // getClientTemplate(query.value).then(res => {
  //   clientConfigTemplateData.value = res.list;
  //   total.value = res.total;
  // });
};
//添加模板
const editTempHandler = () => {
  console.log('createClientHandler');
  // 新增项目模板按钮方法
  editTemplateRef.value.open();
}

//修改配置
const updateClientConfigHandler = (row: any) => {
  console.log('updateClientConfigHandler');
  editTemplateRef.value.open(row);

};

// 创建回调
const getCloseCallBack = () => {
  getData()
};
onMounted(() => {
  getData()
});

const userList = ref<any[]>([]);


const handleDelete = async (id: string) => {
  await deleteTemplateList(id);
  getData();
};
// 上传弹窗相关状态
const uploadDialogVisible = ref(false);
const currentUploadId = ref('');

/**
 * 打开上传弹窗
 * @param id - 关联的模板ID
 */
const uploadFile = (id: string) => {
  currentUploadId.value = id;
  uploadDialogVisible.value = true;
};

/**
 * 上传成功回调
 * @param files - 上传成功的文件列表
 */
const handleUploadSuccess = () => {
  ElMessage.success('文件上传成功');
  uploadDialogVisible.value = false;
  // 可以在这里刷新列表或执行其他操作
  getData();
};

/**
 * 上传失败回调
 * @param error - 错误信息
 */
const handleUploadError = (error: any) => {
  console.error('上传失败:', error);
  ElMessage.error('文件上传失败');
};
</script>
<style lang="scss">
.page_client_config {
  .page_search {
    display: flex;
    margin: 40px 0;

    .search_div {
      display: flex;
      margin-right: 20px;
      white-space: nowrap;
      line-height: 40px;
    }
  }

  .table_date {
    .create_btn {
      margin-bottom: 20px;
    }
  }
}
</style>