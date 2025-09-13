<template>
  <div class="custom-field-builder">
    <div class="field-list">
      <div v-for="(field, index) in fields" :key="field.id" class="field-item">
        <div class="field-row">
          <!-- 字段Key输入框 -->
          <div class="key-input">
            <el-input v-model="field.label" placeholder="字段名" @input="updateFieldLabel(index, $event)" />
          </div>

          <!-- 字段输入控件 -->
          <div class="value-input">
            <!-- 单选框组件 -->
            <el-radio-group
              v-if="field.type === 'radio'"
              v-model="fieldValues[field.key]"
              v-bind="getFieldProps(field)"
              :disabled="disabled"
            >
              <el-radio v-for="option in field.options || []" :key="option.value" :value="option.value">
                {{ option.label }}
              </el-radio>
            </el-radio-group>

            <!-- 复选框组件 -->
            <el-checkbox-group
              v-else-if="field.type === 'checkbox'"
              v-model="fieldValues[field.key]"
              v-bind="getFieldProps(field)"
              :disabled="disabled"
            >
              <el-checkbox v-for="option in field.options || []" :key="option.value" :value="option.value">
                {{ option.label }}
              </el-checkbox>
            </el-checkbox-group>

            <!-- 选择器组件 -->
            <el-select
              v-else-if="['select', 'multiSelect'].includes(field.type)"
              v-model="fieldValues[field.key]"
              v-bind="getFieldProps(field)"
              :disabled="disabled"
            >
              <el-option
                v-for="option in field.options || []"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </el-select>

            <!-- 数组类型组件 -->
            <div v-else-if="field.type === 'array'" class="array-field">
              <CustomFieldBuilder
                v-model="fieldValues[field.key]"
                :disabled="disabled"
                :show-validation="showValidation"
                :show-config="false"
              />
            </div>

            <!-- 其他组件 -->
            <component
              v-else
              :is="getFieldComponent(field.type)"
              v-model="fieldValues[field.key]"
              v-bind="getFieldProps(field)"
              :disabled="disabled"
            />
          </div>

          <!-- 设置按钮 -->
          <div class="field-actions">
            <el-icon size="18" @click="openFieldConfig(index)">
              <Setting />
            </el-icon>
            <el-icon size="18" @click="removeField(index)">
              <Delete />
            </el-icon>
          </div>
        </div>

        <!-- 字段描述 -->
        <div v-if="field.description" class="field-description">
          {{ field.description }}
        </div>

        <!-- 必填提示 -->
        <div v-if="field.required && !fieldValues[field.key] && showValidation" class="field-error">
          {{ field.key }} 为必填项
        </div>
      </div>
    </div>

    <!-- 添加字段按钮 -->
    <div class="add-field">
      <el-button type="primary" @click="addField"> 添加字段 </el-button>
    </div>

    <!-- 配置输入框 -->
    <div v-if="showConfig" class="config-input">
      <el-form-item label="配置JSON:">
        <el-input
          v-model="configJsonString"
          type="textarea"
          :rows="10"
          placeholder="请输入字段配置的JSON格式数据"
          @input="onConfigJsonChange"
        />
      </el-form-item>
    </div>
  </div>
  <!-- 字段配置弹窗 -->
  <el-dialog v-model="configDialogVisible" title="字段配置" width="600px" @close="closeFieldConfig" append-to-body>
    <div v-if="currentField" class="field-config">
      <el-form :model="currentField" label-width="100px">
        <el-form-item label="字段类型">
          <el-select v-model="currentField.type" @change="onTypeChange">
            <el-option v-for="type in fieldTypes" :key="type.value" :label="type.label" :value="type.value" />
          </el-select>
        </el-form-item>

        <el-form-item label="字段键名">
          <el-input v-model="currentField.key" placeholder="字段的唯一标识" />
        </el-form-item>

        <el-form-item label="字段标签">
          <el-input v-model="currentField.label" placeholder="显示的标签文本" />
        </el-form-item>

        <el-form-item label="占位符">
          <el-input v-model="currentField.placeholder" placeholder="输入框的占位符" />
        </el-form-item>

        <el-form-item label="字段描述">
          <el-input
            v-model="currentField.description"
            type="textarea"
            :rows="2"
            placeholder="字段的描述信息，显示在输入框下方"
          />
        </el-form-item>

        <el-form-item label="是否必填">
          <el-switch v-model="currentField.required" />
        </el-form-item>

        <el-form-item label="是否禁用">
          <el-switch v-model="currentField.disabled" />
        </el-form-item>

        <!-- 选择器类型的选项配置 -->
        <el-form-item v-if="isSelectType(currentField.type)" label="选项配置">
          <div class="options-config">
            <div v-for="(option, idx) in currentField.options" :key="idx" class="option-item">
              <el-input v-model="option.label" placeholder="选项标签" />
              <el-input v-model="option.value" placeholder="选项值" />
              <el-button size="small" type="danger" :icon="Delete" @click="removeOption(idx)" />
            </div>
            <el-button size="small" @click="addOption"> 添加选项 </el-button>
          </div>
        </el-form-item>

        <!-- 数字类型的配置 -->
        <template v-if="currentField.type === 'number'">
          <el-form-item label="最小值">
            <el-input-number v-model="currentField.min" :controls="false" />
          </el-form-item>
          <el-form-item label="最大值">
            <el-input-number v-model="currentField.max" :controls="false" />
          </el-form-item>
          <el-form-item label="步长">
            <el-input-number v-model="currentField.step" :min="0.01" :controls="false" />
          </el-form-item>
        </template>

        <!-- 文本域的行数配置 -->
        <el-form-item v-if="currentField.type === 'textarea'" label="行数">
          <el-input-number v-model="currentField.rows" :min="1" :max="20" />
        </el-form-item>

        <!-- 日期类型的格式配置 -->
        <template v-if="isDateType(currentField.type)">
          <el-form-item label="值格式">
            <el-input v-model="currentField.valueFormat" placeholder="如：YYYY-MM-DD" />
          </el-form-item>
          <el-form-item label="显示格式">
            <el-input v-model="currentField.format" placeholder="如：YYYY-MM-DD" />
          </el-form-item>
        </template>
      </el-form>
    </div>

    <template #footer>
      <el-button @click="closeFieldConfig">取消</el-button>
      <el-button type="primary" @click="saveFieldConfig">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, nextTick, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Setting, Delete } from '@element-plus/icons-vue';
defineOptions({
  name: 'CustomFieldBuilder',
});
/**
 * 字段配置接口
 */
interface FieldConfig {
  id: string;
  type: string;
  key: string;
  label?: string;
  placeholder?: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;
  options?: Array<{ label: string; value: any }>;
  min?: number;
  max?: number;
  step?: number;
  rows?: number;
  valueFormat?: string;
  format?: string;
  defaultValue?: any;
  [key: string]: any;
}

/**
 * 组件属性
 */
interface Props {
  modelValue?: FieldConfig[];
  disabled?: boolean;
  showValidation?: boolean;
  showConfig?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  showValidation: false,
  showConfig: true,
});

const emit = defineEmits<{
  'update:modelValue': [value: FieldConfig[]];
}>();

// 字段列表
const fields = ref<FieldConfig[]>([]);

// 字段值
const fieldValues = ref<Record<string, any>>({});

// 字段配置弹窗
const configDialogVisible = ref(false);
const currentField = ref<FieldConfig | null>(null);
const currentFieldIndex = ref(-1);

// 配置JSON字符串
const configJsonString = ref('');

// 字段类型选项
const fieldTypes = [
  { label: '文本输入', value: 'string' },
  { label: '文本域', value: 'textarea' },
  { label: '数字输入', value: 'number' },
  { label: '密码输入', value: 'password' },
  { label: '单选下拉', value: 'select' },
  { label: '多选下拉', value: 'multiSelect' },
  { label: '开关', value: 'switch' },
  { label: '单选框组', value: 'radio' },
  { label: '复选框组', value: 'checkbox' },
  { label: '日期选择', value: 'date' },
  { label: '日期时间', value: 'datetime' },
  { label: '日期范围', value: 'daterange' },
  { label: '时间选择', value: 'time' },
  { label: '评分', value: 'rate' },
  { label: '滑块', value: 'slider' },
  { label: '颜色选择', value: 'color' },
  { label: '数组字段', value: 'array' },
];

/**
 * 获取字段组件
 */
const getFieldComponent = (type: string) => {
  const componentMap: Record<string, string> = {
    string: 'el-input',
    textarea: 'el-input',
    number: 'el-input-number',
    password: 'el-input',
    select: 'el-select',
    multiSelect: 'el-select',
    switch: 'el-switch',
    radio: 'el-radio-group',
    checkbox: 'el-checkbox-group',
    date: 'el-date-picker',
    datetime: 'el-date-picker',
    daterange: 'el-date-picker',
    time: 'el-time-picker',
    rate: 'el-rate',
    slider: 'el-slider',
    color: 'el-color-picker',
  };
  return componentMap[type] || 'el-input';
};

/**
 * 获取字段属性
 */
const getFieldProps = (field: FieldConfig) => {
  const baseProps: any = {
    placeholder: field.placeholder,
    disabled: field.disabled,
  };

  switch (field.type) {
    case 'textarea':
      return { ...baseProps, type: 'textarea', rows: field.rows || 4 };
    case 'password':
      return { ...baseProps, type: 'password', showPassword: true };
    case 'number':
      return { ...baseProps, min: field.min, max: field.max, step: field.step };
    case 'select':
    case 'multiSelect':
      return {
        ...baseProps,
        multiple: field.type === 'multiSelect',
        clearable: true,
      };
    case 'date':
      return { ...baseProps, type: 'date', valueFormat: field.valueFormat, format: field.format };
    case 'datetime':
      return { ...baseProps, type: 'datetime', valueFormat: field.valueFormat };
    case 'daterange':
      return { ...baseProps, type: 'daterange', valueFormat: field.valueFormat };
    case 'time':
      return { ...baseProps, valueFormat: 'HH:mm:ss' };
    case 'slider':
      return { ...baseProps, min: field.min || 0, max: field.max || 100, step: field.step || 1 };
    default:
      return baseProps;
  }
};

/**
 * 判断是否为选择器类型
 */
const isSelectType = (type: string) => {
  return ['select', 'multiSelect', 'radio', 'checkbox'].includes(type);
};

/**
 * 判断是否为日期类型
 */
const isDateType = (type: string) => {
  return ['date', 'datetime', 'daterange', 'time'].includes(type);
};

/**
 * 添加字段
 */
const addField = () => {
  // 生成不重复的key
  const generateUniqueKey = () => {
    const existingKeys = fields.value.map(field => field.key);
    let counter = 1;
    let newKey = `field_${counter}`;

    while (existingKeys.includes(newKey)) {
      counter++;
      newKey = `field_${counter}`;
    }

    return newKey;
  };

  const newField: FieldConfig = {
    id: `field_${Date.now()}`,
    type: 'string',
    key: generateUniqueKey(),
    label: '',
    placeholder: '请输入',
    required: false,
    disabled: false,
  };

  fields.value.push(newField);
  fieldValues.value[newField.key] = getDefaultValue(newField.type);
};

/**
 * 获取字段类型的默认值
 */
const getDefaultValue = (type: string) => {
  switch (type) {
    case 'number':
      return 0;
    case 'switch':
      return false;
    case 'multiSelect':
    case 'checkbox':
      return [];
    case 'rate':
      return 0;
    case 'slider':
      return 0;
    case 'array':
      return [];
    default:
      return '';
  }
};

/**
 * 删除字段
 */
const removeField = (index: number) => {
  const field = fields.value[index];
  if (field) {
    delete fieldValues.value[field.key];
    fields.value.splice(index, 1);
  }
};

/**
 * 更新字段Label
 */
const updateFieldLabel = (index: number, newLabel: string) => {
  const field = fields.value[index];
  const oldLabel = field.label;

  // 更新字段配置中的key
  field.label = newLabel;

  // 如果有旧的值，需要迁移到新的key
  if (oldLabel && fieldValues.value[oldLabel] !== undefined) {
    fieldValues.value[newLabel] = fieldValues.value[oldLabel];
    delete fieldValues.value[oldLabel];
  }
};

/**
 * 打开字段配置
 */
const openFieldConfig = (index: number) => {
  currentFieldIndex.value = index;
  currentField.value = JSON.parse(JSON.stringify(fields.value[index]));

  // 确保选择器类型有options数组
  if (isSelectType(currentField.value!.type) && !currentField.value!.options) {
    currentField.value!.options = [{ label: '选项1', value: 'option1' }];
  }

  configDialogVisible.value = true;
};

/**
 * 关闭字段配置
 */
const closeFieldConfig = () => {
  configDialogVisible.value = false;
  currentField.value = null;
  currentFieldIndex.value = -1;
};

/**
 * 保存字段配置
 */
const saveFieldConfig = () => {
  if (currentField.value && currentFieldIndex.value >= 0) {
    const oldKey = fields.value[currentFieldIndex.value].key;
    const newKey = currentField.value.key;

    // 如果key发生变化，需要更新fieldValues
    if (oldKey !== newKey) {
      const oldValue = fieldValues.value[oldKey];
      delete fieldValues.value[oldKey];
      fieldValues.value[newKey] = oldValue || getDefaultValue(currentField.value.type);
    }

    fields.value[currentFieldIndex.value] = { ...currentField.value };
    closeFieldConfig();
    ElMessage.success('字段配置已保存');
  }
};

/**
 * 字段类型变化处理
 */
const onTypeChange = () => {
  if (currentField.value) {
    // 重置类型相关的配置
    delete currentField.value.options;
    delete currentField.value.min;
    delete currentField.value.max;
    delete currentField.value.step;
    delete currentField.value.rows;
    delete currentField.value.valueFormat;
    delete currentField.value.format;

    // 根据新类型设置默认配置
    if (isSelectType(currentField.value.type)) {
      currentField.value.options = [{ label: '选项1', value: 'option1' }];
    }

    if (currentField.value.type === 'number') {
      currentField.value.min = 0;
      currentField.value.max = 100;
      currentField.value.step = 1;
    }

    if (currentField.value.type === 'textarea') {
      currentField.value.rows = 4;
    }

    if (isDateType(currentField.value.type)) {
      currentField.value.valueFormat = 'YYYY-MM-DD';
      currentField.value.format = 'YYYY-MM-DD';
    }
  }
};

/**
 * 添加选项
 */
const addOption = () => {
  if (currentField.value && currentField.value.options) {
    currentField.value.options.push({
      label: `选项${currentField.value.options.length + 1}`,
      value: `option${currentField.value.options.length + 1}`,
    });
  }
};

/**
 * 删除选项
 */
const removeOption = (index: number) => {
  if (currentField.value && currentField.value.options && currentField.value.options.length > 1) {
    currentField.value.options.splice(index, 1);
  }
};

/**
 * 清空所有
 */
const clearAll = async () => {
  try {
    await ElMessageBox.confirm('确定要清空所有字段吗？', '确认', {
      type: 'warning',
    });

    fields.value = [];
    fieldValues.value = {};
    ElMessage.success('已清空所有字段');
  } catch {
    // 用户取消
  }
};

/**
 * 监听字段变化，直接输出字段数组
 */
watch(
  fields,
  newFields => {
    emit('update:modelValue', [...newFields]);
  },
  { deep: true }
);

/**
 * 监听外部modelValue变化，更新内部字段配置
 */
watch(
  () => props.modelValue,
  newValue => {
    console.log('构建器字段发生变化', newValue);
    if (newValue && Array.isArray(newValue)) {
      // 避免递归更新，比较字段数组是否真正发生变化
      const hasChanged =
        newValue.length !== fields.value.length ||
        newValue.some((field, index) => {
          const currentField = fields.value[index];
          return !currentField || JSON.stringify(field) !== JSON.stringify(currentField);
        });

      if (hasChanged) {
        fields.value = [...newValue];
        // 根据字段配置初始化字段值
        const newFieldValues: Record<string, any> = {};
        newValue.forEach(field => {
          // 对于array类型字段，需要特殊处理defaultValue
          if (field.type === 'array' && field.defaultValue && Array.isArray(field.defaultValue)) {
            // 如果defaultValue是字段配置数组（包含type、key等字段配置属性），则初始化为空数组，避免递归问题
            if (
              field.defaultValue.length > 0 &&
              typeof field.defaultValue[0] === 'object' &&
              field.defaultValue[0].hasOwnProperty('type') &&
              field.defaultValue[0].hasOwnProperty('key')
            ) {
              newFieldValues[field.key] = [];
            } else {
              newFieldValues[field.key] = field.defaultValue;
            }
          } else {
            // 优先使用字段的defaultValue，否则使用类型默认值
            newFieldValues[field.key] =
              field.defaultValue !== undefined ? field.defaultValue : getDefaultValue(field.type);
          }
        });
        fieldValues.value = newFieldValues;
        // 同步更新配置JSON字符串
        updateConfigJsonString();
      }
    } else {
      fields.value = [];
      addField();
    }
  },
  { immediate: true, deep: true }
);

/**
 * 监听字段值变化，将输入的值保存为字段的默认值
 */
watch(
  fieldValues,
  newValues => {
    // 将当前输入的值同步到字段配置的defaultValue中
    fields.value.forEach(field => {
      if (newValues[field.key] !== undefined) {
        field.defaultValue = newValues[field.key];
      }
    });
  },
  { deep: true }
);

/**
 * 更新配置JSON字符串
 */
const updateConfigJsonString = () => {
  try {
    configJsonString.value = JSON.stringify(fields.value, null, 2);
  } catch (error) {
    console.error('序列化配置失败:', error);
  }
};

/**
 * 处理配置JSON输入变化
 */
const onConfigJsonChange = (value: string) => {
  try {
    if (!value.trim()) {
      return;
    }

    const parsedConfig = JSON.parse(value);

    if (Array.isArray(parsedConfig)) {
      // 验证配置格式
      const isValidConfig = parsedConfig.every(field => field && typeof field === 'object' && field.key && field.type);

      if (isValidConfig) {
        fields.value = [...parsedConfig];

        // 根据新配置初始化字段值
        const newFieldValues: Record<string, any> = {};
        parsedConfig.forEach(field => {
          newFieldValues[field.key] =
            field.defaultValue !== undefined ? field.defaultValue : getDefaultValue(field.type);
        });
        fieldValues.value = newFieldValues;

        ElMessage.success('配置已更新');
      } else {
        ElMessage.error('配置格式不正确，请检查字段是否包含必要的key和type属性');
      }
    } else {
      ElMessage.error('配置必须是数组格式');
    }
  } catch (error) {
    // JSON解析错误时不显示错误信息，允许用户继续编辑
    console.warn('JSON解析失败:', error);
  }
};

// 监听字段变化，同步更新配置JSON字符串
watch(
  fields,
  () => {
    updateConfigJsonString();
  },
  { deep: true, immediate: true }
);

/**
 * 从JSON字符串或普通字符串生成字段配置
 * @param input - JSON格式字符串或普通字符串
 */
const generateConfigFromString = (input: string) => {
  try {
    // 尝试解析为JSON
    const parsedData = JSON.parse(input);

    if (typeof parsedData === 'object' && parsedData !== null) {
      // 如果是对象，将key作为label生成字段配置
      const newFields: FieldConfig[] = Object.keys(parsedData).map((key, index) => {
        const value = parsedData[key];
        let fieldType = 'string';

        // 根据值的类型推断字段类型
        if (typeof value === 'number') {
          fieldType = 'number';
        } else if (typeof value === 'boolean') {
          fieldType = 'switch';
        } else if (Array.isArray(value)) {
          fieldType = 'select';
        } else if (typeof value === 'string' && value.length > 50) {
          fieldType = 'textarea';
        }

        const fieldConfig: FieldConfig = {
          id: `field_${Date.now()}_${index}`,
          key: key,
          label: key, // 使用key作为label
          type: fieldType,
          placeholder: `请输入${key}`,
          required: false,
          defaultValue: value,
        };

        // 如果是数组类型，生成选项
        if (Array.isArray(value)) {
          fieldConfig.options = value.map((item, idx) => ({
            label: String(item),
            value: String(item),
          }));
        }

        return fieldConfig;
      });

      // 更新字段配置
      fields.value = newFields;

      // 初始化字段值
      const newFieldValues: Record<string, any> = {};
      newFields.forEach(field => {
        newFieldValues[field.key] = field.defaultValue !== undefined ? field.defaultValue : getDefaultValue(field.type);
      });
      fieldValues.value = newFieldValues;

      ElMessage.success(`成功生成${newFields.length}个字段配置`);
      return newFields;
    } else {
      throw new Error('解析的数据不是对象格式');
    }
  } catch (error) {
    // 如果JSON解析失败，当作普通字符串处理
    console.warn('JSON解析失败，当作普通字符串处理:', error);

    // 将字符串按行分割，每行作为一个字段
    const lines = input.split('\n').filter(line => line.trim());
    const newFields: FieldConfig[] = lines.map((line, index) => {
      const trimmedLine = line.trim();
      return {
        id: `field_${Date.now()}_${index}`,
        key: `field_${index + 1}`,
        label: trimmedLine, // 使用行内容作为label
        type: 'string',
        placeholder: `请输入${trimmedLine}`,
        required: false,
        defaultValue: '',
      };
    });

    if (newFields.length > 0) {
      // 更新字段配置
      fields.value = newFields;

      // 初始化字段值
      const newFieldValues: Record<string, any> = {};
      newFields.forEach(field => {
        newFieldValues[field.key] = getDefaultValue(field.type);
      });
      fieldValues.value = newFieldValues;

      ElMessage.success(`成功生成${newFields.length}个字段配置`);
      return newFields;
    } else {
      ElMessage.error('输入内容为空或格式不正确');
      return [];
    }
  }
};

// 对外暴露方法
defineExpose({
  generateConfigFromString,
});

// 如果没有外部配置传入且显示配置面板，初始化一个默认字段
if ((!props.modelValue || props.modelValue.length === 0) && props.showConfig) {
  addField();
}
</script>

<style lang="scss" scoped>
.custom-field-builder {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 12px;
  background-color: #fff;
}

.field-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.field-item {
  // 移除额外的样式，保持简洁
}

.field-row {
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

.field-actions {
  display: flex;
  gap: 4px;
}

/* Array字段样式 */
.array-field {
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 12px;
  background-color: #fafafa;
}

.field-description {
  margin-top: 4px;
  color: #909399;
  font-size: 12px;
  line-height: 1.4;
}

.field-error {
  margin-top: 8px;
  color: #f56c6c;
  font-size: 12px;
}

.add-field {
  margin-bottom: 16px;
}

.config-input {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #ebeef5;
  overflow: hidden;
  .el-form-item {
    margin-bottom: 0;
  }

  .el-textarea {
    font-family: 'Courier New', Consolas, monospace;
    font-size: 12px;
  }
}

.field-config {
  .options-config {
    .option-item {
      display: flex;
      gap: 8px;
      margin-bottom: 8px;
      align-items: center;
    }
  }
}
</style>
