<script setup lang="ts">
import { computed, watch, inject, type CSSProperties } from 'vue';
import {
  ElInput,
  ElInputNumber,
  ElSwitch,
  ElSelect,
  ElOption,
  ElDatePicker,
  ElTimePicker,
  ElCheckbox,
  ElRadio,
  ElRadioGroup,
  ElCheckboxGroup,
  ElRate,
  ElSlider,
  ElColorPicker,
} from 'element-plus';
import { FAST_FORM_REGISTRY_KEY } from '@/components/fast-form';
import type { FastFormRegistry, FastFormCustomType } from '@/types/fast-form';

/**
 * 自定义字段组件接口定义
 */
interface CustomFieldConfig {
  label?: string;
  class?: string;
  style?: string | CSSProperties;
  type:
    | 'string'
    | 'textarea'
    | 'number'
    | 'password'
    | 'select'
    | 'multiSelect'
    | 'switch'
    | 'radio'
    | 'checkbox'
    | 'date'
    | 'datetime'
    | 'daterange'
    | 'time'
    | 'rate'
    | 'slider'
    | 'color';
  placeholder?: string;
  default?: any;
  options?: Array<{ label: string; value: any }>;
  required?: boolean;
  disabled?: boolean;
  multiple?: boolean;
  rows?: number;
  min?: number;
  max?: number;
  step?: number;
  checkboxLabel?: string;
  showText?: boolean;
  showAlpha?: boolean;
  [key: string]: any;
}

/**
 * JSON配置格式接口
 */
interface JsonConfig {
  type: 'object';
  properties: {
    [key: string]: {
      type: string;
      title?: string;
      description?: string;
      enum?: any[];
      default?: any;
      [key: string]: any;
    };
  };
  required?: string[];
}

const props = defineProps<{
  config: CustomFieldConfig | JsonConfig | string;
  disabled?: boolean;
}>();

const model = defineModel<any>();

const fastFormRegistry = inject<FastFormRegistry>(FAST_FORM_REGISTRY_KEY, {
  types: [] as ReadonlyArray<FastFormCustomType>,
});

const resolveCustomComponent = (type: string) => {
  console.log(type,fastFormRegistry.types);
  const item = fastFormRegistry.types.find(t => t.key === type);
  return item ? item.component : ElInput;
};

/**
 * 解析字符串配置参数
 * 支持多种字符串格式：
 * 1. 标准JSON格式: '{"label":"用户名","type":"string"}'
 * 2. 类似对象字面量格式: "{label:'用户名', type:'string', class:'custom-class'}"
 * 3. 普通字符串: "用户名"
 */
const parseStringConfig = (configStr: string): any => {
  // 尝试标准JSON解析
  try {
    return JSON.parse(configStr);
  } catch {
    // 如果JSON解析失败，尝试解析类似对象字面量的格式
    try {
      // 检查是否像对象格式（包含大括号）
      const trimmed = configStr.trim();
      if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        // 更智能的字符串处理
        let processedStr = trimmed;

        // 1. 处理属性名：为没有引号的属性名添加双引号
        processedStr = processedStr.replace(/(\w+)\s*:/g, '"$1":');

        // 2. 处理字符串值：将单引号替换为双引号
        // 使用更精确的正则表达式来匹配字符串值
        processedStr = processedStr.replace(/:\s*'([^']*)'/g, ': "$1"');

        // 3. 处理数组中的字符串值
        processedStr = processedStr.replace(/\[([^\]]+)\]/g, (match, content) => {
          // 处理数组内容
          const processedContent = content.replace(/(\w+)\s*:/g, '"$1":').replace(/:\s*'([^']*)'/g, ': "$1"');
          return `[${processedContent}]`;
        });

        // 4. 处理对象中嵌套的对象
        processedStr = processedStr.replace(/\{([^{}]+)\}/g, (match, content) => {
          if (content.includes(':')) {
            const processedContent = content.replace(/(\w+)\s*:/g, '"$1":').replace(/:\s*'([^']*)'/g, ': "$1"');
            return `{${processedContent}}`;
          }
          return match;
        });

        console.log('处理后的字符串:', processedStr);
        return JSON.parse(processedStr);
      }
    } catch (e) {
      console.warn('配置字符串解析失败:', configStr, e);

      // 尝试使用eval进行解析（仅在安全环境下）
      try {
        // 创建一个安全的执行环境
        const safeEval = new Function('return ' + configStr);
        const result = safeEval();
        console.log('使用eval解析成功:', result);
        return result;
      } catch (evalError) {
        console.warn('eval解析也失败:', evalError);
      }
    }

    // 如果都解析失败，返回默认配置
    return { type: 'string', label: configStr };
  }
};

/**
 * 解析配置参数
 */
const parsedConfig = computed(() => {
  if (typeof props.config === 'string') {
    return parseStringConfig(props.config);
  }
  return props.config;
});

/**
 * 判断是否为JSON Schema格式
 */
const isJsonSchema = computed(() => {
  const config = parsedConfig.value;
  return config.type === 'object' && config.properties;
});

/**
 * 将JSON Schema转换为字段配置
 */
const convertJsonSchemaToFields = (jsonConfig: JsonConfig): CustomFieldConfig[] => {
  const fields: CustomFieldConfig[] = [];
  // 确保model.value在JSON Schema模式下是对象
  if (!model.value || typeof model.value !== 'object' || Array.isArray(model.value)) {
    model.value = {};
  }

  // 获取必填字段列表
  const requiredFields = jsonConfig.required || [];

  Object.entries(jsonConfig.properties).forEach(([key, property]) => {
    console.log('property', property);
    const field: CustomFieldConfig = {
      label: property.title || key,
      type: property.type as any,
      required: requiredFields.includes(key),
    };

    // 处理枚举类型
    if (property.enum) {
      field.type = 'select';
      field.options = property.enum.map(value => ({
        label: value.toString(),
        value,
      }));
    }

    // 处理默认值
    if (property.default !== undefined) {
      field.default = property.default;
      // 确保model.value是对象且不为null
      if (!model.value || typeof model.value !== 'object') {
        model.value = {};
      }
      if (model.value[key] === undefined) {
        model.value[key] = property.default;
      }
    }

    // 处理描述作为placeholder
    if (property.description) {
      field.placeholder = property.description;
    }

    fields.push({ ...field, key });
  });

  return fields;
};

/**
 * 获取字段列表
 */
const fields = computed(() => {
  if (isJsonSchema.value) {
    return convertJsonSchemaToFields(parsedConfig.value as JsonConfig);
  }
  return [parsedConfig.value as CustomFieldConfig];
});

/**
 * 初始化模型数据
 */
watch(
  () => fields.value,
  newFields => {
    if (isJsonSchema.value && !model.value) {
      model.value = {};
    } else if (!isJsonSchema.value && model.value === undefined) {
      const field = newFields[0];
      console.log('field', field);
      // 优先使用字段配置中的默认值
      if (field.default !== undefined) {
        model.value = field.default;
        return;
      }

      // 根据字段类型设置默认值
      switch (field.type) {
        case 'switch':
          model.value = false;
          break;
        case 'number':
        case 'rate':
        case 'slider':
          model.value = field.min || 0;
          break;
        case 'checkbox':
          model.value = field.multiple ? [] : false;
          break;
        case 'radio':
        case 'select':
          model.value = field.multiple ? [] : '';
          break;
        case 'multiSelect':
          model.value = [];
          break;
        case 'daterange':
          model.value = [];
          break;
        case 'color':
          model.value = '#409EFF';
          break;
        case 'object':
        case 'form':
          model.value = {};
          // 为对象/表单的每个属性设置默认值
          if (field.properties && Array.isArray(field.properties)) {
            field.properties.forEach(property => {
              if (property.default !== undefined) {
                model.value[property.key] = property.default;
              } else {
                switch (property.type) {
                  case 'string':
                  case 'textarea':
                    model.value[property.key] = '';
                    break;
                  case 'number':
                    model.value[property.key] = 0;
                    break;
                  case 'boolean':
                    model.value[property.key] = false;
                    break;
                  case 'date':
                    model.value[property.key] = '';
                    break;
                  default:
                    model.value[property.key] = '';
                }
              }
            });
          }
          break;
        default:
          model.value = '';
      }
    }

    // 检查并修复错误的 model.value 类型
    if (!isJsonSchema.value && newFields.length > 0) {
      const field = newFields[0];
      // 如果 model.value 是对象但字段类型不是 object，说明有问题
      if (
        typeof model.value === 'object' &&
        model.value !== null &&
        !Array.isArray(model.value) &&
        field.type !== 'object'
      ) {
        console.warn('检测到错误的 model.value 类型，正在修复:', model.value);
        // 尝试从对象中提取正确的值
        if ('default' in model.value) {
          model.value = model.value.default;
        } else if (field.default !== undefined) {
          model.value = field.default;
        } else {
          // 根据字段类型设置默认值
          switch (field.type) {
            case 'switch':
              model.value = false;
              break;
            case 'number':
            case 'rate':
            case 'slider':
              model.value = field.min || 0;
              break;
            case 'checkbox':
              model.value = field.multiple ? [] : false;
              break;
            case 'radio':
            case 'select':
              model.value = field.multiple ? [] : '';
              break;
            case 'multiSelect':
              model.value = [];
              break;
            case 'daterange':
              model.value = [];
              break;
            case 'color':
              model.value = '#409EFF';
              break;
            default:
              model.value = '';
          }
        }
      }
    }
  },
  { immediate: true }
);

/**
 * 获取字段值
 */
const getFieldValue = (field: CustomFieldConfig) => {
  if (isJsonSchema.value) {
    // JSON Schema模式下，从对象中获取对应key的值
    return model.value && typeof model.value === 'object' ? model.value[field.key] : undefined;
  } else {
    // 单字段模式下，直接返回model.value
    return model.value;
  }
};

/**
 * 设置字段值
 */
const setFieldValue = (field: CustomFieldConfig, value: any) => {
  if (isJsonSchema.value) {
    // JSON Schema模式下，设置对象中对应key的值
    if (!model.value || typeof model.value !== 'object') {
      model.value = {};
    }
    model.value = { ...model.value, [field.key]: value };
  } else {
    // 单字段模式下，直接设置model.value
    model.value = value;
  }
};

/**
 * 处理样式
 */
const getFieldStyle = (field: CustomFieldConfig) => {
  if (typeof field.style === 'string') {
    return field.style;
  }
  return field.style || {};
};

/**
 * 获取字段标签
 */
const getFieldLabel = (field: CustomFieldConfig) => {
  // 只有当字段有明确的 label 属性时才显示标签
  if (field.label) {
    return field.label + ':';
  }

  // 与其他组件逻辑一致：没有 label 就不显示标签
  return '';
};

/**
 * 获取字段必填状态
 */
const getFieldRequired = (field: CustomFieldConfig) => {
  console.log(field);
  return field.required || false;
};

/**
 * 获取对象属性值
 */
const getObjectPropertyValue = (field: CustomFieldConfig, propertyKey: string) => {
  const fieldValue = getFieldValue(field);
  return fieldValue && typeof fieldValue === 'object' ? fieldValue[propertyKey] : undefined;
};

/**
 * 设置对象属性值
 */
const setObjectPropertyValue = (field: CustomFieldConfig, propertyKey: string, value: any) => {
  let fieldValue = getFieldValue(field);
  if (!fieldValue || typeof fieldValue !== 'object') {
    fieldValue = {};
  }
  fieldValue = { ...fieldValue, [propertyKey]: value };
  setFieldValue(field, fieldValue);
};

/**
 * 获取属性组件类型
 */
const getPropertyComponent = (property: any) => {
  switch (property.type) {
    case 'string':
      return 'el-input';
    case 'number':
      return 'el-input-number';
    case 'boolean':
      return 'el-switch';
    case 'date':
      return 'el-date-picker';
    case 'textarea':
      return 'el-input';
    default:
      return 'el-input';
  }
};

/**
 * 获取属性组件的 props
 */
const getPropertyProps = (property: any) => {
  const props: any = {
    placeholder: property.placeholder,
  };

  switch (property.type) {
    case 'textarea':
      props.type = 'textarea';
      props.rows = 3;
      break;
    case 'number':
      props.style = { width: '100%' };
      break;
    case 'date':
      props.type = 'date';
      props.placeholder = property.placeholder || '请选择日期';
      props.valueFormat = 'YYYY-MM-DD';
      props.style = { width: '100%' };
      break;
  }

  return props;
};
</script>

<template>
  <div class="custom-field-container">
    <div
      v-for="(field, index) in fields"
      :key="field.key || index"
      class="field-item"
      :class="field.class"
      :style="getFieldStyle(field)"
    >
      <!-- 字段标签 -->
      <label v-if="getFieldLabel(field)" class="field-label">
        <span v-if="field.required" class="required-mark">*</span>
        {{ getFieldLabel(field) }}
      </label>

      <!-- 字符串输入框 -->
      <el-input
        v-if="field.type === 'string'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :placeholder="field.placeholder"
        :disabled="disabled || field.disabled"
        clearable
      />

      <!-- 密码输入框 -->
      <el-input
        v-else-if="field.type === 'password'"
        type="password"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :placeholder="field.placeholder"
        :disabled="disabled || field.disabled"
        show-password
        clearable
      />

      <!-- 多行文本输入框 -->
      <el-input
        v-else-if="field.type === 'textarea'"
        type="textarea"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :placeholder="field.placeholder"
        :disabled="disabled || field.disabled"
        :rows="field.rows || 3"
      />

      <!-- 数字输入框 -->
      <el-input-number
        v-else-if="field.type === 'number'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :placeholder="field.placeholder"
        :disabled="disabled || field.disabled"
        :min="field.min"
        :max="field.max"
        :step="field.step"
        style="width: 100%"
      />

      <!-- 开关 -->
      <el-switch
        v-else-if="field.type === 'switch'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :disabled="disabled || field.disabled"
      />

      <!-- 多选下拉 -->
      <el-select
        v-else-if="field.type === 'multiSelect'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :placeholder="field.placeholder || '请选择'"
        :disabled="disabled || field.disabled"
        multiple
        clearable
        collapse-tags
        collapse-tags-tooltip
        style="width: 100%"
      >
        <el-option v-for="option in field.options" :key="option.value" :label="option.label" :value="option.value" />
      </el-select>

      <!-- 日期选择器 -->
      <el-date-picker
        v-else-if="field.type === 'date'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        type="date"
        :placeholder="field.placeholder || '请选择日期'"
        :disabled="disabled || field.disabled"
        value-format="YYYY-MM-DD"
        style="width: 100%"
      />

      <!-- 日期时间选择器 -->
      <el-date-picker
        v-else-if="field.type === 'datetime'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        type="datetime"
        :placeholder="field.placeholder || '请选择日期时间'"
        :disabled="disabled || field.disabled"
        value-format="YYYY-MM-DD HH:mm:ss"
        style="width: 100%"
      />

      <!-- 日期范围选择器 -->
      <el-date-picker
        v-else-if="field.type === 'daterange'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        type="daterange"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        :disabled="disabled || field.disabled"
        value-format="YYYY-MM-DD"
        style="width: 100%"
      />

      <!-- 时间选择器 -->
      <el-time-picker
        v-else-if="field.type === 'time'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :placeholder="field.placeholder || '请选择时间'"
        :disabled="disabled || field.disabled"
        value-format="HH:mm:ss"
        style="width: 100%"
      />

      <!-- 下拉选择框 -->
      <el-select
        v-else-if="field.type === 'select'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :placeholder="field.placeholder || '请选择'"
        :disabled="disabled || field.disabled"
        :multiple="field.multiple"
        clearable
        style="width: 100%"
      >
        <el-option v-for="option in field.options" :key="option.value" :label="option.label" :value="option.value" />
      </el-select>

      <!-- 复选框组 -->
      <el-checkbox-group
        v-else-if="field.type === 'checkbox' && field.multiple"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :disabled="disabled || field.disabled"
      >
        <el-checkbox v-for="option in field.options" :key="option.value" :label="option.value">
          {{ option.label }}
        </el-checkbox>
      </el-checkbox-group>

      <!-- 单个复选框 -->
      <el-checkbox
        v-else-if="field.type === 'checkbox'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :disabled="disabled || field.disabled"
      >
        {{ field.checkboxLabel || field.label }}
      </el-checkbox>

      <!-- 单选框组 -->
      <el-radio-group
        v-else-if="field.type === 'radio'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :disabled="disabled || field.disabled"
      >
        <el-radio v-for="option in field.options" :key="option.value" :label="option.value">
          {{ option.label }}
        </el-radio>
      </el-radio-group>

      <!-- 评分 -->
      <el-rate
        v-else-if="field.type === 'rate'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :disabled="disabled || field.disabled"
        :max="field.max || 5"
        :show-text="field.showText || false"
        :allow-half="field.allowHalf || false"
      />

      <!-- 滑块 -->
      <el-slider
        v-else-if="field.type === 'slider'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :disabled="disabled || field.disabled"
        :min="field.min || 0"
        :max="field.max || 100"
        :step="field.step || 1"
        :show-input="field.showInput || false"
        style="width: 100%"
      />

      <!-- 颜色选择器 -->
      <el-color-picker
        v-else-if="field.type === 'color'"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :disabled="disabled || field.disabled"
        :show-alpha="field.showAlpha || false"
        :predefine="field.predefine"
      />

      <!-- 对象类型 -->
      <div v-else-if="field.type === 'object'" class="object-field">
        <el-card>
          <div v-for="property in field.properties" :key="property.key" class="object-property">
            <label v-if="property.title || property.key" class="property-label">
              {{ property.title || property.key }}
              <span v-if="property.required" class="required-mark">*</span>
            </label>
            <component
              :is="getPropertyComponent(property)"
              :model-value="getObjectPropertyValue(field, property.key)"
              @update:model-value="setObjectPropertyValue(field, property.key, $event)"
              v-bind="getPropertyProps(property)"
              :disabled="disabled || field.disabled"
            />
            <div v-if="property.description" class="property-description">
              {{ property.description }}
            </div>
          </div>
        </el-card>
      </div>

      <!-- 表单类型 -->
      <div v-else-if="field.type === 'form'" class="form-field">
        <el-card>
          <div v-for="property in field.properties" :key="property.key" class="form-property">
            <label v-if="property.title || property.key" class="property-label">
              {{ property.title || property.key }}
              <span v-if="property.required" class="required-mark">*</span>
            </label>
            <component
              :is="getPropertyComponent(property)"
              :model-value="getObjectPropertyValue(field, property.key)"
              @update:model-value="setObjectPropertyValue(field, property.key, $event)"
              v-bind="getPropertyProps(property)"
              :disabled="disabled || field.disabled"
            />
            <div v-if="property.description" class="property-description">
              {{ property.description }}
            </div>
          </div>
        </el-card>
      </div>

      <component
        v-else
        :is="resolveCustomComponent(field.type)"
        :model-value="getFieldValue(field)"
        @update:model-value="setFieldValue(field, $event)"
        :disabled="disabled || field.disabled"
      />

      <!-- 字段描述 -->
      <div v-if="field.description" class="field-description">
        {{ field.description }}
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.custom-field-container {
  .field-item {
    margin-bottom: 16px;
    position: relative;

    &:last-child {
      margin-bottom: 0;
    }

    .field-label {
      display: block;
      margin-bottom: 8px;
      font-weight: 500;
      color: #606266;
      font-size: 14px;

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

    .object-field,
    .form-field {
      .object-property,
      .form-property {
        margin-bottom: 16px;

        &:last-child {
          margin-bottom: 0;
        }

        .property-label {
          display: block;
          margin-bottom: 8px;
          font-weight: 500;
          color: #606266;
          font-size: 14px;

          .required-mark {
            color: #f56c6c;
            margin-left: 2px;
          }
        }

        .property-description {
          margin-top: 4px;
          font-size: 12px;
          color: #909399;
          line-height: 1.4;
        }
      }
    }

    /* 表单控件样式统一 */
    :deep(.el-input),
    :deep(.el-select),
    :deep(.el-date-picker),
    :deep(.el-time-picker),
    :deep(.el-input-number) {
      width: 100%;
    }

    :deep(.el-textarea) {
      width: 100%;
    }

    :deep(.el-checkbox-group),
    :deep(.el-radio-group) {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }

    :deep(.el-rate) {
      display: flex;
      align-items: center;
    }

    :deep(.el-slider) {
      margin: 12px 0;
    }

    :deep(.el-color-picker) {
      display: flex;
      align-items: center;
    }

    :deep(.el-switch) {
      display: flex;
      align-items: center;
    }
  }

  .unknown-type {
    padding: 12px;
    background-color: #f5f7fa;
    border: 1px dashed #dcdfe6;
    border-radius: 4px;
    color: #909399;
    text-align: center;
    font-size: 14px;
  }

  /* 响应式设计 */
  @media (max-width: 768px) {
    .field-item {
      margin-bottom: 12px;
    }

    .field-label {
      font-size: 13px;
    }

    :deep(.el-checkbox-group),
    :deep(.el-radio-group) {
      flex-direction: column;
      gap: 8px;
    }
  }
}
</style>
