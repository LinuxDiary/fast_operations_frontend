<script setup lang="ts">
import { ref, onMounted, nextTick } from "vue";
import { createActionButtom, createActionScript, createTemlateList, deleteActionButtom, deleteScript, deleteTemplateFile, getCloudFuncs, getFileList, getTemplateDetail, updataActionButtom, updateScript, updateTemlateList } from '@/api';
import { deepClone } from "../../utils/index";
import previewComponent from "./components/previewCustomField/index.vue";
import { ElMessage, ElMessageBox } from "element-plus";
import ObjectInput from "./components/ObjectInput.vue";
import CloudParamsInput from "./components/CloudParamsInput.vue";
import CustomFieldBuilder from "@/components/CustomFieldBuilder/index.vue"
import UploadDialog from "./components/UploadDialog.vue";
import analysisType from "./components/analysisType.vue";
import codeEdit from "@/components/codeEdit/index.vue";
import { useGuide } from '@/composables/useGuide'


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

// 指引相关
const { templateCreateDrawerGuide } = useGuide()
// form表单实例
const formRef = ref();
//
const previewComponentRef = ref()
const isEditTemplate = ref(false)
const fileList = ref<any>([])
// 开启
const loading = ref(false)
// 类型选项相关
const TYPE_OPTIONS_KEY = 'template_type_options'

// 类型选项数据
const typeOptions = ref<{ label: string; value: string }[]>([])

/**
 * 获取类型选项
 * @returns 类型选项数组
 */
const getTypeOptions = (): { label: string; value: string }[] => {
  try {
    const options = localStorage.getItem(TYPE_OPTIONS_KEY)
    return options ? JSON.parse(options) : [
      { label: 'shell', value: 'shell' },
      { label: 'javascript', value: 'javascript' },
      { label: 'ansible', value: 'ansible' }
    ]
  } catch (error) {
    console.error('获取类型选项失败:', error)
    return [
      { label: 'shell', value: 'shell' },
      { label: 'javascript', value: 'javascript' },
      { label: 'ansible', value: 'ansible' }
    ]
  }
}

/**
 * 保存类型选项到本地存储
 * @param options 类型选项数组
 */
const saveTypeOptions = (options: { label: string; value: string }[]) => {
  try {
    localStorage.setItem(TYPE_OPTIONS_KEY, JSON.stringify(options))
  } catch (error) {
    console.error('保存类型选项失败:', error)
  }
}

/**
 * 处理类型变化
 * @param value 选中的值
 */
const handleTypeChange = (value: string) => {
  if (!value || !value.trim()) return

  const trimmedValue = value.trim()

  // 检查是否为新创建的选项
  const exists = typeOptions.value.some(option => option.value === trimmedValue)
  if (!exists) {
    // 添加新选项
    const newOption = { label: trimmedValue, value: trimmedValue }
    typeOptions.value.unshift(newOption)

    // 限制选项数量为30个
    if (typeOptions.value.length > 30) {
      typeOptions.value.splice(30)
    }

    // 保存到本地存储
    saveTypeOptions(typeOptions.value)
  }

  formData.value.type = trimmedValue
}

/**
 * 初始化类型选项
 */
const initTypeOptions = () => {
  typeOptions.value = getTypeOptions()
}

const open = async (row: any) => {
  loading.value = true
  drawer.value = true;
  rightScript.value = {}
  fileList.value = []
  isEditTemplate.value = !!row
  formData.value = {}
  actionScript.value = []

  // 初始化类型选项
  initTypeOptions()

  // 如果是创建新模板且未显示过指引，则启动指引
  if (!row && !localStorage.getItem('template_create_drawer_guide_visited')) {
    nextTick(() => {
      setTimeout(() => {
        templateCreateDrawerGuide()
        localStorage.setItem('template_create_drawer_guide_visited', 'true')
      }, 1000)
    })
  }

  if (row) {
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
    actionScript.value = res.actionDetails
    if(res.actionDetails.length>0){
      const first=res.actionDetails[0]
          rightScript.value = first
    scriptList.value = first.scripts
    }
    getFileListData(res.id)
  } else {
    try {
      const res = await createTemlateList({})
      loading.value = false

      if (res) {
        formData.value = deepClone({ ...res, form_str: [] })
        // getActionScript()
      }
      formRef.value.resetFields();
    } catch  {

    }

  }
}

// 确定设置模板
const handleConfirm = async () => {
  console.log(formData.value)
  try {
    await formRef.value.validate();

    await updateTemlateList({ ...formData.value, form_str: JSON.stringify(formData.value.form_str) });
    // if (isEditTemplate.value) {
    // } else {
    //   await createTemlateList(formData.value);
    // }
    // await setClientTemplate(formData.value);
    drawer.value = false;
    emit('callback');
  } catch (err) {
    console.log(err);
  }
}


const configOptionHandler = (config_template: any) => {
  console.log(config_template)
  if (!config_template) {
    ElMessage({
      message: '请先填写配置模板',
    })
    return
  }

  previewComponentRef.value.open(JSON.stringify(config_template))
}


const emit = defineEmits(['callback'])

const addActionDialogVisible = ref(false)
const handleAddScript = () => {
  isEditAction.value = false
  addActionDialogVisible.value = true
  actionForm.value = deepClone(defaultActionRow)
}

const actionScript = ref<any>([])
const handleAddActionConfirm = async () => {
  const valid = await actionFormRef.value.validate((valid: any) => valid)
  if (!valid) {
    return
  }
  if (isEditAction.value) {
    const params = {
      ...actionForm.value,
      template_id: formData.value.id
    }
    const res = await updataActionButtom(params)
    // formData.value.
    // getActionScript()
    actionScript.value[actionScript.value.findIndex((item: any) => item.id === res.id)] = res
    rightScript.value = res
    // currentActionRow.value.name = actionForm.value.name
    // currentActionRow.value.description = actionForm.value.description
    addActionDialogVisible.value = false
    return
  }
  // formData.value.action_script = []
  const params = {
    name: actionForm.value.name,
    description: actionForm.value.description,
    template_id: formData.value.id
  }
  const res = await createActionButtom(params)
  // actionScript.value=[]
  actionScript.value.push({
    ...res,
    scripts: []
  })
  addActionDialogVisible.value = false
}


const defaultActionRow = {
  name: '',
  description: ''
}
const actionForm = ref<any>()


const addScriptDialogVisible = ref(false)
const scriptForm = ref<any>({})


const handleDeleteMenu = (item: any, index: number) => {
  ElMessageBox.confirm('确认删除吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    await deleteActionButtom(item.id)
    // formData.value.action_script.splice(row.$index, 1);
    actionScript.value.splice(index, 1)
    rightScript.value = {}
  })
}


const currentActionRow = ref<any>()
/**
 * 添加子脚本处理函数
 * @param row 当前指令行数据
 */
const handleAddScriptChildren = (row: any) => {
  isEditScript.value = false
  scriptForm.value = {
    parameter: undefined,
    index: rightScript.value.scripts.length + 1
  }
  currentActionRow.value = row
  addScriptDialogVisible.value = true
  nextTick(() => {
    codeEditRef.value.setEditValue('')

  })
}
const codeEditRef = ref()
const handleEditScript = (row: any, index: number) => {
  addScriptDialogVisible.value = true
  isEditScript.value = true
  // scriptForm.value={}
  if (row.cloud_name) {
    handleCloudeFuncsChange(row.cloud_name)
  }
  scriptForm.value = { ...row }
  nextTick(() => {
    codeEditRef.value.setEditValue(row.cmd)

  })
  currentActionRow.value = rightScript.value
  currentScriptIndex.value = index
}
const currentScriptIndex = ref<any>()
const isEditScript = ref(false)

const handleEditAction = (row: any) => {
  // rightScript.value = row
  actionForm.value = { ...row }
  isEditAction.value = true
  currentActionRow.value = row
  addActionDialogVisible.value = true

}
const scriptFormRef = ref()
/**
 * 确认添加/编辑脚本
 */
const handleAddScriptConfirm = async () => {
  const valid = await scriptFormRef.value.validate((valid: any) => valid)
  if (!valid) { return }

  if (isEditScript.value) {
    try {
      const res = await updateScript({
        ...scriptForm.value,
        button_id: rightScript.value.id
      })

      rightScript.value.scripts[currentScriptIndex.value] = res

      addScriptDialogVisible.value = false
    } catch  {

    }
    return
  }
  const params = {
    ...scriptForm.value,
    button_id: rightScript.value.id
  }
  const res = await createActionScript(params)
  scriptList.value.push(res)
  addScriptDialogVisible.value = false
}
const handleDeleteChildren = (row: any, index: number) => {
  ElMessageBox.confirm('确认删除吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await deleteScript(row.id)
      scriptList.value.splice(index, 1)
      rightScript.value.scripts = scriptList.value

    } catch  {

    }
    // rightScript.value
    // row.script.splice(index, 1);

  })
}
const isEditAction = ref(false)
defineExpose({
  open
})
onMounted(() => {
  // 初始化类型选项
  initTypeOptions()
  getCloudeFuncs()
})
const typeList = [
  'shell', 'javascript', 'ansible', 'cloud_func'
]
// 上传弹窗相关状态
const uploadDialogVisible = ref(false);
const currentUploadId = ref('');

/**
 * 上传成功回调
 * @param files - 上传成功的文件列表
 */
const handleUploadSuccess = async (fileName: string) => {
  // ElMessage.success('文件上传成功');
  console.log('fileName', fileName)
  uploadDialogVisible.value = false;
  // 可以在这里刷新列表或执行其他操作
  // getData();
  await getFileListData(formData.value.id)
  if (isCover.value && !scriptForm.value.config_file_name) {
    scriptForm.value.config_file_name = fileName
  }
};
const getFileListData = async (id: any) => {
  const res = await getFileList(id)
  fileList.value = res
  console.log(fileList.value)
}
/**
 * 上传失败回调
 * @param error - 错误信息
 */
const handleUploadError = (error: any) => {
  console.error('上传失败:', error);
  ElMessage.error('文件上传失败');
};

const isCover = ref(false)
/**
 * 打开上传弹窗
 * @param id - 关联的模板ID
 */
const uploadFile = (cover = false) => {
  isCover.value = cover
  currentUploadId.value = formData.value.id;
  uploadDialogVisible.value = true;
};



const actionFormRef = ref()
const actionRules = {
  name: [{ required: true, message: '请输入名称' }],
  script_type: [{ required: true, message: '请输入脚本类型' }]
}
const rightScript = ref<any>({})
const handleMenuSelect = (row: any) => {
  if (row) {
    console.log(row)
    rightScript.value = row
    scriptList.value = row.scripts
  }
}


const handleDeleteFile = (row: any) => {
  ElMessageBox.confirm('确认删除吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const params = {
        id: formData.value.id,
        path: row.path
      }
      await deleteTemplateFile(params)
      fileList.value = fileList.value.filter((item: any) => item.path !== row.path)
      ElMessage.success('删除成功')
    } catch  {
      ElMessage.error('删除失败')
    }
  })
}
const scriptList = ref<any>([])

const handleOpenAna = () => {
  // openIndex.value = index;
  analysisTypeRef.value.open()

}
const analysisTypeRef = ref();
const CustomFieldBuilderRef = ref()
const handleClose = (data: any) => {
  CustomFieldBuilderRef.value.generateConfigFromString(data)
  // console.log(data, typeof data)
}
const cloudFuncsList = ref<any>([])
const getCloudeFuncs = async () => {
  const res = await getCloudFuncs()
  cloudFuncsList.value = res
}

// 云函数参数列表
const cloudFuncParams = ref<any[]>([])
// const cloud_params=computed(() => {
//   const find = cloudFuncsList.value.find((find: any) => find.key === scriptForm.value.cloud_name)
//   if (find) {
//     return find.cloud_params
//   }
//   return []
// })
/**
 * 处理云函数选择变化
 * @param value 选择的云函数值
 */
const handleCloudeFuncsChange = (value: string) => {
  const find = cloudFuncsList.value.find((find: any) => find.key === value)
  if (find) {
    if (!scriptForm.value.parameters) {
      scriptForm.value.parameters = {}
    }

    if (find.cloud_params && Array.isArray(find.cloud_params)) {
      // 清空之前的云函数参数键名记录

      // 设置云函数参数列表
      scriptForm.value.cloud_params = find.cloud_params.map((param: any) => ({
        key: param.key || '',
        desc: param.desc || '',
        type: param.type || 'input',
        default: param.default || '',
        required: param.required || false
      }))

    } else {
      cloudFuncParams.value = []
    }
  } else {
    // 如果没有选择云函数，清空相关数据
    cloudFuncParams.value = []
  }
}

/**
 * 处理云函数参数更新
 * @param params 更新后的参数列表
 */
const handleCloudParamsUpdate = (params: any[]) => {
  scriptForm.value.cloud_params = params
}
const handleScriptTypeChange = (value:string) => {
  if(value!=='cloud_func'){
    scriptForm.value.cloud_name=''
  }
}

/**
 * 导出脚本文件
 */
const handleExportScript = () => {
  if (!scriptForm.value.name || !scriptForm.value.cmd) {
    ElMessage.warning('请先填写脚本名称和命令内容')
    return
  }

  // 根据脚本类型确定文件扩展名
  let fileExtension = '.sh' // 默认为shell脚本
  if (scriptForm.value.script_type) {
    switch (scriptForm.value.script_type.toLowerCase()) {
      case 'bash':
      case 'shell':
        fileExtension = '.sh'
        break
      case 'python':
        fileExtension = '.py'
        break
      case 'powershell':
        fileExtension = '.ps1'
        break
      case 'batch':
        fileExtension = '.bat'
        break
      default:
        fileExtension = '.txt'
    }
  }

  // 生成文件名：类型_名称.扩展名
  const fileName = `${scriptForm.value.script_type || 'script'}_${scriptForm.value.name}${fileExtension}`

  // 创建下载链接
  const blob = new Blob([scriptForm.value.cmd], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)

  ElMessage.success(`脚本文件 ${fileName} 导出成功`)
}
</script>

<template>
  <div>
    <el-drawer v-model="drawer" title="添加模板" size="100%" class="tmp-drawer">
      <el-row style="height: 100%;" v-loading="loading">
        <el-col :span="10" class="tmp-drawer-left">
          <el-form :model="formData" ref="formRef" label-width="auto" require-asterisk-position="right"
            :rules="rulesDataRules">
            <div style="margin-bottom: 20px;">
              <el-form-item label="模板名称" prop="name" class="template-name-field">
                <el-input v-model="formData.name" placeholder="请输入模板名称" style="width: 20rem;" clearable />
              </el-form-item>
              <el-form-item label="版本" prop="version" class="template-version-field">
                <el-input v-model="formData.version" placeholder="请输入版本" style="width: 20rem;" clearable />
              </el-form-item>
              <el-form-item label="类型" prop="type" class="template-type-field">
                <el-select v-model="formData.type" placeholder="请选择或输入类型" clearable filterable allow-create
                  default-first-option style="width: 20rem;" @change="handleTypeChange">
                  <el-option v-for="item in typeOptions" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
              </el-form-item>
              <el-form-item label="全局变量" prop="description" class="template-global-vars-field">
                <div style="width: 100%;">
                  <div style="margin-bottom: 10px;">
                    <el-button type="primary" @click="handleOpenAna">类型解析</el-button>
                    <el-button type="primary" plain style="margin-left: 10px;"
                      @click="configOptionHandler(formData.form_str)">预览</el-button>
                  </div>
                  <div class="template-field-builder">
                    <CustomFieldBuilder ref="CustomFieldBuilderRef" v-model="formData.form_str"
                      :show-validation="true" />
                  </div>
                </div>
              </el-form-item>

            </div>
          </el-form>
        </el-col>
        <el-col :span="14" style="height: 100%;">
          <div class="templat-right">
            <div class="templat-right-top">
              <el-container style="height: 100%">
                <el-header style="padding:0;">
                  <div class="action-header template-action-header">
                    <span class="template-action-title">指令</span>
                    <el-button size="small" style="margin-left: 10px;" type="primary" @click="handleAddScript()"
                      class="template-add-action-btn">添加</el-button>
                  </div>
                </el-header>
                <el-container style="height: 100%">
                  <el-aside width="300px">
                    <el-menu class="template-menu template-action-menu" :default-active="rightScript.id"
                      active-text-color="#000">
                      <el-menu-item @click="handleMenuSelect(item)" v-for="(item, index) in actionScript" :key="item.id"
                        :index="item.id">
                        <div class="menu-item">
                          <div class="menu-item-title" :title="item.name">{{ item.name }}</div>
                          <div class="menu-item-tools">
                            <el-icon class="menu-item-tools-delete" color="#ff0505" size="16"
                              @click="handleDeleteMenu(item, index)">
                              <Delete />
                            </el-icon>
                            <el-icon @click="handleEditAction(item)" color="#03bf8a" size="16">
                              <Edit />
                            </el-icon>
                          </div>
                          <!-- <div class="menu-item-desc">{{ item.description }}</div> -->
                        </div>
                      </el-menu-item>
                    </el-menu>
                  </el-aside>
                  <el-main style="padding: 16px;border-left: 1px solid #eee;">
                    <template v-if="rightScript.name">
                      <div class="script-right-title template-script-header">
                        <el-button type="primary" style="" size="" @click="handleAddScriptChildren"
                          class="template-add-script-btn">添加脚本</el-button>
                      </div>
                      <template v-if="scriptList.length">
                        <el-card style="margin-bottom: 10px;" @click="handleEditScript(scirpt,index)" v-for="(scirpt, index) in scriptList" :key="scirpt.id"
                          class="template-script-card">
                          <div class="script-list-warp">
                            <div class="script-list-left">
                              <div class="script-list-warp-list">
                                <span>{{ scirpt.index }}</span>
                              </div>
                              <div class="script-list-warp-title">
                                <div class="script-list-name">{{ scirpt.name }}</div>
                                <div class="script-list-desc">{{ scirpt.description }}</div>
                              </div>

                            </div>
                            <div class="script-list-right">
                              <el-icon color="#ff0505" size="20" @click.stop="handleDeleteChildren(scirpt, index)">
                                <Delete />
                              </el-icon>
                              <el-icon @click.stop="handleEditScript(scirpt, index)" color="#03bf8a" size="20">
                                <Edit />
                              </el-icon>
                            </div>
                          </div>
                        </el-card>
                      </template>
                      <template v-else>
                        <el-empty description="暂无脚本"></el-empty>
                        <!-- <div class="empty-image">
                          <img src="@/assets/action-empty.png" alt="">
                        </div> -->
                      </template>

                    </template>
                    <template v-else>
                      <div class="empty-image">
                        <img src="@/assets/action-empty.png" alt="">
                      </div>
                    </template>
                  </el-main>
                </el-container>
              </el-container>
            </div>
            <div class="templat-right-bottom">
              <el-container style="height: 100%">
                <el-header style="padding:0;">
                  <div class="action-header">
                    <span class="template-file-list-title">文件列表</span>
                    <el-button size="small" style="margin-left: 10px;" type="primary"
                      @click="uploadFile()">上传</el-button>
                  </div>
                </el-header>
                <div class="upload-warp">

                  <el-table stripe :data="fileList"  style="width: 100%;" height="400px">
                    <el-table-column label="文件名" prop="name" />
                    <el-table-column label="path" prop="path" />
                    <el-table-column label="操作" prop="path">
                      <template #default="{ row }">
                        <el-button type="danger" size="small" @click="handleDeleteFile(row)">删除</el-button>
                      </template>
                    </el-table-column>
                    <template #empty>
                      <img src="@/assets/table-empty.png" alt="">
                    </template>
                  </el-table>
                </div>
              </el-container>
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
  <previewComponent ref="previewComponentRef" />
  <el-dialog v-model="addActionDialogVisible" :title="isEditAction ? '编辑脚本' : '添加脚本'" width="500px">
    <el-form ref="actionFormRef" :model="actionForm" :rules="actionRules" label-width="100px" class="demo-form">
      <el-form-item label="名称" prop="name">
        <el-input v-model="actionForm.name" placeholder="请输入" clearable style="width: 20rem;" />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input v-model="actionForm.description" placeholder="请输入描述" clearable style="width: 20rem;" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="addActionDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleAddActionConfirm">确定</el-button>
    </template>
  </el-dialog>
  <el-dialog v-model="addScriptDialogVisible" :title="isEditAction ? '编辑脚本' : '添加脚本'" width="1400px">
    <el-form ref="scriptFormRef" :model="scriptForm" :rules="actionRules" label-width="100px" class="demo-form">
      <el-row>
        <el-col :span="8">
          <el-form-item label="名称" prop="name">
            <el-input v-model="scriptForm.name" placeholder="请输入名称" clearable style="width: 300px;" />
          </el-form-item>
          <el-form-item label="排序" prop="index">
            <el-input-number :min="1" v-model="scriptForm.index" placeholder="请输入" clearable />
          </el-form-item>
          <el-form-item label="类型" prop="script_type">
            <el-select v-model="scriptForm.script_type" placeholder="请选择类型" clearable style="width: 300px;"
              @change="handleScriptTypeChange">
              <el-option v-for="item in typeList" :key="item" :value="item" :label="item">{{ item
                }}</el-option>
            </el-select>
          </el-form-item>
          <el-form-item label="云函数" prop="cloud_name" v-if="scriptForm.script_type === 'cloud_func'">
            <el-select v-model="scriptForm.cloud_name" placeholder="请选择云函数" clearable style="width: 300px;"
              @change="handleCloudeFuncsChange">
              <el-option v-for="item in cloudFuncsList" :key="item.key" :value="item.key"
                :label="item.cloud_desc"></el-option>
            </el-select>
          </el-form-item>
          <el-form-item label="描述" prop="description">
            <el-input v-model="scriptForm.description" placeholder="请输入描述" clearable style="width: 300px;" />
          </el-form-item>

          <el-form-item label="环境" prop="env">
            <el-input v-model="scriptForm.env" placeholder="请输入环境" clearable style="width: 300px;" />
          </el-form-item>
          <el-form-item label="工作目录" prop="work_dir">
            <el-input v-model="scriptForm.work_dir" placeholder="请输入工作目录" clearable style="width: 300px;" />
          </el-form-item>
          <el-form-item label="本地执行" prop="local">
            <!-- <el-input v-model="scriptForm.local"  clearable style="width: 300px;" /> -->
            <el-switch v-model="scriptForm.local" active-text="是" inactive-text="否" />
          </el-form-item>
          <el-form-item label="配置文件名称" prop="cfg">
            <el-select v-model="scriptForm.config_file_name" style="width: 300px;" filterable allow-create
              default-first-option>
              <template #header>
                <el-button size="small" type="primary" @click="uploadFile(true)">上传</el-button>
              </template>
              <template #default>
                <el-option v-for="item in fileList" :key="item.name" :value="item.name" :label="item.name">{{ item.name
                  }}</el-option>
              </template>

              <template #empty>
                <el-empty description="请先上传文件">
                  <!-- <el-button size="small" type="primary" @click="uploadFile()">上传</el-button> -->
                </el-empty>
              </template>
            </el-select>
          </el-form-item>

          <el-form-item label="云函数变量" prop="cloud_params" v-if="scriptForm.script_type === 'cloud_func'">
            <CloudParamsInput :model-value="scriptForm.cloud_params" @update:modelValue="handleCloudParamsUpdate" />
          </el-form-item>

          <el-form-item label="局部变量" prop="env" v-else>
            <ObjectInput :model-value="scriptForm.parameters" @update:modelValue="(val: any) => {
              scriptForm.parameters = val
            }" />
          </el-form-item>
        </el-col>
        <el-col :span="16">
          <el-form-item label="命令" prop="scirpt">
            <div style="height: 800px;">
              <codeEdit v-model="scriptForm.cmd" ref="codeEditRef" :options="{ language: 'shell',fontSize:14 }" codeHeight="100%" />
            </div>
          </el-form-item>
          <el-form-item>
              <el-button @click="handleExportScript">导出脚本</el-button>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="addScriptDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleAddScriptConfirm">确定</el-button>
    </template>
  </el-dialog>


  <!-- 上传弹窗 -->
  <UploadDialog v-model="uploadDialogVisible" :related-id="currentUploadId" @success="handleUploadSuccess"
    @error="handleUploadError" />

  <analysisType ref="analysisTypeRef" @close="handleClose" />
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
      background-color: #fff;
      padding: 20px;
      border-radius: 8px;
    }
  }
}
</style>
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

.templat-right {
  height: 100%;
  // border-left: 1px solid #eee;
  padding: 0 20px;

  &-top {
    height: 50%;
    overflow: auto;
    background-color: #fff;
    border-radius: 8px;
  }

  &-bottom {
    overflow: auto;
    margin-top: 20px;
    height: calc(50% - 20px);
    background-color: #fff;
    border-radius: 8px;

    .upload-warp {
      padding: 10px;
    }
  }

  .action-header {
    padding-left: 20px;
    height: 60px;
    display: flex;
    align-items: center;
    border-bottom: 1px solid #eee;
  }
}

.menu-warp {
  display: flex;
  justify-content: space-between;
  width: 100%;
  align-items: center;
}

.template-menu {
  margin-top: 10px;

  .el-menu-item {
    border-left: 2px solid transparent;

    &.is-active {
      background-color: rgba(3, 191, 138, 0.1);
      border-left: 2px solid #03bf8a;
      // --el-menu-bg-color: #ffffff !important;
      // color: #409eff !important;
      // margin-left: 54px;
      // margin-right: 10px;
      // padding-left: 16px;
      // border-radius: 8px;
    }

    &:hover {
      // background-color: rgba($color: #fff, $alpha: 0.5) !important;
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
.template-script-card{
  cursor: pointer;
}
.script-list-warp {
  display: flex;
  justify-content: space-between;
  align-items: center;

  .script-list-left {
    display: flex;
    align-items: center;

    .script-list-warp-title {
      .script-list-name {
        font-size: 16px;
      }

      .script-list-desc {
        font-size: 12px;
        color: #666666;
      }
    }

    .script-list-warp-list {
      font-size: 24px;
      margin-right: 12px;
    }
  }

  .script-list-right {
    .el-icon {
      cursor: pointer;
      margin-right: 10px;
    }
  }

}

.empty-image {
  display: flex;
  justify-content: center;
  // img{margin: auto;}
  align-items: center;
  height: 80%;

  img {
    width: 176px;
    height: auto;
  }
}
</style>
