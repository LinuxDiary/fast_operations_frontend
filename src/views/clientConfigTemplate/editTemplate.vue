<script setup lang="ts">
import { ref, onMounted } from "vue";
import { setClientTemplate, getUserList, createTemlateList, updateTemlateList } from '@/api';
import { deepClone } from "../../utils/index";
import analysisType from "./components/analysisType.vue";
import previewComponent from "../clientConfig/previewComponent/index.vue";
import { MdEditor } from "md-editor-v3";
import { ElMessage } from "element-plus";
import { getCallTemplateList } from "@/api/index";
import ObjectInput from "./components/ObjectInput.vue";
interface FormDataType {
  id?: number
  name?: string,
  version?: string,
  type?: string,
  config_template?: any,
  user_permission?: [],
  description: string
}


const rulesDataRules = {
  name: { required: true, message: '请输入模板名称' },
  version: { required: true, message: '请输入版本' },
  type: { required: true, message: '请输入类型' },
  config_template: { required: true, message: '请输入配置模板' }
}

const analysisTypeRef = ref();
const drawer = ref(false)
// 项目模板的值
const formData = ref<any>({

});
const updateRequestParam = () => {

}
const templateData = {
  action_script: [
    {
      script: [{
        parameters: {},
        index: 1,
        type:'ansible'
      }]
    }
  ]
}
// form表单实例
const formRef = ref();
//
const previewComponentRef = ref()

// 开启
const open = (row: any) => {
  drawer.value = true;
  formData.value = row ? deepClone(row) : deepClone(templateData)
  formRef.value.resetFields();
}

// 确定设置模板
const handleConfirm = async () => {
  console.log(formData.value)
  try {
    await formRef.value.validate();
    if (formData.value.id) {
      await updateTemlateList(formData.value);
    } else {
      await createTemlateList(formData.value);
    }
    // await setClientTemplate(formData.value);
    drawer.value = false;
    emit('callback');
  } catch (err) {
    console.log(err);
  }
}


const configOptionHandler = (config_template: any) => {
  if (!config_template) {
    ElMessage({
      message: '请先填写配置模板',
    })
    return
  }

  previewComponentRef.value.open({ type: config_template, value: {} })
}


const emit = defineEmits(['callback'])


const handleOpenAna = (index: number) => {
  // openIndex.value = index;
  analysisTypeRef.value.open()

}

const handleAddScript = () => {
  formData.value.action_script.push({
    script: [{
      parameters: {},
      index: 1
    }]
  })
}
const handleDelete = (index: number) => {
  if (formData.value.action_script.length > 1) {
    formData.value.action_script.splice(index, 1);
  }
}
const handleAddScriptChildren = (row: any) => {
  // row.script.push({ parameter: undefined })
  row.script.push({
    parameter: undefined,
    index: row.script.length + 1
  })
}
const handleDeleteChildren = (row: any, index: number) => {
  if (row.script.length > 1) {
    row.script.splice(index, 1);
  }
}
defineExpose({
  open
})
onMounted(() => {
})
const typeList = [
  'action', 'npm', 'go', 'python', 'shell', 'javascript', 'file', 'ansible'
]
</script>

<template>
  <div>
    <el-drawer v-model="drawer" title="添加模板" size="40%">
      <el-form :model="formData" ref="formRef" label-width="auto" require-asterisk-position="right"
        :rules="rulesDataRules">
        <div style="margin-bottom: 20px;">
          <el-form-item label="模板名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入模板名称" style="width: 20rem;" clearable />
          </el-form-item>
          <el-form-item label="版本" prop="version">
            <el-input v-model="formData.version" placeholder="请输入版本" style="width: 20rem;" clearable />
          </el-form-item>
          <el-form-item label="类型" prop="type">
            <el-input v-model="formData.type" placeholder="请输入类型" clearable style="width: 20rem;" />
          </el-form-item>
          <el-form-item label="执行脚本">
            <div style="width: 100%;" v-for="(item1, index) in formData.action_script">
              <div class="script-run">
                <div class="script-title"> 执行脚本</div>
                <div>
                  <el-button size="small" type="primary" @click="handleAddScript()">添加</el-button>
                  <el-button size="small" style="margin-left: 10px;" type="warning"
                    @click="handleDelete(index)">删除</el-button>
                </div>
              </div>
              <el-form ref="formRef" label-width="auto" require-asterisk-position="right">
                <el-form-item label="名称" prop="name">
                  <el-input v-model="item1.name" placeholder="请输入" clearable style="width: 20rem;" />
                </el-form-item>
                <el-form-item label="描述" prop="description">
                  <el-input v-model="item1.description" placeholder="请输入描述" clearable style="width: 20rem;" />
                </el-form-item>
                <el-form-item label="">
                  <div style="width: 100%;" v-for="(item, index1) in item1.script" :key="index1">
                    <div class="script-run">

                      <div class="script-title"> 脚本</div>
                      <div>
                        <el-button size="small" type="primary" @click="handleAddScriptChildren(item1)">添加</el-button>
                        <el-button size="small" style="margin-left: 10px;" type="warning"
                          @click="handleDeleteChildren(item1, index1)">删除</el-button>
                      </div>
                    </div>

                    <div style="margin-bottom: 8px;">
                      <el-form-item label="排序" prop="index">
                        <el-input-number :min="1" v-model="item.index" placeholder="请输入" clearable />
                      </el-form-item>
                      <el-form-item label="类型" prop="type">
                        <el-select v-model="item.type" placeholder="请输入类型" clearable style="width: 20rem;">
                          <el-option v-for="item in typeList" :key="item" :value="item" :label="item">{{ item
                            }}</el-option>
                        </el-select>
                      </el-form-item>
                      <el-form-item label="描述" prop="description">
                        <el-input v-model="item.description" placeholder="请输入描述" clearable style="width: 20rem;" />
                      </el-form-item>
                      <el-form-item label="命令" prop="scirpt">
                        <el-input v-model="item.scirpt" placeholder="请输入命令" clearable style="width: 20rem;" />
                      </el-form-item>
                      <el-form-item label="环境" prop="env">
                        <el-input v-model="item.env" placeholder="请输入环境" clearable style="width: 20rem;" />
                      </el-form-item>
                      <el-form-item label="配置文件名称" prop="env">
                        <el-input v-model="item.cfg" placeholder="请输入" clearable style="width: 20rem;" />
                      </el-form-item>
                      <el-form-item label="配置字段" prop="env">
                        <ObjectInput :model-value="item.parameters" @update:model-value="(val) => {
                          item.parameters = val
                        }" />
                        <!-- <el-input v-model="item.env" placeholder="请输入环境" clearable /> -->
                      </el-form-item>
                    </div>
                  </div>
                </el-form-item>
              </el-form>
            </div>

          </el-form-item>

          <el-form-item label="配置模板" prop="description">
            <el-input v-model="formData.form_str" placeholder="请输入配置模板" style="width: 20rem;" clearable />
            <el-button type="primary" style="margin-left: 10px;" @click="handleOpenAna">类型解析</el-button>
            <el-button type="primary" style="margin-left: 10px;"
              @click="configOptionHandler(formData.form_str)">配置解析</el-button>
          </el-form-item>
          <!-- <el-form-item label="配置模板说明" prop="description">
            <md-editor v-model="formData.description" noUploadImg noPrettier :preview="false"
              :toolbarsExclude="['github', 'preview', 'previewOnly', 'htmlPreview', 'catalog']" />
          </el-form-item> -->
        </div>
      </el-form>

      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </template>
    </el-drawer>

    <analysisType ref="analysisTypeRef" @close="(e) => formData.form_str = e" />
    <previewComponent ref="previewComponentRef" />
  </div>
</template>

<style lang="scss" scoped>
.el-form-item .el-form-item {
  margin-bottom: 18px;
}

.script-run {
  border-bottom: 1px solid #DEDEDE;
  padding: 0 0 20px 0;
  margin-bottom: 20px;

  .script-title {
    font-weight: 800;
    font-size: 16px;
    color: #000000;
  }
}
</style>