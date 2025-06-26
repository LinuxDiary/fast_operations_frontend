<template>
  <div class="field-config-builder">
    <el-card class="config-panel">
      <template #header>
        <div class="card-header">
          <span>字段配置生成器</span>
          <div class="header-actions">
            <el-button @click="addField">添加字段</el-button>
            <el-button type="primary" @click="generateConfig">生成配置</el-button>
          </div>
        </div>
      </template>

      <!-- 字段列表 -->
      <div class="fields-list">
        <el-collapse v-model="activeFields" accordion>
          <el-collapse-item v-for="(field, index) in fieldsList" :key="field.id"
            :title="`字段 ${index + 1}: ${field.config.label || field.config.key || '未命名'}`" :name="field.id">
            <template #title>
              <div class="field-title">
                <span>字段 {{ index + 1 }}: {{ field.config.label || field.config.key || '未命名' }}</span>
                <el-button type="danger" size="small" @click.stop="removeField(index)" style="margin-left: auto;">
                  删除
                </el-button>
              </div>
            </template>

            <el-form :model="field.config" label-width="120px" label-position="left">
              <!-- 基础配置 -->
              <el-divider content-position="left">基础配置</el-divider>

              <el-form-item label="字段类型">
                <el-select v-model="field.config.type" placeholder="请选择字段类型" @change="() => onTypeChange(field)">
                  <el-option-group label="基础类型">
                    <el-option label="文本输入" value="string" />
                    <el-option label="多行文本" value="textarea" />
                    <el-option label="数字输入" value="number" />
                    <el-option label="密码输入" value="password" />
                    <el-option label="开关" value="switch" />
                  </el-option-group>
                  <el-option-group label="选择器">
                    <el-option label="下拉选择" value="select" />
                    <el-option label="多选下拉" value="multiSelect" />
                    <el-option label="单选框组" value="radio" />
                    <el-option label="复选框组" value="checkbox" />
                  </el-option-group>
                  <el-option-group label="日期时间">
                    <el-option label="日期选择" value="date" />
                    <el-option label="日期时间" value="datetime" />
                    <el-option label="日期范围" value="daterange" />
                    <el-option label="日期时间范围" value="datetimerange" />
                    <el-option label="时间选择" value="time" />
                  </el-option-group>
                  <el-option-group label="其他">
                    <el-option label="评分" value="rate" />
                    <el-option label="滑块" value="slider" />
                    <el-option label="颜色选择" value="color" />
                    <el-option label="文件上传" value="upload" />
                    <el-option label="按钮" value="button" />
                    <el-option label="自定义" value="custom" />
                  </el-option-group>
                </el-select>
              </el-form-item>

              <el-form-item label="字段标识">
                <el-input v-model="field.config.key" placeholder="字段的唯一标识" />
              </el-form-item>

              <el-form-item label="字段标签">
                <el-input v-model="field.config.label" placeholder="显示的标签文本" />
              </el-form-item>

              <el-form-item label="占位符">
                <el-input v-model="field.config.placeholder" placeholder="输入框的占位符文本" />
              </el-form-item>

              <el-form-item label="描述信息">
                <el-input v-model="field.config.desc" type="textarea" placeholder="字段的描述信息" />
              </el-form-item>

              <el-form-item label="是否必填">
                <el-switch v-model="field.config.required" />
              </el-form-item>

              <el-form-item label="是否禁用">
                <el-switch v-model="field.config.disabled" />
              </el-form-item>

              <el-form-item label="是否可清空">
                <el-switch v-model="field.config.clearable" />
              </el-form-item>

              <!-- 数字类型特有配置 -->
              <template v-if="field.config.type === 'number' || field.config.type === 'slider'">
                <el-divider content-position="left">数字配置</el-divider>

                <el-form-item label="最小值">
                  <el-input-number v-model="field.config.min" placeholder="最小值" />
                </el-form-item>

                <el-form-item label="最大值">
                  <el-input-number v-model="field.config.max" placeholder="最大值" />
                </el-form-item>

                <el-form-item label="步长">
                  <el-input-number v-model="field.config.step" :min="0.01" placeholder="步长" />
                </el-form-item>

                <el-form-item v-if="field.config.type === 'number'" label="精度">
                  <el-input-number v-model="field.config.precision" :min="0" placeholder="小数位数" />
                </el-form-item>
              </template>

              <!-- 文本类型特有配置 -->
              <template v-if="['string', 'textarea', 'password'].includes(field.config.type)">
                <el-divider content-position="left">文本配置</el-divider>

                <el-form-item v-if="field.config.type === 'string'" label="输入类型">
                  <el-select v-model="field.config.inputType" placeholder="HTML输入类型">
                    <el-option label="文本" value="text" />
                    <el-option label="邮箱" value="email" />
                    <el-option label="电话" value="tel" />
                    <el-option label="网址" value="url" />
                    <el-option label="搜索" value="search" />
                  </el-select>
                </el-form-item>

                <el-form-item label="最小长度">
                  <el-input-number v-model="field.config.minlength" :min="0" placeholder="最小字符长度" />
                </el-form-item>

                <el-form-item label="最大长度">
                  <el-input-number v-model="field.config.maxlength" :min="0" placeholder="最大字符长度" />
                </el-form-item>

                <el-form-item v-if="field.config.type === 'textarea'" label="行数">
                  <el-input-number v-model="field.config.rows" :min="1" placeholder="文本域行数" />
                </el-form-item>

                <el-form-item v-if="field.config.type === 'string'" label="显示密码">
                  <el-switch v-model="field.config.showPassword" />
                </el-form-item>
              </template>

              <!-- 选择器类型特有配置 -->
              <template v-if="['select', 'multiSelect', 'radio', 'checkbox'].includes(field.config.type)">
                <el-divider content-position="left">选项配置</el-divider>

                <el-form-item label="选项列表">
                  <div class="options-config">
                    <div v-for="(option, index) in field.config.optionsList" :key="index" class="option-item">
                      <el-input v-model="option.label" placeholder="显示文本" style="margin-right: 10px;" />
                      <el-input v-model="option.value" placeholder="选项值" style="margin-right: 10px;" />
                      <el-button type="danger" @click="removeOption(field, index)">删除</el-button>
                    </div>
                    <el-button type="primary" @click="addOption(field)">添加选项</el-button>
                  </div>
                </el-form-item>

                <el-form-item v-if="['select', 'multiSelect'].includes(field.config.type)" label="是否可搜索">
                  <el-switch v-model="field.config.filterable" />
                </el-form-item>

                <el-form-item v-if="field.config.type === 'select'" label="是否多选">
                  <el-switch v-model="field.config.multiple" />
                </el-form-item>
              </template>

              <!-- 日期类型特有配置 -->
              <template v-if="['date', 'datetime', 'daterange', 'datetimerange'].includes(field.config.type)">
                <el-divider content-position="left">日期配置</el-divider>

                <el-form-item label="值格式">
                  <el-select v-model="field.config.valueFormat" placeholder="选择值格式">
                    <el-option label="YYYY-MM-DD" value="YYYY-MM-DD" />
                    <el-option label="YYYY-MM-DD HH:mm:ss" value="YYYY-MM-DD HH:mm:ss" />
                    <el-option label="YYYY/MM/DD" value="YYYY/MM/DD" />
                    <el-option label="MM/DD/YYYY" value="MM/DD/YYYY" />
                  </el-select>
                </el-form-item>

                <el-form-item label="显示格式">
                  <el-select v-model="field.config.format" placeholder="选择显示格式">
                    <el-option label="YYYY-MM-DD" value="YYYY-MM-DD" />
                    <el-option label="YYYY-MM-DD HH:mm:ss" value="YYYY-MM-DD HH:mm:ss" />
                    <el-option label="YYYY/MM/DD" value="YYYY/MM/DD" />
                    <el-option label="MM/DD/YYYY" value="MM/DD/YYYY" />
                  </el-select>
                </el-form-item>

                <el-form-item v-if="['daterange', 'datetimerange'].includes(field.config.type)" label="开始占位符">
                  <el-input v-model="field.config.startPlaceholder" placeholder="开始日期占位符" />
                </el-form-item>

                <el-form-item v-if="['daterange', 'datetimerange'].includes(field.config.type)" label="结束占位符">
                  <el-input v-model="field.config.endPlaceholder" placeholder="结束日期占位符" />
                </el-form-item>
              </template>

              <!-- 文件上传特有配置 -->
              <template v-if="field.config.type === 'upload'">
                <el-divider content-position="left">上传配置</el-divider>

                <el-form-item label="接受文件类型">
                  <el-input v-model="field.config.accept" placeholder="如：.jpg,.png,.pdf" />
                </el-form-item>

                <el-form-item label="是否多选">
                  <el-switch v-model="field.config.multiple" />
                </el-form-item>

                <el-form-item label="自动上传">
                  <el-switch v-model="field.config.autoUpload" />
                </el-form-item>

                <el-form-item label="按钮文本">
                  <el-input v-model="field.config.buttonText" placeholder="上传按钮文本" />
                </el-form-item>
              </template>

              <!-- 按钮特有配置 -->
              <template v-if="field.config.type === 'button'">
                <el-divider content-position="left">按钮配置</el-divider>

                <el-form-item label="按钮类型">
                  <el-select v-model="field.config.buttonType" placeholder="选择按钮类型">
                    <el-option label="主要" value="primary" />
                    <el-option label="成功" value="success" />
                    <el-option label="警告" value="warning" />
                    <el-option label="危险" value="danger" />
                    <el-option label="信息" value="info" />
                    <el-option label="默认" value="default" />
                  </el-select>
                </el-form-item>
              </template>

              <!-- 通用样式配置 -->
              <el-divider content-position="left">样式配置</el-divider>

              <el-form-item label="尺寸">
                <el-select v-model="field.config.size" placeholder="选择组件尺寸">
                  <el-option label="大" value="large" />
                  <el-option label="默认" value="default" />
                  <el-option label="小" value="small" />
                </el-select>
              </el-form-item>
            </el-form>
          </el-collapse-item>
        </el-collapse>
      </div>
    </el-card>

    <!-- 预览区域 -->
    <el-card class="preview-panel">
      <template #header>
        <span>实时预览</span>
      </template>

      <div class="preview-content">
        <div class="field-preview">
          <AnalysisComponent :typeObj="currentFieldConfig" v-model="previewData" />
        </div>

        <el-divider />

        <div class="config-output">
          <h4>生成的配置字符串：</h4>
          <el-input v-model="generatedConfig" type="textarea" :rows="6" readonly placeholder="点击'生成配置字符串'按钮生成配置" />
          <div class="copy-actions">
            <el-button type="primary" @click="copyConfig">复制配置</el-button>
            <el-button @click="clearConfig">清空</el-button>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import AnalysisComponent from '@/components/analysisComponent/index.vue'

/**
 * 字段配置接口
 */
interface FieldConfig {
  type: string
  key: string
  label?: string
  desc?: string
  placeholder?: string
  required?: boolean
  disabled?: boolean
  readonly?: boolean
  clearable?: boolean
  min?: number
  max?: number
  step?: number
  precision?: number
  inputType?: string
  minlength?: number
  maxlength?: number
  rows?: number
  showPassword?: boolean
  showWordLimit?: boolean
  optionsList?: Array<{ label: string; value: string }>
  filterable?: boolean
  multiple?: boolean
  valueFormat?: string
  format?: string
  startPlaceholder?: string
  endPlaceholder?: string
  accept?: string
  autoUpload?: boolean
  buttonText?: string
  buttonType?: string
  size?: string
  [key: string]: any
}

/**
 * 字段项接口
 */
interface FieldItem {
  id: number
  config: FieldConfig
}

// 字段列表
const fieldsList = ref<FieldItem[]>([])

// 当前激活的折叠面板
const activeFields = ref<string[]>([])

// 预览数据
const previewData = ref<Record<string, any>>({})

// 生成的配置字符串
const generatedConfig = ref('')

/**
 * 添加字段
 */
const addField = () => {
  const newField: FieldItem = {
    id: Date.now(),
    config: {
      type: 'string',
      key: `field${fieldsList.value.length + 1}`,
      label: '',
      placeholder: '请输入',
      required: false,
      disabled: false,
      readonly: false,
      clearable: true,
      optionsList: [],
      size: 'default'
    }
  }
  fieldsList.value.push(newField)
  activeFields.value = [newField.id.toString()]
}

/**
 * 删除字段
 */
const removeField = (index: number) => {
  fieldsList.value.splice(index, 1)
  // 如果删除的是当前激活的字段，重置激活状态
  if (fieldsList.value.length > 0) {
    activeFields.value = [fieldsList.value[0].id.toString()]
  } else {
    activeFields.value = []
  }
}

/**
 * 添加选项
 */
const addOption = (field: FieldItem) => {
  if (!field.config.optionsList) {
    field.config.optionsList = []
  }
  field.config.optionsList.push({
    label: `选项${field.config.optionsList.length + 1}`,
    value: `option${field.config.optionsList.length + 1}`
  })
}

/**
 * 删除选项
 */
const removeOption = (field: FieldItem, index: number) => {
  field.config.optionsList?.splice(index, 1)
}

// 初始化一个默认字段
addField()

/**
 * 当前字段配置（用于预览）- 生成analysisComponent需要的typeObj格式
 */
const currentFieldConfig = computed(() => {
  if (fieldsList.value.length === 0) return {}

  const result: any = {}

  fieldsList.value.forEach(field => {
    const key = field.config.key || `field_${field.id}`
    const config = { ...field.config }

    // 转换为analysisComponent需要的格式
    result[key] = {
      type: config.type,
      label: config.label || key,
      placeholder: config.placeholder,
      required: config.required,
      disabled: config.disabled,
      readonly: config.readonly
    }

    // 根据字段类型添加特定配置
    switch (config.type) {
      case 'number':
        if (config.min !== undefined) result[key].min = config.min
        if (config.max !== undefined) result[key].max = config.max
        if (config.step !== undefined) result[key].step = config.step
        if (config.precision !== undefined) result[key].precision = config.precision
        break
      case 'textarea':
        if (config.rows !== undefined) result[key].rows = config.rows
        if (config.maxlength !== undefined) result[key].maxlength = config.maxlength
        if (config.showWordLimit !== undefined) result[key].showWordLimit = config.showWordLimit
        break
      case 'select':
      case 'radio':
      case 'checkbox':
        if (config.optionsList && config.optionsList.length > 0) {
          result[key].options = config.optionsList
        }
        if (config.multiple !== undefined) result[key].multiple = config.multiple
        if (config.clearable !== undefined) result[key].clearable = config.clearable
        if (config.filterable !== undefined) result[key].filterable = config.filterable
        break
      case 'date':
      case 'datetime':
      case 'daterange':
      case 'datetimerange':
        if (config.format) result[key].format = config.format
        if (config.valueFormat) result[key].valueFormat = config.valueFormat
        if (config.startPlaceholder) result[key].startPlaceholder = config.startPlaceholder
        if (config.endPlaceholder) result[key].endPlaceholder = config.endPlaceholder
        break
      case 'upload':
        if (config.accept) result[key].accept = config.accept
        if (config.multiple !== undefined) result[key].multiple = config.multiple
        if (config.autoUpload !== undefined) result[key].autoUpload = config.autoUpload
        if (config.buttonText) result[key].buttonText = config.buttonText
        break
      case 'button':
        if (config.buttonType) result[key].buttonType = config.buttonType
        break
    }

    // 添加样式配置
    if (config.size) result[key].size = config.size
  })

  return result
})

/**
 * 字段类型改变时的处理
 */
const onTypeChange = (field: FieldItem) => {
  // 重置特定类型的配置
  field.config.optionsList = []

  // 根据类型设置默认值
  switch (field.config.type) {
    case 'number':
      field.config.min = 0
      field.config.max = 100
      field.config.step = 1
      break
    case 'textarea':
      field.config.rows = 4
      break
    case 'select':
    case 'multiSelect':
    case 'radio':
    case 'checkbox':
      addOption(field)
      break
    case 'date':
      field.config.valueFormat = 'YYYY-MM-DD'
      field.config.format = 'YYYY-MM-DD'
      break
    case 'datetime':
      field.config.valueFormat = 'YYYY-MM-DD HH:mm:ss'
      field.config.format = 'YYYY-MM-DD HH:mm:ss'
      break
    case 'upload':
      field.config.buttonText = '选择文件'
      field.config.autoUpload = false
      break
    case 'button':
      field.config.buttonType = 'primary'
      break
  }
}



/**
 * 生成配置字符串
 */
const generateConfig = () => {
  if (fieldsList.value.length === 0) {
    ElMessage.warning('请先添加字段')
    return
  }

  const allConfigs = fieldsList.value.map(field => {
    const config: Record<string, any> = {}

    // 基础配置
    config.type = field.config.type
    if (field.config.key) config.key = field.config.key
    if (field.config.label) config.label = field.config.label
    if (field.config.placeholder) config.placeholder = field.config.placeholder
    if (field.config.desc) config.desc = field.config.desc
    if (field.config.required) config.required = field.config.required
    if (field.config.disabled) config.disabled = field.config.disabled
    if (field.config.clearable !== undefined) config.clearable = field.config.clearable

    // 数字类型配置
    if (['number', 'slider'].includes(field.config.type)) {
      if (field.config.min !== undefined) config.min = field.config.min
      if (field.config.max !== undefined) config.max = field.config.max
      if (field.config.step !== undefined) config.step = field.config.step
      if (field.config.precision !== undefined) config.precision = field.config.precision
    }

    // 文本类型配置
    if (['string', 'textarea', 'password'].includes(field.config.type)) {
      if (field.config.inputType) config.inputType = field.config.inputType
      if (field.config.minlength !== undefined) config.minlength = field.config.minlength
      if (field.config.maxlength !== undefined) config.maxlength = field.config.maxlength
      if (field.config.rows !== undefined) config.rows = field.config.rows
      if (field.config.showPassword) config.showPassword = field.config.showPassword
    }

    // 选择器类型配置
    if (['select', 'multiSelect', 'radio', 'checkbox'].includes(field.config.type)) {
      if (field.config.optionsList && field.config.optionsList.length > 0) {
        config.options = field.config.optionsList.map(opt => `${opt.label}|${opt.value}`).join('|')
      }
      if (field.config.filterable) config.filterable = field.config.filterable
      if (field.config.multiple) config.multiple = field.config.multiple
    }

    // 日期类型配置
    if (['date', 'datetime', 'daterange', 'datetimerange'].includes(field.config.type)) {
      if (field.config.valueFormat) config.valueFormat = field.config.valueFormat
      if (field.config.format) config.format = field.config.format
      if (field.config.startPlaceholder) config.startPlaceholder = field.config.startPlaceholder
      if (field.config.endPlaceholder) config.endPlaceholder = field.config.endPlaceholder
    }

    // 文件上传配置
    if (field.config.type === 'upload') {
      if (field.config.accept) config.accept = field.config.accept
      if (field.config.multiple) config.multiple = field.config.multiple
      if (field.config.autoUpload) config.autoUpload = field.config.autoUpload
      if (field.config.buttonText) config.buttonText = field.config.buttonText
    }

    // 按钮配置
    if (field.config.type === 'button') {
      if (field.config.buttonType) config.buttonType = field.config.buttonType
    }

    // 样式配置
    if (field.config.size) config.size = field.config.size

    // 生成字符串格式
    const configPairs = Object.entries(config).map(([key, value]) => {
      if (typeof value === 'string') {
        return `${key}:${value}`
      }
      return `${key}:${value}`
    })

    // 根据类型生成不同格式的字符串
    if (field.config.type === 'custom') {
      return `{${field.config.key}:custom<${configPairs.join(',')}>}`
    } else {
      return `{${configPairs.join(',')}}`
    }
  })

  generatedConfig.value = allConfigs.join('\n')
  ElMessage.success('配置字符串生成成功！')
}

/**
 * 复制配置到剪贴板
 */
const copyConfig = async () => {
  if (!generatedConfig.value) {
    ElMessage.warning('请先生成配置字符串')
    return
  }

  try {
    await navigator.clipboard.writeText(generatedConfig.value)
    ElMessage.success('配置已复制到剪贴板')
  } catch (error) {
    ElMessage.error('复制失败，请手动复制')
  }
}

/**
 * 清空配置
 */
const clearConfig = () => {
  generatedConfig.value = ''
  ElMessage.info('配置已清空')
}

/**
 * 清空所有字段
 */
const clearAllFields = () => {
  fieldsList.value = []
  activeFields.value = []
  addField() // 添加一个默认字段
  ElMessage.success('所有字段已清空')
}

// 监听字段配置变化，自动更新预览
watch(
  () => fieldsList.value,
  () => {
    // 重置预览数据
    previewData.value = {}

    // 为每个字段设置默认值
    fieldsList.value.forEach(field => {
      const key = field.config.key || `field_${field.id}`
      switch (field.config.type) {
        case 'string':
        case 'textarea':
        case 'password':
          previewData.value[key] = ''
          break
        case 'number':
          previewData.value[key] = 0
          break
        case 'boolean':
        case 'switch':
          previewData.value[key] = false
          break
        case 'select':
        case 'radio':
          previewData.value[key] = field.config.multiple ? [] : ''
          break
        case 'checkbox':
          previewData.value[key] = []
          break
        case 'date':
        case 'datetime':
          previewData.value[key] = ''
          break
        case 'daterange':
        case 'datetimerange':
          previewData.value[key] = []
          break
        case 'upload':
          previewData.value[key] = []
          break
        case 'array':
          previewData.value[key] = []
          break
        case 'object':
          previewData.value[key] = {}
          break
        default:
          previewData.value[key] = null
      }
    })
  },
  { deep: true, immediate: true }
)
</script>

<style lang="scss" scoped>
.field-config-builder {
  display: flex;
  gap: 20px;
  height: 100vh;
  padding: 20px;
  background-color: #f5f5f5;
}

.config-panel {
  flex: 1;
  max-height: 100%;
  overflow-y: auto;
}

.preview-panel {
  flex: 1;
  max-height: 100%;
  overflow-y: auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.options-config {
  .option-item {
    display: flex;
    align-items: center;
    margin-bottom: 10px;
  }
}

.preview-content {
  .field-preview {
    padding: 20px;
    border: 1px dashed #dcdfe6;
    border-radius: 4px;
    background-color: #fafafa;
    margin-bottom: 20px;
  }

  .config-output {
    h4 {
      margin-bottom: 10px;
      color: #303133;
    }

    .copy-actions {
      margin-top: 10px;
      display: flex;
      gap: 10px;
    }
  }
}

:deep(.el-card__body) {
  padding: 20px;
}

:deep(.el-form-item) {
  margin-bottom: 18px;
}

:deep(.el-divider) {
  margin: 20px 0;
}
</style>