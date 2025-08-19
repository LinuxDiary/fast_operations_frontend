<template>
  <el-select 
    v-model="value" 
    placeholder="请选择项目" 
    :loading="loading" 
    @visible-change="handleVisibleChange"
    @scroll="handleScroll" 
    class="project-select" 
    @change="handleChange"
    clearable
  >
    <!-- 搜索输入框 -->
    <template #header>
      <div class="search-header">
        <el-input 
          v-model="localSearchKeyword" 
          placeholder="搜索项目名称或标签" 
          clearable 
          @input="handleSearchInput"
          @keyup.enter="handleSearchClick" 
          style="width: 200px;"
        />
        <el-button type="primary" @click="handleSearchClick" class="search-btn">
          搜索
        </el-button>
      </div>
    </template>

    <!-- 项目选项 -->
    <el-option 
      v-for="item in projectList" 
      :key="item.id" 
      :label="item.name" 
      :value="item.id" 
      class="project-option"
    >
      <div class="option-content">
        <div class="option-main">
          <div class="project-wrap">
            <div class="project-name">
              <span class="option-name">{{ item.name }}</span>
              <el-tooltip effect="light" placement="top">
                <template #content>
                  <div v-for="tag in item.tags" :key="tag">
                    <el-tag size="small" class="option-tag">
                      {{ tag }}
                    </el-tag>
                  </div>
                </template>
                <el-tag v-if="item.tags && item.tags.length > 0" size="small" class="option-tag">
                  {{ item.tags[0] }}
                  <span v-if="item.tags.length > 1">+{{ item.tags.length - 1 }}</span>
                </el-tag>
              </el-tooltip>
            </div>
            <div class="project-info">
              <el-tag 
                v-if="item.status" 
                size="small" 
                :type="getStatusTagType(item.status)"
                class="project-status"
              >
                {{ item.status }}
              </el-tag>
              <span v-if="item.created_at" class="project-desc">{{ formatDate(item.created_at) }}</span>
              <span v-if="item.script_count" class="project-desc">{{ item.script_count }}个脚本</span>
            </div>
          </div>
        </div>
        <div v-if="item.description" class="option-description">
          {{ item.description }}
        </div>
      </div>
    </el-option>

    <!-- 空状态 -->
    <template #empty>
      <div v-if="!loading" class="empty-state">
        <el-empty
          :description="localSearchKeyword ? '未找到匹配的项目' : '暂无项目数据'"
          :image-size="80"
        >
          <template v-if="!localSearchKeyword">
            <el-button type="primary" size="small" @click="handleRefresh">
              刷新数据
            </el-button>
          </template>
        </el-empty>
      </div>
    </template>

    <!-- 加载更多提示 -->
    <template #footer v-if="loading && projectList.length > 0 && pagination.page > 1">
      <div class="loading-more">
        <el-icon class="is-loading">
          <Loading />
        </el-icon>
        <span>加载中...</span>
      </div>
    </template>
  </el-select>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Loading } from '@element-plus/icons-vue'
import { getProjectList } from '@/api'
import { ElMessage } from 'element-plus'
import { debounce } from 'lodash-es'

interface ProjectItem {
  id: string
  name: string
  description?: string
  status?: string
  created_at?: string
  script_count?: number
  tags?: string[]
  [key: string]: any
}

interface Props {
  placeholder?: string
  disabled?: boolean
}

withDefaults(defineProps<Props>(), {
  placeholder: '请选择项目',
  disabled: false
})

const value = defineModel<string>({
  default: ''
})

const projectList = ref<ProjectItem[]>([])
const loading = ref(false)
const localSearchKeyword = ref('')
const hasMore = ref(true)
const total = ref(0)

const pagination = ref({
  page: 1,
  size: 20
})

// 获取项目列表
const getProjectListData = async (reset = false) => {
  if (loading.value) return

  try {
    loading.value = true

    if (reset) {
      pagination.value.page = 1
    }

    const params: any = {
      page: pagination.value.page,
      size: pagination.value.size
    }

    // 如果有搜索关键词，添加到请求参数中
    if (localSearchKeyword.value) {
      params.name = localSearchKeyword.value
    }

    const res = await getProjectList(params)

    if (reset) {
      projectList.value = res.data || []
    } else {
      projectList.value.push(...(res.data || []))
    }

    total.value = res.total || 0
    hasMore.value = projectList.value.length < total.value

  } catch (error) {
    console.error('获取项目列表失败:', error)
    ElMessage.error('获取项目列表失败')
  } finally {
    loading.value = false
  }
}

// 处理搜索输入
const handleSearchInput = debounce(() => {
  getProjectListData(true)
}, 300)

const handleSearchClick = () => {
  getProjectListData(true)
}

// 处理下拉框显示状态变化
const handleVisibleChange = async (visible: boolean) => {
  if (visible && projectList.value.length === 0) {
    await getProjectListData(true)
  }
}

// 处理滚动加载更多
const handleScroll = (e: Event) => {
  const target = e.target as HTMLElement
  const { scrollTop, scrollHeight, clientHeight } = target

  if (scrollTop + clientHeight >= scrollHeight - 10 && hasMore.value && !loading.value) {
    pagination.value.page++
    getProjectListData(false)
  }
}

// 处理选择变化
const emit = defineEmits(['change'])
const handleChange = (val: string) => {
  const selectedProject = projectList.value.find(item => item.id === val)
  emit('change', selectedProject)
}

// 获取状态标签类型
const getStatusTagType = (status: string) => {
  const statusMap: Record<string, string> = {
    'active': 'success',
    'inactive': 'danger',
    'draft': 'warning',
    'archived': 'info'
  }
  return statusMap[status?.toLowerCase()] || 'info'
}

// 格式化日期
const formatDate = (dateString: string) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN')
}

// 刷新数据
const handleRefresh = async () => {
  localSearchKeyword.value = ''
  await getProjectListData(true)
}

// 组件挂载时初始化数据
onMounted(async () => {
  await getProjectListData(true)
})

// 暴露方法
defineExpose({
  refresh: handleRefresh,
  getProjectList: getProjectListData
})
</script>

<style scoped lang="scss">
.project-select {
  width: 100%;
}

.search-header {
  background-color: #fafafa;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.search-btn {
  padding: 4px 8px;
  font-size: 12px;
}

.project-option {
  height: auto;
  padding: 8px 12px;
}

.option-content {
  width: 100%;
}

.option-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
  
  .project-wrap {
    width: 100%;
    line-height: 14px;
    
    .project-name {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 16px;
      
      .option-name {
        font-weight: 500;
        font-size: 16px;
        color: #303133;
      }
    }
    
    .project-info {
      margin: 2px 0;
      display: flex;
      align-items: center;
      gap: 8px;
      
      .project-status {
        font-size: 11px;
        padding: 2px 6px;
      }
      
      .project-desc {
        font-size: 12px;
        color: #666;
      }
    }
  }
}

.option-tag {
  font-size: 11px;
  padding: 2px 6px;
}

.option-description {
  color: #909399;
  font-size: 12px;
  line-height: 1.4;
  margin-top: 4px;
}

.empty-state {
  padding: 20px;
  text-align: center;
}

.loading-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px;
  border-top: 1px solid #e4e7ed;
  color: #909399;
  font-size: 12px;
}

:deep(.el-select-dropdown__item) {
  height: auto;
  padding: 0;
}

:deep(.el-select-dropdown__item.hover) {
  background-color: #f5f7fa;
}

:deep(.el-select-dropdown__item.selected) {
  background-color: #ecf5ff;
  color: #409eff;
}

:deep(.el-input__suffix) {
  display: flex;
  align-items: center;
}
</style>