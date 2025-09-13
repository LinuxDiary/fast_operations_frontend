<template>
  <div class="object-properties-editor">
    <div class="properties-list">
      <div v-for="(prop, index) in properties" :key="index" class="property-item">
        <div class="property-fields">
          <el-input v-model="prop.key" placeholder="属性名" class="property-key" />
          <el-select v-model="prop.type" placeholder="类型" class="property-type" @change="onTypeChange(prop, $event)">
            <el-option label="字符串" value="string" />
            <el-option label="数字" value="number" />
            <el-option label="布尔值" value="boolean" />
            <el-option label="日期" value="date" />
            <el-option label="日期时间" value="datetime" />
            <el-option label="多行文本" value="textarea" />
            <el-option label="对象" value="object" />
            <el-option label="数组" value="array" />
          </el-select>
          <el-button type="danger" @click="removeProperty(index)" :icon="Delete" circle />
        </div>

        <!-- 嵌套对象配置 -->
        <div v-if="prop.type === 'object'" class="nested-config">
          <div class="nested-header">{{ prop.key }} 的属性配置</div>
          <ObjectPropertiesEditor v-model="prop.objectProps!" />
        </div>

        <!-- 数组类型配置 -->
        <div v-if="prop.type === 'array'" class="nested-config">
          <div class="nested-header">{{ prop.key }} 的数组元素类型</div>
          <el-select v-model="prop.arrayItemType" placeholder="选择数组元素类型" class="array-item-type">
            <el-option label="字符串" value="string" />
            <el-option label="数字" value="number" />
            <el-option label="布尔值" value="boolean" />
            <el-option label="日期" value="date" />
            <el-option label="对象" value="object" />
          </el-select>

          <!-- 数组元素为对象时的嵌套配置 -->
          <div v-if="prop.arrayItemType === 'object'" class="array-object-config">
            <div class="nested-header">数组对象的属性配置</div>
            <ObjectPropertiesEditor v-model="prop.objectProps!" />
          </div>
        </div>
      </div>
    </div>
    <div class="add-property">
      <el-button type="primary" @click="addProperty" :icon="Plus"> 添加属性 </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { Plus, Delete } from '@element-plus/icons-vue';
import type { FieldConfig } from '../../utils/types';

// Props
interface Props {
  modelValue: FieldConfig[];
}

// Emits
interface Emits {
  'update:modelValue': [value: FieldConfig[]];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 响应式数据
const properties = ref<FieldConfig[]>([...(props.modelValue || [])]);

// 监听器
watch(
  () => props.modelValue,
  newValue => {
    // 避免循环更新：只有当值真正不同时才更新
    const safeNewValue = newValue || [];
    if (JSON.stringify(safeNewValue) !== JSON.stringify(properties.value)) {
      properties.value = [...safeNewValue];
    }
  },
  { deep: true }
);

watch(
  properties,
  newValue => {
    // 避免循环更新：只有当值真正不同时才发射事件
    if (JSON.stringify(newValue) !== JSON.stringify(props.modelValue)) {
      emit('update:modelValue', [...newValue]);
    }
  },
  { deep: true }
);

// 方法
const addProperty = () => {
  properties.value.push({
    key: '',
    type: 'string',
    label: '',
    required: false,
  });
};

const removeProperty = (index: number) => {
  properties.value.splice(index, 1);
};

const onTypeChange = (prop: FieldConfig, newType: string) => {
  prop.type = newType;

  // 当类型改变时，初始化相关属性
  if (newType === 'object') {
    if (!prop.objectProps) {
      prop.objectProps = [];
    }
  } else if (newType === 'array') {
    if (!prop.arrayItemType) {
      prop.arrayItemType = 'string';
    }
    if (!prop.objectProps) {
      prop.objectProps = [];
    }
  } else {
    // 清理不需要的属性
    delete prop.objectProps;
    delete prop.arrayItemType;
  }
};
</script>

<style scoped>
.object-properties-editor {
  .properties-list {
    margin-bottom: 16px;
  }

  .property-item {
    margin-bottom: 16px;
    padding: 12px;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    background-color: #fafafa;
  }

  .property-fields {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-bottom: 8px;
  }

  .property-key {
    flex: 1;
  }

  .property-type {
    flex: 1;
  }

  .nested-config {
    margin-top: 12px;
    padding: 12px;
    background-color: #f5f7fa;
    border-radius: 4px;
    border-left: 3px solid #409eff;
  }

  .nested-header {
    font-size: 14px;
    font-weight: 500;
    color: #303133;
    margin-bottom: 8px;
  }

  .array-item-type {
    width: 100%;
    margin-bottom: 8px;
  }

  .array-object-config {
    margin-top: 8px;
    padding: 8px;
    background-color: #ffffff;
    border-radius: 4px;
  }

  .property-item:last-child {
    margin-bottom: 0;
  }
}
</style>
