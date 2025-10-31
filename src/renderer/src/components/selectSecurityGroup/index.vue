<template>
  <el-select
    v-model="value"
    placeholder="请选择安全组"
    :loading="loading"
    @visible-change="handleVisibleChange"
    @scroll="handleScroll"
    class="security-group-select"
    @change="handleChange"
    multiple
    collapse-tags
    collapse-tags-tooltip
    :max-collapse-tags="3"
    style="width: 200px"
    :disabled="disabled"
  >
    <!-- 搜索输入框 -->
    <template #header>
      <div class="search-header">
        <el-input
          v-model="localSearchKeyword"
          placeholder="搜索安全组名称或ID"
          clearable
          @input="handleSearchInput"
          @keyup.enter="handleSearchClick"
          style="width: 200px"
        />
        <el-button type="primary" @click="handleSearchClick" class="search-btn"> 搜索 </el-button>
      </div>
    </template>

    <!-- 安全组选项 -->
    <el-option
      v-for="item in securityGroupList"
      :key="item.id"
      :label="item.name || item.group_id"
      :value="item.id"
      class="security-group-option"
    >
      <div class="option-content">
        <div class="option-main">
          <div class="security-group-wrap">
            <div class="security-group-name">
              <span class="option-name"
                >{{ item.description || item.group_id
                }}<span v-if="item.group" class="group-region">
                  {{ getRegionDisplayName(item.group.Region) }}
                </span></span
              >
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
            <div class="security-group-info">
              <span v-if="item.group_id" class="security-group-desc">ID: {{ item.group_id }}</span>
              <span v-if="item.vpc_id" class="security-group-desc">VPC: {{ item.vpc_id }}</span>
              <span v-if="item.status" class="security-group-desc">{{ item.status }}</span>
            </div>
          </div>
        </div>
        <!-- <div v-if="item.description" class="option-description">
          {{ item.description }}
        </div> -->
      </div>
    </el-option>

    <!-- 空状态 -->
    <template #empty>
      <div v-if="!loading" class="empty-state">
        <el-empty :description="localSearchKeyword ? '未找到匹配的安全组' : '暂无安全组数据'" :image-size="80">
          <template v-if="!localSearchKeyword">
            <el-button type="primary" size="small" @click="handleRefresh"> 刷新数据 </el-button>
          </template>
        </el-empty>
      </div>
    </template>

    <!-- 加载更多提示 -->
    <template #footer v-if="loading && securityGroupList.length > 0 && pagination.page > 1">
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
import { onMounted, ref, watch } from 'vue';
import { Loading } from '@element-plus/icons-vue';
import { security } from '@/api';
import { ElMessage } from 'element-plus';
import { debounce } from 'lodash-es';
import { getRegionDisplayName } from '@/utils/aws-regions';
import type { Param } from '@/types/indexApi';

interface SecurityGroupItem {
  id: string;
  name?: string;
  group_id?: string;
  vpc_id?: string;
  status?: string;
  tags?: string[];
  description?: string;
  [key: string]: any;
}

interface Props {
  placeholder?: string;
  disabled?: boolean;
  accountId?: string;
  vpcId?: string;
  region?: string;
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择安全组',
  disabled: false,
  region: '',
});

const value = defineModel<string[]>({
  default: () => [],
});

const securityGroupList = ref<SecurityGroupItem[]>([]);
const loading = ref(false);
const localSearchKeyword = ref('');
const hasMore = ref(true);
const total = ref(0);

const pagination = ref({
  page: 1,
  size: 999,
});

// 监听accountId变化
watch(
  () => props.accountId,
  () => {
    if (props.accountId) {
      getSecurityGroupList(true);
    } else {
      securityGroupList.value = [];
    }
  }
);
watch(
  () => props.vpcId,
  () => {
    if (props.accountId) {
      getSecurityGroupList(true);
    } else {
      securityGroupList.value = [];
    }
  }
);

// 获取安全组列表
const getSecurityGroupList = async (reset = false) => {
  if (loading.value || !props.accountId) return;

  try {
    loading.value = true;

    if (reset) {
      pagination.value.page = 1;
    }

    const params: Param.securityGetListReq = {
      page: pagination.value.page,
      pageSize: pagination.value.size,
      aws_account_id: props.accountId,
      vpc_id: props.vpcId,
      active: true,
      region: props.region,
    };

    // 如果有搜索关键词，添加到请求参数中
    if (localSearchKeyword.value) {
      params.keyword = localSearchKeyword.value;
    }

    const res = await security.getList(params);

    if (reset) {
      securityGroupList.value = res.list || [];
    } else {
      securityGroupList.value.push(...(res.list || []));
    }

    total.value = res.total || 0;
    hasMore.value = securityGroupList.value.length < total.value;
  } catch (error) {
    console.error('获取安全组列表失败:', error);
    ElMessage.error('获取安全组列表失败');
  } finally {
    loading.value = false;
  }
};

// 处理搜索输入
const handleSearchInput = debounce(() => {
  getSecurityGroupList(true);
}, 300);

const handleSearchClick = () => {
  getSecurityGroupList(true);
};

// 处理下拉框显示状态变化
const handleVisibleChange = async (visible: boolean) => {
  if (visible && securityGroupList.value.length === 0 && props.accountId) {
    await getSecurityGroupList(true);
  }
};

// 处理滚动加载更多
const handleScroll = (e: Event) => {
  const target = e.target as HTMLElement;
  const { scrollTop, scrollHeight, clientHeight } = target;

  if (scrollTop + clientHeight >= scrollHeight - 10 && hasMore.value && !loading.value) {
    pagination.value.page++;
    getSecurityGroupList(false);
  }
};

// 处理选择变化
const emit = defineEmits(['change']);
const handleChange = (val: string[]) => {
  const selectedGroups = securityGroupList.value.filter(item => val.includes(item.id));
  emit('change', selectedGroups);
};

// 刷新数据
const handleRefresh = async () => {
  localSearchKeyword.value = '';
  await getSecurityGroupList(true);
};

// 组件挂载时初始化数据
onMounted(async () => {
  if (props.accountId) {
    await getSecurityGroupList(true);
  }
});

// 暴露方法
defineExpose({
  refresh: handleRefresh,
  getSecurityGroupList,
});
</script>

<style scoped lang="scss">
.security-group-select {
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

.security-group-option {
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

  .security-group-wrap {
    width: 100%;
    line-height: 14px;

    .security-group-name {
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
      .group-region {
        margin-left: 5px;
        font-size: 12px;
        color: #666;
      }
    }

    .security-group-info {
      margin: 2px 0;
      display: flex;
      align-items: center;
      gap: 8px;

      .security-group-desc {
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
