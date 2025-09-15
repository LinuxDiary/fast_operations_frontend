<script setup lang="ts">
import { ref, onMounted, computed, nextTick } from 'vue';
import TypeParser from '@/utils/analysisType';
import { deepClone } from '@/utils';
import analysisComponent from '@/components/analysisComponent/index.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Refresh } from '@element-plus/icons-vue';
import { MdPreview } from 'md-editor-v3';
import {
  createProject,
  deleteProjectFile,
  getProjectFileList,
  getServerList,
  getTemplateDetail,
  getTemplateList,
  updateProject,
} from '@/api/index';
import CustomFieldRenderer from '@/components/CustomFieldRenderer/index.vue';
import UploadDialog from './UploadDialog.vue';
import { useGuide } from '@/composables/useGuide';

let originData: any;
const drawer = ref(false);
const projectData = ref<any>({}); // 配置数据
const projectDataRef = ref(); // 表单实例

// 指引相关
const { projectCreateDrawerGuide } = useGuide();

const modelConfig = ref<any[]>([]); // 配置模板列表
const clientTemplate = ref<any[]>([]); // 配置模板列表
const typeObj = ref<any>({}); // 类型对象
const config_template = ref<any>();
const title = ref('修改');
// 表单校验
const projectDataRules = {
  model_id: {
    required: true,
    message: '请选择模型配置',
  },
  template_id: {
    required: true,
    message: '请选择配置模板',
  },
  user_id: {
    required: true,
    message: '请输入用户名称',
  },
  name: {
    required: true,
    message: '请输入配置名称',
  },
  desc: {
    required: true,
    message: '请输入描述',
  },
  client_server_group_id: {
    required: true,
    message: '请选择机房配置',
  },
  call_template_id: {
    required: true,
    message: '请选择调用方式',
  },
};

const callList = ref<Array<{ label: string; value: number }>>([]);
const followUpList = ref<Array<{ label: string; value: number }>>([]);
const variableList = ref<Array<{ label: string; value: number }>>([]);
const serverGroupList = ref<Array<{ label: string; value: number }>>([]);
const userFollowUpList = computed(() => {
  const list = followUpList.value.filter((item: any) => item.users.includes(projectData.value.user_id));
  return list.length > 0 ? [{ label: '无', value: 0 }, ...list] : [];
});

const userVariableList = computed(() => {
  const list = variableList.value.filter(
    (item: any) => item.user_id == projectData.value.user_id && item.model_id == projectData.value.model_id
  );
  return list.length > 0 ? [{ label: '无', value: 0 }, ...list] : [];
});

const userServerGroupList = computed(() => {
  return serverGroupList.value.filter((item: any) => item.user_list.includes(projectData.value.user_id));
});
const userCallList = computed(() => {
  return callList.value.filter((item: any) => item.user_list?.includes(projectData.value.user_id));
});
const configString = ref('');
const rendererData = ref();
// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  projectData.value = row ? { ...deepClone(row), ...{ id: row?.id } } : { action_groups: [] };
  title.value = row ? '修改' : '保存';
  typeObj.value = {};
  // const followUpData = await getFollowUpList({ page: 1, pageSize: 99999, });
  // followUpList.value = followUpData.list.map((item: any) => ({ ...item, label: item.name, value: item.id }));
  // const variableData = await getVariableList({ page: 1, pageSize: 9999999 });
  // variableList.value = variableData.list.map((item: any) => ({ ...item, label: item.name, value: item.id }));
  // const serverGroupData = await getClientServerGroupList({ page: 1, pageSize: 9999999 });
  // serverGroupList.value = serverGroupData.list.map((item: any) => ({ ...item, label: item.name, value: item.id }));
  isEdit.value = !!row;
  await getInit();

  // 如果是创建新项目且未显示过指引，则启动指引
  if (!row && !localStorage.getItem('project_create_drawer_guide_visited')) {
    nextTick(() => {
      // setTimeout(() => {
      projectCreateDrawerGuide();
      localStorage.setItem('project_create_drawer_guide_visited', 'true');
      // }, 500)
    });
  }
  if (row) {
    const data = row.tpl_detail;
    // const res = await getTemplateDetail(row.template_id)
    actionScript.value = data.actionDetails;
    projectData.value.action_groups = row.action_groups;
    getFileListData(row.id);
    configString.value = data.form_str;
    projectData.value.template_id = data ? data.id : '';
    projectData.value.config_spec = data?.config_spec;
    config_template.value = data.form_str;
    rendererData.value = row.config;

    // if (!data) return;
    // typeObj.value = TypeParser.parseType(data.form_str);
    // projectData.value.followup_id = userFollowUpList.value.find((item: any) => item.value === row.followup_id) ? row.followup_id : "";
    // projectData.value.variable_id = userVariableList.value.find((item: any) => item.value === row.variable_id) ? row.variable_id : "";
    // projectData.value.client_server_group_id = userServerGroupList.value.find((item: any) => item.value === row.client_server_group_id) ? row.client_server_group_id : "";
    // projectData.value.call_template_id = userCallList.value.find((item: any) => item.value === row.call_template_id) ? row.call_template_id : "";
    // originData = deepClone(projectData.value);
  } else {
    configString.value = '';
    rendererData.value = {};
  }
};
const isEdit = ref(false);

async function updateProjectData() {
  let res: any = null;
  for (let i in originData) {
    if (i == 'config' || i == 'ClientTemplate') continue;
    if (originData[i] && (typeof originData[i] === 'object' || Array.isArray(originData[i]))) continue;
    // console.log(originData[i], projectData.value?.[i], i, '2');
    if (originData[i] != projectData.value?.[i]) {
      try {
        // if (originData.template_id != projectData.value?.template_id) {
        //   res = await ElMessageBox.alert('修改配置类型可能导致开机异常', '提示', {
        //     confirmButtonText: '确定',
        //     cancelButtonText: '取消',
        //   });
        // } else {
        //   res = await ElMessageBox.alert('确定修改内容？', '提示', {
        //     confirmButtonText: '确定',
        //     cancelButtonText: '取消',
        //   });
        // }
        // break;
        // 用户点击了“确定”按钮后的逻辑
        console.log('用户确认了修改');
      } catch (error) {
        // 用户关闭了消息框或点击了取消（如果有取消按钮）
        console.error('用户取消了操作', error);
        // 如果需要中断循环，可以在这里添加 break 语句
        return res;
      }
    }
  }
}
// 确认提交
const handleConfirm = async () => {
  try {
    if (title.value == '修改') {
      await updateProjectData();
    }
    // const valid=await projectDataRef.value.validate((valid: any)=>valid);
    // if (valid) {
    //   return
    // }
    console.log(rendererData.value);
    const params = {
      ...projectData.value,
      config: rendererData.value,
    };
    if (projectData.value.id) {
      await updateProject(params);
    } else {
      await createProject(params);
    }
    ElMessage.success('设置成功');
    emit('close');
    drawer.value = false;
  } catch (error) {
    console.log(error);
  }
};
const addGroup = () => {
  if (!projectData.value.template_id) {
    ElMessage.error('请先选择模板');
    return;
  }
  currentIndex.value = -1;
  groupForm.value = {};
  groupvisible.value = true;
};
const getInit = async () => {
  // 获取基础数据
  const { data: templateData } = await getTemplateList({
    page: 1,
    size: 999999,
  });
  clientTemplate.value = templateData;
};
const groupFormRef = ref();
const handlegroupConfirm = async () => {
  const valid = await groupFormRef.value.validate((valid: any) => valid);
  if (!valid) return;
  if (currentIndex.value > -1) {
    projectData.value.action_groups[currentIndex.value] = groupForm.value;
    groupvisible.value = false;

    return;
  }
  // groupList.value.push(groupForm.value)
  projectData.value.action_groups.push(groupForm.value);
  groupvisible.value = false;
};
const typeChange = (obj: any): any => {
  switch (obj.type) {
    case 'array':
      return [typeChange(obj.elementType)];
    case 'object':
      let data: any = {};
      for (let i = 0; i < obj.fields.length; i++) {
        data[obj.fields[i].key] = typeChange(obj.fields[i].type);
      }
      return data;
    default:
      return '';
  }
};
const actionScript = ref<any>([]);
//选择模板
const selectClientConfig = async (e: any) => {
  // const data = clientTemplate.value.find((item: any) => item.id == e);
  const res = await getTemplateDetail(e);
  // formData.value = deepClone(res)
  actionScript.value = res.actionDetails;
  configString.value = res.form_str;
  // console.log(configString.value)
  // projectData.value.config = typeChange(
  //   TypeParser.parseType(data.form_str)
  // );
  // config_template.value = data.form_str;
  // typeObj.value = TypeParser.parseType(data.form_str);
};

onMounted(() => {
  getInit();
  getHostList();
});

const hostList = ref<any>([]);
const getHostList = async () => {
  const res = await getServerList({ tags: [], all: false });
  hostList.value = res.list;
};
const bindHostList = computed(() => {
  return hostList.value.filter((filter: any) => {
    return projectData.value.hosts?.find((item: any) => item === filter.id);
  });
});
const bindActionScript = computed(() => {
  return actionScript.value.filter((filter: any) => {
    // 获取所有已选择的action_ids
    const selectedActionIds = projectData.value.action_groups?.flatMap((item: any) => item.action_ids || []) || [];
    // 排除已选择的项
    return !selectedActionIds.includes(filter.id);
  });
});
const emit = defineEmits(['close']);
defineExpose({
  open,
});
const isTypeMatch = computed(() => {
  const validTypes = ['string', 'number', 'boolean', 'date', 'custom', 'object'];
  return validTypes.includes(typeObj.value.type);
});
const groupList = ref<any>([]);
const groupvisible = ref(false);

const groupForm = ref<any>({});

const groupFormRules = ref<any>({
  name: [{ required: true, message: '请输入分组名称', trigger: 'blur' }],
  action_ids: [{ required: true, message: '请选择指令', trigger: 'change' }],
});
const currentIndex = ref(-1);
const handleEditGroup = (row: any, index: number) => {
  currentIndex.value = index;
  groupForm.value = { ...row };
  groupvisible.value = true;
};

const handleDeleteGroup = (index: number) => {
  projectData.value.action_groups.splice(index, 1);
};

// 上传弹窗相关状态
const uploadDialogVisible = ref(false);
const currentUploadId = ref('');
/**
 * 上传成功回调
 * @param files - 上传成功的文件列表
 */
const handleUploadSuccess = () => {
  // ElMessage.success('文件上传成功');
  uploadDialogVisible.value = false;
  // 可以在这里刷新列表或执行其他操作
  // getData();
  getFileListData(projectData.value.id);
};
const getFileListData = async (id: any) => {
  const res = await getProjectFileList(id);
  fileList.value = res;
};
/**
 * 上传失败回调
 * @param error - 错误信息
 */
const handleUploadError = (error: any) => {
  console.error('上传失败:', error);
  ElMessage.error('文件上传失败');
};

const getIsDisable = (item: any) => {
  let flage = false;
  projectData.value.action_groups.forEach((item1: any) => {
    item1.action_ids?.forEach((item2: any) => {
      if (item2 === item.id) {
        flage = true;
      }
    });
  });
  return flage;
};
/**
 * 打开上传弹窗
 * @param id - 关联的模板ID
 */
const uploadFile = () => {
  currentUploadId.value = projectData.value.id;
  uploadDialogVisible.value = true;
};

const fileList = ref<any>([]);
const handleDeleteFile = (row: any) => {
  ElMessageBox.confirm('确认删除吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const params = {
        id: projectData.value.id,
        path: row.path,
      };
      await deleteProjectFile(params);
      fileList.value = fileList.value.filter((item: any) => item.path !== row.path);
      ElMessage.success('删除成功');
    } catch (error) {
      ElMessage.error('删除失败');
    }
  });
};
</script>

<template>
  <div>
    <el-drawer v-model="drawer" title="设置" size="900px" class="create-project">
      <el-form
        :model="projectData"
        ref="projectDataRef"
        :rules="projectDataRules"
        require-asterisk-position="right"
        label-width="auto"
        label-align="right"
      >
        <el-row>
          <el-col :lg="24">
            <el-form-item label="配置模板" prop="template_id" class="project-template-field">
              <el-select
                v-model="projectData.template_id"
                placeholder="请选择配置模板"
                style="width: 20rem"
                @change="selectClientConfig"
              >
                <el-option v-for="item in clientTemplate" :key="item.id" :label="item.name" :value="item.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :lg="24">
            <el-form-item label="配置名称" prop="name" class="project-name-field">
              <el-input v-model="projectData.name" placeholder="请输入配置名称" style="width: 20rem" clearable />
            </el-form-item>
          </el-col>
          <el-col :lg="24">
            <el-form-item label="项目路径" prop="path" class="project-path-field">
              <el-input v-model="projectData.path" placeholder="请输入项目路径" style="width: 20rem" clearable />
            </el-form-item>
          </el-col>
          <el-col :lg="24">
            <el-form-item label="主机" prop="hosts" class="project-hosts-field">
              <el-select v-model="projectData.hosts" placeholder="请选择关联服务器" style="width: 20rem" multiple>
                <el-option v-for="item in hostList" :key="item.id" :label="item.name" :value="item.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="分组" prop="hosts" class="project-groups-field">
              <div style="margin-bottom: 10px">
                <el-button type="primary" size="small" @click="addGroup">新增分组</el-button>
              </div>
              <el-table :data="projectData.action_groups" border style="width: 100%">
                <el-table-column label="分组名称" prop="name" />
                <el-table-column label="服务器" prop="host_ids">
                  <template #default="{ row }">
                    {{ row.host_ids?.map((item: any) => hostList.find((i: any) => i.id == item)?.name).join(',') }}
                  </template>
                </el-table-column>
                <el-table-column label="指令" prop="action_ids">
                  <template #default="{ row }">
                    {{
                      row.action_ids?.map((item: any) => actionScript.find((i: any) => i.id == item)?.name).join(',')
                    }}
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
              <div style="width: 100%" :class="isTypeMatch ? 'is_config' : 'config'">
                <!-- <analysisComponent v-model="projectData.config" :typeObj="typeObj" /> -->
                <CustomFieldRenderer
                  ref="rendererRef"
                  :config="configString"
                  v-model="rendererData"
                  :show-actions="false"
                  :validate-on-change="true"
                />
              </div>
            </el-form-item>
          </el-col>
          <el-col :span="24" v-if="isEdit">
            <el-form-item label="文件列表" class="config_box">
              <div style="margin-bottom: 10px">
                <el-button size="small" type="primary" @click="uploadFile()">上传</el-button>
              </div>
              <el-table :data="fileList" border style="width: 100%">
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
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </template>
    </el-drawer>

    <!-- <editAnalysis ref="editAnalysisRef" @close="getEditAnalysisClose" /> -->
  </div>
  <el-dialog v-model="groupvisible" width="500px">
    <el-form :model="groupForm" ref="groupFormRef" :rules="groupFormRules" label-position="right" label-width="100px">
      <el-form-item label="分组名称" prop="name">
        <el-input v-model="groupForm.name" placeholder="请输入分组名称" style="width: 20rem" clearable />
      </el-form-item>
      <el-form-item label="选择服务器" prop="host_ids">
        <el-select v-model="groupForm.host_ids" placeholder="请选择关联服务器" style="width: 20rem" multiple clearable>
          <el-option v-for="item in bindHostList" :key="item.id" :label="item.name" :value="item.id" />
        </el-select>
      </el-form-item>
      <el-form-item label="选择指令" prop="action_ids">
        <el-select v-model="groupForm.action_ids" placeholder="请选择关联指令" style="width: 20rem" multiple clearable>
          <el-option v-for="item in actionScript" :key="item.id" :label="item.name" :value="item.id" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="groupvisible = false">取消</el-button>
      <el-button type="primary" @click="handlegroupConfirm">确定</el-button>
    </template>
  </el-dialog>
  <!-- 上传弹窗 -->
  <UploadDialog
    v-model="uploadDialogVisible"
    :related-id="currentUploadId"
    @success="handleUploadSuccess"
    @error="handleUploadError"
  />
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
  .is_config {
  }

  :deep(.el-form-item__content) {
    align-items: flex-start;
  }
}
</style>
