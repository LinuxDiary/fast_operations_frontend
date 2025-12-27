<template>
  <el-select
    v-model="value"
    placeholder="请选择云主机"
    :loading="loading"
    @visible-change="handleVisibleChange"
    @scroll="handleScroll"
    class="cloud-host-select"
    @change="handleChange"
    multiple
    collapse-tags
    collapse-tags-tooltip
    :max-collapse-tags="3"
    style="width: 200px"
    clearable
    :disabled="disabled"
    v-bind="attrs"
  >
    <!-- 搜索输入框 -->
    <template #header>
      <div class="search-header">
        <el-checkbox
          v-model="isAllSelected"
          :indeterminate="isIndeterminate"
          @change="handleSelectAllChange"
          :disabled="cloudHostList.length === 0"
          @click.stop
        >
          全选
        </el-checkbox>
        <el-input
          v-model="localSearchKeyword"
          placeholder="搜索云主机"
          clearable
          @input="handleSearchInput"
          @keyup.enter="handleSearchClick"
          style="width: 250px"
        />
        <TagSelector v-model="tags" type="cloudHost" style="width: 250px" @click.stop />
        <el-button type="primary" @click="handleSearchClick" class="search-btn"> 搜索 </el-button>
      </div>
    </template>

    <!-- 云主机选项 -->
    <el-option
      v-for="item in cloudHostList"
      :key="item.id"
      :label="item.name || item.instance_id"
      :value="item.id"
      class="cloud-host-option"
    >
      <div class="option-content">
        <div class="option-main">
          <div class="host-wrap">
            <div class="host-name">
              <span class="option-name">{{ item.name || item.instance_id }}</span>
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
                {{ getStatusText(item.status) }}
              </el-tag>
              <el-tag
                v-if="getHostIp(item)"
                size="small"
                type="primary"
                class="host-ip-tag"
                @click.stop="copyIp(getHostIp(item))"
                title="点击复制IP"
              >
                {{ getHostIp(item) }}
              </el-tag>
              <span v-else class="host-desc">-</span>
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
        <el-empty :description="localSearchKeyword ? '未找到匹配的云主机' : '暂无云主机数据'" :image-size="80">
          <template v-if="!localSearchKeyword">
            <el-button type="primary" size="small" @click="handleRefresh"> 刷新数据 </el-button>
          </template>
        </el-empty>
      </div>
    </template>

    <!-- 加载更多提示 -->
    <template #footer v-if="loading && cloudHostList.length > 0 && pagination.page > 1">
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
import { onMounted, ref, computed, useAttrs } from 'vue';
import { Loading } from '@element-plus/icons-vue';
import { ec2instance } from '@/api';
import { ElMessage } from 'element-plus';
import { debounce } from 'lodash-es';
import TagSelector from '@/components/TagSelector/index.vue';
import { copyToClipboard } from '@/utils';

interface CloudHostItem {
  instance_id: string;
  name?: string;
  status?: string;
  instance_type?: string;
  public_ip?: string;
  private_ip?: string;
  availability_zone?: string;
  tags?: string[];
  description?: string;
  account_id?: string;
  [key: string]: any;
}

interface Props {
  placeholder?: string;
  disabled?: boolean;
}

withDefaults(defineProps<Props>(), {
  placeholder: '请选择云主机',
  disabled: false,
});

// 透传 style/class 等 attrs 到 el-select，避免 “Extraneous non-props attributes (style) ... at <Index>”
const attrs = useAttrs();

const value = defineModel<string[]>('objValue',{
  default: () => [],
});

const tags = ref<string[]>([]);
const cloudHostList = ref<CloudHostItem[]>([]);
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
    if (cloudHostList.value.length === 0) return false;
    return cloudHostList.value.every(host => value.value.includes(host.id));
  },
  set: (val: boolean) => {
    if (val) {
      // 全选：选中所有当前页的云主机
      value.value = cloudHostList.value.map(host => host.id);
    } else {
      // 取消全选：清空选中的云主机
      value.value = [];
    }
  },
});

// 半选状态
const isIndeterminate = computed(() => {
  if (!Array.isArray(value.value)) {
    return false;
  }
  const selectedCount = value.value.filter(id => cloudHostList.value.some(host => host.id === id)).length;
  return selectedCount > 0 && selectedCount < cloudHostList.value.length;
});

// 处理全选checkbox变化
const handleSelectAllChange = (val: boolean) => {
  isAllSelected.value = val;
};

// 获取云主机列表
const getCloudHostList = async (reset = false) => {
  if (loading.value) return;

  try {
    loading.value = true;

    if (reset) {
      pagination.value.page = 1;
    }

    const params: any = {
      page: pagination.value.page,
      size: pagination.value.size,
      active: true,
      tags: tags.value?.length > 0 ? tags.value : undefined,
    };

    // 如果有搜索关键词，添加到请求参数中
    if (localSearchKeyword.value) {
      params.name = localSearchKeyword.value;
    }

    const res = await ec2instance.getList(params);

    if (reset) {
      cloudHostList.value = res.list || [];
    } else {
      cloudHostList.value.push(...(res.list || []));
    }

    total.value = res.total || 0;
    hasMore.value = cloudHostList.value.length < total.value;
  } catch (error) {
    console.error('获取云主机列表失败:', error);
    ElMessage.error('获取云主机列表失败');
  } finally {
    loading.value = false;
  }
};

// 处理搜索输入
const handleSearchInput = debounce(() => {
  getCloudHostList(true);
}, 300);

const handleSearchClick = () => {
  getCloudHostList(true);
};

// 处理下拉框显示状态变化
const handleVisibleChange = async (visible: boolean) => {
  if (visible && cloudHostList.value.length === 0) {
    await getCloudHostList(true);
  }
};

// 处理滚动加载更多
const handleScroll = (e: Event) => {
  const target = e.target as HTMLElement;
  const { scrollTop, scrollHeight, clientHeight } = target;

  if (scrollTop + clientHeight >= scrollHeight - 10 && hasMore.value && !loading.value) {
    pagination.value.page++;
    getCloudHostList(false);
  }
};

// 处理选择变化
const emit = defineEmits(['change']);
const handleChange = (val: string[]) => {
  const selectedHosts = cloudHostList.value.filter(item => val.includes(item.id));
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
    'shutting-down': 'warning',
  };
  return statusMap[status?.toLowerCase()] || 'info';
};

// 获取状态文本
const getStatusText = (status: string) => {
  const statusTextMap: Record<string, string> = {
    running: '运行中',
    stopped: '已停止',
    pending: '启动中',
    stopping: '停止中',
    starting: '启动中',
    terminated: '已终止',
    'shutting-down': '关闭中',
  };
  return statusTextMap[status?.toLowerCase()] || status;
};

// 刷新数据
const handleRefresh = async () => {
  localSearchKeyword.value = '';
  await getCloudHostList(true);
};

// 组件挂载时初始化数据
onMounted(async () => {
  await getCloudHostList(true);
});

// 暴露方法
defineExpose({
  refresh: handleRefresh,
  getCloudHostList,
});

const getHostIp = (item: CloudHostItem): string => {
  const inst = (item.instance as Record<string, unknown> | undefined) || undefined;
  const pub = (inst?.PublicIpAddress as string | undefined) ?? item.public_ip;
  const pri = (inst?.PrivateIpAddress as string | undefined) ?? item.private_ip;
  const ip = (item as Record<string, unknown>).ip as string | undefined;
  return pub || pri || ip || '';
};

const copyIp = (ip: string) => {
  if (!ip) return;
  void copyToClipboard(ip);
};
</script>

<style scoped lang="scss">
.cloud-host-select {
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

.cloud-host-option {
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
