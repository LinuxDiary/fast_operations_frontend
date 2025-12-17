<script setup lang="ts">
// import analysisComponent from "../../components/analysisComponent/index.vue";
import { nextTick, watch, onMounted, ref, computed } from 'vue';
import customField from '../index.vue';
import {
  ElMessageBox,
  ElInput,
  ElInputNumber,
  ElSwitch,
  ElSelect,
  ElOption,
  ElDatePicker,
  ElTimePicker,
  ElRadio,
  ElRadioGroup,
  ElCheckbox,
  ElCheckboxGroup,
  ElRate,
  ElSlider,
  ElColorPicker,
} from 'element-plus';
import { Edit, Delete } from '@element-plus/icons-vue';
import { toCascaderOptionsFromGroups } from '../../utils/cascader';

defineOptions({
  name: 'AnalysisComponent',
});
const props = defineProps({
  typeObj: {
    type: Object,
    required: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  builderMode: {
    type: Boolean,
    default: false,
  },
  showActions: {
    type: Boolean,
    default: true,
  },
  fieldIndex: {
    type: Number,
    default: -1,
  },
  isBindVariable: {
    type: Boolean,
    default: false,
  },
  fieldGroups: {
    type: [Object, Array],
  },
  params: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(['edit', 'delete']);

const model = defineModel<any>();

// 先定义 typeChange 函数
const typeChange = (obj: any): any => {
  if (!obj || typeof obj !== 'object') {
    return '';
  }

  switch (obj.type) {
    case 'array':
      return obj.elementType ? [typeChange(obj.elementType)] : [];
    case 'object':
      const data: any = {};
      if (obj.fields && Array.isArray(obj.fields)) {
        for (let i = 0; i < obj.fields.length; i++) {
          const field = obj.fields[i];
          if (field && field.key && field.type) {
            data[field.key] = typeChange(field.type);
          }
        }
      }
      return data;
    case 'custom':
      try {
        // 如果是自定义对象类型，尝试解析其默认结构
        if (obj.name && obj.name.startsWith('{')) {
          const customConfig = JSON.parse(obj.name);
          if (customConfig.type === 'object' && Array.isArray(customConfig.properties)) {
            const customData: any = {};
            customConfig.properties.forEach((prop: any) => {
              // 递归处理
              if (prop.type === 'object' || prop.type === 'form' || prop.type === 'array') {
                customData[prop.key] = typeChange({
                  type: 'custom',
                  name: JSON.stringify({ type: prop.type, properties: prop.properties }),
                });
              } else {
                customData[prop.key] = typeChange({ type: prop.type });
              }
            });
            return customData;
          } else if (customConfig.default !== undefined) {
            return customConfig.default;
          }
        }
      } catch (e) {
        console.warn('Failed to parse custom default value', e);
      }
      return '';
    default:
      return '';
  }
};

const transformValueToChildren = (value: any): any[] | undefined => {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return Object.keys(value).map(key => {
      const children = transformValueToChildren(value[key]);
      return {
        label: key,
        value: key,
        children: children && children.length > 0 ? children : undefined,
      };
    });
  }
  return undefined;
};

const transformParamsToOptions = (params: any[]) => {
  return params.map(param => {
    const children = transformValueToChildren(param.param_value);
    return {
      label: param.param_key,
      value: param.param_key,
      children: children && children.length > 0 ? children : undefined,
    };
  });
};

const cascaderOption = computed<CascaderNode[]>(() => {
  if (props.params && props.params.length > 0) {
    return transformParamsToOptions(props.params);
  }

  const groups = props.fieldGroups as unknown as FieldGroupsTree;
  if (groups && typeof groups === 'object' && !Array.isArray(groups)) {
    const aa = toCascaderOptionsFromGroups(groups);
    console.log('aa', aa);
    return aa;
  }
  return [];
});

const fieldRadio = ref<any>({});
// 初始化对象类型的默认值
const initializeObjectDefault = () => {
  try {
    props.typeObj.fields?.forEach((item: any) => {
      fieldRadio.value[item.key] = 'component';
    });
  } catch (error) {
    console.log('error', error);
  }

  // 确保 model.value 是响应式的引用
  if (model.value === undefined) {
    // 如果 model.value 是 undefined，我们需要初始化它
    // 但是 defineModel 返回的是 ref，我们直接赋值即可
  }

  if (props.typeObj?.type === 'object') {
    // 如果 model.value 不是对象或者是数组，直接初始化
    if (
      model.value === undefined ||
      model.value === null ||
      typeof model.value !== 'object' ||
      Array.isArray(model.value)
    ) {
      const defaultObject = typeChange(props.typeObj);
      model.value = defaultObject;
    } else {
      // 如果已经是对象，检查是否需要添加缺失的字段
      const defaultObject = typeChange(props.typeObj);
      const currentValue = { ...model.value };
      let hasChanges = false;

      // 添加缺失的字段
      for (const key in defaultObject) {
        if (!(key in currentValue)) {
          currentValue[key] = defaultObject[key];
          hasChanges = true;
        }
      }

      // 只有在有变化时才更新 model.value
      if (hasChanges) {
        model.value = currentValue;
      }
    }
  } else if (props.typeObj?.type === 'array') {
    // 处理数组类型
    if (!Array.isArray(model.value)) {
      model.value = [];
    }
  } else {
    // 处理其他基础类型
    const isPrimitiveType = [
      'string',
      'password',
      'textarea',
      'number',
      'boolean',
      'select',
      'date',
      'datetime',
      'rate',
      'slider',
      'color',
    ].includes(props.typeObj?.type);

    // Check if model.value is an empty object which might happen when switching from other types or initialization
    if (
      model.value === undefined ||
      model.value === null ||
      (isPrimitiveType &&
        typeof model.value === 'object' &&
        !Array.isArray(model.value) &&
        Object.keys(model.value).length === 0)
    ) {
      model.value = typeChange(props.typeObj);
    }
  }
};

// 监听 typeObj 变化，自动初始化对象默认值
watch(
  () => props.typeObj,
  newTypeObj => {
    // console.log('newTypeObj', newTypeObj);
    if (newTypeObj && Object.keys(newTypeObj).length > 0) {
      initializeObjectDefault();
    }
  },
  { immediate: true, deep: true }
);

// 监听 model 变化，如果变为 undefined/null，尝试重新初始化
watch(
  () => model.value,
  newVal => {
    if (newVal === undefined || newVal === null) {
      initializeObjectDefault();
    }
  }
);

// 移除可能导致递归更新的 model 监听器
// 对象字段完整性检查已在 typeObj 变化时处理

// 组件挂载时也检查一次
onMounted(() => {
  initializeObjectDefault();
});

const addItem = async () => {
  if (!Array.isArray(model.value)) {
    model.value = [];
    await nextTick();
  }

  // 确保 elementType 存在
  if (props.typeObj && props.typeObj.elementType) {
    const newItem = typeChange(props.typeObj.elementType);
    console.log(model.value);
    model.value.push(newItem);
  } else {
    // 如果没有 elementType，添加默认值
    model.value.push('');
  }
};

const removeItem = (index: number) => {
  if (Array.isArray(model.value)) {
    model.value.splice(index, 1);
  }
};

const handleBatchAdd = () => {
  ElMessageBox.prompt('', '批量添加', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    showCancelButton: true,
    center: true,
    inputType: 'textarea',
    inputPlaceholder: '请输入',
  })
    .then(({ value }) => {
      if (value) {
        if (!Array.isArray(model.value)) {
          model.value = [];
        }
        model.value = model.value.concat(value.split(/\n/));
      }
    })
    .catch(() => false);
};

/**
 * 获取字段标签
 */
const getFieldLabel = (field: any) => {
  // 只有当字段有明确的 label 属性时才显示标签
  if (field.label) {
    return field.label + ':';
  }
  if (field.key) {
    return field.key + ':';
  }

  // 与其他组件逻辑一致：没有 label 就不显示标签
  return '';
};
const getRequiredMark = (field: any) => {
  try {
    const type = JSON.parse(field.type.name);
    return type.required;
  } catch {
    return '';
  }
};
/**
 * 检查是否是自定义对象配置格式
 */
const isCustomObjectConfig = (configStr: string) => {
  try {
    const config = JSON.parse(configStr);
    return config.type === 'object' && Array.isArray(config.properties);
  } catch {
    return false;
  }
};

/**
 * 获取自定义对象的字段配置
 */
const getCustomObjectFields = (configStr: string) => {
  try {
    const config = JSON.parse(configStr);
    if (config.type === 'object' && Array.isArray(config.properties)) {
      // const field = {
      //   type: 'object',
      //   fields: config.properties.map((prop: any) => ({
      //     type: 'custom',
      //     name: prop.properties
      //       ? JSON.stringify({ type: 'object', properties: prop.properties })
      //       : JSON.stringify({ type: prop.type }),
      //     key: prop.key,
      //   })),
      // };
      // return field;
      return config.properties.map((prop: any) => ({
        key: prop.key,
        label: prop.title || prop.key,
        type: getObjType(prop),
      }));
    }
  } catch {
    // 解析失败时返回空数组
  }
  return [];
};
const getObjType = prop => {
  if (prop.properties) {
    const type = {
      type: 'object',
      fields: prop.properties.map((item: any) => {
        return {
          key: item.key,
          type: {
            name: JSON.stringify({ type: item.type, properties: item.properties }),
            type: 'custom',
          },
        };
      }),
    };
    return type;
  }
  return { type: prop.type };
};

const getCascaderValue = (val: any): string[] => {
  if (Array.isArray(val)) {
    return val;
  }
  if (typeof val === 'string' && val.startsWith('{{') && val.endsWith('}}')) {
    return val.slice(2, -2).split('.');
  }
  return [];
};

const handleCascaderChange = (val: string[], key: string) => {
  if (val && val.length > 0) {
    model.value[key] = `{{${val.join('.')}}}`;
  } else {
    model.value[key] = undefined;
  }
};

const handleRadioChange = (val: string) => {
  console.log('val', val, props.fieldGroups);
};
</script>

<template>
  <div :class="{ 'builder-mode': builderMode }">
    <!-- 统一的字段容器，包含内容和操作按钮 -->
    <div class="field-container" :class="{ 'with-actions': builderMode && showActions }">
      <div class="field-content">
        <!-- 基础字段类型 -->
        <el-input v-if="typeObj.type === 'string'" :disabled="disabled" v-model="model" clearable />
        <el-input
          v-if="typeObj.type === 'password'"
          type="password"
          :disabled="disabled"
          v-model="model"
          show-password
          clearable
        />
        <el-input v-if="typeObj.type === 'textarea'" type="textarea" :disabled="disabled" v-model="model" clearable />
        <el-input-number v-if="typeObj.type === 'number'" :disabled="disabled" v-model="model" style="width: 100%" />
        <el-switch v-if="typeObj.type === 'switch'" :disabled="disabled" v-model="model" />
        <el-switch v-if="typeObj.type === 'boolean'" :disabled="disabled" v-model="model" />
        <el-select v-if="typeObj.type === 'select'" :disabled="disabled" v-model="model" clearable style="width: 100%">
          <el-option
            v-for="option in typeObj.options"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
        <el-select
          v-if="typeObj.type === 'multiSelect'"
          :disabled="disabled"
          v-model="model"
          multiple
          clearable
          style="width: 100%"
        >
          <el-option
            v-for="option in typeObj.options"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
        <el-date-picker
          v-if="typeObj.type === 'date'"
          :disabled="disabled"
          v-model="model"
          :editable="false"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="请选择日期"
          style="width: 100%"
        />
        <el-date-picker
          v-if="typeObj.type === 'datetime'"
          :disabled="disabled"
          v-model="model"
          :editable="false"
          type="datetime"
          value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="请选择日期时间"
          style="width: 100%"
        />
        <el-date-picker
          v-if="typeObj.type === 'daterange'"
          :disabled="disabled"
          v-model="model"
          :editable="false"
          type="daterange"
          value-format="YYYY-MM-DD"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          style="width: 100%"
        />
        <el-date-picker
          v-if="typeObj.type === 'datetimerange'"
          :disabled="disabled"
          v-model="model"
          :editable="false"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="请选择开始日期"
          end-placeholder="请选择结束日期"
          style="width: 100%"
        />
        <el-time-picker
          v-if="typeObj.type === 'time'"
          :disabled="disabled"
          v-model="model"
          value-format="HH:mm:ss"
          placeholder="请选择时间"
          style="width: 100%"
        />
        <el-radio-group v-if="typeObj.type === 'radio'" :disabled="disabled" v-model="model">
          <el-radio v-for="option in typeObj.options" :key="option.value" :label="option.value">{{
            option.label
          }}</el-radio>
        </el-radio-group>
        <el-checkbox-group v-if="typeObj.type === 'checkbox' && typeObj.multiple" :disabled="disabled" v-model="model">
          <el-checkbox v-for="option in typeObj.options" :key="option.value" :label="option.value">{{
            option.label
          }}</el-checkbox>
        </el-checkbox-group>
        <el-checkbox v-if="typeObj.type === 'checkbox' && !typeObj.multiple" :disabled="disabled" v-model="model">
          {{ typeObj.checkboxLabel || '选择' }}
        </el-checkbox>
        <el-rate
          v-if="typeObj.type === 'rate'"
          :disabled="disabled"
          v-model="model"
          :max="typeObj.max || 5"
          :show-text="typeObj.showText || false"
          :allow-half="typeObj.allowHalf || false"
        />
        <el-slider
          v-if="typeObj.type === 'slider'"
          :disabled="disabled"
          v-model="model"
          :min="typeObj.min || 0"
          :max="typeObj.max || 100"
          :step="typeObj.step || 1"
          :show-input="typeObj.showInput || false"
          style="width: 100%"
        />
        <el-color-picker
          v-if="typeObj.type === 'color'"
          :disabled="disabled"
          v-model="model"
          :show-alpha="typeObj.showAlpha || false"
          :predefine="typeObj.predefine"
        />

        <!-- 自定义类型 -->
        <div v-if="typeObj.type === 'custom'">
          <!-- 检查是否是对象配置格式 -->
          <div v-if="isCustomObjectConfig(typeObj.name)">
            <el-card :class="{ 'builder-card': builderMode }">
              <div style="margin-bottom: 20px" v-for="field in getCustomObjectFields(typeObj.name)" :key="field.key">
                <label v-if="getFieldLabel(field)" :class="{ 'builder-label': builderMode }">
                  {{ getFieldLabel(field) }}
                </label>
                <AnalysisComponent
                  v-if="field.key && field.type"
                  v-model="model[field.key]"
                  :disabled="disabled"
                  :typeObj="field.type"
                  :builderMode="builderMode"
                  :showActions="false"
                  :params="params"
                  :isBindVariable="isBindVariable"
                  :fieldGroups="fieldGroups"
                />
              </div>
            </el-card>
          </div>
          <!-- 其他自定义类型 -->
          <div v-else>
            <customField v-model="model" :config="typeObj.name" :disabled="disabled" />
          </div>
        </div>

        <!-- 对象类型 -->
        <div v-if="typeObj.type === 'object'">
          <el-card :class="{ 'builder-card': builderMode }">
            <div style="margin-bottom: 20px" v-for="(field, index) in typeObj.fields" :key="field.key">
              <div class="object-field-wrapper" :class="{ 'with-actions': builderMode }">
                <div class="object-field-content">
                  <label v-if="getFieldLabel(field)" :class="{ 'builder-label': builderMode }">
                    <span v-if="getRequiredMark(field)" class="required-mark">*</span>
                    {{ getFieldLabel(field) }}

                    <el-radio-group
                      v-if="isBindVariable"
                      @change="handleRadioChange"
                      v-model="fieldRadio[field.key]"
                      style="margin-left: 10px"
                    >
                      <el-radio label="component">组件</el-radio>
                      <el-radio label="variable">绑定变量</el-radio>
                    </el-radio-group>
                  </label>
                  <template v-if="fieldRadio[field.key] === 'component'">
                    <AnalysisComponent
                      v-if="field.key && field.type"
                      v-model="model[field.key]"
                      :disabled="disabled"
                      :typeObj="field.type"
                      :builderMode="builderMode"
                      :showActions="false"
                      :params="params"
                      :isBindVariable="isBindVariable"
                      :fieldGroups="fieldGroups"
                    />
                  </template>
                  <template v-else>
                    <!-- <el-input v-model="model[field.key]" placeholder="请输入变量名" style="width: 100%" /> -->
                    <el-cascader
                      :model-value="getCascaderValue(model[field.key])"
                      @change="val => handleCascaderChange(val, field.key)"
                      :options="cascaderOption"
                      :props="{
                        checkStrictly: true,
                      }"
                      placeholder="请选择"
                      style="width: 100%"
                    />
                  </template>
                </div>
                <!-- 每个对象字段的操作按钮 -->
                <div v-if="builderMode" class="object-field-actions">
                  <el-button size="small" @click="emit('edit', index)" :icon="Edit" circle :disabled="disabled" />
                  <el-button
                    size="small"
                    @click="emit('delete', index)"
                    type="danger"
                    :icon="Delete"
                    circle
                    :disabled="disabled"
                  />
                </div>
              </div>
            </div>
          </el-card>
        </div>

        <!-- 数组类型 -->
        <div v-if="typeObj.type === 'array'">
          <el-card :class="{ 'builder-card': builderMode }">
            <div class="array-header" style="margin-bottom: 16px">
              <el-button size="small" type="primary" @click="addItem" :disabled="disabled">添加项</el-button>
              <el-button size="small" @click="handleBatchAdd" :disabled="disabled">批量添加</el-button>
            </div>
            <div v-for="(item, index) in model" :key="index" class="array-item">
              <div class="array-item-content">
                <AnalysisComponent
                  v-model="model[index]"
                  :disabled="disabled"
                  :typeObj="typeObj.elementType"
                  :builderMode="builderMode"
                  :showActions="false"
                  :params="params"
                  :isBindVariable="isBindVariable"
                  :fieldGroups="fieldGroups"
                />
              </div>
              <el-button
                size="small"
                type="danger"
                @click="removeItem(index)"
                :icon="Delete"
                circle
                style="margin-left: 10px"
                :disabled="disabled"
              />
            </div>
          </el-card>
        </div>
      </div>

      <!-- 顶层字段的操作按钮 -->
      <div v-if="builderMode && showActions && fieldIndex >= 0" class="field-actions">
        <el-button size="small" @click="emit('edit', fieldIndex)" :icon="Edit" circle :disabled="disabled" />
        <el-button
          size="small"
          @click="emit('delete', fieldIndex)"
          type="danger"
          :icon="Delete"
          circle
          :disabled="disabled"
        />
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.item-list {
  margin-bottom: 10px;
  padding-bottom: 10px;
  // border-bottom: 1px dashed #999;
}

.item-list:last-child {
  border-bottom: none;
}

// Builder 模式样式
.builder-mode {
  .builder-card {
    border: 1px dashed #409eff;
    background-color: #f8f9fa;

    :deep(.el-card__body) {
      padding: 12px;
    }
  }

  .builder-label {
    color: #409eff;
    font-weight: 500;
    font-size: 13px;
  }

  // 统一的字段容器样式
  .field-container {
    position: relative;

    &.with-actions {
      padding: 12px;
      border: 1px dashed #e4e7ed;
      border-radius: 6px;
      background-color: #fafafa;
      margin-bottom: 8px;

      &:hover {
        border-color: #409eff;
        background-color: #f0f9ff;

        .field-actions {
          opacity: 1;
        }
      }
    }

    .field-content {
      width: 100%;
    }

    .field-actions {
      position: absolute;
      top: 8px;
      right: 8px;
      display: flex;
      gap: 4px;
      opacity: 0.7;
      transition: opacity 0.2s ease;
      z-index: 10;

      .el-button {
        width: 24px;
        height: 24px;
        padding: 0;

        :deep(.el-icon) {
          font-size: 12px;
        }
      }
    }

    // 对象字段的样式
    .object-field-wrapper {
      position: relative;

      &.with-actions {
        padding: 8px 12px;
        border: 1px dashed #e4e7ed;
        border-radius: 4px;
        background-color: #fafafa;
        margin-bottom: 8px;

        &:hover {
          border-color: #409eff;
          background-color: #f0f9ff;

          .object-field-actions {
            opacity: 1;
          }
        }
      }

      .object-field-content {
        width: 100%;
        padding-right: 60px; // 为按钮留出空间
      }

      .object-field-actions {
        position: absolute;
        top: 8px;
        right: 8px;
        display: flex;
        gap: 4px;
        opacity: 0.7;
        transition: opacity 0.2s ease;
        z-index: 10;

        .el-button {
          width: 24px;
          height: 24px;
          padding: 0;

          :deep(.el-icon) {
            font-size: 12px;
          }
        }
      }
    }
  }
}

.required-mark {
  color: red;
}

.array-item {
  display: flex;
  align-items: center;
  margin-bottom: 10px;

  .array-item-content {
    flex: 1;
  }
}
</style>
