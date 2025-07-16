<template>
  <div class="page_client_config template-container">
    <div class="table_date">
      <div class="create_btn template-actions">
        <el-button id="add-template-btn" type="primary" @click="editTempHandler" style="text-align: right;">添加模板</el-button>
        <el-button id="import-template-btn" type="" @click="handleImport" plain style="text-align: right;">导入</el-button>
      </div>
      <div style="height: calc(100vh - 250px);overflow: auto;">
        <el-table :data="clientConfigTemplateData" v-loading="loading" class="template-table">
          <el-table-column prop="id" label="id"></el-table-column>
          <el-table-column prop="name" label="模板名称"></el-table-column>
          <el-table-column prop="version" label="版本"></el-table-column>
          <el-table-column prop="type" label="类型"></el-table-column>
          <el-table-column prop="config_template" label="模板类型"></el-table-column>
          <el-table-column label="操作" width="260" class="template-operations">
            <template #default="{ row }">
              <div class="template-operation-buttons">
                <el-popconfirm title="你确定要删除吗?" @confirm="handleDelete(row.id)">
                  <template #reference>
                    <el-button type="danger" plain size="small">删除</el-button>
                  </template>
                </el-popconfirm>
                <el-button type="primary" size="small" plain @click="updateClientConfigHandler(row)">修改</el-button>
                <el-button type="default" size="small" plain @click="handleCloneClick(row)">克隆</el-button>
                <el-button type="default" size="small" plain @click="handleExport(row)">导出</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
        </div>
        
    </div>

  </div>
  <!-- 分页器 -->
  <el-pagination class="template-pagination" style="margin-top: 10px;" v-model:currentPage="query.page" v-model:page-size="query.size"
    :total="total" background layout="->,total, sizes, prev, pager, next, jumper" @change="getData" />
  <!-- 添加模板 -->
  <editTemplate ref="editTemplateRef" @callback="getCloseCallBack" />
  <importCodeDialog ref="importCodeDialogRef" @submit="importCodeSubmit" />
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import editTemplate from './editTemplate.vue';
import { getTemplateList, deleteTemplateList, getTemplateDetail, importTemplate, exportTemplate, cloneTemplate } from '@/api';
import { ElMessage, ElMessageBox } from "element-plus";
import { exportToJsonFile, removeIdFields, downloadBinaryFile } from '@/utils/index';
import importCodeDialog from '@/components/importCodeDialog/index.vue'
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
const loading=ref(false)
const getData = () => {
  loading.value=true
  getTemplateList(query.value).then(res => {
    console.log(res, 'res');
    clientConfigTemplateData.value = res.data;
    total.value = res.total;
  }).finally(()=>{
    loading.value=false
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
 * 导出模板配置为二进制文件
 * @param {any} item - 模板项数据
 */
const handleExport = async (item: any) => {
  try {
    const res = await exportTemplate(item.id);
    if (res) {
      // 使用模板名称作为文件名，如果没有则使用默认名称
      const filename = item.name ? `template_${item.name}_${item.id}.zip` : `template_${item.id}.zip`;
      // 下载二进制文件
      downloadBinaryFile(res, filename, 'application/zip');
      ElMessage.success('模板导出成功');
    } else {
      ElMessage.error('获取模板详情失败');
    }
  } catch (error) {
    console.error('导出模板失败:', error);
    ElMessage.error('导出模板失败');
  }
}

const handleCloneClick = (row: any) => {
  ElMessageBox.confirm('确认克隆该模板吗？', '克隆模板', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    // 克隆逻辑
    const res = await cloneTemplate(row.id);
    if (res) {
      ElMessage.success('模板克隆成功');
      getData();
    } else {
      // ElMessage.error('模板克隆失败');
    }
  }).catch(() => {
    // 用户取消操作
  });
}
const importCodeDialogRef=ref()
const importCodeSubmit = async (formData:FormData)=>{
  await importTemplate(formData)
  importCodeDialogRef.value.close()
  getData()

}
const handleImport=()=>{
  importCodeDialogRef.value.open()

}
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