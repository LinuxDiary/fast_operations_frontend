<template>
    <div class="custom-field">
        <div v-for="field in parsedFields" :key="field.key" class="field-item">
            <div class="field-label">
                <label v-if="field.label">{{ field.label }}</label>
                <span v-if="field.required" class="required">*</span>
            </div>

            <div class="field-control">
                <!-- 输入框 -->
                <el-input v-if="field.type === 'string' || field.type === 'input'" v-model="model"
                    :type="field.inputType || 'text'" :placeholder="field.placeholder"
                    :disabled="field.disabled || disabled" :clearable="field.clearable !== false"
                    :show-password="field.showPassword" :maxlength="field.maxlength" :minlength="field.minlength"
                    :size="field.size" />

                <!-- 文本域 -->
                <el-input v-else-if="field.type === 'textarea'" v-model="model" type="textarea"
                    :placeholder="field.placeholder" :disabled="field.disabled || disabled" :rows="field.rows || 4"
                    :clearable="field.clearable !== false" :maxlength="field.maxlength" :minlength="field.minlength"
                    :size="field.size" />

                <!-- 数字输入框 -->
                <el-input-number v-else-if="field.type === 'number'" v-model="model" :placeholder="field.placeholder"
                    :disabled="field.disabled || disabled" :min="field.min" :max="field.max" :step="field.step || 1"
                    :precision="field.precision" :size="field.size" style="width: 100%" />

                <!-- 密码输入框 -->
                <el-input v-else-if="field.type === 'password'" v-model="model" type="password"
                    :placeholder="field.placeholder" :disabled="disabled" show-password clearable />

                <!-- 选择器 -->
                <el-select v-else-if="field.type === 'select'" v-model="model" :placeholder="field.placeholder"
                    :disabled="field.disabled || disabled" :clearable="field.clearable !== false"
                    :multiple="field.multiple" :filterable="field.filterable" :size="field.size" style="width: 100%">
                    <el-option v-for="option in field.options.split('|')" :key="option.value || option"
                        :label="option.label || option" :value="option.value || option" />
                </el-select>

                <!-- 多选选择器 -->
                <el-select v-else-if="field.type === 'multiSelect'" v-model="model" :placeholder="field.placeholder"
                    :disabled="disabled" multiple clearable style="width: 100%">
                    <el-option v-for="option in field.options.split('|')" :key="option.value || option"
                        :label="option.label || option" :value="option.value || option" />
                </el-select>

                <!-- 开关 -->
                <el-switch v-else-if="field.type === 'switch'" v-model="model" :disabled="disabled" />

                <!-- 单选框组 -->
                <el-radio-group v-else-if="field.type === 'radio'" v-model="model" :disabled="disabled">
                    <el-radio v-for="option in field.options" :key="option.value || option"
                        :label="option.value || option">
                        {{ option.label || option }}
                    </el-radio>
                </el-radio-group>

                <!-- 复选框组 -->
                <el-checkbox-group v-else-if="field.type === 'checkbox'" v-model="model" :disabled="disabled">
                    <el-checkbox v-for="option in field.options" :key="option.value || option"
                        :label="option.value || option">
                        {{ option.label || option }}
                    </el-checkbox>
                </el-checkbox-group>

                <!-- 日期选择器 -->
                <el-date-picker v-else-if="field.type === 'date'" v-model="model" type="date"
                    :placeholder="field.placeholder" :disabled="field.disabled || disabled"
                    :value-format="field.valueFormat || 'YYYY-MM-DD'" :format="field.format || 'YYYY-MM-DD'"
                    :size="field.size" :clearable="field.clearable !== false" style="width: 100%" />

                <!-- 日期时间选择器 -->
                <el-date-picker v-else-if="field.type === 'datetime'" v-model="model" type="datetime"
                    :placeholder="field.placeholder" :disabled="disabled" value-format="YYYY-MM-DD HH:mm:ss"
                    style="width: 100%" />

                <!-- 日期范围选择器 -->
                <el-date-picker v-else-if="field.type === 'daterange'" v-model="model" type="daterange"
                    :start-placeholder="field.startPlaceholder || '开始日期'"
                    :end-placeholder="field.endPlaceholder || '结束日期'" :disabled="field.disabled || disabled"
                    :value-format="field.valueFormat || 'YYYY-MM-DD'" :format="field.format || 'YYYY-MM-DD'"
                    :size="field.size" :clearable="field.clearable !== false" style="width: 100%" />

                <!-- 日期时间范围选择器 -->
                <el-date-picker v-else-if="field.type === 'datetimerange'" v-model="model" type="datetimerange"
                    start-placeholder="开始时间" end-placeholder="结束时间" :disabled="disabled"
                    value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" />

                <!-- 时间选择器 -->
                <el-time-picker v-else-if="field.type === 'time'" v-model="model" :placeholder="field.placeholder"
                    :disabled="disabled" value-format="HH:mm:ss" style="width: 100%" />

                <!-- 评分 -->
                <el-rate v-else-if="field.type === 'rate'" v-model="model" :disabled="disabled" />

                <!-- 滑块 -->
                <el-slider v-else-if="field.type === 'slider'" v-model="model" :disabled="disabled"
                    :min="field.min || 0" :max="field.max || 100" :step="field.step || 1" />

                <!-- 颜色选择器 -->
                <el-color-picker v-else-if="field.type === 'color'" v-model="model" :disabled="disabled" />

                <!-- 文件上传 -->
                <el-upload v-else-if="field.type === 'upload'" :disabled="field.disabled || disabled"
                    :auto-upload="field.autoUpload || false" :accept="field.accept" :multiple="field.multiple"
                    :on-change="(file: any) => handleFileChange(field.key, file)">
                    <el-button type="primary" :size="field.size">{{ field.buttonText || '选择文件' }}</el-button>
                </el-upload>

                <!-- 按钮 -->
                <el-button v-else-if="field.type === 'button'" :type="field.buttonType || 'primary'"
                    :disabled="disabled" @click="handleButtonClick(field)">
                    {{ field.label || field.key }}
                </el-button>

                <!-- 默认文本输入 -->
                <el-input v-else v-model="model" :placeholder="field.placeholder" :disabled="disabled" clearable />
            </div>
            <div class="field-desc" v-if="field.desc">{{ field.desc }}</div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { reactive, watch, computed } from 'vue'
import { ElMessage } from 'element-plus'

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
    value?: any
    options?: Array<{ label: string; value: any } | string>
    min?: number
    max?: number
    step?: number
    buttonType?: string
    inputType?: string
    rows?: number
    multiple?: boolean
    clearable?: boolean
    disabled?: boolean
    showPassword?: boolean
    startPlaceholder?: string
    endPlaceholder?: string
    valueFormat?: string
    format?: string
    size?: string
    allowHalf?: boolean
    showText?: boolean
    showStops?: boolean
    range?: boolean
    autoUpload?: boolean
    accept?: string
    maxSize?: number
    [key: string]: any
}

/**
 * 组件属性接口
 */
interface Props {
    fields?: string | FieldConfig[]
    disabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
    disabled: false
})

const emit = defineEmits(['update:model', 'button-click'])

// 响应式模型数据
const model = defineModel<Record<string, any>>()

/**
 * 解析字符串格式的字段配置
 * 支持格式："{type:string,placeholder:提示,required:true}"
 * 或者 "type:input,inputType:number,placeholder:提示"
 */
const parseFieldString = (fieldStr: string): FieldConfig => {
    try {
        // 移除外层的大括号（如果有）
        const cleanStr = fieldStr.trim().replace(/^{|}$/g, '')

        const field: Partial<FieldConfig> = {}

        // 分割字段，支持逗号分隔
        const pairs = cleanStr.split(',')

        pairs.forEach(pair => {
            const [key, ...valueParts] = pair.split(':')
            if (key && valueParts.length > 0) {
                const trimmedKey = key.trim()
                const value = valueParts.join(':').trim()

                // 处理不同类型的值
                if (value === 'true') {
                    field[trimmedKey] = true
                } else if (value === 'false') {
                    field[trimmedKey] = false
                } else if (/^\d+$/.test(value)) {
                    field[trimmedKey] = parseInt(value)
                } else if (/^\d*\.\d+$/.test(value)) {
                    field[trimmedKey] = parseFloat(value)
                } else if (value.startsWith('[') && value.endsWith(']')) {
                    // 处理数组格式的选项
                    try {
                        field[trimmedKey] = JSON.parse(value)
                    } catch {
                        field[trimmedKey] = value.slice(1, -1).split(',').map(item => item.trim())
                    }
                } else {
                    // 移除引号（如果有）
                    field[trimmedKey] = value.replace(/^["']|["']$/g, '')
                }
            }
        })

        // 确保必要的字段存在
        if (!field.key) {
            field.key = field.type || 'field_' + Date.now()
        }
        if (!field.type) {
            field.type = 'string'
        }

        return field as FieldConfig
    } catch (error) {
        console.error('解析字段配置失败:', error, fieldStr)
        return {
            type: 'string',
            key: 'error_field',
            label: '配置错误',
            value: ''
        }
    }
}

/**
 * 解析字段配置
 */
const parsedFields = computed(() => {
    if (!props.fields) return []

    if (typeof props.fields === 'string') {
        // 如果是字符串，尝试解析为JSON数组或单个字段
        // try {
        //     // 尝试解析为JSON数组
        //     const parsed = JSON.parse(props.fields)
        //     if (Array.isArray(parsed)) {
        //         return parsed.map((field, index) => {
        //             if (typeof field === 'string') {
        //                 const parsedField = parseFieldString(field)
        //                 parsedField.key = parsedField.key || `field_${index}`
        //                 return parsedField
        //             }
        //             return field
        //         })
        //     }
        // } catch {
        // 如果不是JSON格式，按分号或换行符分割多个字段
        const fieldStrings = props.fields.split(/[;\n]/).filter(str => str.trim())
        return fieldStrings.map((fieldStr, index) => {
            const parsedField = parseFieldString(fieldStr.trim())
            parsedField.key = parsedField.key || `field_${index}`
            return parsedField
        })
        // }
    }

    // 如果是数组，直接返回
    return props.fields
})



/**
 * 处理文件变化
 */
const handleFileChange = (key: string, file: any) => {
    if (!model.value) {
        model.value = {}
    }
    model.value[key] = file
    ElMessage.success('文件选择成功')
}

/**
 * 处理按钮点击
 */
const handleButtonClick = (field: FieldConfig) => {
    emit('button-click', field, model.value)
}

// 监听模型变化，向父组件发送更新事件
watch(model, (newValue) => {
    emit('update:model', newValue)
}, { deep: true })

// 监听字段配置变化，重新初始化字段值
watch(() => props.fields, () => {
    // initFieldValues()
    console.log(props.fields)
}, { immediate: true })

// 初始化字段值
// initFieldValues()
</script>

<style lang="scss" scoped>
.custom-field {
    width: 100%;
}

.field-item {
    margin-bottom: 20px;

    &:last-child {
        margin-bottom: 0;
    }
}

.field-label {
    margin-bottom: 8px;
    font-weight: 500;
    color: #303133;

    .required {
        color: #f56c6c;
        margin-left: 4px;
    }
}

.field-desc {
    margin-bottom: 8px;
    font-size: 12px;
    color: #909399;
    line-height: 1.4;
}

.field-control {
    width: 100%;
}
</style>