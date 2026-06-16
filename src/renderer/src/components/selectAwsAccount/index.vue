<template>
  <el-select
    v-model="value"
    :placeholder="placeholder"
    :loading="loading"
    @visible-change="handleVisibleChange"
    @scroll="handleScroll"
    class="account-select"
    @change="handleChange"
    :style="{ width: width }"
    :disabled="disabled"
    clearable
  >
    <!-- 搜索输入框 -->
    <template #header>
      <div class="search-header">
        <el-input
          v-model="localSearchKeyword"
          placeholder="搜索账户名称"
          clearable
          @input="handleSearchInput"
          @keyup.enter="handleSearchClick"
          style="width: 250px"
        />
        <TagSelector v-model="tags" type="account" style="width: 250px" @click.stop />
        <el-button type="primary" @click="handleSearchClick" class="search-btn"> 搜索 </el-button>
      </div>
    </template>

    <!-- 账户选项 -->
    <el-option
      v-for="item in accountList"
      :key="item.id"
      :label="item.name"
      :value="String(item.id)"
      class="account-option"
    >
      <div class="option-content">
        <div class="option-main">
          <div class="account-wrap">
            <div class="account-name">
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
            <div class="account-info">
              <el-tag v-if="item.type" size="small" type="primary" class="account-type">
                {{ item.type }}
              </el-tag>
              <span v-if="item.email" class="account-desc">{{ item.email }}</span>
            </div>
          </div>
        </div>
        <div v-if="item.extra_info" class="option-description">
          <div class="extra-info">
            <div v-for="(infoValue, key) in parseExtraInfo(item.extra_info)" :key="key" class="info-item">
              <span class="info-key">{{ key }}:</span>
              <span class="info-value">{{ infoValue }}</span>
            </div>
          </div>
        </div>
      </div>
    </el-option>

    <!-- 空状态 -->
    <template #empty>
      <div v-if="!loading" class="empty-state">
        <el-empty :description="localSearchKeyword ? '未找到匹配的账户' : '暂无账户数据'" :image-size="80">
          <template v-if="!localSearchKeyword">
            <el-button type="primary" size="small" @click="handleRefresh"> 刷新数据 </el-button>
          </template>
        </el-empty>
      </div>
    </template>

    <!-- 加载更多提示 -->
    <template #footer v-if="loading && accountList.length > 0 && pagination.page > 1">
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
import { account } from '@/api';
import { ElMessage } from 'element-plus';
import { debounce } from 'lodash-es';
import TagSelector from '@/components/TagSelector/index.vue';
import type { Param } from '@/types/indexApi';

interface AccountItem {
  id: string | number;
  name: string;
  type?: string;
  email?: string;
  tags?: string[];
  extra_info?: unknown;
  [key: string]: unknown;
}

interface Props {
  placeholder?: string;
  disabled?: boolean;
  defaultFirst?: boolean;
  accountType?: string;
  width?: string;
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择AWS账户',
  disabled: false,
  accountType: 'aws',
  width: '100%',
});

const value = defineModel<string | number>('objValue', {
  default: '',
});
const tags = ref<string[]>([]);
const accountList = ref<AccountItem[]>([]);
const loading = ref(false);
const localSearchKeyword = ref('');
const hasMore = ref(true);
const total = ref(0);

const pagination = ref({
  page: 1,
  size: 20,
});

// 获取账户列表
const getAccountList = async (reset = false) => {
  if (loading.value) return;
  try {
    loading.value = true;

    if (reset) {
      pagination.value.page = 1;
    }

    const params: Param.accountGetListReq = {
      page: pagination.value.page,
      page_size: pagination.value.size,
      tags: tags.value,
      type: props.accountType,
    };

    // 如果有搜索关键词，添加到请求参数中
    if (localSearchKeyword.value) {
      params.name = localSearchKeyword.value;
    }

    const res = await account.getList(params);

    if (reset) {
      accountList.value = res.list || [];
    } else {
      accountList.value.push(...(res.list || []));
    }

    total.value = res.total || 0;
    hasMore.value = accountList.value.length < total.value;
  } catch {
    ElMessage.error('获取账户列表失败');
  } finally {
    loading.value = false;
  }
};

// 处理搜索输入
const handleSearchInput = debounce(() => {
  getAccountList(true);
}, 300);

const handleSearchClick = () => {
  getAccountList(true);
};

// 处理下拉框显示状态变化
const handleVisibleChange = async (visible: boolean) => {
  if (visible && accountList.value.length === 0) {
    await getAccountList(true);
  }
};

// 处理滚动加载更多
const handleScroll = (e: Event) => {
  const target = e.target as HTMLElement;
  const { scrollTop, scrollHeight, clientHeight } = target;

  if (scrollTop + clientHeight >= scrollHeight - 10 && hasMore.value && !loading.value) {
    pagination.value.page++;
    getAccountList(false);
  }
};

// 处理选择变化
const emit = defineEmits(['change']);
const handleChange = (val: string | number) => {
  const selectedAccount = accountList.value.find(item => String(item.id) === String(val));
  emit('change', selectedAccount || null);
};

// 解析附带信息JSON对象
const parseExtraInfo = (extraInfo: unknown): Record<string, unknown> => {
  if (!extraInfo) return {};

  try {
    // 如果是字符串，尝试解析为JSON
    if (typeof extraInfo === 'string') {
      return JSON.parse(extraInfo);
    }
    // 如果已经是对象，直接返回
    if (typeof extraInfo === 'object' && extraInfo !== null) {
      return extraInfo;
    }
    return {};
  } catch {
    // 如果解析失败，返回原始值作为单个键值对
    return { 原始数据: extraInfo };
  }
};

// 刷新数据
const handleRefresh = async () => {
  localSearchKeyword.value = '';
  tags.value = [];
  await getAccountList(true);
};

// 组件挂载时初始化数据
onMounted(async () => {
  await getAccountList(true);
  if (props.defaultFirst && accountList.value.length > 0) {
    value.value = accountList.value[0]?.id ? String(accountList.value[0].id) : '';
    emit('change', accountList.value[0] || null);
  }
});

// 暴露方法
defineExpose({
  refresh: handleRefresh,
  getAccountList,
});
</script>

<style scoped lang="scss">
.account-select {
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

.account-option {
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

  .account-wrap {
    width: 100%;
    line-height: 14px;

    .account-name {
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

    .account-info {
      margin: 2px 0;
      display: flex;
      align-items: center;
      gap: 8px;

      .account-type {
        font-size: 11px;
        padding: 2px 6px;
      }

      .account-desc {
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

  .extra-info {
    max-height: 60px;
    overflow: hidden;

    .info-item {
      display: flex;
      align-items: center;
      margin-bottom: 2px;
      font-size: 11px;

      &:last-child {
        margin-bottom: 0;
      }

      .info-key {
        font-weight: 500;
        color: #606266;
        margin-right: 4px;
        min-width: 0;
        flex-shrink: 0;
      }

      .info-value {
        color: #303133;
        word-break: break-all;
        flex: 1;
      }
    }
  }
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
