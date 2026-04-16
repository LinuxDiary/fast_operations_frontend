<template>
  <div class="quick-deploy-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="page-header__left">
        <h2 class="page-title">快速部署</h2>
        <span class="page-desc">一键配置并部署项目到云主机</span>
      </div>
      <el-button type="primary" @click="handleCreate">
        <el-icon style="margin-right: 4px"><Plus /></el-icon>新建项目
      </el-button>
    </div>

    <!-- 搜索栏 -->
    <div class="search-bar">
      <el-form :model="searchForm" inline>
        <el-form-item label="名称">
          <el-input v-model="searchForm.name" placeholder="请输入项目名称" clearable style="width: 220px" @keyup.enter="handleSearch" />
        </el-form-item>
        <el-form-item>
          <el-button @click="handleReset">重置</el-button>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 数据表格 -->
    <div class="table-wrap">
      <el-table :data="tableData" v-loading="loading" border stripe style="width: 100%" empty-text="暂无项目，点击右上角「新建项目」开始">
        <el-table-column type="index" label="#" width="60" align="center" />
        <el-table-column prop="name" label="项目名称" min-width="180">
          <template #default="{ row }">
            <span class="name-link" @click="handleView(row)">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
              {{ row.status === 'active' ? '活跃' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="服务数" width="90" align="center">
          <template #default="{ row }">
            <el-tag type="primary" size="small">{{ row.has_services ? '有服务' : '0' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="170">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="140" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleView(row)">查看</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.size"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @change="loadList"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { useWindowManagerStore } from '@/stores/windowManager';
import { releaseApi } from '@/api/index';

const windowManagerStore = useWindowManagerStore();

// ── 搜索 ─────────────────────────────────────────────────
const searchForm = reactive({ name: '' });
const query = reactive({ page: 1, size: 20 });
const total = ref(0);
const loading = ref(false);
const tableData = ref<any[]>([]);

const handleSearch = () => { query.page = 1; loadList(); };
const handleReset = () => { searchForm.name = ''; handleSearch(); };

const loadList = async () => {
  loading.value = true;
  try {
    const res = await releaseApi.listProjects({ page: query.page, size: query.size });
    const list = res?.list ?? res ?? [];
    tableData.value = Array.isArray(list) ? list : [];
    total.value = res?.total ?? tableData.value.length;
  } catch {
    tableData.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

const formatTime = (t: string) => {
  if (!t) return '-';
  return new Date(t).toLocaleString('zh-CN', { hour12: false });
};

// ── 操作 ──────────────────────────────────────────────────
const handleCreate = () => {
  windowManagerStore.openDetailWindow({
    windowId: `quick-deploy-create-${Date.now()}`,
    component: 'quick-deploy-create',
    title: '新建发布项目',
    params: {},
  });
};

const handleView = (row: any) => {
  windowManagerStore.openDetailWindow({
    windowId: `quick-deploy-edit-${row.id}`,
    component: 'quick-deploy-create',
    title: `发布项目 - ${row.name}`,
    params: { id: row.id },
  });
};

const handleDelete = async (row: any) => {
  await ElMessageBox.confirm(`确定删除项目「${row.name}」吗？`, '删除确认', { type: 'warning' });
  try {
    await releaseApi.deleteProjects([row.id]);
    ElMessage.success('已删除');
    loadList();
  } catch (err: any) {
    ElMessage.error(err?.message ?? '删除失败');
  }
};

onMounted(loadList);
</script>

<style scoped lang="scss">
.quick-deploy-page {
  padding: 20px 24px;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;

  &__left {
    display: flex;
    align-items: baseline;
    gap: 10px;
  }
}

.page-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.page-desc {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.search-bar {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  padding: 14px 16px 0;
}

.table-wrap {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.name-link {
  color: var(--el-color-primary);
  cursor: pointer;

  &:hover { text-decoration: underline; }
}

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
}
</style>
