<template>
  <el-select
    v-model="value"
    placeholder="请选择服务器"
    :loading="loading"
    @visible-change="handleVisibleChange"
    @scroll="handleScroll"
    class="host-select"
    @change="handleChange"
    multiple
    collapse-tags
    collapse-tags-tooltip
    :max-collapse-tags="3"
    style="width: 200px"
    :disabled="disabled"
    clearable
    v-bind="attrs"
  >
    <!-- 搜索输入框 -->
    <template #header>
      <div class="search-header">
        <el-checkbox
          v-model="isAllSelected"
          :indeterminate="isIndeterminate"
          @change="handleSelectAllChange"
          :disabled="hostList.length === 0"
          @click.stop
        >
          全选
        </el-checkbox>
        <el-input
          v-model="localSearchKeyword"
          placeholder="搜索服务器"
          clearable
          @input="handleSearchInput"
          @keyup.enter="handleSearchClick"
          style="width: 250px"
        />
        <TagSelector v-model="tags" type="host" style="width: 250px" @click.stop />
        <el-button type="primary" @click="handleSearchClick" class="search-btn"> 搜索 </el-button>
      </div>
    </template>

    <!-- 服务器选项 -->
    <el-option
      v-for="item in hostList"
      :key="item.id"
      :label="item.name || item.hostname"
      :value="item.id"
      class="host-option"
    >
      <div class="option-content">
        <div class="option-main">
          <div class="host-wrap">
            <div class="host-name">
              <span class="option-name">{{ item.name || item.hostname }}</span>
              <el-tooltip v-if="item.tags && item.tags.length > 0" effect="light" placement="top">
                <template #content>
                  <div v-for="tag in item.tags || []" :key="tag">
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
            <div class="host-info">
              <el-tag v-if="item.status" size="small" :type="getStatusTagType(item.status)" class="host-status">
                {{ item.status }}
              </el-tag>
              <el-tag
                v-if="item.ip"
                size="small"
                type="primary"
                class="host-ip-tag"
                @click.stop="copyIp(item.ip)"
                title="点击复制IP"
              >
                {{ item.ip }}
              </el-tag>
              <span v-if="item.region" class="host-desc">{{ item.region }}</span>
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
        <el-empty :description="localSearchKeyword ? '未找到匹配的服务器' : '暂无服务器数据'" :image-size="80">
          <template v-if="!localSearchKeyword">
            <el-button type="primary" size="small" @click="handleRefresh"> 刷新数据 </el-button>
          </template>
        </el-empty>
      </div>
    </template>

    <!-- 加载更多提示 -->
    <template #footer v-if="loading && hostList.length > 0 && pagination.page > 1">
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
import { onMounted, ref, computed, watch, useAttrs } from 'vue';
import { Loading } from '@element-plus/icons-vue';
import { host } from '@/api';
import { ElMessage } from 'element-plus';
import { debounce } from 'lodash-es';
import type { Param } from '@/types/indexApi';
import { copyToClipboard } from '@/utils';

interface HostItem {
  id: string;
  name?: string;
  hostname?: string;
  ip?: string;
  status?: string;
  region?: string;
  tags?: string[];
  description?: string;
  [key: string]: any;
}

interface Props {
  placeholder?: string;
  disabled?: boolean;
}

withDefaults(defineProps<Props>(), {
  placeholder: '请选择服务器',
  disabled: false,
});

// 透传 style/class 等 attrs 到 el-select，避免 “Extraneous non-props attributes (style) ... at <Index>”
const attrs = useAttrs();

const value = defineModel<string[]>('objValue',{
  default: () => [],
});
const tags = ref<string[]>([]);
const hostList = ref<HostItem[]>([]);
const loading = ref(false);
const localSearchKeyword = ref('');
const hasMore = ref(true);
const total = ref(0);

const pagination = ref({
  page: 1,
  size: 20,
});
// 全选相关计算属性
const isAllSelected = computed({
  get: () => {
    if (hostList.value.length === 0) return false;
    return hostList.value.every(host => value.value.includes(host.id));
  },
  set: (val: boolean) => {
    if (val) {
      // 全选：选中所有当前页的服务器
      value.value = hostList.value.map(host => host.id);
    } else {
      // 取消全选：清空选中的服务器
      value.value = [];
    }
  },
});

// 半选状态
const isIndeterminate = computed(() => {
  if (!Array.isArray(value.value)) return false;
  const selectedCount = value.value.filter(id => hostList.value.some(host => host.id === id)).length;
  return selectedCount > 0 && selectedCount < hostList.value.length;
});

// 处理全选checkbox变化
const handleSelectAllChange = (val: boolean) => {
  isAllSelected.value = val;
};

// 获取服务器列表
const getHostList = async (reset = false) => {
  if (loading.value) return;

  try {
    loading.value = true;

    if (reset) {
      pagination.value.page = 1;
    }

    const params: Param.getServerListRequest = {
      page: pagination.value.page,
      size: pagination.value.size,
      all: false,
      tags: tags.value,
    };

    // 如果有搜索关键词，添加到请求参数中
    if (localSearchKeyword.value) {
      params.name = localSearchKeyword.value;
    }

    const res = await host.getList(params);

    if (reset) {
      hostList.value = res.list || [];
    } else {
      hostList.value.push(...(res.list || []));
    }

    total.value = res.total || 0;
    hasMore.value = hostList.value.length < total.value;
  } catch (error) {
    console.error('获取服务器列表失败:', error);
    ElMessage.error('获取服务器列表失败');
  } finally {
    loading.value = false;
  }
};

// 处理搜索输入
const handleSearchInput = debounce(() => {
  getHostList(true);
}, 300);

const handleSearchClick = () => {
  getHostList(true);
};

// 处理下拉框显示状态变化
const handleVisibleChange = async (visible: boolean) => {
  if (visible && hostList.value.length === 0) {
    await getHostList(true);
  }
};

// 处理滚动加载更多
const handleScroll = (e: Event) => {
  const target = e.target as HTMLElement;
  const { scrollTop, scrollHeight, clientHeight } = target;

  if (scrollTop + clientHeight >= scrollHeight - 10 && hasMore.value && !loading.value) {
    pagination.value.page++;
    getHostList(false);
  }
};

// 处理选择变化
const emit = defineEmits(['change']);
const handleChange = (val: string[]) => {
  const selectedHosts = hostList.value.filter(item => val.includes(item.id));
  emit('change', selectedHosts);
};

// 获取状态标签类型
const getStatusTagType = (status: string) => {
  const statusMap: Record<string, string> = {
    running: 'success',
    stopped: 'danger',
    pending: 'warning',
    stopping: 'warning',
    starting: 'warning',
    terminated: 'info',
  };
  return statusMap[status?.toLowerCase()] || 'info';
};

// 刷新数据
const handleRefresh = async () => {
  localSearchKeyword.value = '';
  await getHostList(true);
};

// 组件挂载时初始化数据
onMounted(async () => {
  await getHostList(true);
});

// 暴露方法
defineExpose({
  refresh: handleRefresh,
  getHostList,
});
const copyIp = (ip: string) => {
  if (!ip) return;
  void copyToClipboard(ip);
};
</script>

<style scoped lang="scss">
.host-select {
  width: 100%;
}

.search-header {
  background-color: #fafafa;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 500px;
}

.search-btn {
  padding: 4px 8px;
  font-size: 12px;
}

.host-option {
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
  // margin-bottom: 4px;

  .host-wrap {
    width: 100%;
    line-height: 14px;

    .host-name {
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

    .host-info {
      margin: 2px 0;
      display: flex;
      align-items: center;
      gap: 8px;

      .host-status {
        font-size: 11px;
        padding: 2px 6px;
      }

      .host-desc {
        font-size: 12px;
        color: #666;
      }
      .host-ip-tag {
        cursor: pointer;
        margin-top: 5px;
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
