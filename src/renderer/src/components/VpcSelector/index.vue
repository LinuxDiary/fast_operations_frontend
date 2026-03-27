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
        :label="item.vpc_name || item.id"
        :value="item.id"
        class="vpc-option"
      >
        <div class="option-content">
          <span class="option-name">{{ item.vpc_name || item.id }}</span>
          <span class="option-cidr">{{ item.cidr_block }}</span>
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
  padding: 6px 12px;
}

.option-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  gap: 8px;

  .option-name {
    font-weight: 500;
    font-size: 14px;
    color: #303133;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .option-cidr {
    font-size: 12px;
    color: #909399;
    flex-shrink: 0;
  }
}

.empty-state {
  padding: 16px;
  text-align: center;
}
</style>
