<template>
  <div class="vpc-selector">
    <el-select
      v-model="selectedValue"
      :placeholder="placeholder"
      :loading="loading"
      :disabled="disabled || !aws_account_id || !region"
      @visible-change="handleVisibleChange"
      @change="handleChange"
      class="vpc-select"
      clearable
      filterable
    >
      <el-option
        v-for="item in vpcList"
        :key="item.id"
        :label="vpcLabel(item)"
        :value="item.id"
        class="vpc-option"
      >
        <div class="option-content">
          <div class="option-main">
            <div class="vpc-wrap">
              <div class="vpc-name">
                <span class="option-name">{{ vpcLabel(item) }}</span>
                <el-tag v-if="item.IsDefault" size="small" type="warning" class="option-tag">默认</el-tag>
              </div>
              <div class="vpc-info">
                <el-tag
                  size="small"
                  :type="item.State === 'available' ? 'success' : 'info'"
                  class="vpc-status"
                >{{ item.State ?? '-' }}</el-tag>
                <span class="vpc-cidr">{{ item.cidr_block }}</span>
                <span class="vpc-id">{{ item.id }}</span>
              </div>
            </div>
          </div>
        </div>
      </el-option>

      <template #empty>
        <div v-if="!loading" class="empty-state">
          <el-empty
            :description="!aws_account_id || !region ? '请先选择账户和地区' : '暂无 VPC 数据'"
            :image-size="60"
          >
            <el-button v-if="aws_account_id && region" type="primary" size="small" @click="fetchList">
              刷新数据
            </el-button>
          </el-empty>
        </div>
      </template>

      <template #loading>
        <div style="height: 120px" v-loading="loading"></div>
      </template>
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { internalNetwork } from '@/api/internal';
import type { Response } from '@/types/internal';

interface Props {
  modelValue?: string;
  aws_account_id?: string;
  region?: string;
  placeholder?: string;
  disabled?: boolean;
}

interface Emits {
  (e: 'update:modelValue', value: string): void;
  (e: 'change', value: Response.vpsRes | null): void;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  aws_account_id: '',
  region: '',
  placeholder: '请选择 VPC',
  disabled: false,
});

const emit = defineEmits<Emits>();

const vpcList = ref<Response.vpsRes[]>([]);
const loading = ref(false);

const selectedValue = computed({
  get: () => props.modelValue,
  set: (val: string) => emit('update:modelValue', val),
});

// 优先取 name，回退 vpc_name，再回退 id
const vpcLabel = (item: Response.vpsRes) => item.name || item.vpc_name || item.id;

const fetchList = async () => {
  if (!props.aws_account_id || !props.region) return;
  try {
    loading.value = true;
    const res = await internalNetwork.getVpcList(props.aws_account_id, props.region);
    vpcList.value = Array.isArray(res) ? res : [];
  } catch (error) {
    console.error('获取 VPC 列表失败:', error);
    ElMessage.error('获取 VPC 列表失败');
  } finally {
    loading.value = false;
  }
};

const handleVisibleChange = (visible: boolean) => {
  if (visible && vpcList.value.length === 0 && props.aws_account_id && props.region) {
    fetchList();
  }
};

const handleChange = (val: string) => {
  const item = vpcList.value.find(v => v.id === val) ?? null;
  emit('change', item);
};

watch(
  () => [props.aws_account_id, props.region],
  ([newAccountId, newRegion]) => {
    vpcList.value = [];
    if (newAccountId && newRegion) {
      fetchList();
    }
  }
);

defineExpose({ refresh: fetchList });
</script>

<style scoped lang="scss">
.vpc-selector {
  width: 100%;
}

.vpc-select {
  width: 100%;
}

.vpc-option {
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

  .vpc-wrap {
    width: 100%;
    line-height: 14px;

    .vpc-name {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;

      .option-name {
        font-weight: 500;
        font-size: 16px;
        color: #303133;
      }
    }

    .vpc-info {
      margin: 4px 0 0;
      display: flex;
      align-items: center;
      gap: 8px;

      .vpc-status {
        font-size: 11px;
        padding: 2px 6px;
        flex-shrink: 0;
      }

      .vpc-cidr {
        font-size: 12px;
        color: #606266;
        font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
      }

      .vpc-id {
        font-size: 11px;
        color: #b0b3bb;
        font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
  }
}

.option-tag {
  font-size: 11px;
  padding: 2px 6px;
}

.empty-state {
  padding: 16px;
  text-align: center;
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
</style>
