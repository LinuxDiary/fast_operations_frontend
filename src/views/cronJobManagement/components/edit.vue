<template>
  <el-drawer v-model="drawer" :title="isEdit ? '编辑定时任务' : '创建定时任务'" size="100%" class="cron-job-edit-drawer">
    <el-row v-loading="editLoading">
      <el-col :span="12">
        <el-form :model="formData" :rules="formRules" ref="formRef" label-width="120px" class="cron-job-form">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="任务名称" prop="task_name">
                <el-input v-model="formData.task_name" placeholder="请输入任务名称" clearable />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="任务类型" prop="type">
                <el-select v-model="formData.schedule_type" placeholder="请选择任务类型" style="width: 100%">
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
              <el-form-item label="定时配置" prop="schedule_config">
                <el-input v-model="formData.schedule_config" placeholder="请输入Cron表达式" clearable>
                  <template #append>
                    <el-button @click="showCronHelper = true">帮助</el-button>
                  </template>
                </el-input>
                <div class="cron-help-text">
                  <small>格式：分 时 日 月 周，例如：0 2 * * * (每天凌晨2点)</small>
                </div>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="执行服务器" prop="host_ids">
                <selectHost v-model="formData.host_ids" placeholder="请选择执行服务器" />
              </el-form-item>
              <el-form-item label="任务状态" prop="enabled">
                <el-radio-group v-model="formData.enabled">
                  <el-radio :label="true">启用</el-radio>
                  <el-radio :label="false">禁用</el-radio>
                </el-radio-group>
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

          <!-- 脚本任务配置 -->
          <!-- <template v-if="formData.type === 'cron'">
            <el-divider content-position="left">脚本配置</el-divider>
            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="选择脚本" prop="script_id">
                  <selectScript v-model="formData.script_id" @change="handleScriptChange" placeholder="请选择脚本" />
                </el-form-item>
              </el-col>
              <el-col :span="12">

              </el-col>
            </el-row>
          </template> -->
          <el-form-item label="脚本" prop="script_list">
            <div class="script-form ">
              <el-button type="primary" @click="addScript">添加脚本</el-button>
              <VueDraggable v-model="scriptList" :animation="150" ghostClass="ghost" class="container">
                <div class="script-item" v-for="(item, index) in scriptList" :key="item.index_id || index">
                  <div class="script-item-content" :class="{ 'selected': selectedIndex === index }"
                    @click="selectScript(index)">
                    <el-icon class="move-icon">
                      <DCaret />
                    </el-icon>
                    <span class="step-number">第{{ index + 1 }}步</span>
                    <SelectScript class="script-select" v-model="item.script_id" style="width: 200px"
                      @change="(value) => handleScriptChange(index, value)" placeholder="选择脚本" />
                    <div class="action-buttons">
                      <el-button type="primary" size="small" @click="editScript(index)" text>编辑</el-button>
                      <el-button type="danger" size="small" @click="removeScript(index)" text>删除</el-button>
                    </div>
                  </div>
                </div>
              </VueDraggable>
            </div>
          </el-form-item>
        </el-form>
      </el-col>
      <el-col :span="12">
        <div class="scripts-container" ref="scriptsContainerRef" @scroll="handleScroll">
          <div v-for="(script, index) in scriptList" :key="script.index_id || index"
            :ref="el => setScriptRef(el, index)" class="script-detail-card"
            :class="{ 'active': selectedIndex === index }">
            <div class="script-header">
              <h3>第{{ index + 1 }}步配置</h3>
              <el-tag v-if="script.script_name" type="success">{{ script.script_name }}</el-tag>
              <el-tag v-else type="info">未选择脚本</el-tag>
            </div>
            <el-form :model="script" label-width="80px" class="script-form">
              <el-form-item label="脚本名称">
                <SelectScript style="width: 100%" v-model="script.script_id"
                  @change="(value) => handleScriptChange(index, value)" placeholder="选择脚本" />
              </el-form-item>
              <el-form-item label="脚本类型" v-if="script.script_type">
                {{ script.script_type }}
              </el-form-item>
              <el-form-item label="标签" v-if="script.tags && script.tags.length > 0">
                <el-tag v-for="tag in script.tags" :key="tag" style="margin-right: 8px;">{{ tag }}</el-tag>
              </el-form-item>
              <el-form-item label="描述" v-if="script.description">
                <div class="description-text">{{ script.description }}</div>
              </el-form-item>
              <el-form-item label="参数" v-if="script.form_str">
                <anylysisScript :typeObj="TypeParser.parseType(script.form_str)" v-model="script.parameters" />
              </el-form-item>
            </el-form>
            <template v-if="!script.script_id">
              <el-empty description="请先选择脚本" :image-size="80" />
            </template>
          </div>
        </div>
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
      <p><code>分 时 日 月 周</code></p>

      <h4>常用示例：</h4>
      <ul>
        <li><code>0 2 * * *</code> - 每天凌晨2点执行</li>
        <li><code>*/5 * * * *</code> - 每5分钟执行一次</li>
        <li><code>0 9-17 * * 1-5</code> - 工作日9点到17点每小时执行</li>
        <li><code>0 0 1 * *</code> - 每月1号凌晨执行</li>
        <li><code>0 0 * * 0</code> - 每周日凌晨执行</li>
        <li><code>30 14 * * 1</code> - 每周一下午2点30分执行</li>
        <li><code>0 */2 * * *</code> - 每2小时执行一次</li>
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
            <td>, - * /</td>
          </tr>
          <tr>
            <td>月</td>
            <td>1-12</td>
            <td>, - * /</td>
          </tr>
          <tr>
            <td>周</td>
            <td>0-7 (0和7都表示周日)</td>
            <td>, - * /</td>
          </tr>
        </tbody>
      </table>

      <h4>特殊字符说明：</h4>
      <ul>
        <li><code>*</code> - 匹配任何值</li>
        <li><code>,</code> - 分隔多个值，如：1,3,5</li>
        <li><code>-</code> - 表示范围，如：1-5</li>
        <li><code>/</code> - 表示步长，如：*/5 表示每5个单位</li>
      </ul>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import TagSelector from '@/components/TagSelector/index.vue'
// import selectScript from '@/components/selectScript/index.vue'
// import selectHost from '@/components/selectHost/index.vue'
// import selectTemplate from '@/components/selectTemplate/index.vue'
import SelectScript from '@/components/selectScript/index.vue'
import anylysisScript from '@/components/fast-form/renderer/analysis/index.vue'
import selectHost from '@/components/selectHost/index.vue'
import { cronJob } from '@/api'
import TypeParser from '@/components/fast-form/utils/analysis'
import { VueDraggable } from 'vue-draggable-plus';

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
  schedule_type: 'cron',
  schedule_config: '',
  enabled: true,
  tags: [],
  template_id: '',
  host_ids: [],
  timeout: 0,
  retry_count: 3,
  notify_on_failure: true,
  type: 'script'
})

// 表单验证规则
const formRules = {
  task_name: [
    { required: true, message: '请输入任务名称', trigger: 'blur' }
  ],
  type: [
    { required: true, message: '请选择任务类型', trigger: 'change' }
  ],
  schedule_config: [
    { required: true, message: '请输入Cron表达式', trigger: 'blur' }
  ],
  status: [
    { required: true, message: '请选择任务状态', trigger: 'change' }
  ],
  script_id: [
    {
      validator: (rule: any, value: any, callback: any) => {
        if (formData.schedule_type === 'script' && !value) {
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
        if (formData.schedule_type === 'template' && !value) {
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
        if (formData.schedule_type === 'api' && !value) {
          callback(new Error('请输入API地址'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}
const editLoading=ref(false)
// 打开弹窗
const open = async (row?: any) => {
  drawer.value = true
  isEdit.value = !!row

  if (row) {
    // 编辑模式
    try {

      editLoading.value=true
      const res=await cronJob.detail(row.schedule_id)
      Object.assign(formData, {
        ...res,
        tags: res.tags || [],
        host_ids: res.host_ids || [],
        timeout: res.timeout || 300,
        retry_count: res.retry_count || 3,
        notify_on_failure: res.notify_on_failure !== false
      })
      scriptList.value = res.scripts.map((script: any) => {
        return {
          // ...script,
          index_id: Math.random().toString(36).slice(2, 11),
          parameters: script.params,
          script_id: script.id,
          script_name: script.scriptEntity.name,
          form_str: script.form_str,
          script_type: script.scriptEntity.script_type,
          description: script.scriptEntity.description,
          tags: script.scriptEntity.tags,
        }
      })
      console.log(scriptList.value, res.scripts)
    } catch (error) {
      console.log(error)
    } finally{
      editLoading.value=false
    }
  } else {
    // 创建模式
    Object.assign(formData, {
      id: '',
      name: '',
      description: '',
      type: 'script',
      cron_expression: '',
      enabled: true,
      tags: [],
      script_id: '',
      template_id: '',
      host_ids: [],
      timeout: 300,
      retry_count: 3,
      notify_on_failure: true
    })
    scriptList.value.push({
      script_id: '',
      form_str: '',
      index_id: Math.random().toString(36).slice(2, 11)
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

    const submitData = {
      ...formData,
      scripts: scriptList.value.map((item: any) => {
        return {
          id: item.script_id,
          form_str: item.form_str,
          params: item.parameters===""?{}:item.parameters
        }
      })
    }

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


const scriptList = ref<any>([])
const selectedIndex = ref<number>(-1)
const scriptsContainerRef = ref<HTMLElement>()
const scriptRefs = ref<(HTMLElement | null)[]>([])
const isScrolling = ref(false)

const addScript = () => {
  scriptList.value.push({
    script_id: '',
    form_str: '',
    index_id: Math.random().toString(36).slice(2, 11)
  })
}
const selectScript = (index: number) => {
  selectedIndex.value = index
  scrollToScript(index)
}
const removeScript = (index: number) => {
  scriptList.value.splice(index, 1)
}
const editScript = (index: number) => {
  // 编辑脚本逻辑，选中并滚动到对应脚本
  selectScript(index)
}
// 设置脚本元素ref
const setScriptRef = (el: any, index: number) => {
  if (el) {
    scriptRefs.value[index] = el
  }
}
// 滚动到指定脚本
const scrollToScript = async (index: number) => {
  if (!scriptsContainerRef.value || !scriptRefs.value[index]) return

  isScrolling.value = true
  await nextTick()

  const container = scriptsContainerRef.value
  const targetElement = scriptRefs.value[index]

  if (targetElement) {
    const containerHeight = container.clientHeight
    const elementTop = targetElement.offsetTop
    const elementHeight = targetElement.clientHeight

    const scrollTop = elementTop - (containerHeight - elementHeight) / 2

    container.scrollTo({
      top: Math.max(0, scrollTop),
      behavior: 'smooth'
    })

    setTimeout(() => {
      isScrolling.value = false
    }, 500)
  }
}
const handleScriptChange = (index: number, value: any) => {
  scriptList.value[index].form_str = value.form_str
  scriptList.value[index].parameters = TypeParser.typeChange(TypeParser.parseType(value.form_str))
  scriptList.value[index].script_name = value.name
  scriptList.value[index].script_id = value.id
  scriptList.value[index].script_type = value.script_type
  scriptList.value[index].description = value.description
  scriptList.value[index].tags = value.tags
}
const handleScroll = () => {
  if (isScrolling.value || !scriptsContainerRef.value) return

  const container = scriptsContainerRef.value
  const containerTop = container.scrollTop
  const containerHeight = container.clientHeight
  const containerCenter = containerTop + containerHeight / 2

  let closestIndex = 0
  let closestDistance = Infinity

  scriptRefs.value.forEach((el, index) => {
    if (el) {
      const elementTop = el.offsetTop
      const elementHeight = el.clientHeight
      const elementCenter = elementTop + elementHeight / 2
      const distance = Math.abs(elementCenter - containerCenter)

      if (distance < closestDistance) {
        closestDistance = distance
        closestIndex = index
      }
    }
  })

  if (closestIndex !== selectedIndex.value) {
    selectedIndex.value = closestIndex
  }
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

.script-form {
  // height: calc(100vh - 180px);
  padding-right: 20px;

  .script-item {
    margin-top: 12px;

    .script-item-content {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      background: #f8f9fa;
      border: 1px solid #e9ecef;
      border-radius: 8px;
      transition: all 0.2s ease;
      cursor: pointer;

      &:hover {
        background: #f1f3f4;
        border-color: #d0d7de;
      }

      &.selected {
        background: rgba(3, 191, 138, 0.1);
        border-color: #03bf8a;
        box-shadow: 0 0 0 2px rgba(3, 191, 138, 0.1);

        .step-number {
          color: #03bf8a;
          font-weight: 600;
        }
      }

      .move-icon {
        cursor: move;
        color: #6c757d;
        font-size: 16px;

        &:hover {
          color: #495057;
        }
      }

      .step-number {
        font-weight: 500;
        color: #495057;
        min-width: 60px;
        font-size: 14px;
      }

      .script-select {
        flex: 1;
        max-width: 300px;
      }

      .action-buttons {
        display: flex;
        gap: 8px;
        margin-left: auto;
      }
    }
  }
}

.right-detail {
  border-left: 1px solid #eee;
  padding-left: 20px;
  height: calc(100vh - 180px);
}

.scripts-container {
  // height: 100%;
  border-left: 1px solid #eee;

  padding-left: 20px;
  height: calc(100vh - 210px);
  overflow-y: auto;
  padding-right: 10px;

  .script-detail-card {
    margin-bottom: 30px;
    padding: 20px;
    border: 1px solid #e9ecef;
    border-radius: 12px;
    background: #fff;
    transition: all 0.3s ease;

    &.active {
      border-color: #03bf8a;
      box-shadow: 0 4px 12px rgba(3, 191, 138, 0.15);

      .script-header h3 {
        color: #03bf8a;
      }
    }

    .script-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      padding-bottom: 15px;
      border-bottom: 1px solid #f0f0f0;

      h3 {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        color: #303133;
        transition: color 0.3s ease;
      }
    }

    .script-form {
      .description-text {
        color: #606266;
      }
    }
  }
}
</style>
