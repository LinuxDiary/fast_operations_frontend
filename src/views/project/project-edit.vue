<script setup lang="ts">
import { ref, onMounted, computed, reactive } from "vue";
import CustomFieldRenderer from '@/components/CustomFieldRenderer/index.vue'
import UploadDialog from "./UploadDialog.vue"
// import { useGuide } from '@/composables/useGuide'
import { ProjectEdit } from '@/business/project/projectEdit'

const projectEdit = reactive(new ProjectEdit())

// 使用业务类的属性
const projectDataRef = ref(); // 表单实例

// 指引相关
// const { projectCreateDrawerGuide } = useGuide()
// 表单校验
const projectDataRules = {
  model_id: {
    required: true,
    message: "请选择模型配置",
  },
  template_id: {
    required: true,
    message: "请选择配置模板",
  },
  user_id: {
    required: true,
    message: "请输入用户名称",
  },
  name: {
    required: true,
    message: "请输入配置名称",
  },
  desc: {
    required: true,
    message: "请输入描述",
  },
  client_server_group_id: {
    required: true,
    message: "请选择机房配置",
  },
  call_template_id: {
    required: true,
    message: "请选择调用方式",
  },
};

// 开启弹框方法
const open = async (row: any) => {
  await projectEdit.open(row)
};

// 确认提交
const handleConfirm = async () => {
  try {
    await projectEdit.handleConfirm()
    emit('close')
  } catch (error) {
    console.log(error);
  }
};
const addGroup = () => {
  projectEdit.addGroup()
}

const groupFormRef = ref()
const handlegroupConfirm = async () => {
  const valid = await groupFormRef.value.validate((valid: any) => valid)
  if (!valid) return
  await projectEdit.handleGroupConfirm()
}
//选择模板
const selectClientConfig = async (e: any) => {
  await projectEdit.selectClientConfig(e)
};

onMounted(async () => {
  await projectEdit.init()
});

const bindHostList = computed(() => {
  return projectEdit.bindHostList
})
const bindActionScript = computed(() => {
  return projectEdit.bindActionScript
})
const emit = defineEmits(["close"]);
defineExpose({
  open,
});
const isTypeMatch = computed(() => {
  return projectEdit.isTypeMatch
});

const groupFormRules = computed(() => {
  return projectEdit.groupFormRules
})

const handleEditGroup = (row: any, index: number) => {
  projectEdit.handleEditGroup(row, index)
}

const handleDeleteGroup = (index: number) => {
  projectEdit.handleDeleteGroup(index)
}


/**
 * 上传成功回调
 */
const handleUploadSuccess = () => {
  projectEdit.handleUploadSuccess()
};

/**
 * 上传失败回调
 */
const handleUploadError = (error: any) => {
  projectEdit.handleUploadError(error)
};


/**
 * 打开上传弹窗
 */
const uploadFile = () => {
  projectEdit.uploadFile()
};

const handleDeleteFile = async (row: any) => {
  await projectEdit.handleDeleteFile(row)
}
</script>

<template>
  <div>
    <el-drawer v-model="projectEdit.drawerVisible" title="设置" size="900px" class="create-project">
      <el-form :model="projectEdit.projectData" ref="projectDataRef" :rules="projectDataRules" require-asterisk-position="right"
        label-width="auto" label-align="right">
        <el-row >
          <el-col :lg="24">
            <el-form-item label="配置模板" prop="template_id" class="project-template-field">
              <el-select v-model="projectEdit.projectData.template_id" placeholder="请选择配置模板" style="width: 20rem"
                @change="selectClientConfig">
                <el-option v-for="item in projectEdit.clientTemplate" :key="item.id" :label="item.name" :value="item.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :lg="24">
            <el-form-item label="配置名称" prop="name" class="project-name-field">
              <el-input v-model="projectEdit.projectData.name" placeholder="请输入配置名称" style="width: 20rem" clearable />
            </el-form-item>
          </el-col>
          <el-col :lg="24">
            <el-form-item label="主机" prop="hosts" class="project-hosts-field">
              <el-select v-model="projectEdit.projectData.hosts" placeholder="请选择关联服务器" style="width: 20rem" multiple>
                <el-option v-for="item in projectEdit.hostList" :key="item.id" :label="item.name" :value="item.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="分组" prop="hosts" class="project-groups-field">
              <div style="margin-bottom: 10px;">
                <el-button type="primary" size="small" @click="addGroup">新增分组</el-button>
              </div>
              <el-table :data="projectEdit.projectData.action_groups" border style="width: 100%">
                <el-table-column label="分组名称" prop="name" />
                <el-table-column label="服务器" prop="host_ids">
                  <template #default="{ row }">
                    {{row.host_ids?.map((item: any) => projectEdit.hostList.find((i: any) => i.id == item)?.name).join(',')}}
                  </template>
                </el-table-column>
                <el-table-column label="指令" prop="action_ids">
                  <template #default="{ row }">
                    {{row.action_ids?.map((item: any) => projectEdit.actionScript.find((i: any) => i.id == item)?.name).join(',')}}
                  </template>
                </el-table-column>
                <el-table-column label="操作" prop="">
                  <template #default="{ row, $index }">
                    <el-button type="primary" size="small" @click="handleEditGroup(row, $index)">编辑</el-button>
                    <el-button type="danger" size="small" @click="handleDeleteGroup($index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="配置参数" class="config_box">
              <div style="width: 100%;" :class="isTypeMatch ? 'is_config' : 'config'">
                <CustomFieldRenderer ref="rendererRef" :config="projectEdit.configString" v-model="projectEdit.rendererData"
                  :show-actions="false" :validate-on-change="true" />
              </div>
            </el-form-item>
          </el-col>
          <el-col :span="24" v-if="projectEdit.isEdit" >
            <el-form-item label="文件列表" class="config_box">
              <div style="margin-bottom: 10px;">

                <el-button size="small" type="primary" @click="uploadFile()">上传</el-button>
              </div>
              <el-table :data="projectEdit.fileList" border style="width: 100%;">
                <el-table-column label="文件名" prop="name" />
                <el-table-column label="path" prop="path" />
                <el-table-column label="操作" prop="path">
                  <template #default="{ row }">
                    <el-button type="danger" size="small" @click="handleDeleteFile(row)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-form-item>

          </el-col>
        </el-row>
      </el-form>


      <template #footer>
        <el-button @click="projectEdit.drawerVisible = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </template>
    </el-drawer>
  </div>
  <el-dialog v-model="projectEdit.groupVisible" width="500px">
    <el-form :model="projectEdit.groupForm" ref="groupFormRef" :rules="groupFormRules" label-position="right" label-width="100px">
      <el-form-item label="分组名称" prop="name">
        <el-input v-model="projectEdit.groupForm.name" placeholder="请输入分组名称" style="width: 20rem" clearable />
      </el-form-item>
      <el-form-item label="选择服务器" prop="host_ids">
        <el-select v-model="projectEdit.groupForm.host_ids" placeholder="请选择关联服务器" style="width: 20rem" multiple clearable>
          <el-option v-for="item in bindHostList" :key="item.id" :label="item.name" :value="item.id" />
        </el-select>
      </el-form-item>
      <el-form-item label="选择指令" prop="action_ids">
        <el-select v-model="projectEdit.groupForm.action_ids" placeholder="请选择关联指令" style="width: 20rem" multiple clearable>
          <el-option v-for="item in bindActionScript" :key="item.id" :label="item.name" :value="item.id"
            />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="projectEdit.groupVisible = false">取消</el-button>
      <el-button type="primary" @click="handlegroupConfirm">确定</el-button>
    </template>
  </el-dialog>
  <!-- 上传弹窗 -->
  <UploadDialog v-model="projectEdit.uploadDialogVisible" :related-id="projectEdit.currentUploadId" @success="handleUploadSuccess"
    @error="handleUploadError" />
</template>

<style lang="scss" scoped>
.config-list {
  // margin-bottom: 15px;

  .label-title {
    margin-bottom: 4px;
    margin-right: 10px;
    @include text(14px);
  }

  .config-delete {
    display: flex;
    align-items: center;
    // justify-content: center;
    height: 100%;
  }
}

.operation-list {
  margin-top: 20px;

  .operation-list-item {
    margin-bottom: 15px;
    display: flex;
    align-items: center;
  }

  .operation-list-item-title {
    margin-right: 10px;
    @include text(14px);
  }
}

.config_box {

  // display: flex;
  .is_config {}

  :deep(.el-form-item__content) {
    align-items: flex-start;
  }
}
</style>
