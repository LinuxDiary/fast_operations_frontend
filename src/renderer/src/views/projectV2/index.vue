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
      </div>

      <div style="height: calc(100vh - 280px)">
        <el-table
          style="height: 100%; overflow: auto"
          :data="tableData"
          v-loading="loading"
          row-key="id"
        >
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
          <el-table-column label="操作" width="460" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" plain size="small" @click="openDrawer(row)">修改</el-button>
              <el-button type="default" plain size="small" @click="openParamsDrawer(row)">参数配置</el-button>
              <el-button type="warning" plain size="small" @click="openBuildDialog(row)">一键构建</el-button>
              <el-button type="success" plain size="small" @click="openDeployDialog(row)">一键部署</el-button>
              <el-button type="default" plain size="small" @click="handleClone(row)">克隆</el-button>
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
    <DeployDialog ref="deployDialogRef" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue';
import { ElMessage } from 'element-plus';
import { project, cloneProject } from '@/api';
import { formatDate } from '@/utils/date';
import TagSelector from '@/components/TagSelector/index.vue';
import ProjectParamsDrawer from './components/ProjectParamsDrawer.vue';
import BuildDialog from './components/BuildDialog.vue';
import DeployDialog from './components/DeployDialog.vue';
import { useWindowManagerStore } from '@/stores/windowManager';
import { windowCommunication } from '@/utils/windowCommunication';

const windowManagerStore = useWindowManagerStore();
const paramsDrawerRef = ref<InstanceType<typeof ProjectParamsDrawer>>();
const buildDialogRef = ref<InstanceType<typeof BuildDialog>>();
const deployDialogRef = ref<InstanceType<typeof DeployDialog>>();
const loading = ref(false);
const tableData = ref<any[]>([]);
const total = ref(0);

const query = reactive({ page: 1, size: 20 });
const searchForm = reactive({ name: '', tags: [] as string[] });

const getList = async () => {
  loading.value = true;
  try {
    const res = await project.getList({ ...query, ...searchForm });
    tableData.value = res.data ?? [];
    total.value = res.total ?? 0;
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

const openDrawer = (row?: any) => {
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

const openParamsDrawer = (row: any) => {
  paramsDrawerRef.value?.open(row);
};

const openBuildDialog = (row: any) => {
  buildDialogRef.value?.open(row);
};

const openDeployDialog = (row: any) => {
  deployDialogRef.value?.open(row);
};

const handleDelete = async (id: string | number) => {
  await project.delete(id);
  ElMessage.success('删除成功');
  getList();
};

const handleClone = async (row: any) => {
  await cloneProject(row.id, { name: `${row.name}_copy` });
  ElMessage.success('克隆成功');
  getList();
};

let unsubscribe: (() => void) | null = null;

onMounted(() => {
  getList();
  // 监听独立编辑窗口保存后的通知，刷新列表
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
}
.text-gray {
  color: #999;
  font-size: 12px;
}
</style>
