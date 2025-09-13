<template>
  <el-dialog
    v-model="visible"
    title="编辑字段"
    width="1200px"
    append-to-body
    :close-on-click-modal="false"
    class="field-edit-dialog"
  >
    <div class="field-edit-container">
      <div class="left-panel">
        <el-form :model="currentField" label-width="120px" class="field-edit-form">
          <!-- 基础配置 -->
          <div class="form-section basic-config">
            <h3 class="section-title">基础配置</h3>
            <div class="form-grid">
              <el-form-item label="字段标识" class="form-item">
                <el-input v-model="currentField.key" placeholder="字段标识（可选，留空时有特殊处理）" clearable />
              </el-form-item>
              <el-form-item label="字段类型" class="form-item">
                <el-select v-model="currentField.type" placeholder="请选择字段类型" clearable>
                  <el-option
                    v-for="option in fieldTypeOptions"
                    :key="option.value"
                    :label="option.label"
                    :value="option.value"
                  />
                </el-select>
              </el-form-item>
            </div>
          </div>

          <!-- 数组类型配置 -->
          <div v-if="currentField.type === 'array'" class="form-section array-config">
            <h3 class="section-title">数组配置</h3>
            <div class="form-grid">
              <el-form-item label="数组元素类型" class="form-item">
                <el-select v-model="currentField.arrayItemType" placeholder="请选择数组元素类型" clearable>
                  <el-option
                    v-for="option in arrayItemTypeOptions"
                    :key="option.value"
                    :label="option.label"
                    :value="option.value"
                  />
                </el-select>
              </el-form-item>
            </div>

            <!-- 数组元素为对象时的配置 -->
            <div v-if="currentField.arrayItemType === 'object'" class="config-subsection">
              <h4 class="subsection-title">对象属性配置</h4>
              <ObjectPropertiesEditor v-model="currentField.objectProps!" />
            </div>

            <!-- 数组元素为自定义时的配置 -->
            <div v-if="currentField.arrayItemType === 'custom'" class="config-subsection">
              <h4 class="subsection-title">自定义配置</h4>
              <el-form-item>
                <el-input
                  v-model="currentField.customConfig"
                  type="textarea"
                  :rows="5"
                  placeholder="请输入自定义字段的JSON Schema配置"
                  show-word-limit
                />
              </el-form-item>
            </div>
          </div>

          <!-- 对象类型配置 -->
          <div v-if="currentField.type === 'object'" class="form-section object-config">
            <h3 class="section-title">对象配置</h3>
            <ObjectPropertiesEditor v-model="currentField.objectProps!" />
          </div>

          <!-- 自定义类型配置 -->
          <div v-if="currentField.type === 'custom'" class="form-section custom-config">
            <h3 class="section-title">自定义字段配置</h3>
            <CustomFieldConfig v-model="currentField.customParams!" />
          </div>
        </el-form>
      </div>

      <div class="right-panel">
        <!-- 生成的配置预览 -->
        <div class="config-preview-panel">
          <div class="preview-header">
            <h3>配置预览</h3>
          </div>
          <div class="preview-content">
            <div v-if="currentField.type === 'object'" class="config-preview">
              <div class="config-label">对象配置预览:</div>
              <div class="config-text">{{ getObjectPropertiesString() }}</div>
            </div>
            <div v-else-if="currentField.type === 'custom'" class="config-preview">
              <div class="config-label">自定义字段配置预览:</div>
              <div class="config-text">{{ getCustomFieldConfigString() }}</div>
            </div>
            <div v-else class="config-preview">
              <div class="config-label">字段配置预览:</div>
              <div class="config-text">{{ currentField.key || '(未设置标识)' }}: {{ currentField.type }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose" size="large">
          <el-icon>
            <Close />
          </el-icon>
          取消
        </el-button>
        <el-button type="primary" @click="handleSave" size="large">
          <el-icon>
            <Check />
          </el-icon>
          保存字段
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { Close, Check } from '@element-plus/icons-vue';
import type { FieldConfig, CustomFieldParams, FormFieldConfig } from '../../utils/types';
import { FIELD_TYPE_OPTIONS, ARRAY_ITEM_TYPE_OPTIONS } from '../../utils/types';
import { createDefaultFieldConfig } from '../../utils';
import ObjectPropertiesEditor from './ObjectPropertiesEditor.vue';
import CustomFieldConfig from './CustomFieldConfig.vue';

// Props
interface Props {
  modelValue: boolean;
}

// Emits
interface Emits {
  'update:modelValue': [value: boolean];
  save: [data: { field: FieldConfig; index: number }];
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 响应式数据
const currentField = ref<FieldConfig>(createDefaultFieldConfig());
const editingIndex = ref(-1);

// 计算属性
const visible = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value),
});

const fieldTypeOptions = FIELD_TYPE_OPTIONS;
const arrayItemTypeOptions = ARRAY_ITEM_TYPE_OPTIONS;

/**
 * 打开编辑弹窗
 */
const open = (field?: FieldConfig, index = -1) => {
  if (field) {
    // 深拷贝字段配置
    currentField.value = {
      ...field,
      objectProps: field.objectProps ? [...field.objectProps] : [],
      customParams: field.customParams ? { ...field.customParams } : createDefaultFieldConfig().customParams,
    };
  } else {
    currentField.value = createDefaultFieldConfig();
  }
  editingIndex.value = index;
  // 不直接emit，让父组件控制visible状态
};

/**
 * 关闭弹窗
 */
const handleClose = () => {
  visible.value = false;
};

// 监听visible变化，当弹窗关闭时重置状态
watch(visible, newValue => {
  if (!newValue) {
    currentField.value = createDefaultFieldConfig();
    editingIndex.value = -1;
  }
});

/**
 * 保存字段
 */
const handleSave = () => {
  // 同步对象属性字符串
  if (currentField.value.type === 'object' && currentField.value.objectProps) {
    currentField.value.objectProperties = getObjectPropertiesString();
  }

  emit('save', { field: { ...currentField.value }, index: editingIndex.value });
  handleClose();
};

/**
 * 获取对象属性字符串
 */
const getObjectPropertiesString = (): string => {
  if (!currentField.value.objectProps || currentField.value.objectProps.length === 0) {
    return '';
  }

  const props = currentField.value.objectProps
    .filter(prop => prop.key && prop.type)
    .map(prop => `${prop.key}:${prop.type}`)
    .join(', ');

  return props;
};

/**
 * 获取自定义字段配置字符串
 */
const getCustomFieldConfigString = (): string => {
  if (!currentField.value.customParams) {
    return '{}';
  }

  const config = { ...currentField.value.customParams };

  // 如果是表单类型，保持数组格式
  if (config.type === 'object' && config.properties && Array.isArray(config.properties)) {
    // 清理properties数组中的空值字段
    const cleanProperties = config.properties
      .map(field => {
        const cleanField = { ...field };

        // 清理空值
        Object.keys(cleanField).forEach(key => {
          const value = cleanField[key as keyof FormFieldConfig];
          if (value === '' || value === null || value === undefined) {
            delete cleanField[key as keyof FormFieldConfig];
          }
        });

        return cleanField;
      })
      .filter(field => field.key || field.title || field.type); // 过滤掉完全空的字段

    const cleanConfig = { ...config, properties: cleanProperties };
    return JSON.stringify(cleanConfig, null, 2);
  }

  // 对于非表单类型，移除不需要的属性
  const cleanConfig = { ...config };
  delete cleanConfig.properties;

  // 清理空值
  Object.keys(cleanConfig).forEach(key => {
    const value = cleanConfig[key as keyof CustomFieldParams];
    if (value === '' || value === null || value === undefined || (Array.isArray(value) && value.length === 0)) {
      delete cleanConfig[key as keyof CustomFieldParams];
    }
  });

  return JSON.stringify(cleanConfig, null, 2);
};

// 暴露方法
defineExpose({
  open,
});
</script>

<style scoped>
/* 字段编辑弹窗样式 */
.field-edit-dialog {
  :deep(.el-dialog__header) {
    padding: 20px 24px 16px;
    border-bottom: 1px solid #ebeef5;
    background: linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%);
  }

  :deep(.el-dialog__title) {
    font-size: 18px;
    font-weight: 600;
    color: #303133;
  }

  :deep(.el-dialog__body) {
    padding: 20px 24px;
    max-height: 75vh;
    overflow: hidden;
    background: #fafbfc;
  }

  :deep(.el-dialog__footer) {
    padding: 16px 24px 20px;
    border-top: 1px solid #ebeef5;
    background: linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%);
  }

  .dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
  }

  .dialog-footer .el-button {
    min-width: 100px;
    font-weight: 500;
    border-radius: 6px;
    transition: all 0.3s ease;
  }

  .dialog-footer .el-button:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }

  .dialog-footer .el-button .el-icon {
    margin-right: 6px;
  }
}

/* 左右布局容器 */
.field-edit-container {
  display: flex;
  gap: 24px;
  height: 100%;
  max-height: calc(73vh - 40px);
}

.left-panel {
  flex: 1;
  overflow-y: auto;
  padding-right: 12px;
}

.right-panel {
  width: 350px;
  flex-shrink: 0;
}

/* 配置预览面板 */
.config-preview-panel {
  height: 100%;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%);
  display: flex;
  flex-direction: column;
}

.preview-header {
  padding: 16px 20px;
  border-bottom: 1px solid #ebeef5;
  background: linear-gradient(135deg, #f0f2f5 0%, #e8eaed 100%);
  border-radius: 8px 8px 0 0;
}

.preview-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 8px;
}

.preview-header h3::before {
  content: '👁️';
  font-size: 18px;
}

.preview-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}

.config-preview .config-label {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.config-preview .config-label::before {
  content: '⚙️';
  font-size: 16px;
}

.config-preview .config-text {
  font-family: 'Courier New', 'Monaco', 'Menlo', monospace;
  font-size: 12px;
  padding: 12px;
  border-radius: 6px;
  white-space: pre-wrap;
  word-break: break-all;
  border: 1px solid #e4e7ed;
  line-height: 1.5;
  background: rgba(255, 255, 255, 0.8);
  color: #606266;
}

/* 表单样式 */
.field-edit-form .form-section {
  margin-bottom: 24px;
  padding: 20px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%);
  transition: all 0.3s ease;
}

.field-edit-form .form-section:hover {
  border-color: #c6e2ff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
}

.field-edit-form .section-title {
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 8px;
}

.field-edit-form .section-title::before {
  content: '';
  width: 4px;
  height: 16px;
  background: linear-gradient(135deg, #409eff, #67c23a);
  border-radius: 2px;
}

.field-edit-form .form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.field-edit-form .form-item {
  margin-bottom: 0;
}

.field-edit-form .config-subsection {
  margin-top: 16px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 6px;
  border: 1px solid #ebeef5;
}

.field-edit-form .subsection-title {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 500;
  color: #606266;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .field-edit-dialog {
    width: 95% !important;
    margin: 0 auto;
  }

  .field-edit-dialog :deep(.el-dialog__body) {
    padding: 16px;
    max-height: 60vh;
  }

  .field-edit-container {
    flex-direction: column;
    gap: 16px;
  }

  .right-panel {
    width: 100%;
  }

  .form-section {
    padding: 16px;
  }

  .form-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .dialog-footer {
    flex-direction: column;
    gap: 8px;
  }

  .dialog-footer .el-button {
    width: 100%;
  }
}
</style>
