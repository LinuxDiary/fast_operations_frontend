<template>
  <div class="page_client_config template-container">
    <div class="table_date">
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
            <TagSelector style="width: 200px" v-model="searchForm.tags" type="template" />
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="create_btn template-actions">
        <el-button id="add-template-btn" type="primary" @click="editTempHandler" style="text-align: right"
          >添加模板</el-button
        >
        <el-button id="import-template-btn" type="" @click="handleImport" plain style="text-align: right"
          >导入</el-button
        >
      </div>
      <div style="height: calc(100vh - 300px); overflow: auto">
        <el-table
          :data="clientConfigTemplateData"
          v-loading="loading"
          class="template-table"
          @cell-dblclick="updateClientConfigHandler"
        >
          <el-table-column prop="id" label="id"></el-table-column>
          <el-table-column prop="name" label="模板名称"></el-table-column>
          <el-table-column prop="version" label="版本"></el-table-column>
          <el-table-column prop="description" label="描述"></el-table-column>
          <el-table-column prop="script_type" label="脚本类型"></el-table-column>
          <el-table-column label="标签">
            <template #default="{ row }">
              <div>
                <el-tag v-for="tag in row.tags" :key="tag" style="margin: 2px">
                  {{ tag }}
                </el-tag>
              </div>
            </template>
          </el-table-column>
          <!-- <el-table-column prop="type" label="类型"></el-table-column>
          <el-table-column prop="config_template" label="模板类型"></el-table-column> -->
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
  <el-pagination
    class="template-pagination"
    style="margin-top: 10px"
    v-model:currentPage="query.page"
    v-model:page-size="query.size"
    :total="total"
    background
    layout="->,total, sizes, prev, pager, next, jumper"
    @change="getData"
  />
  <!-- 添加模板 -->
  <editTemplate ref="editTemplateRef" @callback="getCloseCallBack" />
  <importCodeDialog ref="importCodeDialogRef" @submit="importCodeSubmit" />
</template>
<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue';
import editTemplate from './editTemplate.vue';
import { importTemplate, cloneTemplate, template } from '@/api';
import { ElMessage, ElMessageBox } from 'element-plus';
import importCodeDialog from '@/components/importCodeDialog/index.vue';
import { SourceType, useDownloadStore } from '@/stores/download';

const downloadStore = useDownloadStore(); // 下载管理
const query = ref({
  page: 1,
  size: 20,
});

const total = ref(0);
const editTemplateRef = ref();
const clientConfigTemplateData = ref<any[]>([]);
const loading = ref(false);
const getData = () => {
  loading.value = true;
  template
    .getList({ ...query.value, ...searchForm })
    .then(res => {
      clientConfigTemplateData.value = res.data;
      total.value = res.total;
    })
    .finally(() => {
      loading.value = false;
    });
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
};

//修改配置
const updateClientConfigHandler = (row: any) => {
  console.log('updateClientConfigHandler', row);
  editTemplateRef.value.open(row);
};

// 创建回调
const getCloseCallBack = () => {
  getData();
};
onMounted(() => {
  getData();
});

const handleDelete = async (id: string) => {
  try {
    await ElMessageBox.confirm('确认删除该模板吗？', '删除模板', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    await template.delete(id);
    getData();
  } catch {}
};

/**
 * 导出模板配置为二进制文件
 * @param {any} item - 模板项数据
 */
const handleExport = async (item: any) => {
  try {
    // 使用WebSocket下载功能
    const filename = item.name ? `template_${item.name}_${item.id}.zip` : `template_${item.id}.zip`;
    const downloadId = `template_${item.id}_${Date.now()}`;
    downloadStore.startDownload(
      downloadId,
      SourceType.TEMPLATE,
      item.id.toString(),
      item.name || `模板${item.id}`,
      filename
    );

    ElMessage.success('已添加到下载队列');
  } catch (error) {
    console.error('导出模板失败:', error);
    ElMessage.error('导出模板失败');
  }
};

const handleCloneClick = (row: any) => {
  ElMessageBox.confirm('确认克隆该模板吗？', '克隆模板', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      // 克隆逻辑
      const res = await cloneTemplate(row.id);
      if (res) {
        ElMessage.success('模板克隆成功');
        getData();
      } else {
        // ElMessage.error('模板克隆失败');
      }
    })
    .catch(() => {
      // 用户取消操作
    });
};
const importCodeDialogRef = ref();
const importCodeSubmit = async (formData: FormData) => {
  await importTemplate(formData);
  importCodeDialogRef.value.close();
  getData();
};
const handleImport = () => {
  importCodeDialogRef.value.open();
};
const searchForm = reactive({
  name: '',
  description: '',
  tags: [],
});
const handleSearchClick = () => {
  query.value.page = 1;
  getData();
};
const handleResetClick = () => {
  query.value.page = 1;
  searchForm.name = '';
  searchForm.description = '';
  searchForm.tags = [];
  getData();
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
