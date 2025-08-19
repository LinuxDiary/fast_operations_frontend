<template>
  <el-drawer v-model="drawer" :title="isEdit ? '编辑定时任务' : '创建定时任务'" size="100%" class="cron-job-edit-drawer">
    <el-row>
      <el-col :span="12">
        <el-form :model="formData" :rules="formRules" ref="formRef" label-width="120px" class="cron-job-form">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="任务名称" prop="name">
                <el-input v-model="formData.task_name" placeholder="请输入任务名称" clearable />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="任务类型" prop="type">
                <el-select v-model="formData.type" placeholder="请选择任务类型" style="width: 100%">
                  <el-option label="定时任务" value="cron" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :span="24">
              <el-form-item label="任务描述" prop="description">
                <el-input v-model="formData.description" type="textarea" :rows="3" placeholder="请输入任务描述" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="定时配置" prop="cron_expression">
                <el-input v-model="formData.cron_expression" placeholder="请输入Cron表达式" clearable>
                  <template #append>
                    <el-button @click="showCronHelper = true">帮助</el-button>
                  </template>
                </el-input>
                <div class="cron-help-text">
                  <small>格式：秒 分 时 日 月 周，例如：0 0 2 * * ? (每天凌晨2点)</small>
                </div>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="任务状态" prop="status">
                <el-select v-model="formData.status" placeholder="请选择任务状态" style="width: 100%">
                  <el-option label="启用" value="enabled" />
                  <el-option label="禁用" value="disabled" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :span="24">
              <el-form-item label="标签">
                <TagSelector v-model="formData.tags" />
              </el-form-item>
            </el-col>
          </el-row>

          <!-- 脚本任务配置 -->
          <template v-if="formData.type === 'script'">
            <el-divider content-position="left">脚本配置</el-divider>
            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="选择脚本" prop="script_id">
                  <selectScript v-model="formData.script_id" @change="handleScriptChange" placeholder="请选择脚本" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="执行服务器" prop="host_ids">
                  <selectHost v-model="formData.host_ids" @change="handleHostChange" placeholder="请选择执行服务器" />
                </el-form-item>
              </el-col>
            </el-row>
          </template>



          <el-divider content-position="left">高级配置</el-divider>
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="超时时间(秒)">
                <el-input-number v-model="formData.timeout" :min="1" :max="3600" placeholder="超时时间"
                  style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="重试次数">
                <el-input-number v-model="formData.retry_count" :min="0" :max="10" placeholder="重试次数"
                  style="width: 100%" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="20">
            <el-col :span="24">
              <el-form-item label="失败通知">
                <el-switch v-model="formData.notify_on_failure" active-text="开启" inactive-text="关闭" />
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
      </el-col>
      <el-col :span="12">

      </el-col>
    </el-row>

    <template #footer>
      <div class="drawer-footer">
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm" :loading="loading">
          {{ isEdit ? '更新' : '创建' }}
        </el-button>
      </div>
    </template>
  </el-drawer>

  <!-- Cron表达式帮助弹窗 -->
  <el-dialog v-model="showCronHelper" title="Cron表达式帮助" width="600px">
    <div class="cron-helper">
      <h4>Cron表达式格式：</h4>
      <p><code>秒 分 时 日 月 周</code></p>

      <h4>常用示例：</h4>
      <ul>
        <li><code>0 0 2 * * ?</code> - 每天凌晨2点执行</li>
        <li><code>0 */5 * * * ?</code> - 每5分钟执行一次</li>
        <li><code>0 0 9-17 * * MON-FRI</code> - 工作日9点到17点每小时执行</li>
        <li><code>0 0 0 1 * ?</code> - 每月1号凌晨执行</li>
        <li><code>0 0 0 ? * SUN</code> - 每周日凌晨执行</li>
      </ul>

      <h4>字段说明：</h4>
      <table class="cron-table">
        <tbody>
          <tr>
            <th>字段</th>
            <th>允许值</th>
            <th>特殊字符</th>
          </tr>
          <tr>
            <td>秒</td>
            <td>0-59</td>
            <td>, - * /</td>
          </tr>
          <tr>
            <td>分</td>
            <td>0-59</td>
            <td>, - * /</td>
          </tr>
          <tr>
            <td>时</td>
            <td>0-23</td>
            <td>, - * /</td>
          </tr>
          <tr>
            <td>日</td>
            <td>1-31</td>
            <td>, - * ? / L W</td>
          </tr>
          <tr>
            <td>月</td>
            <td>1-12</td>
            <td>, - * /</td>
          </tr>
          <tr>
            <td>周</td>
            <td>1-7或SUN-SAT</td>
            <td>, - * ? / L #</td>
          </tr>
        </tbody>
      </table>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import TagSelector from '@/components/TagSelector/index.vue'
import selectScript from '@/components/selectScript/index.vue'
import selectHost from '@/components/selectHost/index.vue'
import selectTemplate from '@/components/selectTemplate/index.vue'
import { cronJob } from '@/api'
// import { cronJob } from '@/api' // 需要添加相应的API

const drawer = ref(false)
const loading = ref(false)
const isEdit = ref(false)
const showCronHelper = ref(false)
const formRef = ref()

const emit = defineEmits(['callback'])

// 表单数据
const formData = reactive({
  id: '',
  task_name: '',
  description: '',
  type: 'cron',
  cron_expression: '',
  status: 'enabled',
  tags: [],
  script_id: '',
  template_id: '',
  host_ids: [],
  api_method: 'GET',
  api_url: '',
  api_headers: '',
  api_body: '',
  timeout: 0,
  retry_count: 3,
  notify_on_failure: true,
  enable: true
})

// 表单验证规则
const formRules = {
  name: [
    { required: true, message: '请输入任务名称', trigger: 'blur' }
  ],
  type: [
    { required: true, message: '请选择任务类型', trigger: 'change' }
  ],
  cron_expression: [
    { required: true, message: '请输入Cron表达式', trigger: 'blur' }
  ],
  status: [
    { required: true, message: '请选择任务状态', trigger: 'change' }
  ],
  script_id: [
    {
      validator: (rule: any, value: any, callback: any) => {
        if (formData.type === 'script' && !value) {
          callback(new Error('请选择脚本'))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ],
  template_id: [
    {
      validator: (rule: any, value: any, callback: any) => {
        if (formData.type === 'template' && !value) {
          callback(new Error('请选择模板'))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ],
  api_url: [
    {
      validator: (rule: any, value: any, callback: any) => {
        if (formData.type === 'api' && !value) {
          callback(new Error('请输入API地址'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

// 打开弹窗
const open = (row?: any) => {
  drawer.value = true
  isEdit.value = !!row

  if (row) {
    // 编辑模式
    Object.assign(formData, {
      ...row,
      tags: row.tags || [],
      host_ids: row.host_ids || [],
      timeout: row.timeout || 300,
      retry_count: row.retry_count || 3,
      notify_on_failure: row.notify_on_failure !== false
    })
  } else {
    // 创建模式
    Object.assign(formData, {
      id: '',
      name: '',
      description: '',
      type: 'cron',
      cron_expression: '',
      status: 'enabled',
      tags: [],
      script_id: '',
      template_id: '',
      host_ids: [],
      api_method: 'GET',
      api_url: '',
      api_headers: '',
      api_body: '',
      timeout: 300,
      retry_count: 3,
      notify_on_failure: true
    })
  }
}

// 确认提交
const handleConfirm = async () => {
  try {
    const valid = await formRef.value?.validate()
    if (!valid) {
      return
    }
    loading.value = true

    const submitData = { ...formData }

    if (isEdit.value) {
      await cronJob.update(submitData)
      ElMessage.success('更新成功')
    } else {

      await cronJob.create(submitData)
      ElMessage.success('创建成功')
    }

    drawer.value = false
    emit('callback')

  } catch (error) {
    console.error('提交失败:', error)
  } finally {
    loading.value = false
  }
}

// 脚本选择变化
const handleScriptChange = (script: any) => {
  console.log('选择的脚本:', script)
}

// 服务器选择变化
const handleHostChange = (hosts: any) => {
  console.log('选择的服务器:', hosts)
}

// 模板选择变化
const handleTemplateChange = (template: any) => {
  console.log('选择的模板:', template)
}

// 暴露方法
defineExpose({
  open
})
</script>

<style scoped lang="scss">
.cron-job-edit-drawer {
  .cron-job-form {
    padding: 20px;
  }

  .cron-help-text {
    margin-top: 4px;
    color: #909399;
  }

  .drawer-footer {
    text-align: right;
    padding: 20px;
    border-top: 1px solid #e4e7ed;
  }
}

.cron-helper {
  h4 {
    margin-top: 20px;
    margin-bottom: 10px;
    color: #303133;
  }

  ul {
    padding-left: 20px;

    li {
      margin-bottom: 8px;

      code {
        background: #f5f7fa;
        padding: 2px 6px;
        border-radius: 4px;
        font-family: 'Courier New', monospace;
      }
    }
  }

  .cron-table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 10px;

    th,
    td {
      border: 1px solid #e4e7ed;
      padding: 8px 12px;
      text-align: left;
    }

    th {
      background: #f5f7fa;
      font-weight: 500;
    }
  }
}

:deep(.el-drawer__body) {
  padding: 0;
}

:deep(.el-form-item__label) {
  font-weight: 500;
}
</style>
