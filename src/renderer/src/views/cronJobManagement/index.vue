<template>
  <div class="page_client_config cron-job-container">
    <div class="table_date cron-job-list">
      <!-- 搜索区域 -->
      <div class="cron-job-search">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="任务名称">
            <el-input
              style="width: 200px"
              v-model="searchForm.name"
              placeholder="请输入任务名称"
              clearable
              @keyup.enter="handleSearchClick"
            />
          </el-form-item>
          <el-form-item label="任务类型">
            <el-select style="width: 150px" v-model="searchForm.type" placeholder="请选择任务类型" clearable>
              <el-option label="脚本任务" value="script" />
              <el-option label="模板任务" value="template" />
              <el-option label="API任务" value="api" />
            </el-select>
          </el-form-item>
          <el-form-item label="执行状态">
            <el-select style="width: 150px" v-model="searchForm.status" placeholder="请选择执行状态" clearable>
              <el-option label="等待中" value="pending" />
              <el-option label="运行中" value="running" />
              <el-option label="成功" value="success" />
              <el-option label="失败" value="failed" />
              <el-option label="禁用" value="disabled" />
            </el-select>
          </el-form-item>
          <el-form-item label="标签">
            <TagSelector style="width: 200px" v-model="searchForm.tags" type="cronJob" />
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>

      <!-- 操作按钮区域 -->
      <div class="create_btn cron-job-actions">
        <div class="left-actions">
          <el-button id="create-cron-job-btn" type="primary" @click="createCronJobHandler">创建定时任务</el-button>
        </div>
        <div class="right-actions">
          <el-checkbox v-model="isAllSelected" :indeterminate="isIndeterminate" @change="handleSelectAllChange">全选</el-checkbox>
          <el-button type="danger" :disabled="selectedIds.length === 0" @click="handleBatchDelete">
            批量删除 ({{ selectedIds.length }})
          </el-button>
        </div>
      </div>

      <!-- 任务列表 -->
      <div>
        <el-table
          height="calc(100vh - 350px)"
          :data="listData"
          ref="tableRef"
          row-key="schedule_id"
          v-loading="tableLoading"
          class="cron-job-table"
          @cell-dblclick="viewCronJobHandler"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="55"></el-table-column>
          <el-table-column prop="task_name" label="任务名称" width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="job-name">{{ row.task_name }}</span>
            </template>
          </el-table-column>

          <el-table-column prop="description" label="备注" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="job-description">{{ row.description || '-' }}</span>
            </template>
          </el-table-column>

          <el-table-column prop="schedule_config" label="定时配置">
            <template #default="{ row }">
              <el-tag size="small" type="info">{{ row.schedule_config }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="type" label="任务类型"> </el-table-column>
          <el-table-column prop="status" label="任务状态">
            <template #default="{ row }">
              <StatusIndicator :status="row.status" />
            </template>
          </el-table-column>

          <el-table-column prop="tags" label="标签">
            <template #default="{ row }">
              <div class="tags-container">
                <el-tag v-for="tag in row.tags?.slice(0, 2)" :key="tag" size="small" class="tag-item">
                  {{ tag }}
                </el-tag>
                <el-tooltip v-if="row.tags?.length > 2" effect="light" placement="top">
                  <template #content>
                    <div v-for="tag in row.tags" :key="tag">
                      <el-tag size="small">{{ tag }}</el-tag>
                    </div>
                  </template>
                  <el-tag size="small" type="info">+{{ row.tags.length - 2 }}</el-tag>
                </el-tooltip>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="tags" label="状态">
            <template #default="{ row }">
              <el-switch v-model="row.enabled" @change="handleStatusChange(row)" />
            </template>
          </el-table-column>
          <el-table-column prop="last_execution_time" label="上次执行时间">
            <template #default="{ row }">
              <tooltipEasyTime v-if="row.lastExecutedAt" :time="row.lastExecutedAt" format="YYYY-MM-DD HH:mm:ss" />
              <span v-else class="text-muted">-</span>
            </template>
          </el-table-column>

          <el-table-column prop="next_execution_time" label="下次执行时间">
            <template #default="{ row }">
              <tooltipEasyTime v-if="row.nextExecuteAt" :time="row.nextExecuteAt" format="YYYY-MM-DD HH:mm:ss" />
              <span v-else class="text-muted">-</span>
            </template>
          </el-table-column>

          <el-table-column label="操作" width="240" fixed="right">
            <template #default="{ row }">
              <div class="action-buttons">
                <el-button type="danger" plain size="small" @click="deleteCronJobHandler(row)"> 删除 </el-button>
                <el-button type="primary" plain size="small" @click="updateCronJobHandler(row)"> 修改 </el-button>
                <el-button plain size="small" @click="viewCronJobHandler(row)"> 详情 </el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="->, total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <CronJobEdit ref="cronJobEditRef" @callback="getCronJobList" />

    <CronJobDetail ref="cronJobDetailRef" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import TagSelector from '@/components/TagSelector/index.vue';
import tooltipEasyTime from '@/components/tooltipEasyTime/index.vue';
import StatusIndicator from '@/components/StatusIndicator/index.vue';
import CronJobEdit from './components/edit.vue';
import CronJobDetail from './components/detail.vue';
import { cronJob } from '@/api';

// 搜索表单
const searchForm = reactive({
  name: '',
  type: '',
  status: '',
  tags: [],
});

// 分页信息
const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0,
});

// 表格数据
interface CronJobItem {
  schedule_id: string | number;
  task_name: string;
  description?: string;
  schedule_config?: string;
  type?: string;
  tags?: string[];
  enabled?: boolean;
  lastExecutedAt?: number | string;
  nextExecuteAt?: number | string;
  status?: string;
}
const listData = ref<CronJobItem[]>([]);
const tableLoading = ref(false);
const tableRef = ref();

// 组件引用
const cronJobEditRef = ref();
const cronJobDetailRef = ref();

// 获取定时任务列表
const getCronJobList = async () => {
  try {
    tableLoading.value = true;

    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      ...searchForm,
    };
    Object.keys(params).forEach(key => {
      if (params[key as keyof typeof params] === '') {
        delete params[key as keyof typeof params];
      }
    });
    // 模拟数据，实际应该调用API
    const res = await cronJob.getList(params);

    listData.value = res.data || [];
    pagination.total = res.total || 0;
  } catch (error) {
    console.error('获取定时任务列表失败:', error);
    ElMessage.error('获取定时任务列表失败');
  } finally {
    tableLoading.value = false;
  }
};

// 搜索
const handleSearchClick = () => {
  pagination.page = 1;
  getCronJobList();
};

// 重置搜索
const handleResetClick = () => {
  Object.assign(searchForm, {
    name: '',
    type: '',
    status: '',
    tags: [],
  });
  pagination.page = 1;
  getCronJobList();
};

// 分页处理
const handleSizeChange = (val: number) => {
  pagination.pageSize = val;
  pagination.page = 1;
  getCronJobList();
};
const handleStatusChange = async (row: CronJobItem) => {
  try {
    if (row.enabled) {
      await cronJob.enable(row.schedule_id);
    } else {
      await cronJob.disable(row.schedule_id);
    }
    ElMessage.success('状态更新成功');
    getCronJobList();
  } catch (error) {
    console.error('状态更新失败:', error);
    // ElMessage.error('状态更新失败')
  }
};
const handleCurrentChange = (val: number) => {
  pagination.page = val;
  getCronJobList();
};

// 创建定时任务
const createCronJobHandler = () => {
  cronJobEditRef.value?.open();
};

// 编辑定时任务
const updateCronJobHandler = (row: any) => {
  cronJobEditRef.value?.open(row);
};

// 查看详情
const viewCronJobHandler = (row: any) => {
  cronJobDetailRef.value?.open(row);
};

// 删除定时任务
const normalizeIds = (ids: Array<string | number>): string[] | number[] => {
  const allNumber = ids.every(id => typeof id === 'number');
  return allNumber ? (ids as number[]) : ids.map(id => String(id));
};

const deleteCronJobHandler = (row: CronJobItem) => {
  ElMessageBox.confirm(`确定要删除定时任务 "${row.task_name}" 吗？`, '删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        await cronJob.delete({ids:normalizeIds([row.schedule_id])});
        ElMessage.success('删除成功');
        getCronJobList();
      } catch (error) {
        console.error('删除失败:', error);
        ElMessage.error('删除失败');
      }
    })
    .catch(() => {
      // 用户取消删除
    });
};

const selectedIds = ref<Array<string | number>>([]);
const selectedJobs = ref<CronJobItem[]>([]);
const isAllSelected = computed({
  get() {
    return listData.value.length > 0 && selectedIds.value.length === listData.value.length;
  },
  set(value: boolean) {
    if (value) {
      selectedIds.value = listData.value.map(item => item.schedule_id);
      selectedJobs.value = [...listData.value];
      tableRef.value?.toggleAllSelection();
    } else {
      selectedIds.value = [];
      selectedJobs.value = [];
      tableRef.value?.clearSelection();
    }
  },
});
const isIndeterminate = computed(() => {
  return selectedIds.value.length > 0 && selectedIds.value.length < listData.value.length;
});
const handleSelectionChange = (selection: CronJobItem[]) => {
  selectedJobs.value = selection;
  selectedIds.value = selection.map(item => item.schedule_id);
};
const handleSelectAllChange = (value: boolean) => {
  isAllSelected.value = value;
};
const handleBatchDelete = async () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要删除的定时任务');
    return;
  }

  try {
    await ElMessageBox.confirm(`确定要删除选中的 ${selectedIds.value.length} 个定时任务吗？`, '批量删除确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });

    const ids = normalizeIds(selectedIds.value);
    await cronJob.delete({ids});

    ElMessage.success(`成功删除 ${selectedIds.value.length} 个定时任务`);

    selectedIds.value = [];
    selectedJobs.value = [];
    getCronJobList();
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量删除失败，请重试');
    }
  }
};


// 组件挂载时获取数据
onMounted(() => {
  getCronJobList();
});
</script>

<style scoped lang="scss">
.cron-job-container {
  .cron-job-search {
    // background: #fff;
    // padding: 20px;
    // border-radius: 8px;
    // margin-bottom: 20px;
    // box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }

  .cron-job-actions {
    margin-bottom: 20px;
    text-align: left;
    display: flex;
    justify-content: space-between;
    align-items: center;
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

  .cron-job-table {
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);

    .job-name {
      font-weight: 500;
      color: #303133;
    }

    .job-description {
      color: #606266;
    }

    .tags-container {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;

      .tag-item {
        margin: 0;
      }
    }

    .text-muted {
      color: #909399;
    }

    .action-buttons {
    }
  }

  .pagination-container {
    margin-top: 20px;
  }
}

:deep(.el-table) {
  .el-table__header {
    background-color: #fafafa;
  }

  .el-table__row:hover {
    background-color: #f5f7fa;
  }
}

:deep(.el-form--inline .el-form-item) {
  margin-right: 16px;
  margin-bottom: 16px;
}
</style>
