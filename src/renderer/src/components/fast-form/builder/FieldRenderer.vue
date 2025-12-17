<template>
  <div class="field-renderer">
    <div v-for="(field, index) in fields" :key="field.key || index" class="field-wrapper">
      <div class="field-container" :class="field.class" :style="getFieldStyle(field)">
        <!-- 字段标签 -->
        <label v-if="getFieldLabel(field)" class="field-label">
          {{ getFieldLabel(field) }}
          <span v-if="getFieldRequired(field)" class="required-mark">*</span>
        </label>

        <!-- 字段内容和操作按钮的容器 -->
        <div class="field-content-wrapper">
          <!-- 使用统一的 AnalysisComponent 渲染所有字段 -->
          <AnalysisComponent
            :model-value="getFieldValue(field)"
            @update:model-value="setFieldValue(field, $event)"
            :typeObj="getFieldTypeObj(field)"
            :disabled="disabled || field.disabled"
            :builderMode="true"
            :params="params"
          />
          <!-- 字段操作按钮 -->
          <div v-if="props.showActions !== false" class="field-actions">
            <el-button size="small" @click="$emit('edit', index)" :icon="Edit" circle :disabled="disabled" />
            <el-button size="small" @click="$emit('delete', index)" :icon="Delete" circle :disabled="disabled" />
          </div>
        </div>

        <!-- 字段描述 -->
        <div v-if="getFieldDescription(field)" class="field-description">
          {{ getFieldDescription(field) }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, type CSSProperties } from 'vue';
import { Edit, Delete } from '@element-plus/icons-vue';
import type { FieldConfig } from '../utils/types';
import AnalysisComponent from '../renderer/analysis/index.vue';
import TypeParser from '../utils/analysis';

// Props
interface Props {
  fields: FieldConfig[];
  modelValue?: any;
  disabled?: boolean;
  showActions?: boolean;
  params?: any[];
}

const props = withDefaults(defineProps<Props>(), {
  showActions: true,
});

// Emits
interface Emits {
  'update:modelValue': [value: any];
  edit: [index: number];
  delete: [index: number];
}

const emit = defineEmits<Emits>();

// 响应式数据
const model = computed({
  get: () => props.modelValue || {},
  set: value => emit('update:modelValue', value),
});

const getFieldLabel = (field: FieldConfig) => {
  if (field.type === 'custom' && field.customParams?.label) {
    return field.customParams.label + ':';
  }

  const baseLabel = field.label || field.key;

  if (baseLabel) {
    return baseLabel + ':';
  }

  return '';
};

const getFieldRequired = (field: FieldConfig) => {
  if (field.type === 'custom' && field.customParams?.required !== undefined) {
    return field.customParams.required;
  }
  return field.required;
};

const getFieldDescription = (field: FieldConfig) => {
  if (field.type === 'custom' && field.customParams?.description) {
    return field.customParams.description;
  }
  return field.description;
};

const getFieldValue = (field: FieldConfig) => {
  if (!field.key) return field.customParams?.default;

  const currentValue = model.value[field.key];
  if (currentValue !== undefined) {
    return currentValue;
  }

  // 为数组字段提供默认初始数据
  if (field.type === 'array') {
    const typeObj = getArrayTypeObj(field);
    const defaultArray = typeChangeForBuilder(typeObj);
    // 自动设置默认值到模型中
    if (field.key) {
      setFieldValue(field, defaultArray);
    } else {
      // 对于没有 key 的字段（单个字段情况），直接使用默认值
      field.customParams = field.customParams || {};
      field.customParams.default = defaultArray;
    }
    return defaultArray;
  }

  // 为对象字段提供默认初始数据
  if (field.type === 'object') {
    const typeObj = getObjectTypeObj(field);
    const defaultObject = typeChangeForBuilder(typeObj);
    // 自动设置默认值到模型中
    if (field.key) {
      setFieldValue(field, defaultObject);
    } else {
      // 对于没有 key 的字段（单个字段情况），直接使用默认值
      field.customParams = field.customParams || {};
      field.customParams.default = defaultObject;
    }
    return defaultObject;
  }

  // 为表单字段提供默认初始数据
  if (field.type === 'form') {
    const typeObj = getFormTypeObj(field);
    const defaultObject = typeChangeForBuilder(typeObj);
    // 自动设置默认值到模型中
    if (field.key) {
      setFieldValue(field, defaultObject);
    } else {
      // 对于没有 key 的字段（单个字段情况），直接使用默认值
      field.customParams = field.customParams || {};
      field.customParams.default = defaultObject;
    }
    return defaultObject;
  }

  return field.customParams?.default;
};

const setFieldValue = (field: FieldConfig, value: any) => {
  if (!field.key) return;
  const newModel = { ...model.value };
  newModel[field.key] = value;
  model.value = newModel;
};

const getFieldStyle = (field: FieldConfig): CSSProperties => {
  if (typeof field.style === 'string') {
    const styles: CSSProperties = {};
    field.style.split(';').forEach(rule => {
      const [property, value] = rule.split(':').map(s => s.trim());
      if (property && value) {
        styles[property as any] = value;
      }
    });
    return styles;
  }
  return field.style || {};
};

const convertPropertiesToFields = (properties: any[]): FieldConfig[] => {
  return properties.map(prop => ({
    key: prop.key,
    type: prop.type || 'string',
    label: prop.title || prop.key,
    required: prop.required || false,
    placeholder: prop.placeholder || '',
    description: prop.description || '',
    objectProps: [],
    customParams: {
      type: prop.type || 'string',
      label: prop.title || prop.key,
      placeholder: prop.placeholder || '',
      description: prop.description || '',
      required: prop.required || false,
      default: prop.default,
      disabled: false,
      options: [],
      multiple: false,
      rows: 3,
      min: 0,
      max: 100,
      step: 1,
      checkboxLabel: '',
      showText: false,
      showAlpha: false,
      allowHalf: false,
      showInput: false,
      properties: [],
    },
  }));
};

const getObjectPropertyValue = (field: FieldConfig, propKey: string) => {
  const fieldValue = getFieldValue(field);
  return fieldValue && typeof fieldValue === 'object' ? fieldValue[propKey] : undefined;
};

const setObjectPropertyValue = (field: FieldConfig, propKey: string, value: any) => {
  const currentValue = getFieldValue(field) || {};
  const newValue = { ...currentValue, [propKey]: value };
  setFieldValue(field, newValue);
};

const getArrayValue = (field: FieldConfig) => {
  const value = getFieldValue(field);
  return Array.isArray(value) ? value : [];
};

const addArrayItem = (field: FieldConfig) => {
  const currentArray = getArrayValue(field);
  const newArray = [...currentArray, ''];
  setFieldValue(field, newArray);
};

const removeArrayItem = (field: FieldConfig, index: number) => {
  const currentArray = getArrayValue(field);
  const newArray = currentArray.filter((_, i) => i !== index);
  setFieldValue(field, newArray);
};

const getArrayTypeObj = (field: FieldConfig) => {
  if (field.arrayItemType === 'object' && field.objectProps) {
    return {
      type: 'array',
      elementType: {
        type: 'object',
        fields: field.objectProps.map(prop => ({
          key: prop.key,
          type: { type: prop.type },
        })),
      },
    };
  }

  return {
    type: 'array',
    elementType: {
      type: field.arrayItemType || 'string',
    },
  };
};

const getObjectTypeObj = (field: FieldConfig) => {
  return {
    type: 'object',
    fields:
      field.objectProps?.map(prop => ({
        key: prop.key,
        type: getTypeObjForProperty(prop),
      })) || [],
  };
};

const getTypeObjForProperty = (prop: any): any => {
  if (prop.type === 'object' && prop.objectProps) {
    // 递归处理嵌套对象
    return {
      type: 'object',
      fields: prop.objectProps.map((nestedProp: any) => ({
        key: nestedProp.key,
        type: getTypeObjForProperty(nestedProp),
      })),
    };
  } else if (prop.type === 'array' && prop.arrayItemType) {
    // 处理数组类型
    return {
      type: 'array',
      elementType:
        prop.arrayItemType === 'object' && prop.objectProps
          ? {
              type: 'object',
              fields: prop.objectProps.map((nestedProp: any) => ({
                key: nestedProp.key,
                type: getTypeObjForProperty(nestedProp),
              })),
            }
          : { type: prop.arrayItemType || 'string' },
    };
  } else {
    // 基础类型
    return { type: prop.type };
  }
};

const getDefaultArrayItem = (field: FieldConfig) => {
  const itemType = field.arrayItemType || 'string';

  switch (itemType) {
    case 'string':
      return '';
    case 'number':
      return 0;
    case 'boolean':
      return false;
    case 'object':
      if (field.objectProps) {
        const obj: any = {};
        field.objectProps.forEach(prop => {
          switch (prop.type) {
            case 'string':
              obj[prop.key] = '';
              break;
            case 'number':
              obj[prop.key] = 0;
              break;
            case 'boolean':
              obj[prop.key] = false;
              break;
            default:
              obj[prop.key] = '';
          }
        });
        return obj;
      }
      return {};
    default:
      return '';
  }
};

// 使用与渲染器相同的 typeChange 逻辑
const typeChangeForBuilder = (obj: any): any => {
  if (!obj || typeof obj !== 'object') {
    return '';
  }

  switch (obj.type) {
    case 'array':
      return obj.elementType ? [typeChangeForBuilder(obj.elementType)] : [];
    case 'object':
      const data: any = {};
      if (obj.fields && Array.isArray(obj.fields)) {
        for (let i = 0; i < obj.fields.length; i++) {
          const field = obj.fields[i];
          if (field && field.key && field.type) {
            data[field.key] = typeChangeForBuilder(field.type);
          }
        }
      }
      return data;
    case 'string':
      return '';
    case 'number':
      return 0;
    case 'boolean':
      return false;
    default:
      return '';
  }
};

const getFormTypeObj = (field: FieldConfig) => {
  return {
    type: 'object',
    fields:
      field.objectProps?.map(prop => ({
        key: prop.key,
        type: getTypeObjForProperty(prop),
      })) || [],
  };
};

// 将基础字段转换为 AnalysisComponent 的 typeObj 格式
const getFieldTypeObj = (field: FieldConfig) => {
  // 处理自定义配置格式，使用 TypeParser 统一解析
  if (typeof field.config === 'string' && field.config.startsWith('<') && field.config.endsWith('>')) {
    return TypeParser.parseType(field.config);
  }

  // 处理直接的对象配置格式 <{"type":"object","properties":[...]}>
  if (field.properties && Array.isArray(field.properties)) {
    return {
      type: 'object',
      fields: field.properties.map(prop => ({
        key: prop.key,
        type: getCustomTypeObjForProperty(prop),
      })),
    };
  }

  // 处理自定义字段
  if (field.type === 'custom') {
    if (field.customParams?.type === 'object') {
      return getCustomObjectTypeObj(field);
    } else if (field.customParams?.type === 'form') {
      return getCustomFormTypeObj(field);
    } else {
      return { type: field.customParams?.type || 'string' };
    }
  }

  // 处理基础字段类型
  switch (field.type) {
    case 'object':
      return getObjectTypeObj(field);
    case 'array':
      return getArrayTypeObj(field);
    default:
      return { type: field.type };
  }
};

// 自定义字段的类型对象转换函数
const getCustomObjectTypeObj = (field: FieldConfig) => {
  // 处理直接的对象配置格式 <{"type":"object","properties":[...]}>
  const properties = field.customParams?.properties || field.properties || [];
  return {
    type: 'object',
    fields: properties.map(prop => ({
      key: prop.key,
      type: getCustomTypeObjForProperty(prop),
    })),
  };
};

const getCustomFormTypeObj = (field: FieldConfig) => {
  // 处理直接的对象配置格式 <{"type":"form","properties":[...]}>
  const properties = field.customParams?.properties || field.properties || [];
  return {
    type: 'object',
    fields: properties.map(prop => ({
      key: prop.key,
      type: getCustomTypeObjForProperty(prop),
    })),
  };
};

// 递归处理自定义字段属性的类型转换
const getCustomTypeObjForProperty = (prop: any): any => {
  if (prop.type === 'object' && prop.properties && prop.properties.length > 0) {
    return {
      type: 'object',
      fields: prop.properties.map((nestedProp: any) => ({
        key: nestedProp.key,
        type: getCustomTypeObjForProperty(nestedProp),
      })),
    };
  } else if (prop.type === 'form' && prop.properties && prop.properties.length > 0) {
    return {
      type: 'object',
      fields: prop.properties.map((nestedProp: any) => ({
        key: nestedProp.key,
        type: getCustomTypeObjForProperty(nestedProp),
      })),
    };
  } else if (prop.type === 'array') {
    if (prop.arrayItemType === 'object' && prop.properties && prop.properties.length > 0) {
      return {
        type: 'array',
        elementType: {
          type: 'object',
          fields: prop.properties.map((nestedProp: any) => ({
            key: nestedProp.key,
            type: getCustomTypeObjForProperty(nestedProp),
          })),
        },
      };
    } else if (prop.arrayItemType === 'form' && prop.properties && prop.properties.length > 0) {
      return {
        type: 'array',
        elementType: {
          type: 'object',
          fields: prop.properties.map((nestedProp: any) => ({
            key: nestedProp.key,
            type: getCustomTypeObjForProperty(nestedProp),
          })),
        },
      };
    } else {
      return {
        type: 'array',
        elementType: { type: prop.arrayItemType || 'string' },
      };
    }
  } else {
    return { type: prop.type || 'string' };
  }
};

// getDefaultArrayItem 函数已被 typeChangeForBuilder 替代
</script>

<style scoped>
.field-renderer {
  .field-wrapper {
    position: relative;
    margin-bottom: 16px;
  }

  .field-wrapper:last-child {
    margin-bottom: 0;
  }

  .field-container {
    /* 移除边框和背景 */
  }

  .field-content-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .field-content-wrapper > *:first-child {
    flex: 1;
  }

  .field-label {
    display: block;
    margin-bottom: 8px;
    font-weight: 500;
    color: #606266;

    .required-mark {
      color: #f56c6c;
      margin-left: 2px;
    }
  }

  .field-description {
    margin-top: 4px;
    font-size: 12px;
    color: #909399;
    line-height: 1.4;
  }

  .field-actions {
    display: flex;
    gap: 4px;
    flex-shrink: 0;
    align-items: center;
  }

  .unknown-type {
    padding: 12px;
    background-color: #f5f7fa;
    border: 1px dashed #dcdfe6;
    border-radius: 4px;
    color: #909399;
    text-align: center;
  }

  /* 对象字段样式 */
  .object-field {
    .object-title {
      font-weight: 600;
      color: #303133;
      margin-bottom: 12px;
      padding-bottom: 8px;
      border-bottom: 1px solid #ebeef5;
    }

    .nested-fields {
      padding-left: 16px;
      border-left: 2px solid #e4e7ed;
    }
  }

  .object-property {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 8px;
  }

  .property-label {
    min-width: 80px;
    font-weight: 500;
    color: #606266;
  }

  /* 数组字段样式 */
  .array-field {
    .array-title {
      font-weight: 600;
      color: #303133;
      margin-bottom: 12px;
    }

    .array-items {
      border: 1px solid #ebeef5;
      border-radius: 6px;
      padding: 12px;
      background: rgba(255, 255, 255, 0.8);
    }

    .array-item {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 8px;
      padding: 8px;
      background: white;
      border-radius: 4px;
      border: 1px solid #f0f0f0;
    }

    .array-item:last-of-type {
      margin-bottom: 12px;
    }

    .array-item-content {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .array-item-index {
      font-size: 12px;
      color: #909399;
      min-width: 20px;
    }

    .array-item-text {
      padding: 4px 8px;
      background: #f5f7fa;
      border-radius: 4px;
      font-size: 12px;
      color: #606266;
    }

    .array-item-remove {
      flex-shrink: 0;
    }

    .array-add-btn {
      width: 100%;
    }
  }
}
</style>
