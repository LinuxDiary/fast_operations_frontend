<template>
  <div class="page_client_config cron-job-container">
    <div class="table_date cron-job-list">
      <!-- 搜索区域 -->
      <div class="cron-job-search">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="任务名称">
            <el-input style="width: 200px" v-model="searchForm.name" placeholder="请输入任务名称" clearable
              @keyup.enter="handleSearchClick" />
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
              <el-option label="启用" value="enabled" />
              <el-option label="禁用" value="disabled" />
              <el-option label="运行中" value="running" />
              <el-option label="已完成" value="completed" />
              <el-option label="失败" value="failed" />
            </el-select>
          </el-form-item>
          <el-form-item label="标签">
            <TagSelector style="width: 200px" v-model="searchForm.tags" />
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>

      <!-- 操作按钮区域 -->
      <div class="create_btn cron-job-actions">
        <el-button id="create-cron-job-btn" type="primary" @click="createCronJobHandler" style="text-align: right;">
          创建定时任务
        </el-button>
      </div>

      <!-- 任务列表 -->
      <div>
        <el-table height="calc(100vh - 300px)" :data="listData" ref="tableRef" row-key="id" v-loading="tableLoading"
          class="cron-job-table">
          <el-table-column prop="name" label="任务名称" width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="job-name">{{ row.name }}</span>
            </template>
          </el-table-column>

          <el-table-column prop="description" label="备注" width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="job-description">{{ row.description || '-' }}</span>
            </template>
          </el-table-column>

          <el-table-column prop="cron_expression" label="定时配置" width="150">
            <template #default="{ row }">
              <el-tag size="small" type="info">{{ row.cron_expression }}</el-tag>
            </template>
          </el-table-column>

          <el-table-column prop="type" label="任务类型" width="120">
            <template #default="{ row }">
              <el-tag size="small" :type="getTypeTagType(row.type)">
                {{ getTypeLabel(row.type) }}
              </el-tag>
            </template>
          </el-table-column>

          <el-table-column prop="status" label="任务状态" width="120">
            <template #default="{ row }">
              <el-tag size="small" :type="getStatusTagType(row.status)">
                {{ getStatusLabel(row.status) }}
              </el-tag>
            </template>
          </el-table-column>

          <el-table-column prop="tags" label="标签" width="200">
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

          <el-table-column prop="last_execution_time" label="上次执行时间" width="180">
            <template #default="{ row }">
              <tooltipEasyTime v-if="row.last_execution_time" :time="row.last_execution_time"
                format="YYYY-MM-DD HH:mm:ss" />
              <span v-else class="text-muted">-</span>
            </template>
          </el-table-column>

          <el-table-column prop="next_execution_time" label="下次执行时间" width="180">
            <template #default="{ row }">
              <tooltipEasyTime v-if="row.next_execution_time" :time="row.next_execution_time"
                format="YYYY-MM-DD HH:mm:ss" />
              <span v-else class="text-muted">-</span>
            </template>
          </el-table-column>

          <el-table-column label="操作" width="240" fixed="right">
            <template #default="{ row }">
              <div class="action-buttons">
                <el-button type="primary" plain size="small" @click="viewCronJobHandler(row)">
                  详情
                </el-button>
                <el-button type="warning" plain size="small" @click="updateCronJobHandler(row)">
                  编辑
                </el-button>
                <el-button type="danger" plain size="small" @click="deleteCronJobHandler(row)">
                  删除
                </el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination v-model:current-page="pagination.page" v-model:page-size="pagination.size"
          :page-sizes="[10, 20, 50, 100]" :total="pagination.total" layout="->, total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange" @current-change="handleCurrentChange" />
      </div>
    </div>

    <CronJobEdit ref="cronJobEditRef" @callback="getCronJobList" />

    <CronJobDetail ref="cronJobDetailRef" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import TagSelector from '@/components/TagSelector/index.vue'
import tooltipEasyTime from '@/components/tooltipEasyTime/index.vue'
import CronJobEdit from './components/edit.vue'
import CronJobDetail from './components/detail.vue'

// 搜索表单
const searchForm = reactive({
  name: '',
  type: '',
  status: '',
  tags: []
})

// 分页信息
const pagination = reactive({
  page: 1,
  size: 20,
  total: 0
})

// 表格数据
const listData = ref<any[]>([])
const tableLoading = ref(false)
const tableRef = ref()

// 组件引用
const cronJobEditRef = ref()
const cronJobDetailRef = ref()

// 获取定时任务列表
const getCronJobList = async () => {
  try {
    tableLoading.value = true

    const params = {
      page: pagination.page,
      size: pagination.size,
      ...searchForm
    }

    // 模拟数据，实际应该调用API
    // const res = await cronJob.getList(params)
    const res = {
      data: [
        {
          id: '1',
          name: '数据备份任务',
          description: '每日凌晨备份数据库',
          cron_expression: '0 0 2 * * ?',
          type: 'script',
          status: 'enabled',
          tags: ['备份', '数据库', '重要'],
          last_execution_time: '2024-01-15 02:00:00',
          next_execution_time: '2024-01-16 02:00:00'
        },
        {
          id: '2',
          name: '日志清理任务',
          description: '清理30天前的日志文件',
          cron_expression: '0 0 3 * * ?',
          type: 'template',
          status: 'enabled',
          tags: ['清理', '日志'],
          last_execution_time: '2024-01-15 03:00:00',
          next_execution_time: '2024-01-16 03:00:00'
        },
        {
          id: '3',
          name: '健康检查任务',
          description: '检查系统健康状态',
          cron_expression: '0 */5 * * * ?',
          type: 'api',
          status: 'running',
          tags: ['监控', '健康检查'],
          last_execution_time: '2024-01-15 14:25:00',
          next_execution_time: '2024-01-15 14:30:00'
        }
      ],
      total: 3
    }

    listData.value = res.data || []
    pagination.total = res.total || 0

  } catch (error) {
    console.error('获取定时任务列表失败:', error)
    ElMessage.error('获取定时任务列表失败')
  } finally {
    tableLoading.value = false
  }
}

// 搜索
const handleSearchClick = () => {
  pagination.page = 1
  getCronJobList()
}

// 重置搜索
const handleResetClick = () => {
  Object.assign(searchForm, {
    name: '',
    type: '',
    status: '',
    tags: []
  })
  pagination.page = 1
  getCronJobList()
}

// 分页处理
const handleSizeChange = (val: number) => {
  pagination.size = val
  pagination.page = 1
  getCronJobList()
}

const handleCurrentChange = (val: number) => {
  pagination.page = val
  getCronJobList()
}

// 创建定时任务
const createCronJobHandler = () => {
  cronJobEditRef.value?.open()
}

// 编辑定时任务
const updateCronJobHandler = (row: any) => {
  cronJobEditRef.value?.open(row)
}

// 查看详情
const viewCronJobHandler = (row: any) => {
  cronJobDetailRef.value?.open(row)
}

// 删除定时任务
const deleteCronJobHandler = (row: any) => {
  ElMessageBox.confirm(
    `确定要删除定时任务 "${row.name}" 吗？`,
    '删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      // await cronJob.delete({ id: row.id })
      ElMessage.success('删除成功')
      getCronJobList()
    } catch (error) {
      console.error('删除失败:', error)
      ElMessage.error('删除失败')
    }
  }).catch(() => {
    // 用户取消删除
  })
}

// 获取任务类型标签类型
const getTypeTagType = (type: string) => {
  const typeMap: Record<string, string> = {
    script: 'primary',
    template: 'success',
    api: 'warning'
  }
  return typeMap[type] || 'info'
}

// 获取任务类型标签文本
const getTypeLabel = (type: string) => {
  const labelMap: Record<string, string> = {
    script: '脚本任务',
    template: '模板任务',
    api: 'API任务'
  }
  return labelMap[type] || type
}

// 获取状态标签类型
const getStatusTagType = (status: string) => {
  const statusMap: Record<string, string> = {
    enabled: 'success',
    disabled: 'info',
    running: 'warning',
    completed: 'success',
    failed: 'danger'
  }
  return statusMap[status] || 'info'
}

// 获取状态标签文本
const getStatusLabel = (status: string) => {
  const labelMap: Record<string, string> = {
    enabled: '启用',
    disabled: '禁用',
    running: '运行中',
    completed: '已完成',
    failed: '失败'
  }
  return labelMap[status] || status
}

// 组件挂载时获取数据
onMounted(() => {
  getCronJobList()
})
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
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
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
