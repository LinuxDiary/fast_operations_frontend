<template>
  <div class="custom-field-config">
    <!-- 基础配置 -->
    <div class="config-section">
      <h4 class="section-title">基础配置</h4>
      <div class="config-grid">
        <div class="config-item">
          <label>字段类型</label>
          <el-select v-model="params.type" placeholder="请选择字段类型" @change="onTypeChange">
            <el-option label="字符串" value="string" />
            <el-option label="数字" value="number" />
            <el-option label="密码" value="password" />
            <el-option label="多行文本" value="textarea" />
            <el-option label="开关" value="switch" />
            <el-option label="下拉选择" value="select" />
            <el-option label="多选下拉" value="multiSelect" />
            <el-option label="日期" value="date" />
            <el-option label="日期时间" value="datetime" />
            <el-option label="日期范围" value="daterange" />
            <el-option label="时间" value="time" />
            <el-option label="单选框" value="radio" />
            <el-option label="复选框" value="checkbox" />
            <el-option label="评分" value="rate" />
            <el-option label="滑块" value="slider" />
            <el-option label="颜色选择" value="color" />
            <el-option label="对象" value="object" />
            <el-option label="表单" value="form" />
            <el-option
              v-for="opt in customTypeOptions"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </div>
        <div class="config-item">
          <label>字段标签</label>
          <el-input v-model="params.label" placeholder="字段标签" />
        </div>
        <div class="config-item">
          <label>占位符</label>
          <el-input v-model="params.placeholder" placeholder="输入提示" />
        </div>
        <div class="config-item">
          <label>描述</label>
          <el-input v-model="params.description" placeholder="字段描述" />
        </div>
      </div>
    </div>
    <!-- 默认值配置 -->
    <div class="config-section">
      <h4 class="section-title">默认值</h4>
      <div class="config-item full-width">
        <template v-if="params.type === 'switch'">
          <el-switch v-model="params.default"  active-value="true" inactive-value="false" />
        </template>
        <template v-else-if="params.type === 'number'">
          <el-input-number v-model="params.default" style="width: 100%" />
        </template>
        <template v-else>
          <el-input v-model="params.default" placeholder="默认值" />
        </template>
      </div>
    </div>

    <!-- 表单字段配置 (表单类型) -->
    <div v-if="params.type === 'form'" class="config-section">
      <h4 class="section-title">表单字段配置</h4>
      <CustomObjectPropertiesEditor v-model="customObjectProps" />
    </div>

    <!-- 样式配置 -->
    <div class="config-section">
      <h4 class="section-title">样式配置</h4>
      <div class="config-grid">
        <div class="config-item">
          <label>CSS 类名</label>
          <el-input v-model="params.class" placeholder="自定义CSS类名" />
        </div>
        <div class="config-item">
          <label>内联样式</label>
          <el-input v-model="params.style" placeholder="如: color: red; font-size: 14px;" />
        </div>
      </div>
    </div>

    <!-- 验证配置 -->
    <div class="config-section">
      <h4 class="section-title">验证配置</h4>
      <div class="config-grid">
        <div class="config-item switch-item">
          <el-switch v-model="params.required" />
          <label>必填</label>
        </div>
        <div class="config-item switch-item">
          <el-switch v-model="params.disabled" />
          <label>禁用</label>
        </div>
        <div v-if="['select', 'checkbox'].includes(params.type)" class="config-item switch-item">
          <el-switch v-model="params.multiple" />
          <label>多选</label>
        </div>
      </div>
    </div>

    <!-- 数字类型配置 -->
    <div v-if="['number', 'slider'].includes(params.type)" class="config-section">
      <h4 class="section-title">数值配置</h4>
      <div class="config-grid">
        <div class="config-item">
          <label>最小值</label>
          <el-input-number v-model="params.min" :precision="0" />
        </div>
        <div class="config-item">
          <label>最大值</label>
          <el-input-number v-model="params.max" :precision="0" />
        </div>
        <div class="config-item">
          <label>步长</label>
          <el-input-number v-model="params.step" :precision="0" :min="1" />
        </div>
      </div>
    </div>

    <!-- 选项配置 -->
    <div v-if="['select', 'multiSelect', 'radio', 'checkbox'].includes(params.type)" class="config-section">
      <h4 class="section-title">选项配置</h4>
      <div class="options-list">
        <div v-for="(option, index) in params.options" :key="index" class="option-item">
          <el-input v-model="option.label" placeholder="选项标签" />
          <el-input v-model="option.value" placeholder="选项值" />
          <el-button type="danger" @click="removeOption(index)" :icon="Delete" circle />
        </div>
      </div>
      <div class="add-option">
        <el-button type="primary" @click="addOption" :icon="Plus"> 添加选项 </el-button>
      </div>
    </div>

    <!-- 多行文本配置 -->
    <div v-if="params.type === 'textarea'" class="config-section">
      <h4 class="section-title">文本配置</h4>
      <div class="config-grid">
        <div class="config-item">
          <label>行数</label>
          <el-input-number v-model="params.rows" :min="1" :max="10" />
        </div>
      </div>
    </div>

    <!-- 复选框配置 -->
    <div v-if="params.type === 'checkbox'" class="config-section">
      <h4 class="section-title">复选框配置</h4>
      <div class="config-grid">
        <div class="config-item">
          <label>复选框标签</label>
          <el-input v-model="params.checkboxLabel" placeholder="复选框显示文本" />
        </div>
      </div>
    </div>

    <!-- 评分配置 -->
    <div v-if="params.type === 'rate'" class="config-section">
      <h4 class="section-title">评分配置</h4>
      <div class="config-grid">
        <div class="config-item">
          <label>最大分值</label>
          <el-input-number v-model="params.max" :min="1" :max="10" />
        </div>
        <div class="config-item switch-item">
          <el-switch v-model="params.showText" />
          <label>显示文字</label>
        </div>
        <div class="config-item switch-item">
          <el-switch v-model="params.allowHalf" />
          <label>允许半星</label>
        </div>
      </div>
    </div>

    <!-- 滑块配置 -->
    <div v-if="params.type === 'slider'" class="config-section">
      <h4 class="section-title">滑块配置</h4>
      <div class="config-grid">
        <div class="config-item switch-item">
          <el-switch v-model="params.showInput" />
          <label>显示输入框</label>
        </div>
      </div>
    </div>

    <!-- 颜色选择器配置 -->
    <div v-if="params.type === 'color'" class="config-section">
      <h4 class="section-title">颜色选择器配置</h4>
      <div class="config-grid">
        <div class="config-item switch-item">
          <el-switch v-model="params.showAlpha" />
          <label>显示透明度</label>
        </div>
        <div class="config-item full-width">
          <label>预定义颜色</label>
          <el-input v-model="predefineColors" placeholder="用逗号分隔，如: #ff0000,#00ff00,#0000ff" />
        </div>
      </div>
    </div>

    <!-- 表单字段配置 (对象类型) -->
    <div v-if="params.type === 'object'" class="config-section">
      <h4 class="section-title">对象属性配置</h4>
      <CustomObjectPropertiesEditor v-model="customObjectProps" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed, inject } from 'vue';
import { Plus, Delete } from '@element-plus/icons-vue';
import type { CustomFieldParams } from '../../utils/types';
import { createDefaultCustomParams } from '../../utils';
import CustomObjectPropertiesEditor from './CustomObjectPropertiesEditor.vue';
import { FAST_FORM_REGISTRY_KEY } from '@/components/fast-form';
import type { FastFormRegistry, FastFormCustomType } from '@/types/fast-form';

interface Props {
  modelValue: CustomFieldParams;
}

interface Emits {
  'update:modelValue': [value: CustomFieldParams];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const params = ref<CustomFieldParams>({ ...props.modelValue });

const fastFormRegistry = inject<FastFormRegistry>(FAST_FORM_REGISTRY_KEY, {
  types: [] as ReadonlyArray<FastFormCustomType>,
});

const customTypeOptions = computed(() =>
  fastFormRegistry.types.map(t => ({ label: t.name, value: t.key }))
);

const predefineColors = computed({
  get: () => {
    return params.value.predefine ? params.value.predefine.join(',') : '';
  },
  set: (value: string) => {
    params.value.predefine = value
      ? value
          .split(',')
          .map(color => color.trim())
          .filter(color => color)
      : [];
  },
});

watch(
  () => props.modelValue,
  newValue => {
    if (JSON.stringify(newValue) !== JSON.stringify(params.value)) {
      params.value = { ...newValue };
    }
  },
  { deep: true }
);

watch(
  params,
  newValue => {
    if (JSON.stringify(newValue) !== JSON.stringify(props.modelValue)) {
      emit('update:modelValue', { ...newValue });
    }
  },
  { deep: true }
);
const addOption = () => {
  if (!params.value.options) {
    params.value.options = [];
  }
  params.value.options.push({ label: '', value: '' });
};

const removeOption = (index: number) => {
  if (params.value.options) {
    params.value.options.splice(index, 1);
  }
};

const addFormField = () => {
  if (!params.value.properties) {
    params.value.properties = [];
  }
  params.value.properties.push({
    key: '',
    type: 'string',
    title: '',
    description: '',
    placeholder: '',
    default: '',
    required: false,
  });
};

const removeFormField = (index: number) => {
  if (params.value.properties) {
    params.value.properties.splice(index, 1);
  }
};

const onTypeChange = (newType: string) => {
  // 当类型改变时，初始化相关属性
  if (newType === 'object' || newType === 'form') {
    if (!params.value.properties) {
      params.value.properties = [];
    }
  } else {
    // 清理不需要的属性
    delete params.value.properties;
  }
};

// 自定义对象属性的计算属性
const customObjectProps = computed({
  get() {
    if (!params.value.properties) {
      params.value.properties = [];
    }
    return params.value.properties.map(prop => ({
      key: prop.key || '',
      type: prop.type || 'string',
      properties: prop.properties || [],
      arrayItemType: prop.arrayItemType,
    }));
  },
  set(newValue) {
    params.value.properties = newValue.map(prop => {
      const result = {
        key: prop.key,
        type: prop.type,
      };

      // 只添加有值的字段
      if (prop.title && prop.title !== prop.key) {
        result.title = prop.title;
      }
      if (prop.description) {
        result.description = prop.description;
      }
      if (prop.placeholder) {
        result.placeholder = prop.placeholder;
      }
      if (prop.default) {
        result.default = prop.default;
      }
      if (prop.required) {
        result.required = prop.required;
      }

      // 只有对象和表单类型才添加 properties 字段
      if (prop.type === 'object' || prop.type === 'form') {
        result.properties = prop.properties || [];
      }

      // 只有数组类型才添加 arrayItemType 字段
      if (prop.type === 'array') {
        result.arrayItemType = prop.arrayItemType || 'string';
        if (prop.arrayItemType === 'object' || prop.arrayItemType === 'form') {
          result.properties = prop.properties || [];
        }
      }

      return result;
    });
  },
});
</script>

<style scoped>
.custom-field-config {
  .config-section {
    margin-bottom: 24px;
    padding: 16px;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.8);
  }

  .config-section:last-child {
    margin-bottom: 0;
  }

  .section-title {
    margin: 0 0 16px 0;
    font-size: 14px;
    font-weight: 600;
    color: #303133;
  }

  .config-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }

  .config-item {
    display: flex;
    flex-direction: column;
    gap: 8px;

    &.full-width {
      grid-column: 1 / -1;
    }

    &.switch-item {
      flex-direction: row;
      align-items: center;
      gap: 12px;
    }

    label {
      font-size: 13px;
      font-weight: 500;
      color: #606266;
    }
  }

  .options-list {
    margin-bottom: 16px;
  }

  .option-item {
    display: flex;
    gap: 12px;
    align-items: center;
    margin-bottom: 12px;
  }

  .option-item:last-child {
    margin-bottom: 0;
  }

  .add-option {
    text-align: center;
  }

  .form-fields-list {
    margin-bottom: 16px;
  }

  .form-field-item {
    margin-bottom: 16px;
    padding: 12px;
    border: 1px solid #e4e7ed;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.5);
  }

  .form-field-item:last-child {
    margin-bottom: 0;
  }

  .field-row {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-bottom: 8px;
  }

  .field-row:last-child {
    margin-bottom: 0;
  }

  .field-input {
    flex: 1;
  }

  .field-type {
    width: 120px;
  }

  .field-switches {
    display: flex;
    gap: 12px;
    align-items: center;
    white-space: nowrap;
  }

  .add-form-field {
    text-align: center;
  }
}
</style>
