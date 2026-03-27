<template>
  <div class="subnet-selector">
    <el-select
      v-model="selectedValue"
      placeholder="请选择子网"
      :loading="loading"
      @visible-change="handleVisibleChange"
      @scroll="handleScroll"
      class="subnet-select"
      @change="handleChange"
      clearable
      placement="bottom"
    >
      <!-- 搜索输入框 -->
      <template #header>
        <div class="search-header">
          <el-input
            v-model="localSearchKeyword"
            placeholder="搜索子网名称或ID"
            clearable
            @input="handleSearchInput"
            @keyup.enter="handleSearchClick"
            style="width: 200px"
          />
          <el-button type="primary" @click="handleSearchClick" class="search-btn"> 搜索 </el-button>
        </div>
      </template>

      <!-- 子网选项 -->
      <el-option
        v-for="item in subnetsList"
        :key="item.id"
        :label="item.name || item.subnet_id || item.id"
        :value="item.id"
        class="subnet-option"
      >
        <div class="option-content">
          <div class="option-main">
            <div class="subnet-wrap">
              <div class="subnet-name">
                <span class="option-name">{{ item.name || item.subnet_id || item.id }}</span>
              </div>
              <div class="subnet-info">
                <span v-if="item.subnet_id" class="subnet-desc">ID: {{ item.subnet_id }}</span>
                <span v-if="item.vpc_id" class="subnet-desc">{{ item.vpc_id }}</span>
                <span v-if="item.availability_zone" class="subnet-desc">{{ item.availability_zone }}</span>
                <span v-if="item.state" class="subnet-desc">{{ item.state }}</span>
              </div>
              <div class="subnet-region">
                {{ getRegionDisplayName(item.region) || getRegionDisplayName(item.subnet.Region) }}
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
          <el-empty :description="localSearchKeyword ? '未找到匹配的子网' : '暂无子网数据'" :image-size="80">
            <template v-if="!localSearchKeyword">
              <el-button type="primary" size="small" @click="handleRefresh"> 刷新数据 </el-button>
            </template>
          </el-empty>
        </div>
      </template>
      <template #loading>
        <div style="height: 254px" v-loading="loading"></div>
      </template>

      <!-- 加载更多提示 -->
      <template #footer v-if="loading && subnetsList.length > 0 && pagination.page > 1">
        <div class="loading-more">
          <el-icon class="is-loading">
            <Loading />
          </el-icon>
          <span>加载中...</span>
        </div>
      </template>
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { Loading } from '@element-plus/icons-vue';
import { internalNetwork } from '@/api/internal';
import { ElMessage } from 'element-plus';
import { debounce } from 'lodash-es';
import { getRegionDisplayName } from '@/utils/aws-regions';
import type { SubnetQueryParams } from '@/types/typeTeam/internal-network';

interface SubnetItem {
  id: string;
  subnet_id?: string;
  name?: string;
  cidr_block?: string;
  availability_zone?: string;
  state?: string;
  description?: string;
  [key: string]: any;
}

// 定义props和emits
interface Props {
  modelValue?: any;
  aws_account_id?: string;
  placeholder?: string;
  disabled?: boolean;
  region?: string;
  vpc_id?: string;
}

interface Emits {
  (e: 'update:modelValue', value: any): void;
  (e: 'change', value: any): void;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: null,
  placeholder: '请选择子网',
  disabled: false,
  region: '',
  vpc_id: '',
});

const emit = defineEmits<Emits>();

// 响应式数据
const subnetsList = ref<SubnetItem[]>([]);
const loading = ref(false);
const localSearchKeyword = ref('');
const hasMore = ref(true);
const total = ref(0);

const pagination = ref({
  page: 1,
  size: 20,
});

// 计算属性实现v-model
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: any) => emit('update:modelValue', value),
});

// 监听aws_account_id变化
watch(
  () => props.aws_account_id,
  () => {
    if (props.aws_account_id) {
      getSubnetsList(true);
    } else {
      subnetsList.value = [];
    }
  }
);
// 监听region变化
watch(
  () => props.region,
  () => {
    if (props.aws_account_id) {
      getSubnetsList(true);
    } else {
      subnetsList.value = [];
    }
  }
);

watch(
  () => props.vpc_id,
  () => {
    if (props.aws_account_id) {
      getSubnetsList(true);
    }
  }
);

/**
 * 获取子网列表
 */
const getSubnetsList = async (reset = false) => {
  const nowDate = Date.now();
  if (loading.value || !props.aws_account_id) return;

  try {
    loading.value = true;

    if (reset) {
      pagination.value.page = 1;
    }

    const params: SubnetQueryParams = {
      aws_account_id: props.aws_account_id,
      page: pagination.value.page,
      page_size: pagination.value.size,
      active: true,
      region: props.region,
      ...(props.vpc_id ? { vpc_id: props.vpc_id } : {}),
    };

    // 如果有搜索关键词，添加到请求参数中
    if (localSearchKeyword.value) {
      params.keyword = localSearchKeyword.value;
    }

    const res = await internalNetwork.getSubnetList(params);

    if (reset) {
      subnetsList.value = res.list || [];
    } else {
      subnetsList.value.push(...(res.list || []));
    }

    total.value = res.total || 0;
    hasMore.value = subnetsList.value.length < total.value;
  } catch (error) {
    console.error('获取子网列表失败:', error);
    ElMessage.error('获取子网列表失败');
  } finally {
    // if(nowDate===Date.now()){
    if (Date.now() - nowDate <= 300) {
      setTimeout(() => {
        loading.value = false;
      }, 300);
    } else {
      loading.value = false;
    }
    // }
  }
};

// 处理搜索输入
const handleSearchInput = debounce(() => {
  getSubnetsList(true);
}, 300);

const handleSearchClick = () => {
  getSubnetsList(true);
};

// 处理下拉框显示状态变化
const handleVisibleChange = async (visible: boolean) => {
  if (visible && subnetsList.value.length === 0 && props.aws_account_id) {
    await getSubnetsList(true);
  }
};

// 处理滚动加载更多
const handleScroll = (e: Event) => {
  const target = e.target as HTMLElement;
  const { scrollTop, scrollHeight, clientHeight } = target;

  if (scrollTop + clientHeight >= scrollHeight - 10 && hasMore.value && !loading.value) {
    pagination.value.page++;
    getSubnetsList(false);
  }
};

// 处理选择变化
const handleChange = (val: string) => {
  const selectedSubnet = subnetsList.value.find(item => item.id === val);
  emit('change', selectedSubnet);
};

// 刷新数据
const handleRefresh = async () => {
  localSearchKeyword.value = '';
  await getSubnetsList(true);
};

// 组件挂载时获取数据
onMounted(() => {
  if (props.aws_account_id) {
    getSubnetsList(true);
  }
});

// 暴露方法
defineExpose({
  refresh: handleRefresh,
  getSubnetsList,
});
</script>

<style scoped lang="scss">
.subnet-selector {
  width: 100%;
}

.subnet-select {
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

.subnet-option {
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

  .subnet-wrap {
    width: 100%;
    line-height: 14px;

    .subnet-name {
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

    .subnet-info {
      margin: 2px 0;
      display: flex;
      align-items: center;
      gap: 8px;

      .subnet-desc {
        font-size: 12px;
        color: #666;
      }
    }
    // .subnet-region {
    //   color: #666;
    // }
  }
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
  height: 400px;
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
