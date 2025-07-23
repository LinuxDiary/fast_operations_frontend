<template>
  <div class="page_client_config template-container">
    <div class="table_date">
      <div class="create_btn template-actions">
        <el-button id="add-template-btn" type="primary" @click="editTempHandler"
          style="text-align: right;">添加模板</el-button>
        <el-button id="import-template-btn" type="" @click="handleImport" plain
          style="text-align: right;">导入</el-button>
      </div>
      <div style="height: calc(100vh - 250px);overflow: auto;">
        <el-table :data="template.tableList" v-loading="template.tableLoading" class="template-table">
          <el-table-column prop="id" label="id"></el-table-column>
          <el-table-column prop="name" label="模板名称"></el-table-column>
          <el-table-column prop="version" label="版本"></el-table-column>
          <el-table-column prop="type" label="类型"></el-table-column>
          <el-table-column prop="config_template" label="模板类型"></el-table-column>
          <el-table-column label="操作" width="260" class="template-operations">
            <template #default="{ row }">
              <div class="template-operation-buttons">
                <el-button type="danger" plain size="small" @click="handleDelete(row.id)">删除</el-button>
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
  <el-pagination class="template-pagination" style="margin-top: 10px;" v-model:currentPage="template.query.page"
    v-model:page-size="template.query.size" :total="template.total" background
    layout="->,total, sizes, prev, pager, next, jumper" @change="getData" />
  <!-- 添加模板 -->
  <editTemplate ref="editTemplateRef" @callback="getCloseCallBack" />
  <importCodeDialog ref="importCodeDialogRef" @submit="importCodeSubmit" />
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import editTemplate from './editTemplate.vue';
import { Template } from '@/business/template/template';
import importCodeDialog from '@/components/importCodeDialog/index.vue'
// 创建Template业务类实例
const template = reactive(new Template())

const editTemplateRef = ref();

const getData = async () => {
  await template.getList()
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
const getCloseCallBack = async () => {
  await getData()
};

onMounted(async () => {
  await template.init()
});

const handleDelete = async (id: string) => {
  await template.deleteTemplate(id);
};
/**
 * 导出模板配置为二进制文件
 */
const handleExport = async (item: any) => {
  await template.exportTemplate(item)
}

const handleCloneClick = async (row: any) => {
  await template.cloneTemplate(row.id)
}

const importCodeSubmit = async (formData: FormData) => {
  await template.importTemplate(formData)
  importCodeDialogRef.value.close()
}

const handleImport = () => {
  importCodeDialogRef.value.open()
}

const importCodeDialogRef = ref()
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
