<template>
  <div class="page_client_config page-container">
    <div class="host-search">
      <el-form :inline="true" :model="searchForm" class="demo-form-inline">
        <el-form-item label="项目名">
          <el-input
            style="width: 200px"
            v-model="searchForm.name"
            placeholder="请输入项目名"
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
    <div class="table_date project-list">
      <div class="create_btn project-actions">
        <el-button id="create-project-btn" type="primary" @click="createClientHandler" style="text-align: right"
          >创建项目</el-button
        >
        <el-button id="import-project-btn" type="default" @click="handleImport" plain style="text-align: right"
          >导入</el-button
        >
      </div>

      <div style="height: calc(100vh - 300px)">
        <el-table
          :data="clientConfigDate"
          ref="tableRef"
          row-key="key"
          v-loading="tableLoading"
          class="project-table"
          @cell-dblclick="handleOpenDetail"
        >
          <el-table-column type="index" label="序号" width="100"></el-table-column>
          <el-table-column prop="id" label="ID">
            <template #default="{ row }">
              <el-tag
                style="cursor: pointer"
                size="small"
                type="primary"
                @dbclick.stop
                @click.stop="handleCopy(row.id)"
                >{{ row.id }}</el-tag
              >
            </template>
          </el-table-column>
          <el-table-column prop="name" label="项目名称"></el-table-column>
          <!-- <el-table-column prop="desc" label="项目描述"></el-table-column> -->
          <el-table-column prop="createdAt" label="创建时间">
            <template #default="{ row }">
              <!-- {{ new Date(Number(row.createdAt)).toLocaleString() }} -->
              {{ dateUtil(row.createdAt).format('YYYY-MM-DD hh:mm:ss') }}
            </template>
          </el-table-column>
          <el-table-column prop="updatedAt" label="更新时间">
            <template #default="{ row }">
              <!-- {{ new Date(Number(row.updatedAt)).toLocaleString() }} -->
              {{ dateUtil(row.updatedAt).format('YYYY-MM-DD hh:mm:ss') }}
            </template>
          </el-table-column>
          <el-table-column label="操作" :width="380" fixed="right">
            <template #default="{ row }">
              <div class="project-operation-buttons">
                <el-popconfirm title="你确定要删除吗?" @confirm="handleDelete(row.id)">
                  <template #reference>
                    <el-button type="danger" plain size="small">删除</el-button>
                  </template>
                </el-popconfirm>
                <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
                <el-button type="default" size="small" plain @click="handleCloneClick(row)">克隆</el-button>
                <el-button type="default" size="small" plain @click="handleExport(row)">导出</el-button>
                <el-button type="default" plain size="small" @click="handleOpenDetail(row)">详情</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页器 -->
      <el-pagination
        class="project-pagination"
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
  <!-- 创建项目 -->
  <editProject ref="editClientConfigRef" @callback="getCloseCallBack" isPorject />

  <!-- <PrrojectDetail ref="detailRef" /> -->
  <importCodeDialog ref="importCodeDialogRef" @submit="importCodeSubmit" />
</template>
<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue';
import editProject from '@/views/templateManagement/editTemplate.vue';
// import PrrojectDetail from './detail.vue';
import { cloneProject, deleteProject, getProjectList, importProject } from '@/api';
import { useClipboard } from '@vueuse/core';
import { ElMessage, ElMessageBox } from 'element-plus';
import importCodeDialog from '@/components/importCodeDialog/index.vue';
import { SourceType, useDownloadStore } from '@/stores/download';
import TagSelector from '@/components/TagSelector/index.vue';
import dateUtil from '@/utils/date';

const tableRef = ref();
const tableLoading = ref(false);

const { copy } = useClipboard({ legacy: true }); // 复制
const downloadStore = useDownloadStore(); // 下载管理
const total = ref(0);
const query = ref({
  page: 1,
  size: 100,
});
const editClientConfigRef = ref();

const clientConfigDate = ref<any>([]);
const detailRef = ref();

//默认查询
const getData = () => {
  getList();
};

const handleOpenDetail = async (row: any) => {
  // 使用新的详情窗口
  if (window.electronAPI) {
    try {
      const result = await window.electronAPI.openDetailWindow({
        windowId: `project-detail-${row.id}`,
        title: `项目详情 - ${row.name}`,
        component: 'project-detail',
        params: {
          id: row.id
        }
      });
      
      if (result.success) {
        console.log('详情窗口打开成功');
      } else {
        console.error('详情窗口打开失败:', result.error);
        ElMessage.error('打开详情窗口失败');
      }
    } catch (error) {
      console.error('打开详情窗口异常:', error);
      ElMessage.error('打开详情窗口异常');
    }
  } else {
    // 降级到原有方式
    detailRef.value.open(row);
  }
};
const getList = async () => {
  tableLoading.value = true;
  await getProjectList({ ...query.value, ...searchForm }).then(res => {
    clientConfigDate.value = res.data;
    total.value = res.total;
  });
  tableLoading.value = false;
};

//创建项目
const createClientHandler = () => {
  editClientConfigRef.value.open();
};
//修改项目项目
const updateClientConfigHandler = (row: any) => {
  editClientConfigRef.value.open(row);
};
// 创建项目回调
const getCloseCallBack = () => {
  getData();
};

const handleDelete = async (key: string) => {
  await deleteProject(key);
  ElMessage.success('删除成功');
  getData();
};

// 复制
const handleCopy = async (key: string) => {
  await copy(key);
  ElMessage.success('复制成功');
};

onMounted(async () => {
  getData();
});

/**
 * 导出模板配置为JSON文件
 * @param {any} item - 模板项数据
 */
const handleExport = async (item: any) => {
  try {
    // 使用WebSocket下载功能
    const filename = item.name ? `project_${item.name}_${item.id}.zip` : `project_${item.id}.zip`;
    const downloadId = `project_${item.id}_${Date.now()}`;
    downloadStore.startDownload(
      downloadId,
      SourceType.PROJECT,
      item.id.toString(),
      item.name || `项目${item.id}`,
      filename
    );

    ElMessage.success('已添加到下载队列');
  } catch (error) {
    console.error('导出项目失败:', error);
    ElMessage.error('导出项目失败');
  }
};

const importCodeDialogRef = ref();
const importCodeSubmit = async (formData: FormData) => {
  // await importTemplate(code)
  await importProject(formData);

  importCodeDialogRef.value.close();
  getData();
};
const handleImport = () => {
  importCodeDialogRef.value.open();
};
const handleCloneClick = (row: any) => {
  ElMessageBox.confirm('确认克隆该项目吗？', '克隆项目', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      // 克隆逻辑
      const res = await cloneProject(row.id);
      if (res) {
        ElMessage.success('项目克隆成功');
        getData();
      } else {
        // ElMessage.error('项目克隆失败');
      }
    })
    .catch(() => {
      // 用户取消操作
    });
};

const searchForm = reactive({
  name: '',
  tags: [],
});
const handleSearchClick = () => {
  query.value.page = 1;
  getData();
};
const handleResetClick = () => {
  query.value.page = 1;
  searchForm.name = '';
  // searchForm.email = ''
  // searchForm.key = ''
  searchForm.tags = [];
  getData();
};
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
      //justify-content: space-between;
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
