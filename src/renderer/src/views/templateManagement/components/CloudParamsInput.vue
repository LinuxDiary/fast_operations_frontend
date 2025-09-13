<template>
  <div class="cloud-params-container">
    <div class="cloud-params-list">
      <div v-for="(param, index) in cloudParams" :key="index" class="param-item">
        <el-tooltip :content="param.key" placement="top">
          <el-input :value="param.key" placeholder="参数名" class="key-input" readonly disabled style="width: 81px" />
        </el-tooltip>
        <el-input
          v-if="param.type === 'textarea'"
          v-model="param.default"
          type="textarea"
          :rows="3"
          :placeholder="param.desc || '请输入参数值'"
          class="value-input"
          @input="updateValue"
        />
        <el-select
          v-model="param.default"
          v-else-if="param.type === 'cloud_build_machine'"
          class="value-input"
          @change="updateValue"
        >
          <el-option
            v-for="item in cloudBuildMachine"
            :key="item.clientId"
            :label="item.hostname"
            :value="item.clientId"
          />
        </el-select>
        <el-input
          v-else
          v-model="param.default"
          :placeholder="param.desc || '请输入参数值'"
          class="value-input"
          @input="updateValue"
        />
      </div>
    </div>
    <div v-if="cloudParams.length === 0" class="empty-state">
      <span>暂无云函数参数</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { getTaskList } from '@/api';
import { ref, watch, nextTick } from 'vue';

const cloudBuildMachine = ref<TaskInfo[]>([]);
const getCloudBuildMachine = async (): Promise<void> => {
  try {
    const res = await getTaskList();
    cloudBuildMachine.value = res;
  } catch (error) {
    console.error('Failed to fetch cloud build machine list:', error);
  }
};
getCloudBuildMachine();
const props = defineProps<CloudParamsInputProps>();
const emit = defineEmits<CloudParamsInputEmits>();
const cloudParams = ref<CloudParam[]>([]);
let isInternalUpdate = false;
const initializeParams = (): void => {
  if (isInternalUpdate) {
    return;
  }

  try {
    if (props.modelValue && Array.isArray(props.modelValue)) {
      cloudParams.value = props.modelValue.map(param => ({
        key: param.key || '',
        desc: param.desc || '',
        type: param.type || 'input',
        default: param.default || '',
        required: param.required || false,
      }));
    } else {
      cloudParams.value = [];
    }
  } catch (error) {
    console.error('Failed to initialize cloud params:', error);
    cloudParams.value = [];
  }
};

const updateValue = (): void => {
  const currentModelValue = props.modelValue || [];

  let isChanged = false;
  if (currentModelValue.length !== cloudParams.value.length) {
    isChanged = true;
  } else {
    for (let i = 0; i < cloudParams.value.length; i++) {
      const current = currentModelValue[i];
      const updated = cloudParams.value[i];
      if (!current || current.default !== updated.default) {
        isChanged = true;
        break;
      }
    }
  }

  if (isChanged) {
    isInternalUpdate = true;
    emit('update:modelValue', [...cloudParams.value]);
    nextTick(() => {
      isInternalUpdate = false;
    });
  }
};
watch(
  () => props.modelValue,
  () => {
    initializeParams();
  },
  {
    immediate: true,
    deep: true,
  }
);

initializeParams();
</script>

<style scoped>
.cloud-params-container {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 12px;
  background-color: #fafafa;
}

.cloud-params-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.param-item {
  display: flex;
  gap: 8px;
  align-items: center;
}

.key-input {
  flex: 1;
}

.value-input {
  flex: 2;
}

.param-info {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 80px;
  padding-left: 8px;
}

.required-mark {
  color: #f56c6c;
  font-weight: bold;
  font-size: 12px;
}

.param-desc {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
  word-break: break-word;
}

.empty-state {
  text-align: center;
  padding: 20px;
  color: #909399;
  font-size: 14px;
}

/* 禁用状态的输入框样式 */
.key-input :deep(.el-input__wrapper) {
  background-color: #f5f7fa;
  cursor: not-allowed;
}

.key-input :deep(.el-input__inner) {
  cursor: not-allowed;
  color: #909399;
}
</style>
