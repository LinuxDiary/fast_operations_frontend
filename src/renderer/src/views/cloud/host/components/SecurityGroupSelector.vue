<template>
  <div class="security-group-selector">
    <el-select
      v-model="selectedValue"
      placeholder="请选择策略安全组"
      :loading="loading"
      @visible-change="handleVisibleChange"
      @scroll="handleScroll"
      class="security-group-select"
      @change="handleChange"
      multiple
      collapse-tags
      collapse-tags-tooltip
      :max-collapse-tags="3"
      clearable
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
        v-for="item in securityGroupsList"
        :key="item.id"
        :label="item.group_name || item.name || item.group_id"
        :value="item.id"
        class="security-group-option"
      >
        <div class="option-content">
          <div class="option-main">
            <div class="security-group-wrap">
              <div class="security-group-name">
                <span class="option-name"
                  >{{ item.description || item.group_id }}
                  <span v-if="item.region" class="group-region">
                    {{ getRegionDisplayName(item.region) ?? getRegionDisplayName(item.group.Region) }}
                  </span>
                </span>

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
          <div>
            <div v-if="item.description" class="option-description">
              {{ item.description }}
            </div>
          </div>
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
      <template #footer v-if="loading && securityGroupsList.length > 0 && pagination.page > 1">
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
import { security } from '@/api';
import { ElMessage } from 'element-plus';
import { debounce } from 'lodash-es';
import { getRegionDisplayName } from '@/utils/aws-regions';
import type { Param } from '@/types/indexApi';

// {
//     "PlatformDetails": "Ubuntu Pro Linux",
//     "UsageOperation": "RunInstances:0g00",
//     "BlockDeviceMappings": [
//         {
//             "Ebs": {
//                 "DeleteOnTermination": true,
//                 "SnapshotId": "snap-0da2723cbe149f7b7",
//                 "VolumeSize": 8,
//                 "VolumeType": "gp2",
//                 "Encrypted": false
//             },
//             "DeviceName": "/dev/sda1"
//         },
//         {
//             "DeviceName": "/dev/sdb",
//             "VirtualName": "ephemeral0"
//         },
//         {
//             "DeviceName": "/dev/sdc",
//             "VirtualName": "ephemeral1"
//         }
//     ],
//     "Description": "Canonical, Ubuntu Minimal Pro, 22.04 LTS, amd64 jammy image",
//     "EnaSupport": true,
//     "Hypervisor": "xen",
//     "ImageOwnerAlias": "amazon",
//     "Name": "ubuntu-pro-minimal/images/hvm-ssd/ubuntu-jammy-22.04-amd64-pro-minimal-20250914",
//     "RootDeviceName": "/dev/sda1",
//     "RootDeviceType": "ebs",
//     "SriovNetSupport": "simple",
//     "VirtualizationType": "hvm",
//     "BootMode": "uefi-preferred",
//     "DeprecationTime": "2027-09-14T19:01:43.000Z",
//     "FreeTierEligible": true,
//     "ImageId": "ami-03a75a1a3fa5887d4",
//     "ImageLocation": "amazon/ubuntu-pro-minimal/images/hvm-ssd/ubuntu-jammy-22.04-amd64-pro-minimal-20250914",
//     "State": "available",
//     "OwnerId": "099720109477",
//     "CreationDate": "2025-09-14T19:01:43.000Z",
//     "Public": true,
//     "Architecture": "x86_64",
//     "ImageType": "machine"
// }

interface SecurityGroupItem {
  id: string;
  group_id?: string;
  group_name?: string;
  name?: string;
  vpc_id?: string;
  status?: string;
  tags?: string[];
  description?: string;
  [key: string]: any;
}

// 定义props和emits
interface Props {
  modelValue?: any[];
  aws_account_id?: string;
  placeholder?: string;
  disabled?: boolean;
  region?: string;
  vpc_id?: string;
}

interface Emits {
  (e: 'update:modelValue', value: any[]): void;
  (e: 'change', value: any[]): void;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: () => [],
  placeholder: '请选择策略安全组',
  disabled: false,
  region: '',
  vpc_id: '',
});

const emit = defineEmits<Emits>();

// 响应式数据
const securityGroupsList = ref<SecurityGroupItem[]>([]);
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
  set: (value: any[]) => emit('update:modelValue', value),
});

// 监听aws_account_id变化
watch(
  () => props.aws_account_id,
  () => {
    if (props.aws_account_id) {
      getSecurityGroupsList(true);
    } else {
      securityGroupsList.value = [];
    }
  }
);

/**
 * 获取安全组列表
 */
const getSecurityGroupsList = async (reset = false) => {
  if (loading.value || !props.aws_account_id) return;

  try {
    loading.value = true;

    if (reset) {
      pagination.value.page = 1;
    }

    const params: Param.securityGetListReq = {
      aws_account_id: props.aws_account_id,
      region: props.region,
      page: pagination.value.page,
      pageSize: pagination.value.size,
      active: true,
      ...(props.vpc_id ? { vpc_id: props.vpc_id } : {}),
    };

    // 如果有搜索关键词，添加到请求参数中
    if (localSearchKeyword.value) {
      params.keyword = localSearchKeyword.value;
    }

    const res = await security.getList(params);

    if (reset) {
      securityGroupsList.value = res.list || [];
    } else {
      securityGroupsList.value.push(...(res.list || []));
    }

    total.value = res.total || 0;
    hasMore.value = securityGroupsList.value.length < total.value;
  } catch (error) {
    console.error('获取安全组列表失败:', error);
    ElMessage.error('获取安全组列表失败');
  } finally {
    loading.value = false;
  }
};

// 处理搜索输入
const handleSearchInput = debounce(() => {
  getSecurityGroupsList(true);
}, 300);

const handleSearchClick = () => {
  getSecurityGroupsList(true);
};

// 处理下拉框显示状态变化
const handleVisibleChange = async (visible: boolean) => {
  if (visible && securityGroupsList.value.length === 0 && props.aws_account_id) {
    await getSecurityGroupsList(true);
  }
};

// 处理滚动加载更多
const handleScroll = (e: Event) => {
  const target = e.target as HTMLElement;
  const { scrollTop, scrollHeight, clientHeight } = target;

  if (scrollTop + clientHeight >= scrollHeight - 10 && hasMore.value && !loading.value) {
    pagination.value.page++;
    getSecurityGroupsList(false);
  }
};

// 处理选择变化
const handleChange = (val: string[]) => {
  const selectedGroups = securityGroupsList.value.filter(item => val.includes(item.id));
  emit('change', selectedGroups);
};

// 刷新数据
const handleRefresh = async () => {
  localSearchKeyword.value = '';
  await getSecurityGroupsList(true);
};
watch(
  () => props.region,
  () => {
    if (props.region) {
      getSecurityGroupsList(true);
    }
  }
);

watch(
  () => props.vpc_id,
  () => {
    getSecurityGroupsList(true);
  }
);
// 组件挂载时获取数据
onMounted(() => {
  if (props.aws_account_id) {
    getSecurityGroupsList(true);
  }
});

// 暴露方法
defineExpose({
  refresh: handleRefresh,
  getSecurityGroupsList,
});
</script>

<style scoped lang="scss">
.security-group-selector {
  width: 100%;
}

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
  // margin-bottom: 4px;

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
  // margin-top: 4px;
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
