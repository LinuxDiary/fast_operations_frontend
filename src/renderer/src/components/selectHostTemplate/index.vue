<template>
  <el-select
    v-model="value"
    placeholder="请选择模板"
    :loading="loading"
    @visible-change="handleVisibleChange"
    @scroll="handleScroll"
    class="template-select"
    @change="handleChange"
    :style="{ width: props.width }"
    :disabled="disabled"
    clearable
  >
    <!-- 搜索输入框 -->
    <template #header>
      <div class="search-header">
        <el-input
          v-model="localSearchKeyword"
          placeholder="搜索模板"
          clearable
          @input="handleSearchInput"
          @keyup.enter="handleSearchClick"
          style="width: 250px"
        />
        <TagSelector v-model="tags" type="template" style="width: 250px" @click.stop />
        <el-button type="primary" @click="handleSearchClick" class="search-btn"> 搜索 </el-button>
      </div>
    </template>

    <!-- 模板选项 -->
    <el-option
      v-for="item in templateList"
      :key="item.id"
      :label="item.name || item.template_name"
      :value="item.id"
      class="template-option"
    >
      <div class="option-content">
        <div class="option-main">
          <div class="template-wrap">
            <div class="template-name">
              <span class="option-name">{{ item.name || item.template_name }}</span>
              <el-tooltip v-if="item.tags && item.tags.length > 0" effect="light" placement="top">
                <template #content>
                  <div v-for="tag in item.tags" :key="tag">
                    <el-tag size="small" class="option-tag">
                      {{ tag }}
                    </el-tag>
                  </div>
                </template>
                <el-tag size="small" class="option-tag">
                  {{ item.tags[0] }}
                  <span v-if="item.tags.length > 1">+{{ item.tags.length - 1 }}</span>
                </el-tag>
              </el-tooltip>
            </div>
            <div class="template-info">
              <el-tag v-if="item.status" size="small" :type="getStatusTagType(item.status)" class="template-status">
                {{ item.status }}
              </el-tag>
              <span v-if="item.type" class="template-desc">{{ item.type }}</span>
              <span v-if="item.version" class="template-desc">v{{ item.version }}</span>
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
        <el-empty :description="localSearchKeyword ? '未找到匹配的模板' : '暂无模板数据'" :image-size="80">
          <template v-if="!localSearchKeyword">
            <el-button type="primary" size="small" @click="handleRefresh"> 刷新数据 </el-button>
          </template>
        </el-empty>
      </div>
    </template>

    <!-- 加载更多提示 -->
    <template #footer v-if="loading && templateList.length > 0 && pagination.page > 1">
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
import { hostTemplate } from '@/api';
import { ElMessage } from 'element-plus';
import { debounce } from 'lodash-es';
import TagSelector from '@/components/TagSelector/index.vue';
import type { Param } from '@/types/indexApi';

interface TemplateItem {
  id: string;
  name?: string;
  template_name?: string;
  type?: string;
  version?: string;
  status?: string;
  tags?: string[];
  description?: string;
  key_id?: number;
  [key: string]: unknown;
}

interface Props {
  placeholder?: string;
  disabled?: boolean;
  width?: string;
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择模板',
  disabled: false,
  width: '200px',
});

const value = defineModel<string>('objValue', {
  default: '',
});
const tags = ref<string[]>([]);
const templateList = ref<TemplateItem[]>([]);
const loading = ref(false);
const localSearchKeyword = ref('');
const hasMore = ref(true);
const total = ref(0);

const pagination = ref({
  page: 1,
  size: 20,
});

// 获取模板列表
const getTemplateList = async (reset = false) => {
  if (loading.value) return;

  try {
    loading.value = true;

    if (reset) {
      pagination.value.page = 1;
    }

    const params: Param.hostTemplateGetListReq = {
      page: pagination.value.page,
      page_size: pagination.value.size,
      tags: tags.value,
    };

    // 如果有搜索关键词，添加到请求参数中
    if (localSearchKeyword.value) {
      params.name = localSearchKeyword.value;
    }

    const res = await hostTemplate.getList(params);

    if (reset) {
      templateList.value = res.list || [];
    } else {
      templateList.value.push(...(res.list || []));
    }

    total.value = res.total || 0;
    hasMore.value = templateList.value.length < total.value;
  } catch {
    ElMessage.error('获取模板列表失败');
  } finally {
    loading.value = false;
  }
};

// 处理搜索输入
const handleSearchInput = debounce(() => {
  getTemplateList(true);
}, 300);

const handleSearchClick = () => {
  getTemplateList(true);
};

// 处理下拉框显示状态变化
const handleVisibleChange = async (visible: boolean) => {
  if (visible && templateList.value.length === 0) {
    await getTemplateList(true);
  }
};

// 处理滚动加载更多
const handleScroll = (e: Event) => {
  const target = e.target as HTMLElement;
  const { scrollTop, scrollHeight, clientHeight } = target;

  if (scrollTop + clientHeight >= scrollHeight - 10 && hasMore.value && !loading.value) {
    pagination.value.page++;
    getTemplateList(false);
  }
};

// 处理选择变化
const emit = defineEmits(['change']);
const handleChange = (val: string) => {
  if (val) {
    const selectedTemplate = templateList.value.find(item => item.id === val);
    emit('change', selectedTemplate);
  } else {
    emit('change', undefined);
  }
};

// 获取状态标签类型
const getStatusTagType = (status: string) => {
  const statusMap: Record<string, string> = {
    active: 'success',
    inactive: 'danger',
    pending: 'warning',
    draft: 'info',
  };
  return statusMap[status?.toLowerCase()] || 'info';
};

// 刷新数据
const handleRefresh = async () => {
  localSearchKeyword.value = '';
  await getTemplateList(true);
};

// 组件挂载时初始化数据
onMounted(async () => {
  await getTemplateList(true);
});

// 暴露方法
defineExpose({
  refresh: handleRefresh,
  getTemplateList,
});
</script>

<style scoped lang="scss">
.template-select {
  width: 100%;
}

.search-header {
  background-color: #fafafa;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 450px;
}

.search-btn {
  padding: 4px 8px;
  font-size: 12px;
}

.template-option {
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

  .template-wrap {
    width: 100%;
    line-height: 14px;

    .template-name {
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

    .template-info {
      margin: 2px 0;
      display: flex;
      align-items: center;
      gap: 8px;

      .template-status {
        font-size: 11px;
        padding: 2px 6px;
      }

      .template-desc {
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
