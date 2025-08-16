<script setup lang="ts">
import { ref, onMounted } from "vue";
import { getCloudFuncs, getTemplateDetail } from '@/api';
import { deepClone } from "../../utils/index";
import DataEditor from "@/components/DataEditor/index.vue"
import ScriptDetail from "@/views/templateManagement/components/scriptDetail/index.vue"
import GroupList from "@/views/templateManagement/components/groupList/index.vue"
const rulesDataRules = {
  name: { required: true, message: '请输入模板名称' },
  version: { required: true, message: '请输入版本' },
  type: { required: true, message: '请输入类型' },
  config_template: { required: true, message: '请输入配置模板' }
}

const drawer = ref(false)
// 项目模板的值
const formData = ref<any>({
  action_script: []
});

// form表单实例
const formRef = ref();
//
const isEditTemplate = ref(false)
const fileList = ref<any>([])
// 开启
const loading = ref(false)

const open = async (row: any) => {
  drawer.value = true;
  rightScript.value = {}
  fileList.value = []
  isEditTemplate.value = !!row
  formData.value = {}
  groupList.value = []


  if (row) {
    loading.value = true

    const res = await getTemplateDetail(row.id)
    loading.value = false
    // 处理从服务器获取的JSON字符串格式的form_str
    const processedRes = { ...res }
    if (typeof res.form_str === 'string' && res.form_str) {
      try {
        processedRes.form_str = JSON.parse(res.form_str)
      } catch (error) {
        console.error('解析form_str JSON失败:', error)
        processedRes.form_str = []
      }
    } else if (!res.form_str) {
      processedRes.form_str = []
    }
    formData.value = deepClone(processedRes)
  } else {
    try {
      formData.value = deepClone({ form_str: [] })
      // getActionScript()
      formRef.value.resetFields();
    } catch {

    }

  }
}

// 确定设置模板
const handleConfirm = async () => {
  console.log(formData.value)
  try {
    await formRef.value.validate();

    // await updateTemlateList({ ...formData.value, form_str: JSON.stringify(formData.value.form_str) });
    if (isEditTemplate.value) {
    } else {
      // await createTemlateList(formData.value);
    }
    // await setClientTemplate(formData.value);
    drawer.value = false;
    emit('callback');
  } catch (err) {
    console.log(err);
  }
}

const emit = defineEmits(['callback'])

const groupList = ref<any>([])

defineExpose({
  open
})
onMounted(() => {
  // 初始化类型选项
  getCloudeFuncs()
})
const rightScript = ref<any>({})

const scriptDetailRef = ref()
const scriptList = ref<any>([])
const selectScript = (index: number) => {
  selectedIndex.value = index
  scriptDetailRef.value.scrollToScript(index)
}
const cloudFuncsList = ref<any>([])
const getCloudeFuncs = async () => {
  const res = await getCloudFuncs()
  cloudFuncsList.value = res
}


const selectedIndex = ref(-1)

import TypeParser from '@/components/fast-form/utils/analysis'
const handleScriptChange = (index: number, value: any) => {
  scriptList.value[index].form_str = value.form_str
  scriptList.value[index].parameters = TypeParser.typeChange(TypeParser.parseType(value.form_str))
  scriptList.value[index].script_name = value.name
  scriptList.value[index].script_id = value.id
  scriptList.value[index].script_type = value.script_type
  scriptList.value[index].description = value.description
  scriptList.value[index].tags = value.tags
}
const removeScript = (index: number) => {
  scriptList.value.splice(index, 1)
}
const editScript = (index: number) => {
  selectScript(index)
}
</script>
<template>
  <div>
    <el-drawer v-model="drawer" title="添加模板" size="100%" class="tmp-drawer">
      <el-row style="height: 100%;" v-loading="loading">
        <el-col :span="12" class="tmp-drawer-left">
          <div class="templat-left-top">
            <el-form :model="formData" ref="formRef" label-width="auto" require-asterisk-position="right"
              :rules="rulesDataRules">
              <div style="margin-bottom: 20px;">
                <el-form-item label="模板名称" prop="name" class="template-name-field">
                  <el-input v-model="formData.name" placeholder="请输入模板名称" style="width: 20rem;" clearable />
                </el-form-item>
                <el-form-item label="自定义字段">
                  <div class="fields-container">
                    <DataEditor v-model="formData.config" />
                  </div>
                </el-form-item>
              </div>
            </el-form>
          </div>
          <div class="templat-left-bottom">
            <GroupList v-model:groutList="groupList" v-model:scriptList="scriptList"
              v-model:selectedIndex="selectedIndex" @selectScript="selectScript"
              @handleScriptChange="handleScriptChange" @editScript="editScript" @removeScript="removeScript" />
          </div>
        </el-col>
        <el-col :span="12" style="height: 100%;">
          <div class="templat-right">
            <div class="templat-right-bottom">
              <ScriptDetail v-model="scriptList" v-model:selectedIndex="selectedIndex" ref="scriptDetailRef" />
            </div>
          </div>
        </el-col>
      </el-row>
      <template #footer>
        <span class="dialog-footer template-footer-actions">
          <el-button @click="drawer = false">取消</el-button>
          <el-button type="primary" @click="handleConfirm">确定</el-button>
        </span>
      </template>
    </el-drawer>
  </div>



</template>
<style lang="scss">
.tmp-drawer {
  .el-drawer__header {
    padding-bottom: 20px;
    margin-bottom: 0;
    border-bottom: 1px solid transparent;
  }

  .el-drawer__body {
    background: #F6F9FA;
    .tmp-drawer-left {
      border-radius: 8px;
    }

  }
}
</style>
<style lang="scss" scoped>
.el-form-item .el-form-item {
  margin-bottom: 18px;
}

.tmp-drawer-left {
  height: 100%;

  .templat-left-top {
    height: calc(50% - 20px);
    overflow: auto;
    background-color: #fff;
    border-radius: 8px;
    padding: 10px;

  }

  .fields-container {
    width: 100%;
    height: calc(100vh - 830px);
    overflow: auto;
  }

  .templat-left-bottom {
    overflow: auto;
    margin-top: 20px;
    height: calc(50% - 20px);
    height: 50%;

    background-color: #fff;
    border-radius: 8px;
  }

  .action-header {
    padding-left: 20px;
    height: 60px;
    display: flex;
    align-items: center;
    border-bottom: 1px solid #eee;
  }
}

.templat-right {
  height: 100%;
  // border-left: 1px solid #eee;
  padding: 0 20px;

  &-top {
    height: calc(50% - 20px);
    overflow: auto;
    background-color: #fff;
    border-radius: 8px;
  }

  &-bottom {
    overflow: auto;
    // margin-top: 20px;
    background-color: #fff;
    border-radius: 8px;
    height: 100%;
    overflow: auto;


  }

  .upload-warp {
    padding: 10px;
    height: calc(100% - 40px);
  }

  .action-header {
    padding-left: 20px;
    height: 60px;
    display: flex;
    align-items: center;
    border-bottom: 1px solid #eee;
  }
}

.template-menu {
  margin-top: 10px;

  .el-menu-item {
    border-left: 2px solid transparent;

    &.is-active {
      background-color: rgba(3, 191, 138, 0.1);
      border-left: 2px solid #03bf8a;
    }
  }
}

.menu-item {
  display: flex;
  // flex-direction: column;
  justify-content: space-between;
  // line-height: 20px;
  width: 100%;

  .menu-item-title {
    font-size: 16px;
    width: 230px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    // color: #000000;
  }

  .menu-item-tools {
    color: var(--el-color-primary);

    &-delete {
      color: #FF4D4F;
    }
  }

}

.script-right-title {
  font-size: 24px;
  margin-bottom: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;

  .right-card {
    box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
    padding: 10px;
    border-radius: 4px;

  }

  .el-icon {
    cursor: pointer;
    margin-left: 10px;
  }
}
</style>
