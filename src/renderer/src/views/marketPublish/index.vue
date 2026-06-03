<template>
  <div class="market-publish">
    <div class="search-form">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="项目名称">
          <el-input
            style="width: 200px"
            v-model="searchForm.name"
            placeholder="请输入项目名称"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="table-toolbar">
      <el-button type="primary" @click="handleCreate">新建发布</el-button>
    </div>

    <el-table :data="tableData" v-loading="loading" stripe row-key="id">
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="name" label="项目名称" min-width="150" />
      <el-table-column label="Amplify 应用" min-width="200">
        <template #default="{ row }">
          <template v-if="row.amplify_apps?.length">
            <el-tag
              v-for="app in row.amplify_apps"
              :key="app.appId"
              size="small"
              style="margin-right: 4px; margin-bottom: 4px"
            >
              {{ app.name }}
            </el-tag>
          </template>
          <span v-else class="text-gray">—</span>
        </template>
      </el-table-column>
      <el-table-column label="Cloudflare 账号" min-width="160">
        <template #default="{ row }">
          <template v-if="row.cloudflare_accounts?.length">
            <el-tag
              v-for="acc in row.cloudflare_accounts"
              :key="acc.id"
              size="small"
              type="info"
              style="margin-right: 4px; margin-bottom: 4px"
            >
              {{ acc.name }}
            </el-tag>
          </template>
          <span v-else class="text-gray">—</span>
        </template>
      </el-table-column>
      <el-table-column label="域名数" width="80" align="center">
        <template #default="{ row }">
          {{ row.cloudflare_domains?.length || 0 }}
        </template>
      </el-table-column>
      <el-table-column label="描述" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">
          {{ row.description || '—' }}
        </template>
      </el-table-column>
      <el-table-column label="创建时间" width="170">
        <template #default="{ row }">
          {{ row.create_time }}
        </template>
      </el-table-column>
      <el-table-column label="更新时间" width="170">
        <template #default="{ row }">
          {{ row.update_time }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link size="small" @click="handleEdit(row)">编辑</el-button>
          <el-popconfirm title="确定要删除该发布项目吗？" @confirm="handleDelete(row.id)">
            <template #reference>
              <el-button type="danger" link size="small">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      v-model:current-page="query.page"
      v-model:page-size="query.size"
      :total="total"
      background
      layout="->, total, sizes, prev, pager, next, jumper"
      :page-sizes="[10, 20, 50, 100]"
      @current-change="loadData"
      @size-change="loadData"
    />

    <MarketPublishDrawer
      v-model:visible="drawerVisible"
      :edit-id="editId"
      @saved="handleSaved"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import type { CloudflareAmplifyProjectItem, ListCloudflareAmplifyProjectDto } from '@/types/market-publish';
import { cloudflareAmplifyProjects } from '@/api';
import MarketPublishDrawer from './components/MarketPublishDrawer.vue';

const loading = ref(false);
const tableData = ref<CloudflareAmplifyProjectItem[]>([]);
const total = ref(0);
const drawerVisible = ref(false);
const editId = ref<number | undefined>(undefined);

const searchForm = reactive({
  name: '',
});

const query = reactive<ListCloudflareAmplifyProjectDto>({
  page: 1,
  size: 10,
});

const loadData = async () => {
  loading.value = true;
  try {
    const res = await cloudflareAmplifyProjects.list(query);
    const data = res as {
      list: CloudflareAmplifyProjectItem[];
      total: number;
      page: number;
      size: number;
    };
    tableData.value = data.list || [];
    total.value = data.total || 0;
  } catch {
    ElMessage.error('加载数据失败');
  } finally {
    loading.value = false;
  }
};

const handleSearch = () => {
  query.page = 1;
  loadData();
};

const handleReset = () => {
  searchForm.name = '';
  query.page = 1;
  loadData();
};

const handleCreate = () => {
  editId.value = undefined;
  drawerVisible.value = true;
};

const handleEdit = (row: CloudflareAmplifyProjectItem) => {
  editId.value = row.id;
  drawerVisible.value = true;
};

const handleDelete = async (id: number) => {
  try {
    await cloudflareAmplifyProjects.delete([id]);
    ElMessage.success('删除成功');
    loadData();
  } catch {
    ElMessage.error('删除失败');
  }
};

const handleSaved = () => {
  loadData();
};

onMounted(() => {
  loadData();
});
</script>

<style scoped lang="scss">
.market-publish {
  padding: 20px;

  .search-form {
    margin-bottom: 20px;
  }

  .table-toolbar {
    margin-bottom: 20px;
  }

  :deep(.el-pagination) {
    margin-top: 20px;
  }

  .text-gray {
    color: #c0c4cc;
  }
}
</style>
