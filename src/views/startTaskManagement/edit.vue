<template>
  <el-dialog v-model="dialogVisble" fullscreen :title="isEdit ? '编辑任务' : '新增任务'">
    <el-row>
      <el-col :span="12" class="script-form">
        <el-form :model="scriptForm" :rules="scriptFormRules" ref="scriptFormRef" label-width="80px">
          <el-form-item label="任务名称" prop="name">
            <el-input v-model="scriptForm.name" placeholder="请输入任务名称" />
          </el-form-item>
          <el-form-item label="标签" prop="tags">
            <TagSelector v-model="scriptForm.tags" />
          </el-form-item>
          <el-form-item label="描述" prop="description">
            <el-input v-model="scriptForm.description" placeholder="请输入描述" />
          </el-form-item>
          <el-form-item label="脚本" prop="script_list">
            <div>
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
      <el-col :span="12" class="right-detail">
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
                <anylysisScript :key="`script-${index}-${script.script_id}`"
                  :typeObj="TypeParser.parseType(script.form_str)" v-model="script.parameters" />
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
      <el-button @click="dialogVisble = false">取消</el-button>
      <el-button type="primary" @click="handleAddScriptConfirm">确定</el-button>
    </template>
  </el-dialog>

</template>

<script setup lang="ts">
import { onMounted, ref, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import { DCaret } from '@element-plus/icons-vue';
import SelectScript from '@/components/selectScript/index.vue'
import anylysisScript from '@/components/fast-form/renderer/analysis/index.vue'
import TypeParser from '@/components/fast-form/utils/analysis'
import { VueDraggable } from 'vue-draggable-plus';
import { startUp } from '@/api';

const dialogVisble = ref(false)
const isEdit = ref(false)
const scriptForm = ref<any>({})
const emit = defineEmits(['close'])
const loading = ref(false)
const open = async (row?: any) => {
  dialogVisble.value = true
  if (row) {
    try {
      loading.value = true
      const res = await startUp.details(row)
      scriptForm.value = {
        ...res
      }
      // 确保现有的脚本项都有index_id
      if (res.script_entities && Array.isArray(res.script_entities)) {
        scriptList.value = res.script_entities.map((item: any) => {
          return {
            index_id: item.index_id || Math.random().toString(36).slice(2, 11),
            name: item.name,
            form_str: item.form_str,
            description: item.description,
            tags: item.tags,
            script_id: item.id,
            parameters: res.params[item.id].params,
          }
        })
        // scriptList.value = res.scripts.map((script: any) => ({
        //   index_id: script.index_id || Math.random().toString(36).slice(2, 11),
        //   name: script.name,
        //   parameters: script.params,
        //   form_str: script.scriptEntity.form_str,
        //   script_type: script.scriptEntity.script_type,
        //   description: script.scriptEntity.description,
        //   tags: script.scriptEntity.tags,
        //   script_id: script.id,
        // }))
      }
    } catch {

    } finally {
      loading.value = false

    }
  } else {
    scriptForm.value = {}
    scriptList.value = []
    addScript()
    selectedIndex.value = 0
  }
  isEdit.value = !!row


}

const addScript = () => {
  scriptList.value.push({
    script_id: '',
    form_str: '',
    index_id: Math.random().toString(36).slice(2, 11)
  })
}

const removeScript = (index: number) => {
  scriptList.value.splice(index, 1)
}
const editScript = (index: number) => {
  // 编辑脚本逻辑，选中并滚动到对应脚本
  selectScript(index)
}
const scriptList = ref<any>([])
const selectedIndex = ref<number>(-1)
const scriptsContainerRef = ref<HTMLElement>()
const scriptRefs = ref<(HTMLElement | null)[]>([])
const isScrolling = ref(false)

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

const selectScript = (index: number) => {
  selectedIndex.value = index
  scrollToScript(index)
}
const scriptFormRef = ref()
const handleAddScriptConfirm = async () => {
  const valid = await scriptFormRef.value.validate()
  const obj = {}
  scriptList.value.forEach((element: { script_id: string | number; parameters: string; }) => {
    (obj as Record<string, any>)[element.script_id] = {
      params: element.parameters === "" ? {} : element.parameters
    }
  });
  if (!valid) { return }
  const params = {
    ...scriptForm.value,
    scripts: scriptList.value.map((item: any) => {
      return item.script_id
      // {
      // id: item.script_id,
      // form_str: item.form_str,
      // params: item.parameters===""?{}:item.parameters
      // }
    }),
    params: obj
  }
  if (isEdit.value) {
    try {
      await startUp.update(params)
      ElMessage.success('更新成功')
      dialogVisble.value = false
      emit('close')
    } catch {

    }
  } else {

    try {
      await startUp.create(params)
      ElMessage.success('添加成功')
      dialogVisble.value = false
      emit('close')
    } catch {

    }
  }

}

const handleScriptChange = (index: number, value: any) => {
  // 创建新的对象来避免递归更新
  const updatedScript = {
    ...scriptList.value[index],
    form_str: value.form_str,
    parameters: TypeParser.typeChange(TypeParser.parseType(value.form_str)),
    script_name: value.name,
    script_id: value.id,
    script_type: value.script_type,
    description: value.description,
    tags: value.tags
  }

  // 替换整个数组项而不是修改属性
  scriptList.value.splice(index, 1, updatedScript)
  console.log(scriptList.value)
}

const scriptFormRules = {
  name: [
    { required: true, message: '请输入任务名称', trigger: 'blur' }
  ],
}
onMounted(() => {
})
defineExpose({ open })

</script>

<style lang="scss" scoped>
.code-box {
  height: calc(100vh - 200px);
  width: 100%;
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

  .scripts-container {
    height: 100%;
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
}
</style>
