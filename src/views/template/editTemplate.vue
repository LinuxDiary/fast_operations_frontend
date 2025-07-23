<script setup lang="ts">
import previewComponent from "./components/previewCustomField/index.vue";
import ObjectInput from "./components/ObjectInput.vue";
import CustomFieldBuilder from "@/components/CustomFieldBuilder/index.vue"
import UploadDialog from "./components/UploadDialog.vue";
import analysisType from "./components/analysisType.vue";
import codeEdit from "@/components/codeEdit/index.vue";
import { TemplateEdit } from '@/business/template/templateEdit'
import { reactive, ref } from "vue";
// 创建模板编辑业务实例
const templateEdit = reactive(new TemplateEdit())

// form表单实例
const formRef = ref();
//
const previewComponentRef = ref()

// 配置选项处理器
const configOptionHandlerLocal = (config_template: any) => {
  console.log(config_template)
  if (!templateEdit.configOptionHandler(config_template)) {
    return
  }
  previewComponentRef.value.open(JSON.stringify(config_template))
}

// 确定设置模板
const handleConfirmLocal = async () => {
  console.log(templateEdit.formData)
  try {
    await formRef.value.validate();
    await templateEdit.handleConfirm();
    emit('callback');
  } catch (err) {
    console.log(err);
  }
}


const emit = defineEmits(['callback'])

const codeEditRef = ref()
const actionFormRef = ref()
const scriptFormRef = ref()
const analysisTypeRef = ref();
const CustomFieldBuilderRef = ref()

const handleOpenAna = () => {
  // openIndex.value = index;
  analysisTypeRef.value.open()
}

const handleCloseLocal = (data: any) => {
  CustomFieldBuilderRef.value.generateConfigFromString(data)
  templateEdit.close()
}

defineExpose({
  open: templateEdit.open.bind(templateEdit)
})
</script>

<template>
  <div>
    <el-drawer v-model="templateEdit.drawer" title="添加模板" size="100%" class="tmp-drawer">
      <el-row style="height: 100%;" v-loading="templateEdit.loading">
        <el-col :span="10" class="tmp-drawer-left">
          <el-form :model="templateEdit.formData" ref="formRef" label-width="auto" require-asterisk-position="right"
            :rules="templateEdit.rulesDataRules">
            <div style="margin-bottom: 20px;">
              <el-form-item label="模板名称" prop="name" class="template-name-field">
                <el-input v-model="templateEdit.formData.name" placeholder="请输入模板名称" style="width: 20rem;" clearable />
              </el-form-item>
              <el-form-item label="版本" prop="version" class="template-version-field">
                <el-input v-model="templateEdit.formData.version" placeholder="请输入版本" style="width: 20rem;" clearable />
              </el-form-item>
              <el-form-item label="类型" prop="type" class="template-type-field">
                <el-select v-model="templateEdit.formData.type" placeholder="请选择或输入类型" clearable filterable allow-create
                  default-first-option style="width: 20rem;" @change="templateEdit.handleTypeChange">
                  <el-option v-for="item in templateEdit.typeOptions" :key="item.value" :label="item.label"
                    :value="item.value" />
                </el-select>
              </el-form-item>
              <el-form-item label="全局变量" prop="description" class="template-global-vars-field">
                <div style="width: 100%;">
                  <div style="margin-bottom: 10px;">
                    <el-button type="primary" @click="handleOpenAna">类型解析</el-button>
                    <el-button type="primary" plain style="margin-left: 10px;"
                      @click="configOptionHandlerLocal(templateEdit.formData.form_str)">预览</el-button>
                  </div>
                  <div class="template-field-builder">
                    <CustomFieldBuilder ref="CustomFieldBuilderRef" v-model="templateEdit.formData.form_str"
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
                    <el-button size="small" style="margin-left: 10px;" type="primary"
                      @click="templateEdit.handleAddScript()" class="template-add-action-btn">添加</el-button>
                  </div>
                </el-header>
                <el-container style="height: 100%">
                  <el-aside width="300px">
                    <el-menu class="template-menu template-action-menu" :default-active="templateEdit.rightScript.id"
                      active-text-color="#000">
                      <el-menu-item @click="templateEdit.handleMenuSelect(item)"
                        v-for="(item, index) in templateEdit.actionScript" :key="item.id" :index="item.id">
                        <div class="menu-item">
                          <div class="menu-item-title" :title="item.name">{{ item.name }}</div>
                          <div class="menu-item-tools">
                            <el-icon class="menu-item-tools-delete" color="#ff0505" size="16"
                              @click="templateEdit.handleDeleteMenu(item, index)">
                              <Delete />
                            </el-icon>
                            <el-icon @click="templateEdit.handleEditAction(item)" color="#03bf8a" size="16">
                              <Edit />
                            </el-icon>
                          </div>
                          <!-- <div class="menu-item-desc">{{ item.description }}</div> -->
                        </div>
                      </el-menu-item>
                    </el-menu>
                  </el-aside>
                  <el-main style="padding: 16px;border-left: 1px solid #eee;">
                    <template v-if="templateEdit.rightScript.name">
                      <div class="script-right-title template-script-header">
                        <el-button type="primary" style="" size="" @click="templateEdit.handleAddScriptChildren"
                          class="template-add-script-btn">添加脚本</el-button>
                      </div>
                      <template v-if="templateEdit.scriptList.length">
                        <el-card style="margin-bottom: 10px;" v-for="(scirpt, index) in templateEdit.scriptList"
                          :key="scirpt.id" class="template-script-card">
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
                              <el-icon color="#ff0505" size="20"
                                @click="templateEdit.handleDeleteChildren(scirpt, index)">
                                <Delete />
                              </el-icon>
                              <el-icon @click="templateEdit.handleEditScript(scirpt, index)" color="#03bf8a" size="20">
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
                      @click="templateEdit.uploadFile()">上传</el-button>
                  </div>
                </el-header>
                <div class="upload-warp">

                  <el-table stripe :data="templateEdit.fileList" border style="width: 100%;" height="400px">
                    <el-table-column label="文件名" prop="name" />
                    <el-table-column label="path" prop="path" />
                    <el-table-column label="操作" prop="path">
                      <template #default="{ row }">
                        <el-button type="danger" size="small" @click="templateEdit.handleDeleteFile(row)">删除</el-button>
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
          <el-button @click="templateEdit.drawer = false">取消</el-button>
          <el-button type="primary" @click="handleConfirmLocal">确定</el-button>
        </span>
      </template>
    </el-drawer>

  </div>
  <previewComponent ref="previewComponentRef" />
  <el-dialog v-model="templateEdit.addActionDialogVisible" :title="templateEdit.isEditAction ? '编辑脚本' : '添加脚本'"
    width="500px">
    <el-form ref="actionFormRef" :model="templateEdit.actionForm" :rules="templateEdit.actionRules" label-width="100px"
      class="demo-form">
      <el-form-item label="名称" prop="name">
        <el-input v-model="templateEdit.actionForm.name" placeholder="请输入" clearable style="width: 20rem;" />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input v-model="templateEdit.actionForm.description" placeholder="请输入描述" clearable style="width: 20rem;" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="templateEdit.addActionDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="templateEdit.handleAddActionConfirm">确定</el-button>
    </template>
  </el-dialog>
  <el-dialog v-model="templateEdit.addScriptDialogVisible" :title="templateEdit.isEditAction ? '编辑脚本' : '添加脚本'">
    <el-form ref="scriptFormRef" :model="templateEdit.scriptForm" :rules="templateEdit.actionRules" label-width="100px"
      class="demo-form">
      <el-row>
        <el-col :span="12">
          <el-form-item label="名称" prop="name">
            <el-input v-model="templateEdit.scriptForm.name" placeholder="请输入名称" clearable style="width: 20rem;" />
          </el-form-item>
          <el-form-item label="排序" prop="index">
            <el-input-number :min="1" v-model="templateEdit.scriptForm.index" placeholder="请输入" clearable />
          </el-form-item>
          <el-form-item label="类型" prop="script_type">
            <el-select v-model="templateEdit.scriptForm.script_type" placeholder="请输入类型" clearable
              style="width: 20rem;">
              <el-option v-for="item in templateEdit.typeList" :key="item" :value="item" :label="item">{{ item
                }}</el-option>
            </el-select>
          </el-form-item>
          <el-form-item label="描述" prop="description">
            <el-input v-model="templateEdit.scriptForm.description" placeholder="请输入描述" clearable
              style="width: 20rem;" />
          </el-form-item>

          <el-form-item label="环境" prop="env">
            <el-input v-model="templateEdit.scriptForm.env" placeholder="请输入环境" clearable style="width: 20rem;" />
          </el-form-item>
          <el-form-item label="工作目录" prop="work_dir">
            <el-input v-model="templateEdit.scriptForm.work_dir" placeholder="请输入工作目录" clearable
              style="width: 20rem;" />
          </el-form-item>
          <el-form-item label="本地执行" prop="local">
            <!-- <el-input v-model="scriptForm.local"  clearable style="width: 20rem;" /> -->
            <el-switch v-model="templateEdit.scriptForm.local" active-text="是" inactive-text="否" />
          </el-form-item>
          <el-form-item label="配置文件名称" prop="cfg">
            <el-select v-model="templateEdit.scriptForm.config_file_name" style="width: 20rem;" filterable allow-create
              default-first-option>
              <template #header>
                <el-button size="small" type="primary" @click="templateEdit.uploadFile(true)">上传</el-button>
              </template>
              <template #default>

                <el-option v-for="item in templateEdit.fileList" :key="item.name" :value="item.name"
                  :label="item.name">{{ item.name
                  }}</el-option>
              </template>

              <template #empty>
                <el-empty description="请先上传文件">
                  <!-- <el-button size="small" type="primary" @click="uploadFile()">上传</el-button> -->
                </el-empty>
              </template>
            </el-select>
          </el-form-item>
          <el-form-item label="局部变量" prop="env">
            <ObjectInput :model-value="templateEdit.scriptForm.parameters" @update:modelValue="(val: any) => {
              templateEdit.scriptForm.parameters = val
            }" />
            <!-- <el-input v-model="item.env" placeholder="请输入环境" clearable /> -->
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="命令" prop="scirpt">
            <!-- <el-input type="textarea" :rows="5" v-model="scriptForm.cmd" placeholder="请输入命令" clearable
              style="width: 20rem;" /> -->
            <codeEdit v-model="templateEdit.scriptForm.cmd" ref="codeEditRef" :options="{ language: '' }" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="templateEdit.addScriptDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="templateEdit.handleAddScriptConfirm">确定</el-button>
    </template>
  </el-dialog>


  <!-- 上传弹窗 -->
  <UploadDialog v-model="templateEdit.uploadDialogVisible" :related-id="templateEdit.currentUploadId"
    @success="templateEdit.handleUploadSuccess" @error="templateEdit.handleUploadError" />

  <analysisType ref="analysisTypeRef" @close="handleCloseLocal" />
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
