<template>
  <div class="recursive-field-config">
    <div class="field-basic-config">
      <!-- 基础字段配置 -->
      <div class="config-row">
        <div class="config-item">
          <label>字段标识</label>
          <el-input v-model="fieldConfig.key" placeholder="字段标识" />
        </div>
        <div class="config-item">
          <label>字段标题</label>
          <el-input v-model="fieldConfig.label" placeholder="字段标题" />
        </div>
      </div>

      <div class="config-row">
        <div class="config-item">
          <label>字段类型</label>
          <el-select v-model="fieldConfig.type" placeholder="选择类型" @change="onTypeChange">
            <el-option label="字符串" value="string" />
            <el-option label="密码" value="password" />
            <el-option label="多行文本" value="textarea" />
            <el-option label="数字" value="number" />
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
            <el-option label="数组" value="array" />
            <el-option label="自定义" value="custom" />
          </el-select>
        </div>
        <div class="config-item">
          <label>是否必填</label>
          <el-switch v-model="fieldConfig.required" />
        </div>
      </div>

      <div class="config-row">
        <div class="config-item">
          <label>字段描述</label>
          <el-input v-model="fieldConfig.description" placeholder="字段描述" />
        </div>
        <div class="config-item">
          <label>占位符</label>
          <el-input v-model="fieldConfig.placeholder" placeholder="占位符" />
        </div>
      </div>

      <div class="config-row">
        <div class="config-item">
          <label>默认值</label>
          <el-input v-model="fieldConfig.default" placeholder="默认值" />
        </div>
        <div class="config-item">
          <label>是否禁用</label>
          <el-switch v-model="fieldConfig.disabled" />
        </div>
      </div>
    </div>

    <!-- 数字类型配置 -->
    <div v-if="fieldConfig.type === 'number'" class="type-specific-config">
      <h4 class="section-title">数字配置</h4>
      <div class="config-row">
        <div class="config-item">
          <label>最小值</label>
          <el-input-number v-model="fieldConfig.min" placeholder="最小值" />
        </div>
        <div class="config-item">
          <label>最大值</label>
          <el-input-number v-model="fieldConfig.max" placeholder="最大值" />
        </div>
        <div class="config-item">
          <label>步长</label>
          <el-input-number v-model="fieldConfig.step" placeholder="步长" :min="0.01" :step="0.01" />
        </div>
      </div>
    </div>

    <!-- 多行文本配置 -->
    <div v-if="fieldConfig.type === 'textarea'" class="type-specific-config">
      <h4 class="section-title">多行文本配置</h4>
      <div class="config-row">
        <div class="config-item">
          <label>行数</label>
          <el-input-number v-model="fieldConfig.rows" :min="1" :max="20" />
        </div>
      </div>
    </div>

    <!-- 选择类型配置 -->
    <div v-if="['select', 'multiSelect', 'radio', 'checkbox'].includes(fieldConfig.type)" class="type-specific-config">
      <h4 class="section-title">选项配置</h4>
      <div class="options-list">
        <div v-for="(option, index) in fieldConfig.options" :key="index" class="option-item">
          <el-input v-model="option.label" placeholder="选项标签" class="option-label" />
          <el-input v-model="option.value" placeholder="选项值" class="option-value" />
          <el-button type="danger" @click="removeOption(index)" :icon="Delete" circle />
        </div>
      </div>
      <el-button type="primary" @click="addOption" :icon="Plus">添加选项</el-button>
    </div>

    <!-- 复选框特殊配置 -->
    <div v-if="fieldConfig.type === 'checkbox'" class="type-specific-config">
      <h4 class="section-title">复选框配置</h4>
      <div class="config-row">
        <div class="config-item">
          <label>复选框标签</label>
          <el-input v-model="fieldConfig.checkboxLabel" placeholder="复选框标签" />
        </div>
        <div class="config-item">
          <label>多选模式</label>
          <el-switch v-model="fieldConfig.multiple" />
        </div>
      </div>
    </div>

    <!-- 评分配置 -->
    <div v-if="fieldConfig.type === 'rate'" class="type-specific-config">
      <h4 class="section-title">评分配置</h4>
      <div class="config-row">
        <div class="config-item">
          <label>最大分值</label>
          <el-input-number v-model="fieldConfig.max" :min="1" :max="10" />
        </div>
        <div class="config-item">
          <label>显示文字</label>
          <el-switch v-model="fieldConfig.showText" />
        </div>
        <div class="config-item">
          <label>允许半星</label>
          <el-switch v-model="fieldConfig.allowHalf" />
        </div>
      </div>
    </div>

    <!-- 滑块配置 -->
    <div v-if="fieldConfig.type === 'slider'" class="type-specific-config">
      <h4 class="section-title">滑块配置</h4>
      <div class="config-row">
        <div class="config-item">
          <label>最小值</label>
          <el-input-number v-model="fieldConfig.min" />
        </div>
        <div class="config-item">
          <label>最大值</label>
          <el-input-number v-model="fieldConfig.max" />
        </div>
        <div class="config-item">
          <label>步长</label>
          <el-input-number v-model="fieldConfig.step" :min="1" />
        </div>
        <div class="config-item">
          <label>显示输入框</label>
          <el-switch v-model="fieldConfig.showInput" />
        </div>
      </div>
    </div>

    <!-- 颜色选择器配置 -->
    <div v-if="fieldConfig.type === 'color'" class="type-specific-config">
      <h4 class="section-title">颜色选择器配置</h4>
      <div class="config-row">
        <div class="config-item">
          <label>显示透明度</label>
          <el-switch v-model="fieldConfig.showAlpha" />
        </div>
      </div>
    </div>

    <!-- 对象类型配置 -->
    <div v-if="fieldConfig.type === 'object'" class="type-specific-config">
      <h4 class="section-title">对象属性配置</h4>
      <div class="nested-fields">
        <div v-for="(prop, index) in fieldConfig.objectProps" :key="index" class="nested-field">
          <div class="nested-field-header">
            <span class="nested-field-title">属性 {{ index + 1 }}</span>
            <el-button type="danger" @click="removeObjectProperty(index)" :icon="Delete" size="small" circle />
          </div>
          <RecursiveFieldConfig v-model="fieldConfig.objectProps[index]" />
        </div>
      </div>
      <el-button type="primary" @click="addObjectProperty" :icon="Plus">添加属性</el-button>
    </div>

    <!-- 数组类型配置 -->
    <div v-if="fieldConfig.type === 'array'" class="type-specific-config">
      <h4 class="section-title">数组配置</h4>
      <div class="config-row">
        <div class="config-item">
          <label>数组元素类型</label>
          <el-select v-model="fieldConfig.arrayItemType" placeholder="选择数组元素类型">
            <el-option label="字符串" value="string" />
            <el-option label="数字" value="number" />
            <el-option label="布尔值" value="boolean" />
            <el-option label="日期" value="date" />
            <el-option label="对象" value="object" />
            <el-option label="自定义" value="custom" />
          </el-select>
        </div>
      </div>

      <!-- 数组元素为对象时的配置 -->
      <div v-if="fieldConfig.arrayItemType === 'object'" class="nested-config">
        <h5 class="subsection-title">数组对象属性配置</h5>
        <div class="nested-fields">
          <div v-for="(prop, index) in fieldConfig.objectProps" :key="index" class="nested-field">
            <div class="nested-field-header">
              <span class="nested-field-title">属性 {{ index + 1 }}</span>
              <el-button type="danger" @click="removeObjectProperty(index)" :icon="Delete" size="small" circle />
            </div>
            <RecursiveFieldConfig v-model="fieldConfig.objectProps[index]" />
          </div>
        </div>
        <el-button type="primary" @click="addObjectProperty" :icon="Plus">添加属性</el-button>
      </div>
    </div>

    <!-- 自定义类型配置 -->
    <div v-if="fieldConfig.type === 'custom'" class="type-specific-config">
      <h4 class="section-title">自定义字段配置</h4>
      <div class="config-row">
        <div class="config-item">
          <label>自定义类型</label>
          <el-input v-model="fieldConfig.customType" placeholder="自定义类型名称" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { Plus, Delete } from '@element-plus/icons-vue';
import type { FieldConfig } from '../../utils/types';

// Props
interface Props {
  modelValue: FieldConfig;
}

// Emits
interface Emits {
  'update:modelValue': [value: FieldConfig];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 响应式数据
const fieldConfig = ref<FieldConfig>({ ...props.modelValue });

// 监听器
watch(
  () => props.modelValue,
  newValue => {
    if (JSON.stringify(newValue) !== JSON.stringify(fieldConfig.value)) {
      fieldConfig.value = { ...newValue };
    }
  },
  { deep: true }
);

watch(
  fieldConfig,
  newValue => {
    if (JSON.stringify(newValue) !== JSON.stringify(props.modelValue)) {
      emit('update:modelValue', { ...newValue });
    }
  },
  { deep: true }
);

// 方法
const onTypeChange = () => {
  // 当类型改变时，初始化相关属性
  if (fieldConfig.value.type === 'object') {
    if (!fieldConfig.value.objectProps) {
      fieldConfig.value.objectProps = [];
    }
  } else if (fieldConfig.value.type === 'array') {
    if (!fieldConfig.value.arrayItemType) {
      fieldConfig.value.arrayItemType = 'string';
    }
    if (!fieldConfig.value.objectProps) {
      fieldConfig.value.objectProps = [];
    }
  } else if (['select', 'multiSelect', 'radio', 'checkbox'].includes(fieldConfig.value.type)) {
    if (!fieldConfig.value.options) {
      fieldConfig.value.options = [];
    }
  }
};

const addOption = () => {
  if (!fieldConfig.value.options) {
    fieldConfig.value.options = [];
  }
  fieldConfig.value.options.push({ label: '', value: '' });
};

const removeOption = (index: number) => {
  if (fieldConfig.value.options) {
    fieldConfig.value.options.splice(index, 1);
  }
};

const addObjectProperty = () => {
  if (!fieldConfig.value.objectProps) {
    fieldConfig.value.objectProps = [];
  }
  fieldConfig.value.objectProps.push({
    key: '',
    type: 'string',
    label: '',
    required: false,
  });
};

const removeObjectProperty = (index: number) => {
  if (fieldConfig.value.objectProps) {
    fieldConfig.value.objectProps.splice(index, 1);
  }
};
</script>

<style scoped>
.recursive-field-config {
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 16px;
  background-color: #fafafa;
}

.field-basic-config {
  margin-bottom: 16px;
}

.config-row {
  display: flex;
  gap: 16px;
  margin-bottom: 12px;
  align-items: end;
}

.config-item {
  flex: 1;
}

.config-item label {
  display: block;
  margin-bottom: 4px;
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.section-title {
  margin: 16px 0 12px 0;
  font-size: 16px;
  color: #303133;
  border-bottom: 1px solid #e4e7ed;
  padding-bottom: 8px;
}

.subsection-title {
  margin: 12px 0 8px 0;
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.type-specific-config {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #e4e7ed;
}

.options-list {
  margin-bottom: 12px;
}

.option-item {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
  align-items: center;
}

.option-label,
.option-value {
  flex: 1;
}

.nested-fields {
  margin-bottom: 12px;
}

.nested-field {
  margin-bottom: 16px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  background-color: #ffffff;
}

.nested-field-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background-color: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
  border-radius: 4px 4px 0 0;
}

.nested-field-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.nested-config {
  margin-top: 12px;
  padding: 12px;
  background-color: #f9f9f9;
  border-radius: 4px;
  border-left: 3px solid #409eff;
}
</style>
