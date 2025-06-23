<script setup lang="ts">
import { ref, onMounted, computed, nextTick } from "vue";
import TypeParser from "@/utils/analysisType";
import { deepClone } from "@/utils";
import analysisComponent from "@/components/analysisComponent/index.vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Refresh } from "@element-plus/icons-vue";
import { MdPreview } from "md-editor-v3";
import { getCallTemplateList, getFollowUpList } from "@/api/index";
import {
  getModelConfigList,
  getClientTemplate,
  setClientConfig,
  getUserList,
  getVariableList,
  getClientServerGroupList,
  clearFollowUpCache,
} from "@/api";
let originData: any;
const drawer = ref(false);
const projectData = ref<any>({}); // 服务器数据
const projectDataRef = ref(); // 表单实例

const modelConfig = ref<any[]>([]); // 服务器模板列表
const clientTemplate = ref<any[]>([]); // 服务器模板列表
const typeObj = ref<any>({}); // 类型对象
const userOptionAll = ref<any>([]); // 用户列表
const userOption = ref<any>([]); // 模板选择用户列表
const config_template = ref<any>();
const title = ref('修改');
// 表单校验
const projectDataRules = {
  model_id: {
    required: true,
    message: "请选择模型配置",
  },
  template_id: {
    required: true,
    message: "请选择服务器模板",
  },
  user_id: {
    required: true,
    message: "请输入用户名称",
  },
  name: {
    required: true,
    message: "请输入服务器名称",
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

const callList = ref<Array<{ label: string, value: number }>>([]);
const followUpList = ref<Array<{ label: string, value: number }>>([]);
const variableList = ref<Array<{ label: string, value: number }>>([]);
const serverGroupList = ref<Array<{ label: string, value: number }>>([]);
const userFollowUpList = computed(() => {
  const list = followUpList.value.filter((item: any) => item.users.includes(projectData.value.user_id))
  return list.length > 0 ? [{ label: "无", value: 0 }, ...list] : []
});

const userVariableList = computed(() => {
  const list = variableList.value.filter((item: any) => item.user_id == projectData.value.user_id && item.model_id == projectData.value.model_id)
  return list.length > 0 ? [{ label: "无", value: 0 }, ...list] : []
});

const userServerGroupList = computed(() => {
  return serverGroupList.value.filter((item: any) => item.user_list.includes(projectData.value.user_id))
});
const userCallList = computed(() => {
  return callList.value.filter((item: any) => item.user_list?.includes(projectData.value.user_id))
});

// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  projectData.value = row ? { ...deepClone(row), ...{ id: row.ClientTemplate?.id } } : {};
  title.value = row ? '修改' : '保存';
  typeObj.value = {};
  const followUpData = await getFollowUpList({ page: 1, pageSize: 99999, });
  followUpList.value = followUpData.list.map((item: any) => ({ ...item, label: item.name, value: item.id }));
  const variableData = await getVariableList({ page: 1, pageSize: 9999999 });
  variableList.value = variableData.list.map((item: any) => ({ ...item, label: item.name, value: item.id }));
  const serverGroupData = await getClientServerGroupList({ page: 1, pageSize: 9999999 });
  serverGroupList.value = serverGroupData.list.map((item: any) => ({ ...item, label: item.name, value: item.id }));
  if (row) {
    const data = clientTemplate.value.find(
      (item: any) => item.id == row.template_id
    );
    userOption.value = userOptionAll.value.filter((item: { user_id: any }) =>
      data?.user_permission.includes(item.user_id)
    );
    const empty = userOption.value.filter((item: { user_id: any; }) => item.user_id == projectData.value.user_id)
    console.log(empty, 'empty')
    if (!empty.length) {
      projectData.value.user_id = ''
    }
    projectData.value.template_id = data ? data.id : "";
    projectData.value.config_spec = data?.config_spec;
    config_template.value = data.config_template;

    if (!data) return;
    typeObj.value = TypeParser.parseType(data.config_template);
    projectData.value.followup_id = userFollowUpList.value.find((item: any) => item.value === row.followup_id) ? row.followup_id : "";
    projectData.value.variable_id = userVariableList.value.find((item: any) => item.value === row.variable_id) ? row.variable_id : "";
    projectData.value.client_server_group_id = userServerGroupList.value.find((item: any) => item.value === row.client_server_group_id) ? row.client_server_group_id : "";
    projectData.value.call_template_id = userCallList.value.find((item: any) => item.value === row.call_template_id) ? row.call_template_id : "";
    originData = deepClone(projectData.value);
  }
};


async function updateProjectData() {
  let res: any = null;
  for (let i in originData) {
    if (i == 'config' || i == 'ClientTemplate') continue;
    if (originData[i] && (typeof originData[i] === 'object' || Array.isArray(originData[i]))) continue;
    console.log(originData[i], projectData.value?.[i], i, '2');
    if (originData[i] != projectData.value?.[i]) {
      try {
        if (originData.template_id != projectData.value?.template_id) {
          res = await ElMessageBox.alert('修改服务器类型可能导致开机异常', '提示', {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
          });
        } else {
          res = await ElMessageBox.alert('确定修改内容？', '提示', {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
          });
        }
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
    await projectDataRef.value.validate();
    await setClientConfig({
      ...projectData.value,
      followup_id: projectData.value.followup_id || 0,
      variable_id: projectData.value.variable_id || 0,
      client_server_group_id: projectData.value.client_server_group_id || 0,
      call_template_id: projectData.value.call_template_id || 0,
    });
    ElMessage.success("设置成功");
    drawer.value = false;
    emit("close");
  } catch (error) {
    console.log(error);
  }
};

// 清除缓存
const handleClear = async () => {
  await clearFollowUpCache({
    client_key: projectData.value.key
  });
  ElMessage.success("清除成功");
};

const getInit = async () => {
  // 获取基础数据
  const { list: templateData } = await getClientTemplate({
    page: 1,
    pageSize: 999999,
  });
  clientTemplate.value = templateData;
  const { list: userData } = await getUserList({ page: 1, limit: 999999 });
  userOptionAll.value = userData;
  // 获取模板配置数据
  const { list: modelConfigData } = await getModelConfigList({
    page: 1,
    limit: 999999,
  });
  modelConfig.value = modelConfigData;
  const callData = await getCallTemplateList({
    page: 1,
    pageSize: 99999
  });
  callList.value = callData.list.map((item: any) => ({ ...item, label: item.name, value: item.id }));
};

const typeChange = (obj: any): any => {
  switch (obj.type) {
    case "array":
      return [typeChange(obj.elementType)];
    case "object":
      let data: any = {};
      for (let i = 0; i < obj.fields.length; i++) {
        data[obj.fields[i].key] = typeChange(obj.fields[i].type);
      }
      return data;
    default:
      return "";
  }
};

//选择模板
const selectClientConfig = async (e: any) => {
  const data = clientTemplate.value.find((item: any) => item.id == e);
  projectData.value.version = data.version;
  projectData.value.type = data.type;
  projectData.value.config = typeChange(
    TypeParser.parseType(data.config_template)
  );
  config_template.value = data.config_template;
  projectData.value.config_spec = data.config_spec
  typeObj.value = TypeParser.parseType(data.config_template);
  userOption.value = userOptionAll.value.filter((item: { user_id: any }) =>
    data.user_permission.includes(item.user_id)
  );
  if (projectData.value.user_id !== userOption.value[0]?.user_id) {
    // 用户id改变时清空回访
    projectData.value.followup_id = '';
    nextTick(() => {
      projectData.value.client_server_group_id = userServerGroupList.value.length > 0 ? userServerGroupList.value[0].value : "";
      projectData.value.call_template_id = userCallList.value.some((item) => item.value === data.call_template_id) ? data.call_template_id : "";
    })
  }
  projectData.value.user_id = userOption.value[0]?.user_id;
};

const selectModelChange = () => {
  projectData.value.variable_id = '';
};

const selectUserChange = async (val: any) => {
  projectData.value.followup_id = '';
  projectData.value.variable_id = '';
  projectData.value.call_template_id = '';
  projectData.value.client_server_group_id = userServerGroupList.value.length > 0 ? userServerGroupList.value[0].value : "";
};
onMounted(() => {
  getInit();
});

const emit = defineEmits(["close"]);
defineExpose({
  open,
});
const isTypeMatch = computed(() => {
  const validTypes = ['string', 'number', 'boolean', 'date', 'custom', 'object'];
  return validTypes.includes(typeObj.value.type);
});
</script>

<template>
  <div>
    <el-drawer v-model="drawer" title="设置服务器" size="65%">
      <div style="text-align: right; margin-bottom: 20px">
        <el-button type="primary" @click="handleClear" v-if="projectData?.key">清除缓存</el-button>
        <el-button type="primary" :icon="Refresh" @click="getInit">刷新</el-button>
      </div>
      <el-form :model="projectData" ref="projectDataRef" :rules="projectDataRules" require-asterisk-position="right"
        label-width="auto" label-align="right">
        <el-row :gutter="24">
          <el-col :lg="10">
            <el-form-item label="模型配置" prop="model_id">
              <el-select v-model="projectData.model_id" placeholder="请选择模型配置" style="width: 20rem"
                @change="selectModelChange">
                <el-option v-for="item in modelConfig" :key="item.id" :label="item.name" :value="item.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :lg="14">
            <el-form-item label="服务器模板" prop="template_id">
              <el-select v-model="projectData.template_id" placeholder="请选择服务器模板" style="width: 20rem"
                @change="selectClientConfig">
                <el-option v-for="item in clientTemplate" :key="item.id" :label="item.name" :value="item.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :lg="10">
            <el-form-item label="服务器名称" prop="name">
              <el-input v-model="projectData.name" placeholder="请输入服务器名称" style="width: 20rem" clearable />
            </el-form-item>
          </el-col>
          <el-col :lg="14">
            <el-form-item label="服务器版本">
              <el-input v-model="projectData.version" placeholder="请输入服务器版本" style="width: 20rem" disabled />
            </el-form-item>
          </el-col>
          <el-col :lg="10">
            <el-form-item label="服务器类型">
              <el-input v-model="projectData.type" placeholder="请输入服务器类型" style="width: 20rem" disabled />
            </el-form-item>
          </el-col>
          <el-col :lg="14">
            <el-form-item label="服务器描述" prop="desc">
              <el-input v-model="projectData.desc" placeholder="请输入服务器描述" style="width: 20rem" clearable />
            </el-form-item>
          </el-col>
          <el-col :lg="10">
            <el-card v-if="isTypeMatch || projectData.config_spec">
              <template #header>
                <div>配置模板说明</div>
              </template>
              <el-scrollbar>
                <MdPreview v-model="projectData.config_spec" />
              </el-scrollbar>
            </el-card>
          </el-col>
          <el-col :lg="14">
            <el-form-item label="服务器配置" class="config_box">
              <div style="width: 100%;" :class="isTypeMatch ? 'is_config' : 'config'">
                <analysisComponent v-model="projectData.config" :typeObj="typeObj" />
              </div>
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
