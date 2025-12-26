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
        <div class="left-actions">
          <el-button id="create-project-btn" type="primary" @click="createClientHandler" style="text-align: right"
            >创建项目</el-button
          >
          <el-button id="import-project-btn" type="default" @click="handleImport" plain style="text-align: right"
            >导入</el-button
          >
          <!-- <el-button @click="handleDiffClick">对比</el-button> -->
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

      <div style="height: calc(100vh - 300px)">
        <el-table
          style="height: calc(100vh - 300px); overflow: auto"
          :data="clientConfigDate"
          ref="tableRef"
          row-key="id"
          v-loading="tableLoading"
          class="project-table"
          @selection-change="handleSelectionChange"
          @cell-dblclick="handleOpenDetail"
        >
          <el-table-column type="selection" width="55"></el-table-column>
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
          <el-table-column label="标签">
            <template #default="{ row }">
              <div>
                <el-tag v-for="tag in row.tags" :key="tag">
                  {{ tag }}
                </el-tag>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="description" label="项目描述">
            <template #default="{ row }">
              <RemarkTag :text="row.desc || row.description" />
            </template>
          </el-table-column>
          <!-- <el-table-column prop="desc" label="项目描述"></el-table-column> -->
          <el-table-column prop="createdAt" label="创建时间" sortable>
            <template #default="{ row }">
              <!-- {{ new Date(Number(row.createdAt)).toLocaleString() }} -->
              {{ formatDate(row.create_time) }}
            </template>
          </el-table-column>
          <el-table-column prop="updatedAt" label="更新时间" sortable>
            <template #default="{ row }">
              <!-- {{ new Date(Number(row.updatedAt)).toLocaleString() }} -->
              {{ formatDate(row.update_time) }}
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
        :page-sizes="[10, 20, 30, 100]"
        @change="getData"
      />
    </div>
  </div>

  <!-- <PrrojectDetail ref="detailRef" /> -->
  <importCodeDialog ref="importCodeDialogRef" @submit="importCodeSubmit" />

  <diffModel ref="diffRef" @confirm="handleDiffConfirm" />
</template>
<script setup lang="ts">
import { ref, onMounted, reactive, computed, onUnmounted, useTemplateRef } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
// import PrrojectDetail from './detail.vue';
import { project, cloneProject, deleteProject, importProject } from '@/api';
import { useClipboard } from '@vueuse/core';
import importCodeDialog from '@/components/importCodeDialog/index.vue';
import { SourceType } from '@/stores/download';
import TagSelector from '@/components/TagSelector/index.vue';
import { formatDate } from '@/utils/date';
import { windowCommunication } from '@/utils/windowCommunication';
import { useWindowManagerStore } from '@/stores/windowManager';
import diffModel from './components/diffModel.vue';
import RemarkTag from '@/components/RemarkTag/index.vue';

const tableRef = ref();
const tableLoading = ref(false);

const { copy } = useClipboard({ legacy: true }); // 复制
const windowManagerStore = useWindowManagerStore(); // 窗口管理
const total = ref(0);
const query = ref({
  page: 1,
  size: 100,
});

const clientConfigDate = ref<any>([]);

const handleDiffConfirm = () => {
  // 处理确认逻辑
  getData();
};
// 批量选择相关
const selectedIds = ref<string[]>([]);

// 全选状态计算属性
const isAllSelected = computed({
  get: () => {
    if (clientConfigDate.value.length === 0) return false;
    const currentPageIds = clientConfigDate.value.map((item: any) => item.id);
    return currentPageIds.every((id: string) => selectedIds.value.includes(id));
  },
  set: (val: boolean) => {
    if (val) {
      // 全选：选中当前页所有项目
      const currentPageIds = clientConfigDate.value.map((item: any) => item.id);
      selectedIds.value = [...new Set([...selectedIds.value, ...currentPageIds])];
      // 同步表格选择状态
      clientConfigDate.value.forEach((item: any) => {
        tableRef.value?.toggleRowSelection(item, true);
      });
    } else {
      // 取消全选：清空当前页选中的项目
      const currentPageIds = clientConfigDate.value.map((item: any) => item.id);
      selectedIds.value = selectedIds.value.filter((id: string) => !currentPageIds.includes(id));
      // 同步表格选择状态
      tableRef.value?.clearSelection();
    }
  },
});

// 半选状态计算属性
const isIndeterminate = computed(() => {
  if (clientConfigDate.value.length === 0) return false;
  const currentPageIds = clientConfigDate.value.map((item: any) => item.id);
  const selectedCurrentPageIds = selectedIds.value.filter((id: string) => currentPageIds.includes(id));
  return selectedCurrentPageIds.length > 0 && selectedCurrentPageIds.length < currentPageIds.length;
});

//默认查询
const getData = () => {
  getList();
};

const handleOpenDetail = async (row: any) => {
  // 使用新的详情窗口
  try {
    const result = await windowManagerStore.openDetailWindow({
      windowId: `project-detail-${row.id}`,
      title: `项目详情 - ${row.name}`,
      component: 'project-detail',
      params: {
        id: row.id,
        tags: Array.isArray(row.tags) ? row.tags : row.tags ? [row.tags] : [],
      },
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
};
const getList = async () => {
  tableLoading.value = true;
  await project.getList({ ...query.value, ...searchForm }).then(res => {
    clientConfigDate.value = res.data;
    total.value = res.total;
  });
  tableLoading.value = false;
};

//创建项目
const createClientHandler = async () => {
  // editClientConfigRef.value.open();
  // window.electronAPI?.creatrD
  // 使用新的详情窗口
  try {
    windowManagerStore.openDetailWindow({
      windowId: `project-create`,
      title: `创建项目`,
      component: 'project-create',
      params: {
        isProject: true,
      },
    });
  } catch (error) {
    console.error('打开详情窗口异常:', error);
    ElMessage.error('打开详情窗口异常');
  }
};
//修改项目项目
const updateClientConfigHandler = (row: any) => {
  // editClientConfigRef.value.open(row);
  try {
    windowManagerStore.openDetailWindow({
      windowId: `project-create-${row.id}`,
      title: `${row.name}-修改项目`,
      component: 'project-create',
      params: {
        id: row.id,
        isProject: true,
        tags: Array.isArray(row.tags) ? row.tags : row.tags ? [row.tags] : [],
      },
    });
  } catch (error) {
    console.error('打开详情窗口异常:', error);
    ElMessage.error('打开详情窗口异常');
  }
};

const handleDelete = async (key: string) => {
  await project.delete(key);
  ElMessage.success('删除成功');
  getData();
};

// 复制
const handleCopy = async (key: string) => {
  await copy(key);
  ElMessage.success('复制成功');
};
/**
 * 处理表格选择变化事件
 * @param selection 选中的行数据
 */
const selectedServers = ref<any[]>([]);

const handleSelectionChange = (selection: any[]) => {
  selectedServers.value = selection;
  // 更新selectedIds，只保留当前选中的项目ID
  selectedIds.value = selection.map((item: any) => item.id);
  console.log('选中的行:', selection);
  console.log('选中的ID:', selectedIds.value);
};

// 全选复选框变化处理
const handleSelectAllChange = (val: boolean) => {
  isAllSelected.value = val;
};

// 批量删除处理
const handleBatchDelete = () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要删除的项目');
    return;
  }
  ElMessageBox.confirm(`确定要删除选中的 ${selectedIds.value.length} 个项目吗？`, '批量删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        // 使用Promise.all并发删除多个项目
        await Promise.all(selectedIds.value.map(id => project.delete(id)));
        ElMessage.success(`成功删除 ${selectedIds.value.length} 个项目`);
        // 清空选择
        selectedIds.value = [];
        tableRef.value?.clearSelection();
        // 刷新列表
        getList();
      } catch (error) {
        console.error('批量删除失败:', error);
        ElMessage.error('批量删除失败，请重试');
      }
    })
    .catch(() => {
      ElMessage.info('已取消删除');
    });
};
let unsubscribeOperationComplete: (() => void) | null = null;

onMounted(async () => {
  getData();
  // 监听脚本操作完成事件
  unsubscribeOperationComplete = windowCommunication.onOperationComplete((operation, success, data) => {
    if (operation === 'project-save' && success) {
      ElMessage.success(data?.operation === 'create' ? '项目创建成功' : '项目更新成功');
      getData(); // 刷新项目列表
    }
  });
});

onUnmounted(() => {
  if (unsubscribeOperationComplete) {
    unsubscribeOperationComplete();
  }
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
    window.electronAPI.sendDetailWindowMessage({
      targetWindowId: 'main',
      message: {
        type: 'download',
        data: {
          downloadId,
          type: SourceType.PROJECT,
          id: item.id.toString(),
          name: item.name || `项目${item.id}`,
          filename,
        },
      },
    });
    ElMessage.success('已添加到下载队列');
  } catch (error) {
    console.error('导出项目失败:', error);
    ElMessage.error('导出项目失败');
  }
};

const importCodeDialogRef = ref();
const importCodeSubmit = async (formData: FormData) => {
  // await importTemplate(code)
  const res = await importProject(formData);

  importCodeDialogRef.value.close();
  if (res.new) {
    diffRef.value?.open({ oldData: res.old, newData: res.new });
  } else {
    getData();
  }
};
const handleImport = () => {
  importCodeDialogRef.value.open();
};
const handleCloneClick = (row: any) => {
  ElMessageBox.prompt('请输入名称', '克隆项目', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputValue: row.name + '_副本',
    type: 'warning',
    inputPattern: /^\S.*$/,
    inputErrorMessage: '请输入名称',
  })
    .then(async item => {
      console.log(item.value);
      // 克隆逻辑
      const res = await cloneProject(row.id, { name: item.value });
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
const diffRef = useTemplateRef('diffRef');

// const handleDiffClick = () => {
//   diffRef.value?.open({ old: 85, new: 87 });
// };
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
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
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

.el-badge {
  margin: 0 20px 0 5px;

  .el-radio {
    margin-right: 0px;
  }
}
</style>
