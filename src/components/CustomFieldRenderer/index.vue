<template>
  <div class="custom-field-renderer">
    <div v-if="parsedFields.length === 0" class="empty-state">
      <el-empty description="暂无字段配置" />
    </div>
    
    <div v-else class="field-list">
      <div v-for="field in parsedFields" :key="field.key" class="field-item">
        <div class="field-label">
          <label v-if="field.label">{{ field.label }}：</label>
          <span v-if="field.required" class="required">*</span>
        </div>
        
        <div class="field-control">
          <!-- 文本输入 -->
          <el-input 
            v-if="field.type === 'string'"
            v-model="formData[field.key]"
            :placeholder="field.placeholder"
            :disabled="field.disabled || disabled"
            clearable
            @blur="validateField(field)"
          />
          
          <!-- 文本域 -->
          <el-input 
            v-else-if="field.type === 'textarea'"
            v-model="formData[field.key]"
            type="textarea"
            :placeholder="field.placeholder"
            :disabled="field.disabled || disabled"
            :rows="field.rows || 4"
            clearable
            @blur="validateField(field)"
          />
          
          <!-- 数字输入 -->
          <el-input-number 
            v-else-if="field.type === 'number'"
            v-model="formData[field.key]"
            :placeholder="field.placeholder"
            :disabled="field.disabled || disabled"
            :min="field.min"
            :max="field.max"
            :step="field.step || 1"
            style="width: 100%"
            @blur="validateField(field)"
          />
          
          <!-- 密码输入 -->
          <el-input 
            v-else-if="field.type === 'password'"
            v-model="formData[field.key]"
            type="password"
            :placeholder="field.placeholder"
            :disabled="field.disabled || disabled"
            show-password
            clearable
            @blur="validateField(field)"
          />
          
          <!-- 单选下拉 -->
          <el-select 
            v-else-if="field.type === 'select'"
            v-model="formData[field.key]"
            :placeholder="field.placeholder"
            :disabled="field.disabled || disabled"
            clearable
            style="width: 100%"
            @change="validateField(field)"
          >
            <el-option 
              v-for="option in field.options" 
              :key="option.value" 
              :label="option.label" 
              :value="option.value"
            />
          </el-select>
          
          <!-- 多选下拉 -->
          <el-select 
            v-else-if="field.type === 'multiSelect'"
            v-model="formData[field.key]"
            :placeholder="field.placeholder"
            :disabled="field.disabled || disabled"
            multiple
            clearable
            style="width: 100%"
            @change="validateField(field)"
          >
            <el-option 
              v-for="option in field.options" 
              :key="option.value" 
              :label="option.label" 
              :value="option.value"
            />
          </el-select>
          
          <!-- 开关 -->
          <el-switch 
            v-else-if="field.type === 'switch'"
            v-model="formData[field.key]"
            :disabled="field.disabled || disabled"
            @change="validateField(field)"
          />
          
          <!-- 单选框组 -->
          <el-radio-group 
            v-else-if="field.type === 'radio'"
            v-model="formData[field.key]"
            :disabled="field.disabled || disabled"
            @change="validateField(field)"
          >
            <el-radio 
              v-for="option in field.options" 
              :key="option.value" 
              :label="option.value"
            >
              {{ option.label }}
            </el-radio>
          </el-radio-group>
          
          <!-- 复选框组 -->
          <el-checkbox-group 
            v-else-if="field.type === 'checkbox'"
            v-model="formData[field.key]"
            :disabled="field.disabled || disabled"
            @change="validateField(field)"
          >
            <el-checkbox 
              v-for="option in field.options" 
              :key="option.value" 
              :label="option.value"
            >
              {{ option.label }}
            </el-checkbox>
          </el-checkbox-group>
          
          <!-- 日期选择 -->
          <el-date-picker 
            v-else-if="field.type === 'date'"
            v-model="formData[field.key]"
            type="date"
            :placeholder="field.placeholder"
            :disabled="field.disabled || disabled"
            :value-format="field.valueFormat || 'YYYY-MM-DD'"
            :format="field.format || 'YYYY-MM-DD'"
            clearable
            style="width: 100%"
            @change="validateField(field)"
          />
          
          <!-- 日期时间选择 -->
          <el-date-picker 
            v-else-if="field.type === 'datetime'"
            v-model="formData[field.key]"
            type="datetime"
            :placeholder="field.placeholder"
            :disabled="field.disabled || disabled"
            :value-format="field.valueFormat || 'YYYY-MM-DD HH:mm:ss'"
            clearable
            style="width: 100%"
            @change="validateField(field)"
          />
          
          <!-- 日期范围选择 -->
          <el-date-picker 
            v-else-if="field.type === 'daterange'"
            v-model="formData[field.key]"
            type="daterange"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            :disabled="field.disabled || disabled"
            :value-format="field.valueFormat || 'YYYY-MM-DD'"
            clearable
            style="width: 100%"
            @change="validateField(field)"
          />
          
          <!-- 时间选择 -->
          <el-time-picker 
            v-else-if="field.type === 'time'"
            v-model="formData[field.key]"
            :placeholder="field.placeholder"
            :disabled="field.disabled || disabled"
            value-format="HH:mm:ss"
            clearable
            style="width: 100%"
            @change="validateField(field)"
          />
          
          <!-- 评分 -->
          <el-rate 
            v-else-if="field.type === 'rate'"
            v-model="formData[field.key]"
            :disabled="field.disabled || disabled"
            @change="validateField(field)"
          />
          
          <!-- 滑块 -->
          <el-slider 
            v-else-if="field.type === 'slider'"
            v-model="formData[field.key]"
            :disabled="field.disabled || disabled"
            :min="field.min || 0"
            :max="field.max || 100"
            :step="field.step || 1"
            @change="validateField(field)"
          />
          
          <!-- 颜色选择 -->
          <el-color-picker 
            v-else-if="field.type === 'color'"
            v-model="formData[field.key]"
            :disabled="field.disabled || disabled"
            @change="validateField(field)"
          />
          
          <!-- 数组类型 -->
          <div v-else-if="field.type === 'array'" class="array-field">
            <el-button 
              class="add-array-item"
              type="primary"
              :icon="Plus"
              @click="addArrayItem(field.key, field.defaultValue || [])"
              :disabled="field.disabled || disabled"
            >
              添加
            </el-button>
            <div v-if="!formData[field.key] || formData[field.key].length === 0" class="array-empty">
              暂无数据
            </div>
            
            <div v-else class="array-items">
              <div 
                v-for="(item, index) in formData[field.key]" 
                :key="index" 
                class="array-item"
              >
                <div class="array-item-content">
                  <CustomFieldRenderer
                    v-model="formData[field.key][index]"
                    :config="field.defaultValue || []"
                    :disabled="field.disabled || disabled"
                    :show-actions="false"
                  />
                  <el-button 
                    class="array-item-delete"
                    size="small" 
                    type="danger" 
                    :icon="Delete" 
                    @click="removeArrayItem(field.key, index)"
                    :disabled="field.disabled || disabled"
                  >
                    删除
                  </el-button>
                </div>
              </div>
            </div>
            

          </div>
          
          <!-- 默认文本输入 -->
          <el-input 
            v-else
            v-model="formData[field.key]"
            :placeholder="field.placeholder"
            :disabled="field.disabled || disabled"
            clearable
            @blur="validateField(field)"
          />
        </div>
        
        <!-- 字段描述 -->
        <div v-if="field.description" class="field-description">
          {{ field.description }}
        </div>
        
        <!-- 验证错误信息 -->
        <div v-if="fieldErrors[field.key]" class="field-error">
          {{ fieldErrors[field.key] }}
        </div>
      </div>
    </div>
    
    <!-- 表单操作按钮 -->
    <div v-if="showActions && parsedFields.length > 0" class="form-actions">
      <el-button type="primary" @click="validateAndSubmit">
        提交
      </el-button>
      <el-button @click="resetForm">
        重置
      </el-button>
      <el-button @click="validateAll">
        验证表单
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Delete } from '@element-plus/icons-vue'
defineOptions({
  name: 'CustomFieldRenderer'
})

/**
 * 字段配置接口
 */
interface FieldConfig {
  id: string
  type: string
  key: string
  label?: string
  placeholder?: string
  required?: boolean
  disabled?: boolean
  description?: string
  options?: Array<{ label: string; value: any }>
  min?: number
  max?: number
  step?: number
  rows?: number
  valueFormat?: string
  format?: string
  defaultValue?: any
  [key: string]: any
}

/**
 * 组件属性
 */
interface Props {
  config?: string | FieldConfig[]
  modelValue?: Record<string, any>
  disabled?: boolean
  showActions?: boolean
  validateOnChange?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  showActions: true,
  validateOnChange: true
})

const emit = defineEmits<{
  'update:modelValue': [value: Record<string, any>]
  'submit': [value: Record<string, any>]
  'validate': [isValid: boolean, errors: Record<string, string>]
}>()

// 表单数据
const formData = ref<Record<string, any>>({})

// 字段验证错误
const fieldErrors = ref<Record<string, string>>({})

// 防止递归更新的标志
const isUpdatingFromParent = ref(false)

/**
 * 解析配置数据
 */
const parsedFields = computed(() => {
  if (!props.config) return []
  
  // 如果config是数组，直接返回
  if (Array.isArray(props.config)) {
    return props.config
  }
  
  // 如果config是字符串，尝试解析JSON
  if (typeof props.config === 'string') {
    try {
      const parsed = JSON.parse(props.config)
      // 兼容旧格式：如果解析结果有fields字段，使用fields；否则直接使用解析结果
      return Array.isArray(parsed) ? parsed : (parsed.fields || [])
    } catch (error) {
      console.error('解析配置失败:', error)
      ElMessage.error('配置格式错误')
      return []
    }
  }
  
  return []
})

/**
 * 获取字段默认值
 */
const getDefaultValue = (field: FieldConfig) => {
  // 对于数组类型，默认创建一条数据
  // field.defaultValue 存储的是子字段配置，不是用户数据
  if (field.type === 'array') {
    const fieldConfig = field.defaultValue || []
    if (fieldConfig.length > 0) {
      // 创建一条默认数据
      const defaultItem: Record<string, any> = {}
      fieldConfig.forEach((subField: any) => {
        defaultItem[subField.key] = getDefaultValue(subField)
      })
      return [defaultItem]
    }
    return []
  }
  
  // 优先使用字段配置中的defaultValue
  if (field.defaultValue !== undefined) {
    return field.defaultValue
  }
  
  // 如果没有配置defaultValue，使用类型默认值
  switch (field.type) {
    case 'number':
      return field.min || 0
    case 'switch':
      return false
    case 'multiSelect':
    case 'checkbox':
      return []
    case 'rate':
      return 0
    case 'slider':
      return field.min || 0
    default:
      return ''
  }
}

/**
 * 获取字段的输出键名（优先使用label，回退到key）
 */
const getFieldOutputKey = (field: FieldConfig): string => {
  return field.label || field.key
}

/**
 * 初始化表单数据
 */
const initFormData = () => {
  const newFormData: Record<string, any> = {}
  
  parsedFields.value.forEach(field => {
    const outputKey = getFieldOutputKey(field)
    // 优先使用modelValue中的值，否则使用默认值
    if (props.modelValue) {
      const convertedData = convertFromLabelKeys(props.modelValue)
      if (convertedData.hasOwnProperty(field.key)) {
        newFormData[field.key] = convertedData[field.key]
      } else {
        newFormData[field.key] = getDefaultValue(field)
      }
    } else {
      newFormData[field.key] = getDefaultValue(field)
    }
  })
  
  formData.value = newFormData
  fieldErrors.value = {}
}

/**
 * 验证单个字段
 */
const validateField = (field: FieldConfig) => {
  const value = formData.value[field.key]
  let error = ''
  
  // 必填验证
  if (field.required) {
    if (value === null || value === undefined || value === '') {
      error = `${field.label || field.key} 为必填项`
    } else if (Array.isArray(value) && value.length === 0) {
      error = `${field.label || field.key} 为必填项`
    }
  }
  
  // 数字范围验证
  if (field.type === 'number' && value !== null && value !== undefined && value !== '') {
    if (field.min !== undefined && value < field.min) {
      error = `${field.label || field.key} 不能小于 ${field.min}`
    } else if (field.max !== undefined && value > field.max) {
      error = `${field.label || field.key} 不能大于 ${field.max}`
    }
  }
  
  // 更新错误状态
  if (error) {
    fieldErrors.value[field.key] = error
  } else {
    delete fieldErrors.value[field.key]
  }
  
  return !error
}

/**
 * 验证所有字段
 */
const validateAll = () => {
  let isValid = true
  const errors: Record<string, string> = {}
  
  parsedFields.value.forEach(field => {
    const fieldValid = validateField(field)
    if (!fieldValid) {
      isValid = false
      errors[field.key] = fieldErrors.value[field.key]
    }
  })
  
  emit('validate', isValid, errors)
  
  if (isValid) {
    ElMessage.success('表单验证通过')
  } else {
    ElMessage.error('表单验证失败，请检查必填项')
  }
  
  return isValid
}

/**
 * 验证并提交
 */
const validateAndSubmit = () => {
  if (validateAll()) {
    const outputData = convertToLabelKeys(formData.value)
    emit('submit', outputData)
  }
}



/**
 * 重置表单
 */
const resetForm = () => {
  initFormData()
  ElMessage.success('表单已重置')
}

/**
 * 添加数组项
 */
const addArrayItem = (fieldKey: string, fieldConfig: any[]) => {
  if (!formData.value[fieldKey]) {
    formData.value[fieldKey] = []
  }
  
  // 创建新项的默认值
  const newItem: Record<string, any> = {}
  fieldConfig.forEach(field => {
    newItem[field.key] = getDefaultValue(field)
  })
  
  formData.value[fieldKey].push(newItem)
  emit('update:modelValue', convertToLabelKeys(formData.value))
}

/**
 * 删除数组项
 */
const removeArrayItem = (fieldKey: string, index: number) => {
  if (formData.value[fieldKey] && formData.value[fieldKey].length > index) {
    formData.value[fieldKey].splice(index, 1)
    emit('update:modelValue', convertToLabelKeys(formData.value))
  }
}

/**
 * 监听配置变化，重新初始化表单
 */
watch(
  () => props.config,
  () => {
    nextTick(() => {
      initFormData()
    })
  },
  { immediate: true }
)

/**
 * 监听配置变化，重新初始化表单数据
 */
watch(
  parsedFields,
  () => {
    initFormData()
  },
  { deep: true }
)

/**
 * 将以label为key的输入数据转换为内部field.key格式
 */
const convertFromLabelKeys = (data: Record<string, any>): Record<string, any> => {
  const result: Record<string, any> = {}
  
  parsedFields.value.forEach(field => {
    const outputKey = getFieldOutputKey(field)
    let value: any
    
    // 优先匹配label，然后匹配key
    if (data.hasOwnProperty(outputKey)) {
      value = data[outputKey]
    } else if (data.hasOwnProperty(field.key)) {
      value = data[field.key]
    } else {
      return
    }
    
    // 对于多选下拉，如果接收到的是字符串，转换为数组
    if (field.type === 'multiSelect' && typeof value === 'string') {
      try {
        // 尝试解析JSON字符串
        result[field.key] = JSON.parse(value)
      } catch {
        // 如果解析失败，按逗号分割字符串
        result[field.key] = value ? value.split(',').map(item => item.trim()) : []
      }
    } else {
      result[field.key] = value
    }
  })
  
  return result
}

/**
 * 监听modelValue变化
 */
watch(
  () => props.modelValue,
  (newValue) => {
    if (newValue && !isUpdatingFromParent.value) {
      isUpdatingFromParent.value = true
      const convertedData = convertFromLabelKeys(newValue)
      Object.keys(convertedData).forEach(key => {
        if (formData.value.hasOwnProperty(key)) {
          formData.value[key] = convertedData[key]
        }
      })
      nextTick(() => {
        isUpdatingFromParent.value = false
      })
    }
  },
  { deep: true }
)

/**
 * 将内部formData转换为以label为key的输出格式
 */
const convertToLabelKeys = (data: Record<string, any>): Record<string, any> => {
  const result: Record<string, any> = {}
  
  parsedFields.value.forEach(field => {
    const outputKey = getFieldOutputKey(field)
    if (data.hasOwnProperty(field.key)) {
      let value = data[field.key]
      
      // 对于多选下拉，将数组转换为JSON字符串
      if (field.type === 'multiSelect' && Array.isArray(value)) {
        result[outputKey] = value.toString()
      } else {
        result[outputKey] = value.toString()
      }
    }
  })
  
  return result
}

/**
 * 监听表单数据变化，向父组件发送更新
 */
watch(
  formData,
  (newValue) => {
    if (!isUpdatingFromParent.value) {
      const outputData = convertToLabelKeys(newValue)
      emit('update:modelValue', outputData)
    }
    
    // 如果开启了实时验证
    if (props.validateOnChange) {
      // 延迟验证，避免频繁触发
      setTimeout(() => {
        parsedFields.value.forEach(field => {
          if (fieldErrors.value[field.key]) {
            validateField(field)
          }
        })
      }, 300)
    }
  },
  { deep: true }
)

// 暴露方法给父组件
defineExpose({
  validateAll,
  validateField,
  resetForm,
  getFormData: () => ({ ...formData.value }),
  setFormData: (data: Record<string, any>) => {
    Object.assign(formData.value, data)
  }
})
</script>

<style lang="scss" scoped>
.custom-field-renderer {
  width: 100%;
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
}

.field-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.field-item {
  display: flex;
  // flex-direction: row;
  // align-items: center;
  flex-direction: column;
    align-items: start;
  // gap: 8px;
}

.field-label {
  font-weight: 500;
  color: #303133;
  font-size: 14px;
  text-align: right;
  .required {
    color: #f56c6c;
    margin-left: 4px;
  }
}

.field-control {
  width: 100%;
}

/* Array字段样式 */
.array-field {
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  padding: 16px;
  background-color: #fafafa;
}

.array-empty {
  color: #909399;
  font-size: 14px;
  padding: 8px 0;
}

.array-items {
  margin-bottom: 16px;
}

.array-item {
  margin-bottom: 16px;
}

.array-item:last-child {
  margin-bottom: 0;
}

.array-item-content {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background-color: #ffffff;
}

.array-item-content > :first-child {
  flex: 1;
}

.array-item-delete {
  flex-shrink: 0;
  margin-top: 2px;
}

.add-array-item {
  // width: 100%;
  margin-bottom:10px
}

.field-description {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
  margin-top: 4px;
}

.field-error {
  color: #f56c6c;
  font-size: 12px;
  line-height: 1.4;
}

.form-actions {
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid #e4e7ed;
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

// 响应式设计
@media (max-width: 768px) {
  .form-actions {
    flex-direction: column;
    
    .el-button {
      width: 100%;
    }
  }
}
</style>