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
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="标签">
          <TagSelector style="width: 200px" v-model="searchForm.tags" type="template" />
        </el-form-item>
        <el-form-item>
          <el-button @click="handleReset">重置</el-button>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="table_date project-list">
      <div class="create_btn project-actions">
        <el-button type="primary" @click="openDrawer()">创建项目</el-button>
        <el-button type="default" plain @click="handleImport">导入</el-button>
        <el-button type="warning" plain :disabled="selectedProjects.length === 0" @click="openBatchBuildDrawer">
          批量构建
          <template v-if="selectedProjects.length > 0"> ({{ selectedProjects.length }})</template>
        </el-button>
      </div>

      <div style="height: calc(100vh - 280px)">
        <el-table
          style="height: 100%; overflow: auto"
          :data="tableData"
          v-loading="loading"
          row-key="id"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="48" />
          <el-table-column prop="id" label="ID" width="60" />
          <el-table-column prop="name" label="项目名称" min-width="120" />
          <el-table-column label="标签" min-width="120">
            <template #default="{ row }">
              <el-tag v-for="tag in row.tags" :key="tag" style="margin-right: 4px">{{ tag }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="description" label="描述" min-width="140" show-overflow-tooltip />
          <el-table-column label="Git 仓库" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span v-if="row.git_repo?.repository">{{ row.git_repo.repository }}</span>
              <span v-else class="text-gray">—</span>
            </template>
          </el-table-column>
          <el-table-column label="分支" width="120">
            <template #default="{ row }">
              <el-tag v-if="row.git_repo?.branch" type="success" size="small">{{ row.git_repo.branch }}</el-tag>
              <span v-else class="text-gray">—</span>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="160">
            <template #default="{ row }">{{ formatDate(row.create_time) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="520" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" plain size="small" @click="openDrawer(row)">修改</el-button>
              <el-button type="default" plain size="small" @click="openParamsDrawer(row)">参数配置</el-button>
              <el-button type="warning" plain size="small" @click="openBuildDialog(row)">一键构建</el-button>
              <el-button type="success" plain size="small" @click="openDeployDialog(row)">一键部署</el-button>
              <el-button type="default" plain size="small" @click="handleClone(row)">克隆</el-button>
              <el-button type="default" plain size="small" @click="handleExport(row)">导出</el-button>
              <el-popconfirm title="确定要删除吗？" @confirm="handleDelete(row.id)">
                <template #reference>
                  <el-button type="danger" plain size="small">删除</el-button>
                </template>
              </el-popconfirm>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <el-pagination
        style="margin-top: 10px"
        v-model:currentPage="query.page"
        v-model:page-size="query.size"
        :total="total"
        background
        layout="->,total, sizes, prev, pager, next, jumper"
        :page-sizes="[10, 20, 50, 100]"
        @change="getList"
      />
    </div>

    <ProjectParamsDrawer ref="paramsDrawerRef" />
    <BuildDialog ref="buildDialogRef" />
    <BatchBuildDrawer ref="batchBuildDrawerRef" />
    <DeployDialog ref="deployDialogRef" />
    <importCodeDialog ref="importDialogRef" @submit="handleImportSubmit" />
    <diffModel ref="diffModelRef" @confirm="handleDiffConfirm" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue';
import { ElMessage } from 'element-plus';
import type { ProjectListItem, ProjectListResponse } from '@/types/project-v2-build';
import { project, cloneProject, importProject } from '@/api';
import { formatDate } from '@/utils/date';
import TagSelector from '@/components/TagSelector/index.vue';
import ProjectParamsDrawer from './components/ProjectParamsDrawer.vue';
import BuildDialog from './components/BuildDialog.vue';
import BatchBuildDrawer from './components/BatchBuildDrawer.vue';
import DeployDialog from './components/DeployDialog.vue';
import importCodeDialog from '@/components/importCodeDialog/index.vue';
import diffModel from '@/views/project/components/diffModel.vue';
import { useWindowManagerStore } from '@/stores/windowManager';
import { windowCommunication } from '@/utils/windowCommunication';
import { SourceType } from '@/stores/download';

const windowManagerStore = useWindowManagerStore();
const paramsDrawerRef = ref<InstanceType<typeof ProjectParamsDrawer>>();
const buildDialogRef = ref<InstanceType<typeof BuildDialog>>();
const batchBuildDrawerRef = ref<InstanceType<typeof BatchBuildDrawer>>();
const deployDialogRef = ref<InstanceType<typeof DeployDialog>>();
const importDialogRef = ref<InstanceType<typeof importCodeDialog>>();
const diffModelRef = ref<InstanceType<typeof diffModel>>();
const loading = ref(false);
const tableData = ref<ProjectListItem[]>([]);
const total = ref(0);
const selectedProjects = ref<ProjectListItem[]>([]);

const query = reactive({ page: 1, size: 20 });
const searchForm = reactive({ name: '', tags: [] as string[] });

const getList = async () => {
  loading.value = true;
  try {
    const res = (await project.getList({ ...query, ...searchForm })) as ProjectListResponse;
    tableData.value = res.data ?? [];
    total.value = res.total ?? 0;
    selectedProjects.value = [];
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  query.page = 1;
  getList();
};

const handleReset = () => {
  searchForm.name = '';
  searchForm.tags = [];
  query.page = 1;
  getList();
};

const openDrawer = (row?: ProjectListItem) => {
  if (row) {
    windowManagerStore.openDetailWindow({
      windowId: `project-v2-edit-${row.id}`,
      title: `修改项目 - ${row.name}`,
      component: 'project-v2-create',
      params: { id: row.id },
    });
  } else {
    windowManagerStore.openDetailWindow({
      windowId: `project-v2-create`,
      title: '创建项目',
      component: 'project-v2-create',
      params: {},
    });
  }
};

const openParamsDrawer = (row: ProjectListItem) => {
  paramsDrawerRef.value?.open({ ...row, id: Number(row.id) });
};

const openBuildDialog = (row: ProjectListItem) => {
  buildDialogRef.value?.open(row);
};

const openBatchBuildDrawer = () => {
  if (selectedProjects.value.length === 0) {
    ElMessage.warning('请先选择要构建的项目');
    return;
  }
  batchBuildDrawerRef.value?.open(selectedProjects.value);
};

const openDeployDialog = (row: ProjectListItem) => {
  deployDialogRef.value?.open(row);
};

const handleSelectionChange = (rows: ProjectListItem[]) => {
  selectedProjects.value = rows;
};

const handleDelete = async (id: string | number) => {
  await project.delete(id);
  ElMessage.success('删除成功');
  getList();
};

const handleClone = async (row: ProjectListItem) => {
  await cloneProject(row.id, { name: `${row.name}_copy` });
  ElMessage.success('克隆成功');
  getList();
};

// ─── 导出 ────────────────────────────────────────────────
const handleExport = (row: ProjectListItem) => {
  try {
    const filename = row.name ? `project_${row.name}_${row.id}.zip` : `project_${row.id}.zip`;
    window.electronAPI.sendDetailWindowMessage({
      targetWindowId: 'main',
      message: {
        type: 'download',
        data: {
          downloadId: `project_${row.id}_${Date.now()}`,
          type: SourceType.PROJECT,
          id: String(row.id),
          name: row.name || `项目${row.id}`,
          filename,
        },
      },
    });
    ElMessage.success('已添加到下载队列');
  } catch {
    ElMessage.error('导出失败');
  }
};

// ─── 导入 ────────────────────────────────────────────────
const handleImport = () => {
  importDialogRef.value?.open();
};

const handleImportSubmit = async (formData: FormData) => {
  try {
    const res = await importProject(formData);
    importDialogRef.value?.close();
    if (res?.new) {
      // 存在重复项目，弹出差异选择对话框
      diffModelRef.value?.open({ oldData: res.old, newData: res.new });
    } else {
      ElMessage.success('导入成功');
      getList();
    }
  } catch (error: unknown) {
    importDialogRef.value?.clearFiles();
    const message = error instanceof Error ? error.message : '未知错误';
    ElMessage.error(`导入失败：${message}`);
  }
};

const handleDiffConfirm = () => {
  getList();
};

// ─── 窗口通信 ─────────────────────────────────────────────
let unsubscribe: (() => void) | null = null;

onMounted(() => {
  getList();
  unsubscribe = windowCommunication.onOperationComplete((operation, success) => {
    if (operation === 'project-v2-save' && success) {
      getList();
    }
  });
});

onUnmounted(() => {
  unsubscribe?.();
});
</script>

<style scoped>
.project-actions {
  margin-bottom: 12px;
  display: flex;
  gap: 8px;
}
.text-gray {
  color: #999;
  font-size: 12px;
}
</style>
