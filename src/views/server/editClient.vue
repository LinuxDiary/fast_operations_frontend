<script setup lang="ts">
import { ref, onMounted, computed, nextTick } from "vue";
import TypeParser from "@/utils/analysisType";
import { deepClone } from "@/utils";
import analysisComponent from "@/components/analysisComponent/index.vue";
import { ElForm, ElMessage, ElMessageBox, ElSelect } from "element-plus";
import { Refresh } from "@element-plus/icons-vue";
import { MdPreview } from "md-editor-v3";
import { createConfig, createServer, getCallTemplateList, getConfigList, getFollowUpList, getTemplateList, updateServer } from "@/api/index";
import {
  clearFollowUpCache,
} from "@/api";
let originData: any;
const drawer = ref(false);
const projectData = ref<any>({}); // 配置数据
const projectDataRef = ref(); // 表单实例

const modelConfig = ref<any[]>([]); // 配置模板列表
const clientTemplate = ref<any[]>([]); // 配置模板列表
const typeObj = ref<any>({}); // 类型对象
const config_template = ref<any>();
const title = ref('修改');
/**
 * IP地址格式验证
 * @param {any} rule 验证规则
 * @param {string} value 输入值
 * @param {Function} callback 回调函数
 */
const validateIP = (rule: any, value: string, callback: Function) => {
  if (!value) {
    callback(new Error('请输入服务器IP地址'))
    return
  }

  // IPv4 正则表达式
  const ipv4Regex = /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/

  if (!ipv4Regex.test(value)) {
    callback(new Error('请输入有效的IPv4地址格式（如：192.168.1.1）'))
    return
  }

  callback()
}

const serveRules = {
  name: {
    required: true,
    message: "请输入服务器名称",
  },
  ip: {
    required: true,
    validator: validateIP,
    trigger: 'blur'
  },
  ports: {
    required: true,
    message: "请选择服务器端口",
  },
  configs: {
    required: false,
    message: "请选择关联配置",
  }
}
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
  serverData.value = row ? { ...deepClone(row), ...{ id: row.id } } : { type: 0 };
  // projectData.value = row ? { ...deepClone(row), ...{ id: row.ClientTemplate?.id } } : {};
  title.value = row ? '修改' : '保存';
  typeObj.value = {};
  // const followUpData = await getFollowUpList({ page: 1, pageSize: 99999, });
  // followUpList.value = followUpData.list.map((item: any) => ({ ...item, label: item.name, value: item.id }));
  // const variableData = await getVariableList({ page: 1, pageSize: 9999999 });
  // variableList.value = variableData.list.map((item: any) => ({ ...item, label: item.name, value: item.id }));
  // const serverGroupData = await getClientServerGroupList({ page: 1, pageSize: 9999999 });
  // serverGroupList.value = serverGroupData.list.map((item: any) => ({ ...item, label: item.name, value: item.id }));
  // if (row) {
  //   const data = clientTemplate.value.find(
  //     (item: any) => item.id == row.template_id
  //   );
  //   projectData.value.template_id = data ? data.id : "";
  //   projectData.value.config_spec = data?.config_spec;
  //   config_template.value = data.form_str;

  //   if (!data) return;
  //   typeObj.value = TypeParser.parseType(data.form_str);
  //   projectData.value.followup_id = userFollowUpList.value.find((item: any) => item.value === row.followup_id) ? row.followup_id : "";
  //   projectData.value.variable_id = userVariableList.value.find((item: any) => item.value === row.variable_id) ? row.variable_id : "";
  //   projectData.value.client_server_group_id = userServerGroupList.value.find((item: any) => item.value === row.client_server_group_id) ? row.client_server_group_id : "";
  //   projectData.value.call_template_id = userCallList.value.find((item: any) => item.value === row.call_template_id) ? row.call_template_id : "";
  //   originData = deepClone(projectData.value);
  // }
};


async function updateProjectData() {
  let res: any = null;
  for (let i in originData) {
    if (i == 'config' || i == 'ClientTemplate') continue;
    if (originData[i] && (typeof originData[i] === 'object' || Array.isArray(originData[i]))) continue;
    console.log(originData[i], projectData.value?.[i], i, '2');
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
const serverRef = ref()
// 确认提交
const handleConfirm = async () => {
  try {

    const valid = await serverRef.value.validate((valid: any) => valid)
    if (!valid) return

    if (serverData.value.id) {
      await updateServer(serverData.value)
      ElMessage.success("修改成功");
    } else {
      await createServer(serverData.value)
      ElMessage.success("创建成功");
    }
    emit('close')
    drawer.value = false;

    // if (title.value == '修改') {
    //   await updateProjectData();
    // }
    // await projectDataRef.value.validate();
    // await createConfig(projectData.value)
    // ElMessage.success("设置成功");
    // emit('close')
    // drawer.value = false;
  } catch (error) {
    console.log(error);
  }
};

const getInit = async () => {
  // 获取基础数据
  const { data: templateData } = await getTemplateList({
    page: 1,
    size: 999999,
  });
  clientTemplate.value = templateData;

  const { data: serverGroupData } = await getConfigList({
    page: 1,
    size: 999999,
  });
  configList.value = serverGroupData;
};
const configList = ref<any>([])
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
  projectData.value.config = typeChange(
    TypeParser.parseType(data.form_str)
  );
  config_template.value = data.form_str;
  typeObj.value = TypeParser.parseType(data.form_str);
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
})

const serverData = ref<any>({
  name: '',
  ip: '',
  ports: [] as number[],
  remark: '',
  // configs: [],
  type: 0
})

// 服务器端口列表缓存key
const SERVER_PORT_CACHE_KEY = 'server_port_list'

/**
 * 从本地缓存获取服务器端口列表
 * @returns {number[]} 端口列表
 */
const getServerPortListFromCache = (): number[] => {
  try {
    const cached = localStorage.getItem(SERVER_PORT_CACHE_KEY)
    return cached ? JSON.parse(cached) : [22, 80, 443, 3306, 6379, 8080, 9000]
  } catch (error) {
    console.error('读取端口缓存失败:', error)
    return [22, 80, 443, 3306, 6379, 8080, 9000]
  }
}

/**
 * 保存服务器端口列表到本地缓存
 * @param {number[]} portList 端口列表
 */
const saveServerPortListToCache = (portList: number[]): void => {
  try {
    localStorage.setItem(SERVER_PORT_CACHE_KEY, JSON.stringify(portList))
  } catch (error) {
    console.error('保存端口缓存失败:', error)
  }
}

// 服务器端口列表
const serverPortList = ref<number[]>(getServerPortListFromCache())

/**
 * 处理端口选择变化
 * @param {(string|number)[]} selectedPorts 选中的端口列表
 */
const handlePortChange = (selectedPorts: (string | number)[]): void => {
  // 将所有端口转换为number类型
  const numberPorts: number[] = []
  const invalidPorts: string[] = []

  selectedPorts.forEach(port => {
    const portStr = String(port)
    const portNum = parseInt(portStr)

    // 验证端口格式（1-65535）
    if (portNum >= 1 && portNum <= 65535 && !isNaN(portNum)) {
      numberPorts.push(portNum)

      // 如果是新端口，添加到列表并保存缓存
      if (!serverPortList.value.includes(portNum)) {
        serverPortList.value.push(portNum)
        saveServerPortListToCache(serverPortList.value)
        // ElMessage.success(`端口 ${portNum} 已添加到列表`)
      }
    } else {
      invalidPorts.push(portStr)
      ElMessage.warning(`端口 ${portStr} 无效，请输入1-65535之间的数字`)
    }
  })

  // 更新serverData.port为有效的number数组
  serverData.value.ports = numberPorts
}

</script>

<template>
  <div>
    <el-drawer v-model="drawer" title="设置服务器" size="40%">
      <ElForm :model="serverData" label-width="100px" :rules="serveRules" ref="serverRef">
        <ElRow>
          <ElCol :span="12">
            <el-form-item label="服务器名称" prop="name">
              <el-input v-model="serverData.name" placeholder="请输入服务器名称" style="width: 20rem" clearable />
            </el-form-item>
          </ElCol>
          <ElCol :span="12">
            <el-form-item label="服务器类型" prop="type">
              <el-radio-group v-model="serverData.type" placeholder="请输入服务器名称" style="width: 20rem" clearable>
                <el-radio :value="0">主机</el-radio>
                <el-radio :value="1">集群</el-radio>
              </el-radio-group>
            </el-form-item>
          </ElCol>
          <ElCol :span="12">
            <el-form-item label="服务器IP" prop="ip">
              <el-input v-model="serverData.ip" placeholder="请输入服务器IP" style="width: 20rem" clearable />
            </el-form-item>
          </ElCol>
          <ElCol :span="12">
            <el-form-item label="服务器端口" prop="port">
              <!-- <el-input v-model="serverData.port" placeholder="请输入服务器端口" style="width: 20rem" clearable /> -->
              <ElSelect v-model="serverData.ports" multiple filterable allow-create default-first-option
                placeholder="请选择或输入服务器端口" no-match-text="按回车创建新端口" @change="handlePortChange" style="width: 20rem">
                <el-option v-for="item in serverPortList" :key="item" :label="item" :value="item" />
              </ElSelect>
            </el-form-item>
          </ElCol>

          <ElCol :span="12">
            <el-form-item label="关联配置" prop="config">
              <!-- <el-input v-model="serverData.remark" placeholder="请输入备注" style="width: 20rem" clearable /> -->
              <el-select v-model="serverData.configs" placeholder="请选择关联配置" multiple style="width: 20rem">
                <el-option v-for="item in configList" :key="item.id" :label="item.name" :value="item.id" />
              </el-select>
            </el-form-item>
          </ElCol>

          <ElCol :span="12">
            <el-form-item label="备注" prop="remark">
              <el-input v-model="serverData.remark" placeholder="请输入备注" style="width: 20rem" clearable />
            </el-form-item>
          </ElCol>
        </ElRow>
      </ElForm>
      <el-form v-if="false" :model="projectData" ref="projectDataRef" :rules="projectDataRules"
        require-asterisk-position="right" label-width="auto" label-align="right">
        <el-row :gutter="24">
          <el-col :lg="24">
            <el-form-item label="配置模板" prop="template_id">
              <el-select v-model="projectData.template_id" placeholder="请选择配置模板" style="width: 200px"
                @change="selectClientConfig">
                <el-option v-for="item in clientTemplate" :key="item.id" :label="item.name" :value="item.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :lg="24">
            <el-form-item label="配置名称" prop="name">
              <el-input v-model="projectData.name" placeholder="请输入配置名称" style="width: 20rem" clearable />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="配置配置" class="config_box">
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
