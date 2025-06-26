<template>
  <div class="custom-field-demo">
    <el-container>
      <el-header>
        <h1>自定义字段组件演示</h1>
        <p>这个演示展示了如何使用自定义字段构建器和渲染器组件</p>
      </el-header>

      <el-main>
        <el-row :gutter="20">
          <!-- 左侧：字段构建器 -->
          <el-col :span="12">
            <el-card>
              <template #header>
                <div class="card-header">
                  <span>字段构建器</span>
                  <el-tag type="info">配置字段</el-tag>
                </div>
              </template>

              <CustomFieldBuilder v-model="builderData" :show-validation="true" />
            </el-card>
          </el-col>

          <!-- 右侧：字段渲染器 -->
          <el-col :span="12">
            <el-card>
              <template #header>
                <div class="card-header">
                  <span>字段渲染器</span>
                  <el-tag type="success">表单展示</el-tag>
                </div>
              </template>
              {{ builderData }}
              <CustomFieldRenderer ref="rendererRef" :config="configString" v-model="rendererData" :show-actions="true"
                :validate-on-change="true" @submit="onSubmit" @validate="onValidate" />
            </el-card>
          </el-col>
        </el-row>

        <!-- 数据展示区域 -->
        <el-row :gutter="20" style="margin-top: 20px;">
          <el-col :span="12">
            <el-card>
              <template #header>
                <span>构建器数据</span>
              </template>
              <el-input v-model="builderDataDisplay" type="textarea" :rows="8" readonly placeholder="构建器的表单数据将在这里显示" />
            </el-card>
          </el-col>

          <el-col :span="12">
            <el-card>
              <template #header>
                <span>渲染器数据</span>
              </template>
              <el-input v-model="rendererDataDisplay" type="textarea" :rows="8" readonly placeholder="渲染器的表单数据将在这里显示" />
            </el-card>
          </el-col>
        </el-row>

        <!-- 配置字符串展示 -->
        <el-row style="margin-top: 20px;">
          <el-col :span="24">
            <el-card>
              <template #header>
                <div class="card-header">
                  <span>生成的配置字符串</span>
                  <div>
                    <el-button size="small" @click="loadSampleConfig">加载示例配置</el-button>
                    <el-button size="small" @click="clearConfig">清空配置</el-button>
                  </div>
                </div>
              </template>

              <el-input v-model="configString" type="textarea" :rows="10" placeholder="配置字符串将在这里显示，你也可以手动编辑配置"
                @input="onConfigStringChange" />
            </el-card>
          </el-col>
        </el-row>

        <!-- 操作按钮 -->
        <el-row style="margin-top: 20px;">
          <el-col :span="24">
            <el-card>
              <template #header>
                <span>操作演示</span>
              </template>

              <div class="demo-actions">
                <el-button type="primary" @click="validateRenderer">
                  验证渲染器表单
                </el-button>
                <el-button @click="resetRenderer">
                  重置渲染器表单
                </el-button>
                <el-button @click="fillSampleData">
                  填充示例数据
                </el-button>
                <el-button @click="exportConfig">
                  导出配置
                </el-button>
                <el-button @click="importConfig">
                  导入配置
                </el-button>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </el-main>
    </el-container>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import CustomFieldBuilder from '@/components/CustomFieldBuilder/index.vue'
import CustomFieldRenderer from '@/components/CustomFieldRenderer/index.vue'

// 组件引用
const rendererRef = ref()

// 配置数据类型
interface ConfigData {
  fields: any[]
  version?: string
}

// 数据状态
const builderData = ref<ConfigData>({ fields: [], version: '1.0.0' })
const rendererData = ref<Record<string, any>>({})
const configString = ref('')

// 数据展示
const builderDataDisplay = computed(() => {
  return JSON.stringify(builderData.value, null, 2)
})

const rendererDataDisplay = computed(() => {
  return JSON.stringify(rendererData.value, null, 2)
})

/**
 * 监听构建器数据变化，自动更新配置字符串
 */
watch(
  builderData,
  (newData) => {
    configString.value = JSON.stringify(newData, null, 2)
  },
  { deep: true, immediate: true }
)

/**
 * 配置字符串手动编辑处理
 */
const onConfigStringChange = () => {
  // 可以在这里添加配置验证逻辑
}

/**
 * 表单提交处理
 */
const onSubmit = (data: Record<string, any>) => {
  ElMessage.success('表单提交成功！')
  console.log('提交的数据:', data)
}

/**
 * 表单验证处理
 */
const onValidate = (isValid: boolean, errors: Record<string, string>) => {
  if (isValid) {
    ElMessage.success('表单验证通过')
  } else {
    ElMessage.error('表单验证失败')
    console.log('验证错误:', errors)
  }
}

/**
 * 验证渲染器表单
 */
const validateRenderer = () => {
  if (rendererRef.value) {
    rendererRef.value.validateAll()
  }
}

/**
 * 重置渲染器表单
 */
const resetRenderer = () => {
  if (rendererRef.value) {
    rendererRef.value.resetForm()
  }
}

/**
 * 填充示例数据
 */
const fillSampleData = () => {
  if (rendererRef.value) {
    const sampleData = {
      field_1: '示例文本',
      field_2: 42,
      field_3: true,
      field_4: 'option1',
      field_5: ['option1', 'option2']
    }
    rendererRef.value.setFormData(sampleData)
    ElMessage.success('示例数据已填充')
  }
}

/**
 * 加载示例配置
 */
const loadSampleConfig = () => {
  const sampleConfig = {
    fields: [
      {
        id: 'field_1',
        type: 'string',
        key: 'username',
        label: '用户名',
        placeholder: '请输入用户名',
        required: true
      },
      {
        id: 'field_2',
        type: 'password',
        key: 'password',
        label: '密码',
        placeholder: '请输入密码',
        required: true
      },
      {
        id: 'field_3',
        type: 'number',
        key: 'age',
        label: '年龄',
        placeholder: '请输入年龄',
        min: 0,
        max: 120,
        step: 1
      },
      {
        id: 'field_4',
        type: 'select',
        key: 'gender',
        label: '性别',
        placeholder: '请选择性别',
        options: [
          { label: '男', value: 'male' },
          { label: '女', value: 'female' }
        ]
      },
      {
        id: 'field_5',
        type: 'multiSelect',
        key: 'hobbies',
        label: '爱好',
        placeholder: '请选择爱好',
        options: [
          { label: '读书', value: 'reading' },
          { label: '运动', value: 'sports' },
          { label: '音乐', value: 'music' },
          { label: '旅行', value: 'travel' }
        ]
      },
      {
        id: 'field_6',
        type: 'switch',
        key: 'newsletter',
        label: '订阅邮件',
        desc: '是否订阅我们的邮件通知'
      },
      {
        id: 'field_7',
        type: 'date',
        key: 'birthday',
        label: '生日',
        placeholder: '请选择生日',
        valueFormat: 'YYYY-MM-DD'
      },
      {
        id: 'field_8',
        type: 'textarea',
        key: 'bio',
        label: '个人简介',
        placeholder: '请输入个人简介',
        rows: 4
      },
      {
        id: 'field_9',
        type: 'rate',
        key: 'satisfaction',
        label: '满意度评分'
      }
    ],
    version: '1.0.0'
  }

  builderData.value = sampleConfig
  ElMessage.success('示例配置已加载')
}

/**
 * 清空配置
 */
const clearConfig = () => {
  builderData.value = { fields: [], version: '1.0.0' }
  ElMessage.success('配置已清空')
}

/**
 * 导出配置
 */
const exportConfig = () => {
  if (!builderData.value.fields || builderData.value.fields.length === 0) {
    ElMessage.warning('没有配置可导出')
    return
  }

  const configJson = JSON.stringify(builderData.value, null, 2)
  const blob = new Blob([configJson], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `custom-field-config-${Date.now()}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)

  ElMessage.success('配置已导出')
}

/**
 * 导入配置
 */
const importConfig = () => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json'

  input.onchange = (e: any) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e: any) => {
      try {
        const config = e.target.result
        const parsedConfig = JSON.parse(config) // 验证JSON格式并解析
        builderData.value = parsedConfig
        ElMessage.success('配置导入成功')
      } catch (error) {
        ElMessage.error('配置文件格式错误')
      }
    }
    reader.readAsText(file)
  }

  input.click()
}

// 监听数据变化
watch(builderData, () => {
  // console.log('构建器数据变化:', builderData.value)
}, { deep: true })

watch(rendererData, () => {
  // console.log('渲染器数据变化:', rendererData.value)
}, { deep: true })
</script>

<style lang="scss" scoped>
.custom-field-demo {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.el-header {
  background-color: white;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 20px;

  h1 {
    margin: 0 0 8px 0;
    color: #303133;
    font-size: 24px;
  }

  p {
    margin: 0;
    color: #606266;
    font-size: 14px;
  }
}

.el-main {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;

  span {
    font-weight: 500;
    color: #303133;
  }
}

.demo-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.el-card {
  margin-bottom: 0;

  :deep(.el-card__body) {
    padding: 20px;
  }
}

// 响应式设计
@media (max-width: 1200px) {
  .el-col {
    margin-bottom: 20px;
  }
}

@media (max-width: 768px) {
  .demo-actions {
    flex-direction: column;

    .el-button {
      width: 100%;
    }
  }

  .card-header {
    flex-direction: column;
    gap: 8px;
    align-items: flex-start;
  }
}
</style>