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
        <div class="left-actions">
          <el-button id="add-template-btn" type="primary" @click="editTempHandler" style="text-align: right"
            >添加模板</el-button
          >
          <el-button id="import-template-btn" type="" @click="handleImport" plain style="text-align: right"
            >导入</el-button
          >
        </div>
        <div class="right-actions">
          <el-checkbox v-model="isAllSelected" :indeterminate="isIndeterminate" @change="handleSelectAllChange">
            全选
          </el-checkbox>
          <el-button type="danger" :disabled="selectedIds.length === 0" @click="handleBatchDelete">
            批量删除 ({{ selectedIds.length }})
          </el-button>
        </div>
      </div>
      <div style="height: calc(100vh - 300px); overflow: auto">
        <el-table
          :data="clientConfigTemplateData"
          ref="tableRef"
          row-key="id"
          v-loading="loading"
          class="template-table"
          @selection-change="handleSelectionChange"
          @cell-dblclick="updateClientConfigHandler"
        >
          <el-table-column type="selection" width="55"></el-table-column>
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
  <importCodeDialog ref="importCodeDialogRef" @submit="importCodeSubmit" />
</template>
<script setup lang="ts">
import { ref, onMounted, reactive, computed, onUnmounted } from 'vue';
import { importTemplate, cloneTemplate, template } from '@/api';
import { ElMessage, ElMessageBox } from 'element-plus';
import importCodeDialog from '@/components/importCodeDialog/index.vue';
import { SourceType, useDownloadStore } from '@/stores/download';
import { windowCommunication } from '@/utils/windowCommunication';

const downloadStore = useDownloadStore(); // 下载管理
const query = ref({
  page: 1,
  size: 20,
});

const total = ref(0);
const editTemplateRef = ref();
const clientConfigTemplateData = ref<any[]>([]);
const loading = ref(false);
const tableRef = ref();

// 批量选择相关
const selectedIds = ref<string[]>([]);
const selectedTemplates = ref<any[]>([]);

// 全选状态计算属性
const isAllSelected = computed({
  get: () => {
    if (clientConfigTemplateData.value.length === 0) return false;
    const currentPageIds = clientConfigTemplateData.value.map((item: any) => item.id);
    return currentPageIds.every((id: string) => selectedIds.value.includes(id));
  },
  set: (val: boolean) => {
    if (val) {
      // 全选：选中当前页所有模板
      const currentPageIds = clientConfigTemplateData.value.map((item: any) => item.id);
      selectedIds.value = [...new Set([...selectedIds.value, ...currentPageIds])];
      // 同步表格选择状态
      clientConfigTemplateData.value.forEach((item: any) => {
        tableRef.value?.toggleRowSelection(item, true);
      });
    } else {
      // 取消全选：清空当前页选中的模板
      const currentPageIds = clientConfigTemplateData.value.map((item: any) => item.id);
      selectedIds.value = selectedIds.value.filter((id: string) => !currentPageIds.includes(id));
      // 同步表格选择状态
      tableRef.value?.clearSelection();
    }
  },
});

// 半选状态计算属性
const isIndeterminate = computed(() => {
  if (clientConfigTemplateData.value.length === 0) return false;
  const currentPageIds = clientConfigTemplateData.value.map((item: any) => item.id);
  const selectedCurrentPageIds = selectedIds.value.filter((id: string) => currentPageIds.includes(id));
  return selectedCurrentPageIds.length > 0 && selectedCurrentPageIds.length < currentPageIds.length;
});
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
  // 新增项目模板按钮方法
  if (window.electronAPI) {
    try {
      window.electronAPI.openDetailWindow({
        windowId: `template-create`,
        title: `创建模板`,
        component: 'project-create',
        params: {
          isProject: false,
        },
      });
    } catch (error) {
      console.error('打开创建窗口异常:', error);
      ElMessage.error('打开创建窗口异常');
    }
  }
};

//修改配置
const updateClientConfigHandler = (row: any) => {
  // console.log('updateClientConfigHandler', row);
  // editTemplateRef.value.open(row);
  editTemplateRef.value.open();
  if (window.electronAPI) {
    try {
      window.electronAPI.openDetailWindow({
        windowId: `template-create-${row.id}`,
        title: `${row.name}-修改模板`,
        component: 'project-create',
        params: {
          // isProject: true,
          id: row.id,
        },
      });
    } catch (error) {
      console.error('打开修改窗口异常:', error);
      ElMessage.error('打开修改窗口异常');
    }
  }
};
let unsubscribeOperationComplete: (() => void) | null = null;

// 创建回调
const getCloseCallBack = () => {
  getData();
  // 监听脚本操作完成事件
  unsubscribeOperationComplete = windowCommunication.onOperationComplete((operation, success, data) => {
    if (operation === 'template-save' && success) {
      ElMessage.success(data?.operation === 'create' ? '模板创建成功' : '模板更新成功');
      getData(); // 刷新项目列表
    }
  });
};
onMounted(() => {
  getData();
});
onUnmounted(() => {
  if (unsubscribeOperationComplete) {
    unsubscribeOperationComplete();
  }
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

// 批量选择处理
const handleSelectionChange = (selection: any[]) => {
  selectedTemplates.value = selection;
  // 更新selectedIds，只保留当前选中的模板ID
  selectedIds.value = selection.map((item: any) => item.id);
  console.log('选中的模板:', selection);
  console.log('选中的ID:', selectedIds.value);
};

// 全选复选框变化处理
const handleSelectAllChange = (val: boolean) => {
  isAllSelected.value = val;
};

// 批量删除处理
const handleBatchDelete = () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要删除的模板');
    return;
  }
  ElMessageBox.confirm(`确定要删除选中的 ${selectedIds.value.length} 个模板吗？`, '批量删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        // 使用Promise.all并发删除多个模板
        await Promise.all(selectedIds.value.map(id => template.delete(id)));
        ElMessage.success(`成功删除 ${selectedIds.value.length} 个模板`);
        // 清空选择
        selectedIds.value = [];
        tableRef.value?.clearSelection();
        // 刷新列表
        getData();
      } catch (error) {
        console.error('批量删除失败:', error);
        ElMessage.error('批量删除失败，请重试');
      }
    })
    .catch(() => {
      ElMessage.info('已取消删除');
    });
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
    if (window.electronAPI) {
      window.electronAPI.sendDetailWindowMessage({
        targetWindowId: 'main',
        message: {
          type: 'download',
          data: {
            downloadId,
            type: SourceType.TEMPLATE,
            id: item.id.toString(),
            name: item.name || `模板${item.id}`,
            filename,
          },
        },
      });
      ElMessage.success('已添加到下载队列');
    }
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
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
  }

  .left-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .right-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
}
</style>
