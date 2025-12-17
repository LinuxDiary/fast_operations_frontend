<template>
  <div class="form-builder">
    <!-- 简化头部工具栏 -->
    <div class="builder-header">
      <div class="mode-switch">
        <el-radio-group v-model="editMode" size="small">
          <el-radio-button value="config">配置模式</el-radio-button>
          <el-radio-button value="visual">可视化模式</el-radio-button>
        </el-radio-group>
      </div>
      <div class="header-actions">
        <el-button size="small" type="primary" @click="addField" :disabled="props.disabled"> 添加字段 </el-button>
      </div>
    </div>

    <!-- 主要内容区域 -->
    <div class="builder-content">
      <!-- 配置模式 -->
      <div v-if="editMode === 'config'" class="config-mode">
        <el-input
          v-model="configString"
          type="textarea"
          :rows="3"
          placeholder="请输入配置字符串，例如：{name:string, age:number}"
          class="config-textarea"
          :disabled="props.disabled"
        />
      </div>

      <!-- 可视化模式 -->
      <div v-else class="visual-mode">
        <!-- 字段列表 -->
        <div class="fields-container">
          <div v-if="shouldShowEmptyState" class="empty-state">
            <div class="empty-text">暂无字段，点击添加字段开始构建表单</div>
          </div>
          <div v-else class="fields-list">
            <AnalysisComponent
              v-model="formData"
              :typeObj="parsedTypeObj"
              :disabled="props.disabled"
              :key="analysisKey"
              :builderMode="true"
              :showActions="false"
              :fieldIndex="-1"
              :params="params"
              @edit="editField"
              @delete="deleteField"
            />
          </div>
        </div>
      </div>

      <!-- 底部功能按钮 -->
    </div>
    <div class="builder-footer">
      <el-button size="small" @click="openTypeAnalysis" :icon="DocumentAdd" :disabled="props.disabled">
        类型解析
      </el-button>
      <el-button size="small" @click="openVisualConfig" :icon="Setting" :disabled="props.disabled">
        可视化编辑
      </el-button>
      <el-button size="small" @click="openPreview" :icon="View"> 预览 </el-button>
    </div>

    <!-- 字段编辑弹窗 -->
    <FieldEditDialog v-model="editDialogVisible" @save="handleFieldSave" ref="fieldEditDialogRef" />

    <!-- 类型解析弹窗 -->
    <AnalysisType ref="analysisTypeRef" @close="handleTypeAnalysisClose" />

    <!-- 可视化配置弹窗 -->
    <VisualConfigDialog ref="visualConfigDialogRef" @close="handleVisualConfigClose" />

    <!-- 预览弹窗 -->
    <PreviewComponent ref="previewComponentRef" />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import { DocumentAdd, Setting, View } from '@element-plus/icons-vue';
import type { FieldConfig } from '../utils/types';
import { parseConfigString, generateConfigString, createDefaultCustomParams } from '../utils';
import TypeParser from '../utils/analysis';
import FieldEditDialog from './config-dialog/FieldEditDialog.vue';
import AnalysisType from '../components/type-analysis/index.vue';
import VisualConfigDialog from './config-dialog/index.vue';
import PreviewComponent from '../components/preview/index.vue';
import AnalysisComponent from '../renderer/analysis/index.vue';

interface Props {
  modelValue?: string;
  disabled?: boolean;
  params?: any[];
  content?: any;
}

interface Emits {
  'update:modelValue': [value: string];
  'update:content': [value: any];
  change;
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  content: () => ({}),
});
const emit = defineEmits<Emits>();

// 基础状态
const editMode = ref<'config' | 'visual'>('visual');
const configString = ref('');
const fields = ref<FieldConfig[]>([]);
const editDialogVisible = ref(false);

// 组件引用
const fieldEditDialogRef = ref();
const analysisTypeRef = ref();
const visualConfigDialogRef = ref();
const previewComponentRef = ref();

// 防止循环更新的标志位
let isInternalUpdate = false;

// 将 TypeParser 结果转换为 FieldConfig 格式
const convertTypeObjToFields = (typeObj: any): FieldConfig[] => {
  if (typeObj.type === 'custom') {
    // 解析自定义配置格式
    try {
      const customConfig = JSON.parse(typeObj.name);
      if (customConfig.type === 'object' && customConfig.properties) {
        return [
          {
            key: '',
            type: 'custom',
            config: `<${typeObj.name}>`,
            properties: customConfig.properties,
            customParams: {
              type: 'object',
              properties: customConfig.properties,
            },
          },
        ];
      }
    } catch (error) {
      console.error('解析自定义配置失败:', error);
    }
  }

  // 处理其他类型
  return [
    {
      key: '',
      type: typeObj.type || 'string',
      customParams: createDefaultCustomParams(),
    },
  ];
};

// 双向绑定的配置字符串
const model = computed({
  get: () => {
    const value = props.modelValue;
    return value !== undefined ? value : '';
  },
  set: value => {
    if (!isInternalUpdate) {
      emit('update:modelValue', value || '');
    }
  },
});

// 检查是否是 TypeParser 格式
const isTypeParserFormat = computed(() => {
  const trimmed = configString.value.trim();
  return trimmed.startsWith('<') && trimmed.endsWith('>');
});

// // 解析后的类型对象（缓存结果）
// const parsedTypeObj = computed(() => {
//   try {
//     if (!configString.value.trim()) {
//       return { type: 'object', fields: [] }
//     }
//     const typeObj = TypeParser.parseType(configString.value)
//     console.log('typeObj',typeObj)
//     return typeObj
//   } catch (error) {
//     console.error('解析配置失败:', error)
//     return { type: 'object', fields: [] }
//   }
// })

// // 表单数据（基于解析结果生成）
// const formData = computed(() => {
//   try {
//     const aa = TypeParser.typeChange(parsedTypeObj.value)
//     console.log('aaaaaa',aa)
//     return aa
//   } catch (error) {
//     console.error('生成表单数据失败:', error)
//     return {}
//   }
// })
const parsedTypeObj = ref<any>({});
const formData = ref<any>({});
watch(
  () => configString.value,
  newValue => {
    try {
      if (editMode.value === 'visual') {
        parsedTypeObj.value = TypeParser.parseType(newValue);
        // formData.value = TypeParser.typeChange(parsedTypeObj.value);
        analysisKey.value++;
      }
    } catch (error) {
      console.error('解析配置失败:', error);
      parsedTypeObj.value = {};
      // formData.value = {};
    }
  }
);

watch(
  () => props.content,
  newVal => {
    if (newVal && JSON.stringify(newVal) !== JSON.stringify(formData.value)) {
      formData.value = newVal;
    }
  },
  { deep: true, immediate: true }
);

watch(
  formData,
  newVal => {
    emit('update:content', newVal);
  },
  { deep: true }
);

// 判断是否显示空状态
const shouldShowEmptyState = computed(() => {
  const hasConfig = configString.value.trim();
  const hasFields = fields.value.length > 0;

  if (!hasConfig && !hasFields) {
    return true;
  }

  if (hasConfig && isTypeParserFormat.value) {
    const typeObj = parsedTypeObj.value;
    return !typeObj || Object.keys(typeObj).length === 0;
  }

  if (hasConfig && !isTypeParserFormat.value && !hasFields) {
    return true;
  }

  return false;
});

// 获取构建器类型对象（直接返回计算属性结果）
const getBuilderTypeObj = () => parsedTypeObj.value;

// 解析配置字符串到字段数组
const parseConfigToFields = () => {
  try {
    if (configString.value.trim()) {
      const config = configString.value.trim();

      if (isTypeParserFormat.value) {
        // TypeParser 格式：转换为 FieldConfig 格式
        const typeObj = parsedTypeObj.value;
        const newFields = convertTypeObjToFields(typeObj);
        if (JSON.stringify(newFields) !== JSON.stringify(fields.value)) {
          fields.value = newFields;
        }
      } else {
        // 原有格式：直接解析
        const newFields = parseConfigString(configString.value);
        if (JSON.stringify(newFields) !== JSON.stringify(fields.value)) {
          fields.value = newFields;
        }
      }
    } else {
      if (fields.value.length > 0) {
        fields.value = [];
      }
    }
  } catch (error) {
    console.error('解析配置失败:', error);
    ElMessage.error('配置格式错误，请检查配置字符串');
    fields.value = [];
  }
};

// 从字段数组生成配置字符串
const generateConfigFromFields = () => {
  if (isInternalUpdate) return;

  try {
    isInternalUpdate = true;
    const newConfig = generateConfigString(fields.value);
    console.log('generateConfigFromFields - fields:', fields.value, 'newConfig:', newConfig);
    if (newConfig !== configString.value) {
      console.log('updating configString from', configString.value, 'to', newConfig);
      configString.value = newConfig;
    }
  } catch (error) {
    console.error('生成配置失败:', error);
    ElMessage.error('生成配置失败');
  } finally {
    nextTick(() => {
      isInternalUpdate = false;
    });
  }
};

// 监听外部传入的配置变化
watch(
  () => props.modelValue,
  newValue => {
    const normalizedValue = newValue !== undefined ? newValue : '';
    if (normalizedValue !== configString.value && !isInternalUpdate) {
      configString.value = normalizedValue;
      parseConfigToFields();
    }
  },
  { immediate: true }
);

// 监听配置字符串变化，同步到外部
watch(configString, newValue => {
  console.log('configString changed:', newValue, 'isInternalUpdate:', isInternalUpdate, 'model.value:', model.value);
  if (newValue !== model.value) {
    console.log('updating model.value to:', newValue);
    emit('change');
    // 直接更新model.value，让computed的set方法处理emit逻辑
    const oldIsInternalUpdate = isInternalUpdate;
    isInternalUpdate = false;
    model.value = newValue;
    isInternalUpdate = oldIsInternalUpdate;
  }
});

// 监听字段变化，生成配置字符串
watch(
  fields,
  () => {
    if (!isTypeParserFormat.value) {
      generateConfigFromFields();
    }
  },
  { deep: true }
);

// 获取字段类型的默认值
const getDefaultValueForFieldType = (type: string): any => {
  switch (type) {
    case 'string':
    case 'textarea':
    case 'password':
      return '';
    case 'number':
      return 0;
    case 'boolean':
    case 'switch':
      return false;
    case 'array':
      return [];
    case 'object':
    case 'custom':
      return {};
    case 'date':
    case 'datetime':
    case 'daterange':
    case 'datetimerange':
    case 'time':
      return null;
    case 'select':
    case 'multiSelect':
    case 'radio':
    case 'checkbox':
      return null;
    default:
      return '';
  }
};

const generateUniqueFieldKey = (baseKey?: string) => {
  const base = baseKey || '字段';
  let counter = 1;
  let newKey = `${base}${counter}`;

  // 如果基础键名已经包含数字，提取基础部分
  if (baseKey) {
    const match = baseKey.match(/^(.+?)(\d+)$/);
    if (match) {
      const basePart = match[1];
      counter = parseInt(match[2]) + 1;
      newKey = `${basePart}${counter}`;
    }
  }

  // 检查是否存在重复，如果重复则递增计数器
  while (fields.value.some(field => field.key === newKey)) {
    counter++;
    newKey = baseKey ? `${baseKey.replace(/\d+$/, '')}${counter}` : `字段${counter}`;
  }

  return newKey;
};

const addField = () => {
  editDialogVisible.value = true;
  fieldEditDialogRef.value?.open();
};

const editField = (index: number) => {
  const field = fields.value[index];
  editDialogVisible.value = true;
  fieldEditDialogRef.value?.open(field, index);
};

const deleteField = (index: number) => {
  fields.value.splice(index, 1);
  // 配置字符串会通过 watch 自动更新
};
const analysisKey = ref(0);
const handleFieldSave = (fieldData: { field: FieldConfig; index: number }) => {
  const field = { ...fieldData.field };

  // 处理字段标识
  if (fieldData.index < 0 && !field.key) {
    // 新增字段且没有标识
    if (fields.value.length > 0) {
      // 有其他字段时，需要为所有字段生成标识
      fields.value.forEach(existingField => {
        if (!existingField.key) {
          existingField.key = generateUniqueFieldKey();
        }
      });
      // 为新字段生成标识
      field.key = generateUniqueFieldKey();
    }
  } else if (field.key) {
    // 有字段标识时，检查是否重复
    const existingField = fields.value.find((f, index) => f.key === field.key && index !== fieldData.index);
    if (existingField) {
      field.key = generateUniqueFieldKey(field.key);
    }
  } else if (fieldData.index >= 0 && !field.key && fields.value.length > 1) {
    // 编辑现有字段，如果清空了标识且有多个字段，需要生成标识
    field.key = generateUniqueFieldKey();
  }

  // 更新字段数组
  if (fieldData.index >= 0) {
    fields.value[fieldData.index] = field;
  } else {
    fields.value.push(field);
  }

  // formData 会通过计算属性自动更新，无需手动处理
};

const openTypeAnalysis = () => {
  analysisTypeRef.value?.open();
};

const handleTypeAnalysisClose = (config?: string) => {
  if (config) {
    configString.value = config;
    parseConfigToFields();
  }
};

const openVisualConfig = () => {
  visualConfigDialogRef.value?.open(configString.value);
};

const handleVisualConfigClose = (config?: string) => {
  if (config) {
    configString.value = config;
    parseConfigToFields();
  }
};

const openPreview = () => {
  previewComponentRef.value?.open(configString.value);
};
</script>

<style lang="scss" scoped>
.form-builder {
  display: flex;
  flex-direction: column;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  background: white;
  // min-height: 200px;
  max-height: 450px;
  overflow: auto;
}

/* 头部工具栏 */
.builder-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0px 12px;
  border-bottom: 1px solid #ebeef5;
  background: #fafafa;
  border-radius: 6px 6px 0 0;
}

.mode-switch {
  flex: 1;
}

.header-actions {
  display: flex;
  gap: 8px;
}

/* 主要内容区域 */
.builder-content {
  flex: 1;
  padding: 8px;
  overflow: auto;
  display: flex;
  flex-direction: column;
}

/* 配置模式 */
.config-mode {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.config-textarea {
  flex: 1;
  width: 100%;
}

.config-textarea :deep(.el-textarea__inner) {
  border-radius: 6px;
  font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
  font-size: 13px;
  line-height: 1.5;
  // resize: none;
  height: 100%;
}

/* 可视化模式 */
.visual-mode {
  flex: 1;
  display: flex;
  flex-direction: column;
}

/* 底部功能按钮 */
.builder-footer {
  display: flex;
  justify-content: center;
  gap: 6px;
  padding: 6px 8px;
  border-top: 1px solid #ebeef5;
  background: #fafafa;
  border-radius: 0 0 6px 6px;
}

.fields-container {
  flex: 1;
  overflow-y: auto;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background: white;
  min-height: 0;
}

.empty-state {
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-text {
  color: #909399;
  font-size: 14px;
  text-align: center;
}

.fields-list {
  padding: 8px;
}

/* TypeParser 格式的样式 */
.typeparser-field-wrapper {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background-color: #fafafa;

  .typeparser-content {
    flex: 1;
  }

  .typeparser-actions {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-left: auto;
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .builder-header {
    flex-direction: column;
    gap: 16px;
    padding: 16px;
  }

  .header-left {
    width: 100%;
  }

  .header-right {
    width: 100%;
    justify-content: flex-start;
  }

  .mode-switch {
    width: 100%;
  }

  .mode-switch :deep(.el-radio-group) {
    width: 100%;
  }

  .mode-switch :deep(.el-radio-button) {
    flex: 1;
  }

  .header-actions {
    width: 100%;
    justify-content: flex-start;
  }
}
</style>
