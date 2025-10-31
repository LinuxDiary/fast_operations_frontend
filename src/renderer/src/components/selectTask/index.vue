<template>
  <el-select
    v-model="value"
    placeholder="请选择任务"
    :loading="loading"
    @visible-change="handleVisibleChange"
    @scroll="handleScroll"
    class="task-select"
    @change="handleChange"
    clearable
    style="width: 200px"
  >
    <!-- 搜索输入框 -->
    <template #header>
      <div class="search-header">
        <el-input
          v-model="localSearchKeyword"
          placeholder="搜索任务名称或标签"
          clearable
          @input="handleSearchInput"
          @keyup.enter="handleSearchClick"
          style="width: 200px"
        />
        <el-button type="primary" @click="handleSearchClick" class="search-btn"> 搜索 </el-button>
      </div>
    </template>

    <!-- 任务选项 -->
    <el-option
      v-for="item in taskList"
      :key="item.task_id"
      :label="item.task_name || item.name"
      :value="item.task_id"
      class="task-option"
    >
      <div class="option-content">
        <div class="option-main">
          <div class="task-wrap">
            <div class="task-name">
              <span class="option-name">{{ item.task_name || item.name }}</span>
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
            <div class="task-info">
              <el-tag v-if="item.status" size="small" :type="getStatusTagType(item.status)" class="task-status">
                {{ getStatusText(item.status) }}
              </el-tag>
              <span v-if="item.category" class="task-desc">{{ item.category }}</span>
              <span v-if="item.script_count" class="task-desc">{{ item.script_count }}个脚本</span>
              <span v-if="item.created_at" class="task-desc">{{ formatDate(item.created_at) }}</span>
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
        <el-empty :description="localSearchKeyword ? '未找到匹配的任务' : '暂无任务数据'" :image-size="80">
          <template v-if="!localSearchKeyword">
            <el-button type="primary" size="small" @click="handleRefresh"> 刷新数据 </el-button>
          </template>
        </el-empty>
      </div>
    </template>

    <!-- 加载更多提示 -->
    <template #footer v-if="loading && taskList.length > 0 && pagination.page > 1">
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
import { onMounted, ref } from 'vue';
import { Loading } from '@element-plus/icons-vue';
import { task } from '@/api';
import { ElMessage } from 'element-plus';
import { debounce } from 'lodash-es';
import type { Param } from '@/types/indexApi';

interface TaskItem {
  id: string;
  task_name?: string;
  name?: string;
  description?: string;
  status?: string;
  category?: string;
  tags?: string[];
  script_count?: number;
  created_at?: string;
  [key: string]: any;
}

interface Props {
  placeholder?: string;
  disabled?: boolean;
}

withDefaults(defineProps<Props>(), {
  placeholder: '请选择任务',
  disabled: false,
});

const value = defineModel<string>();

const taskList = ref<TaskItem[]>([]);
const loading = ref(false);
const localSearchKeyword = ref('');
const hasMore = ref(true);
const total = ref(0);

const pagination = ref({
  page: 1,
  size: 20,
});

// 获取任务列表
const getTaskList = async (reset = false) => {
  if (loading.value) return;

  try {
    loading.value = true;

    if (reset) {
      pagination.value.page = 1;
    }

    const params: Param.taskGetListReq = {
      page: pagination.value.page,
      pageSize: pagination.value.size,
    };

    // 如果有搜索关键词，添加到请求参数中
    if (localSearchKeyword.value) {
      params.task_name = localSearchKeyword.value;
    }

    const res = await task.getList(params);

    if (reset) {
      taskList.value = res.data || [];
    } else {
      taskList.value.push(...(res.data || []));
    }

    total.value = res.total || 0;
    hasMore.value = taskList.value.length < total.value;
  } catch (error) {
    console.error('获取任务列表失败:', error);
    ElMessage.error('获取任务列表失败');
  } finally {
    loading.value = false;
  }
};

// 处理搜索输入
const handleSearchInput = debounce(() => {
  getTaskList(true);
}, 300);

const handleSearchClick = () => {
  getTaskList(true);
};

// 处理下拉框显示状态变化
const handleVisibleChange = async (visible: boolean) => {
  if (visible && taskList.value.length === 0) {
    await getTaskList(true);
  }
};

// 处理滚动加载更多
const handleScroll = (e: Event) => {
  const target = e.target as HTMLElement;
  const { scrollTop, scrollHeight, clientHeight } = target;

  if (scrollTop + clientHeight >= scrollHeight - 10 && hasMore.value && !loading.value) {
    pagination.value.page++;
    getTaskList(false);
  }
};

// 处理选择变化
const emit = defineEmits(['change']);
const handleChange = (val: string) => {
  const selectedTask = taskList.value.find(item => item.task_id === val);
  emit('change', selectedTask);
};

// 获取状态标签类型
const getStatusTagType = (status: string) => {
  const statusMap: Record<string, string> = {
    active: 'success',
    inactive: 'danger',
    pending: 'warning',
    running: 'primary',
    completed: 'success',
    failed: 'danger',
    draft: 'info',
  };
  return statusMap[status?.toLowerCase()] || 'info';
};

// 获取状态文本
const getStatusText = (status: string) => {
  const statusTextMap: Record<string, string> = {
    active: '启用',
    inactive: '禁用',
    pending: '等待中',
    running: '运行中',
    completed: '已完成',
    failed: '失败',
    draft: '草稿',
  };
  return statusTextMap[status?.toLowerCase()] || status;
};

// 格式化日期
const formatDate = (dateStr: string) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
};

// 刷新数据
const handleRefresh = async () => {
  localSearchKeyword.value = '';
  await getTaskList(true);
};

// 组件挂载时初始化数据
onMounted(async () => {
  await getTaskList(true);
});

// 暴露方法
defineExpose({
  refresh: handleRefresh,
  getTaskList,
});
</script>

<style scoped lang="scss">
.task-select {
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

.task-option {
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

  .task-wrap {
    width: 100%;
    line-height: 14px;

    .task-name {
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

    .task-info {
      margin: 2px 0;
      display: flex;
      align-items: center;
      gap: 8px;

      .task-status {
        font-size: 11px;
        padding: 2px 6px;
      }

      .task-desc {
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
