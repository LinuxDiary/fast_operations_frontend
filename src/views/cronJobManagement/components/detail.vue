<template>
  <el-drawer v-model="drawer" title="定时任务详情" size="50%" class="cron-job-detail-drawer">
    <div class="detail-content" v-if="jobData">
      <!-- 基本信息 -->
      <el-card class="detail-card" shadow="never">
        <template #header>
          <div class="card-header">
            <span class="card-title">基本信息</span>
            <el-tag :type="getStatusTagType(jobData.status)" size="small">
              {{ getStatusLabel(jobData.status) }}
            </el-tag>
          </div>
        </template>

        <el-descriptions :column="2" border>
          <el-descriptions-item label="任务名称">
            <span class="job-name">{{ jobData.task_name }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="任务类型">
            <el-tag :type="getTypeTagType(jobData.schedule_type)" size="small">
              {{ getTypeLabel(jobData.schedule_type) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="任务描述" :span="2">
            <span class="job-description">{{ jobData.description || '-' }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="定时配置">
            <el-tag type="info" size="small">{{ jobData.schedule_config }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">
            <tooltipEasyTime v-if="jobData.created_at" :time="jobData.created_at" format="YYYY-MM-DD HH:mm:ss" />
            <span v-else>-</span>
          </el-descriptions-item>
          <el-descriptions-item label="上次执行时间">
            <tooltipEasyTime v-if="jobData.last_execution_time" :time="jobData.last_execution_time"
              format="YYYY-MM-DD HH:mm:ss" />
            <span v-else>-</span>
          </el-descriptions-item>
          <el-descriptions-item label="下次执行时间">
            <tooltipEasyTime v-if="jobData.next_execution_time" :time="jobData.next_execution_time"
              format="YYYY-MM-DD HH:mm:ss" />
            <span v-else>-</span>
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 标签信息 -->
      <el-card class="detail-card" shadow="never" v-if="jobData.tags?.length">
        <template #header>
          <span class="card-title">标签</span>
        </template>
        <div class="tags-container">
          <el-tag v-for="tag in jobData.tags" :key="tag" size="small" class="tag-item">
            {{ tag }}
          </el-tag>
        </div>
      </el-card>

      <!-- 执行服务器配置 -->
      <el-card class="detail-card" shadow="never">
        <template #header>
          <span class="card-title">执行服务器</span>
        </template>
        <div class="host-list" v-if="jobData.hosts?.length">
          <el-tag v-for="host in jobData.hosts" :key="host.id" size="small" class="host-tag">
            {{ host.name || host.hostname }}
          </el-tag>
        </div>
        <span v-else class="text-muted">未配置执行服务器</span>
      </el-card>

      <!-- 脚本配置 -->
      <el-card class="detail-card" shadow="never" v-if="jobData.scripts?.length">
        <template #header>
          <span class="card-title">脚本配置</span>
        </template>
        
        <div class="scripts-list">
          <div v-for="(script, index) in jobData.scripts" :key="script.id || index" class="script-item">
            <div class="script-header">
              <h4>第{{ index + 1 }}步：{{ script.script_name || script.name || '未命名脚本' }}</h4>
              <el-tag v-if="script.script_type" size="small" type="primary">
                {{ script.script_type }}
              </el-tag>
            </div>
            
            <el-descriptions :column="2" border size="small">
              <el-descriptions-item label="脚本ID">
                {{ script.id || script.script_id || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="脚本名称">
                {{ script.script_name || script.name || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="脚本类型" v-if="script.script_type">
                {{ script.script_type }}
              </el-descriptions-item>
              <el-descriptions-item label="描述" v-if="script.description" :span="2">
                <span class="script-description">{{ script.description }}</span>
              </el-descriptions-item>
            </el-descriptions>
            
            <!-- 脚本标签 -->
            <div v-if="script.tags?.length" class="script-tags">
              <span class="tags-label">标签：</span>
              <el-tag v-for="tag in script.tags" :key="tag" size="small" class="script-tag">
                {{ tag }}
              </el-tag>
            </div>
            
            <!-- 脚本参数 -->
            <div v-if="script.params || script.parameters" class="script-params">
              <h5>参数配置：</h5>
              <pre class="json-content">{{ formatJson(script.params || script.parameters) }}</pre>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 高级配置 -->
      <el-card class="detail-card" shadow="never">
        <template #header>
          <span class="card-title">高级配置</span>
        </template>

        <el-descriptions :column="2" border>
          <el-descriptions-item label="超时时间">
            {{ jobData.timeout || 300 }}秒
          </el-descriptions-item>
          <el-descriptions-item label="重试次数">
            {{ jobData.retry_count || 0 }}次
          </el-descriptions-item>
          <el-descriptions-item label="失败通知">
            <el-tag :type="jobData.notify_on_failure ? 'success' : 'info'" size="small">
              {{ jobData.notify_on_failure ? '开启' : '关闭' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="执行次数">
            {{ jobData.execution_count || 0 }}次
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 执行历史 -->
      <el-card class="detail-card" shadow="never">
        <template #header>
          <div class="card-header">
            <span class="card-title">最近执行历史</span>
            <el-button size="small" @click="refreshHistory">刷新</el-button>
          </div>
        </template>

        <el-table :data="executionHistory" v-loading="historyLoading" size="small" max-height="300">
          <el-table-column prop="execution_time" label="执行时间" width="180">
            <template #default="{ row }">
              <tooltipEasyTime :time="row.execution_time" format="YYYY-MM-DD HH:mm:ss" />
            </template>
          </el-table-column>
          <el-table-column prop="status" label="执行状态" width="100">
            <template #default="{ row }">
              <el-tag :type="row.status === 'success' ? 'success' : 'danger'" size="small">
                {{ row.status === 'success' ? '成功' : '失败' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="duration" label="执行时长" width="100">
            <template #default="{ row }">
              {{ row.duration }}秒
            </template>
          </el-table-column>
          <el-table-column prop="message" label="执行结果" show-overflow-tooltip>
            <template #default="{ row }">
              <span :class="row.status === 'success' ? 'success-text' : 'error-text'">
                {{ row.message || '-' }}
              </span>
            </template>
          </el-table-column>
        </el-table>

        <el-empty v-if="!historyLoading && !executionHistory.length" description="暂无执行历史" :image-size="60" />
      </el-card>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import tooltipEasyTime from '@/components/tooltipEasyTime/index.vue'
import { cronJob } from '@/api'
// import { cronJob } from '@/api' // 需要添加相应的API

const drawer = ref(false)
const historyLoading = ref(false)
const jobData = ref<any>(null)
const executionHistory = ref<any[]>([])

// 打开详情弹窗
const open = async (row: any) => {
  drawer.value = true
  jobData.value = { ...row }

  // 获取执行历史
  await getExecutionHistory(row.schedule_id)
}

// 获取执行历史
const getExecutionHistory = async (jobId: string) => {
  try {
    historyLoading.value = true
    const res = await cronJob.detail(jobId)
    executionHistory.value = res || []

  } catch (error) {
    console.error('获取执行历史失败:', error)
    executionHistory.value = []
  } finally {
    historyLoading.value = false
  }
}

// 刷新执行历史
const refreshHistory = () => {
  if (jobData.value?.id) {
    getExecutionHistory(jobData.value.id)
  }
}

// 获取任务类型标签类型
const getTypeTagType = (type: string) => {
  const typeMap: Record<string, string> = {
    cron: 'primary',
    script: 'primary',
    template: 'success',
    api: 'warning'
  }
  return typeMap[type] || 'info'
}

// 获取任务类型标签文本
const getTypeLabel = (type: string) => {
  const labelMap: Record<string, string> = {
    cron: '定时任务',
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

// 格式化JSON
const formatJson = (jsonStr: string) => {
  try {
    const obj = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr
    return JSON.stringify(obj, null, 2)
  } catch {
    return jsonStr
  }
}

// 暴露方法
defineExpose({
  open
})
</script>

<style scoped lang="scss">
.cron-job-detail-drawer {
  .detail-content {
    padding: 20px;
  }

  .detail-card {
    margin-bottom: 20px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .card-title {
    font-weight: 500;
    color: #303133;
  }

  .job-name {
    font-weight: 500;
    color: #303133;
  }

  .job-description {
    color: #606266;
    line-height: 1.5;
  }

  .tags-container {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;

    .tag-item {
      margin: 0;
    }
  }

  .host-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;

    .host-tag {
      margin: 0;
    }
  }

  .json-content {
    background: #f5f7fa;
    padding: 12px;
    border-radius: 4px;
    font-family: 'Courier New', monospace;
    font-size: 12px;
    line-height: 1.4;
    max-height: 200px;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-all;
  }

  .success-text {
    color: #67c23a;
  }

  .error-text {
    color: #f56c6c;
  }
  
  .scripts-list {
    .script-item {
      margin-bottom: 24px;
      padding: 16px;
      border: 1px solid #e4e7ed;
      border-radius: 8px;
      background: #fafafa;
      
      &:last-child {
        margin-bottom: 0;
      }
      
      .script-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid #e4e7ed;
        
        h4 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: #303133;
        }
      }
      
      .script-description {
        color: #606266;
        line-height: 1.5;
      }
      
      .script-tags {
        margin-top: 12px;
        display: flex;
        align-items: center;
        gap: 8px;
        
        .tags-label {
          font-size: 14px;
          color: #606266;
          font-weight: 500;
        }
        
        .script-tag {
          margin: 0;
        }
      }
      
      .script-params {
        margin-top: 16px;
        
        h5 {
          margin: 0 0 8px 0;
          font-size: 14px;
          color: #606266;
          font-weight: 500;
        }
        
        .json-content {
          margin-top: 8px;
          max-height: 150px;
        }
      }
    }
  }
  
  .text-muted {
    color: #909399;
    font-style: italic;
  }
}

:deep(.el-card__header) {
  padding: 16px 20px;
  background: #fafafa;
  border-bottom: 1px solid #e4e7ed;
}

:deep(.el-card__body) {
  padding: 20px;
}

:deep(.el-descriptions__label) {
  font-weight: 500;
  color: #606266;
}

:deep(.el-descriptions__content) {
  color: #303133;
}

:deep(.el-drawer__body) {
  padding: 0;
}
</style>
