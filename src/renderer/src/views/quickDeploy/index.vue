<template>
  <div class="quick-deploy-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="page-header__left">
        <h2 class="page-title">快速部署</h2>
        <span class="page-desc">一键配置并部署项目到云主机</span>
      </div>
      <el-button type="primary" @click="handleCreate">
        <el-icon style="margin-right: 4px"><Plus /></el-icon>新建部署
      </el-button>
    </div>

    <!-- 搜索栏 -->
    <div class="search-bar">
      <el-form :model="searchForm" inline>
        <el-form-item label="名称">
          <el-input v-model="searchForm.name" placeholder="请输入部署名称" clearable style="width: 220px" @keyup.enter="handleSearch" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 140px">
            <el-option label="配置中" value="configuring" />
            <el-option label="部署中" value="deploying" />
            <el-option label="已完成" value="done" />
            <el-option label="失败" value="failed" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button @click="handleReset">重置</el-button>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 数据表格 -->
    <div class="table-wrap">
      <el-table :data="tableData" v-loading="loading" border stripe style="width: 100%" empty-text="暂无部署记录，点击右上角「新建部署」开始">
        <el-table-column type="index" label="#" width="60" align="center" />
        <el-table-column prop="name" label="部署名称" min-width="160">
          <template #default="{ row }">
            <span class="name-link" @click="handleEdit(row)">{{ row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column label="项目来源" width="120">
          <template #default="{ row }">
            <el-tag size="small" :type="row.projectSource === 'gitlab' ? 'warning' : 'info'">
              {{ row.projectSource === 'gitlab' ? 'GitLab' : '资源管理' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="projectName" label="项目" min-width="160" show-overflow-tooltip />
        <el-table-column prop="hostName" label="云主机" min-width="140" show-overflow-tooltip />
        <el-table-column prop="domain" label="域名" min-width="160" show-overflow-tooltip />
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="170" />
        <el-table-column label="操作" width="120" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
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
import { ref, reactive } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus } from '@element-plus/icons-vue';
import { useWindowManagerStore } from '@/stores/windowManager';

const windowManagerStore = useWindowManagerStore();

// ── 搜索 ─────────────────────────────────────────────────
const searchForm = reactive({ name: '', status: '' });
const query = reactive({ page: 1, size: 20 });
const total = ref(0);
const loading = ref(false);
const tableData = ref<any[]>([]);

const handleSearch = () => { query.page = 1; loadList(); };
const handleReset = () => { searchForm.name = ''; searchForm.status = ''; handleSearch(); };

// 预留：后端对接后替换
const loadList = async () => {
  loading.value = true;
  try {
    // TODO: 调用后端接口 GET /quick-deploy/list
    tableData.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

// ── 状态展示 ──────────────────────────────────────────────
const statusLabel = (s: string) => ({ configuring: '配置中', deploying: '部署中', done: '已完成', failed: '失败' }[s] ?? s);
const statusType = (s: string): any => ({ configuring: 'info', deploying: 'warning', done: 'success', failed: 'danger' }[s] ?? 'info');

// ── 新建 / 编辑 ───────────────────────────────────────────
const handleCreate = () => {
  windowManagerStore.openDetailWindow({
    windowId: `quick-deploy-create-${Date.now()}`,
    component: 'quick-deploy-create',
    title: '新建快速部署',
    params: {},
  });
};

const handleEdit = (row: any) => {
  windowManagerStore.openDetailWindow({
    windowId: `quick-deploy-edit-${row.id}`,
    component: 'quick-deploy-create',
    title: `编辑部署 - ${row.name}`,
    params: { id: row.id },
  });
};

const handleDelete = async (row: any) => {
  await ElMessageBox.confirm(`确定删除「${row.name}」吗？`, '删除确认', { type: 'warning' });
  ElMessage.success('已删除');
  loadList();
};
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
