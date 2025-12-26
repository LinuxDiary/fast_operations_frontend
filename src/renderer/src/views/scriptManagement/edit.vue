<template>
  <el-form ref="scriptFormRef" :model="scriptForm" :rules="actionRules" label-width="100px" class="demo-form">
    <el-row>
      <el-col :span="8">
        <el-form-item label="名称" prop="name">
          <el-input v-model="scriptForm.name" placeholder="请输入名称" clearable style="width: 300px" />
        </el-form-item>
        <el-form-item label="类型" prop="script_type">
          <el-radio-group :disabled="isEdit" v-model="scriptForm.script_type" @change="handleScriptTypeChange">
            <el-radio v-for="item in typeList" :key="item" :value="item" :label="item">{{ item }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="云函数" prop="cloud_name" v-if="scriptForm.script_type === 'cloud_func'">
          <el-select
            v-model="scriptForm.cloud_name"
            placeholder="请选择云函数"
            clearable
            style="width: 300px"
            @change="handleCloudeFuncsChange"
          >
            <el-option
              v-for="item in cloudFuncsList"
              :key="item.key"
              :value="item.key"
              :label="item.cloud_desc"
            ></el-option>
          </el-select>
        </el-form-item>
        
        <el-form-item label="描述">
          <el-input v-model="scriptForm.description" placeholder="请输入描述" clearable style="width: 300px" />
        </el-form-item>
        <el-form-item label="标签">
          <TagSelector v-model="scriptForm.tags" type="script" />
        </el-form-item>
       

        <el-form-item label="云函数变量" prop="cloud_params" v-if="scriptForm.script_type === 'cloud_func'">

          <FastFormRender :data="Handle.parse(scriptForm.form_str)" v-model:form="scriptForm.cloud_params" style="width: 100%; max-height: calc(100vh - 380px)" />
        </el-form-item>

        <el-form-item label="自定义字段" prop="env" v-else>
          <FastForm v-model:config="scriptForm.form_str" style="width: 100%; max-height: calc(100vh - 380px)" />
          <!-- <customFieldBuilder v-model="scriptForm.form_str" style="width: 100%; max-height: calc(100vh - 380px)" /> -->
        </el-form-item>
      </el-col>
      <el-col :span="16">
        <el-form-item>
          <el-button @click="handleExportScript">导出脚本</el-button>
        </el-form-item>
        <el-form-item prop="scirpt">
          <div class="code-box">
            <codeEdit
              v-model="scriptForm.cmd"
              ref="codeEditRef"
              :options="{ language: 'shell', fontSize: 14 }"
              codeHeight="100%"
            />
          </div>
        </el-form-item>
      </el-col>
    </el-row>
  </el-form>
  <div class="dialog-footer">
    <el-button type="primary" @click="handleAddScriptConfirm">保存并关闭窗口</el-button>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';
// import ObjectInput from "@/views/templateManagement/components/ObjectInput.vue";
import codeEdit from '@/components/codeEdit/index.vue';
import { builder, getCloudFuncs, getTaskList, script } from '@/api';
import { ElMessage } from 'element-plus';
import TagSelector from '@/components/TagSelector/index.vue';

import { useRoute } from 'vue-router';
import { windowCommunication } from '@renderer/utils/windowCommunication';
import { useWindowManagerStore } from '@/stores/windowManager';
import { FastForm, FastFormRender,Handle } from 'fast-form';

const typeList = ['shell', 'javascript', 'ansible', 'cloud_func'];
const isEdit = ref(false);

const scriptForm = ref<any>({
  form_str: '',
});
interface Script {
  name: string;
  index: number;
  script_type: string;
  cloud_name: string;
  description: string;
  env: string;
  work_dir: string;
  local: boolean;
  config_file_name: string;
  cloud_params: any;
  parameters: any;
  cmd: string;
  id?: number;
}
const codeEditRef = ref();
const emit = defineEmits(['close']);
const open = async (row?: Script) => {
  // console.log(row)
  scriptForm.value = {
    form_str: '',
  };
  cloudParamsKeys.value++;

  if (row) {
    scriptForm.value = {
      ...row,
    };
    if (row.script_type === 'cloud_func') {
      currentCloudParam.value.cloud_params = row.cloud_params;
      formatData(currentCloudParam.value);
    }
    await nextTick();
    codeEditRef.value.setEditValue(row.cmd);
  } else {
    scriptForm.value = {
      script_type: 'shell',
      cloud_name: '',
      description: '',
      env: '',
      work_dir: '',
      local: false,
      config_file_name: '',
      cloud_params: [],
      parameters: {},
      cmd: '',
      form_str: '',
    };
    await nextTick();
    codeEditRef.value.setEditValue('');
  }

  isEdit.value = !!row;
};
const scriptFormRef = ref();
/**
 * 确认添加/编辑脚本
 */
const handleAddScriptConfirm = async () => {
  const valid = await scriptFormRef.value.validate((valid: any) => valid);
  if (!valid) {
    return;
  }
  const params = {
    ...scriptForm.value,
  };
  if (scriptForm.value.script_type === 'cloud_func') {
    currentCloudParam.value.cloud_params.forEach((item: { key: string | number }, index: string | number) => {
      if (params.cloud_params.hasOwnProperty(item.key)) {
        // 安全处理包含特殊字符的值
        let value = params.cloud_params[item.key];
        if (typeof value === 'string') {
          // 先还原可能已经转义的字符，避免重复转义
          value = value.replace(/\\\\/g, '\\').replace(/\\"/g, '"');
          // 然后进行正确的转义
          value = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
        }
        currentCloudParam.value.cloud_params[index].default = value;
      }
    });
    params.cloud_params = currentCloudParam.value.cloud_params;
  }
  try {
    if (isEdit.value) {
      if (params.cloud_params === '') {
        params.cloud_params = [];
      }
      await script.update({
        ...params,
      });
      ElMessage.success('修改成功');
      emit('close');
    } else {
      if (params.cloud_params === '') {
        params.cloud_params = [];
      }
      await script.create(params);
      ElMessage.success('添加成功');
      emit('close');
    }
  } catch (error) {
    console.error(error);
  } finally {
    const formData = { ...scriptForm.value };
    windowCommunication.sendOperationComplete('main', 'script-save', true, {
      operation: isEdit.value ? 'update' : 'create',
      scriptId: formData.id,
    });
    windowCommunication.sendOperationComplete('script-manage', 'script-save', true, {
      operation: isEdit.value ? 'update' : 'create',
      scriptId: formData.id,
    });
    // 广播到所有已打开的项目/模板编辑窗口
    try {
      const wm = useWindowManagerStore();
      const editWindows = wm.getHistoryByComponent('project-create');
      for (const w of editWindows) {
        windowCommunication.sendOperationComplete(w.windowId, 'script-save', true, {
          operation: isEdit.value ? 'update' : 'create',
          scriptId: formData.id,
        });
      }
    } catch (e) {
      // 忽略窗口管理器异常
    }
    setTimeout(() => {
      if (window.electronAPI) {
        window.electronAPI.closeCurrentWindow();
      }
    }, 500);
    // 关闭窗口
  }

  // const params = {
  //   ...scriptForm.value,
  // }
};

const cloudFuncsList = ref<any>([]);
const getCloudeFuncs = async () => {
  const res = await getCloudFuncs();
  cloudFuncsList.value = res;
};
const cloudParamsKeys = ref<any>(0);
const currentCloudParam = ref<any>({});
const formatData = async (find: any) => {
  if (find) {
    if (!scriptForm.value.parameters) {
      scriptForm.value.parameters = {};
    }
    await Promise.all([getCloudBuildMachine(), getCloudBuilderList(), getCloudScriptMachine()]).then(() => {});
    if (find.cloud_params && Array.isArray(find.cloud_params)) {
      // 设置云函数参数列表

      const cloudParams = find.cloud_params.map((param: any) => {
        // 安全转义函数，处理特殊字符
        const escapeJsonValue = (value: any) => {
          if (value === null || value === undefined) return '';
          return JSON.stringify(String(value)).slice(1, -1); // 移除JSON.stringify添加的外层引号
        };

        const escapedDesc = escapeJsonValue(param.desc);
        const escapedDefault = param.default ? escapeJsonValue(param.default) : '';

        if (param.type === 'cloud_build_machine') {
          return `${param.key}:<{"type":"select","placeholder":"${escapedDesc}","required":"${param.required}","options":${JSON.stringify(cloudBuildMachine.value)}${param.default ? ',"default":"' + escapedDefault + '"' : ''}}>`;
        }
        if (param.type === 'cloud_builder') {
          return `${param.key}:<{"type":"select","placeholder":"${escapedDesc}","required":"${param.required}","options":${JSON.stringify(cloudBuilderList.value)}${param.default ? ',"default":"' + escapedDefault + '"' : ''}}>`;
        }
        if (param.type === 'script') {
          return `${param.key}:<{"type":"select","placeholder":"${escapedDesc}","required":"${param.required}","options":${JSON.stringify(cloudScriptMachine.value)}${param.default ? ',"default":"' + escapedDefault + '"' : ''}}>`;
        }
        if (param.type === 'input') {
          return `${param.key}:<{"type":"string","placeholder":"${escapedDesc}","required":"${param.required}"${param.default ? ',"default":"' + escapedDefault + '"' : ',"default":""'}}>`;
        }
        if (param.type === 'boolean') {
          return `${param.key}:<{"type":"switch","placeholder":"${escapedDesc}","required":"${param.required}"${param.default ? ',"default":"' + escapedDefault + '"' : ''}}>`;
        }
        if (param.type === 'array<string>') {
          return `${param.key}:array<string>`;
        }
        if (param.type === 'multiple_domains') {
          return `${param.key}:array<{domain:string, domain_type:string, domain_ip:string}>`;
        }
        return `${param.key}:<{"type":"${param.type}","placeholder":"${escapedDesc}","required":"${param.required}"${param.default ? ',"default":"' + escapedDefault + '"' : ''}}>`;
      });
      scriptForm.value.form_str = `{${cloudParams.toString()}}`;
      scriptForm.value.cloud_params = Handle.getDefault(Handle.parse(scriptForm.value.form_str));
    } else {
      // cloudFuncParams.value = []
    }
  }
};
/**
 * 处理云函数选择变化
 * @param value 选择的云函数值
 */
const handleCloudeFuncsChange = (value: string) => {
  const find = cloudFuncsList.value.find((find: any) => find.key === value);
  currentCloudParam.value = find ?? {};
  scriptForm.value.cloud_params = {};
  scriptForm.value.form_str = '';
  cloudParamsKeys.value++;
  if (find) {
    formatData(find);
  } else {
    // 如果没有选择云函数，清空相关数据
    // cloudFuncParams.value = []
  }
};
const cloudBuildMachine = ref<any>([]);
const getCloudBuildMachine = async () => {
  getTaskList().then(res => {
    cloudBuildMachine.value = res.map((item: any) => {
      return {
        label: item.hostname,
        value: item.clientId.toString(),
      };
    });
  });
};
const cloudBuilderList = ref<any>([]);
const getCloudBuilderList = async (): Promise<void> => {
  try {
    const res = await builder.getList({ page: 1, pageSize: 999 });
    cloudBuilderList.value = res.map((item: any) => {
      return {
        label: item.meta.hostname,
        value: item.id.toString(),
      };
    });
  } catch (error) {
    console.error('Failed to fetch cloud builder list:', error);
  }
};
const cloudScriptMachine = ref<any>([]);
const getCloudScriptMachine = async () => {
  script.getList({ page: 1, size: 999, script_type: 'shell' }).then(res => {
    cloudScriptMachine.value = res.list.map((item: any) => {
      return {
        label: item.name,
        value: item.id.toString(),
      };
    });
  });
};

getCloudBuildMachine();
getCloudBuilderList();
getCloudScriptMachine();
const handleScriptTypeChange = (value: string) => {
  if (value !== 'cloud_func') {
    scriptForm.value.cloud_name = '';
  }
  scriptForm.value.cloud_params = '';
  scriptForm.value.form_str = '';
};

/**
 * 导出脚本文件
 */
const handleExportScript = () => {
  if (!scriptForm.value.name || !scriptForm.value.cmd) {
    ElMessage.warning('请先填写脚本名称和命令内容');
    return;
  }

  // 根据脚本类型确定文件扩展名
  let fileExtension = '.sh'; // 默认为shell脚本
  if (scriptForm.value.script_type) {
    switch (scriptForm.value.script_type.toLowerCase()) {
      case 'bash':
      case 'shell':
        fileExtension = '.sh';
        break;
      case 'python':
        fileExtension = '.py';
        break;
      case 'powershell':
        fileExtension = '.ps1';
        break;
      case 'batch':
        fileExtension = '.bat';
        break;
      default:
        fileExtension = '.txt';
    }
  }

  // 生成文件名：类型_名称.扩展名
  const fileName = `${scriptForm.value.script_type || 'script'}_${scriptForm.value.name}${fileExtension}`;

  // 创建下载链接
  const blob = new Blob([scriptForm.value.cmd], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  ElMessage.success(`脚本文件 ${fileName} 导出成功`);
};
const actionRules = {
  name: [{ required: true, message: '请输入名称' }],
  script_type: [{ required: true, message: '请输入脚本类型' }],
};
const route = useRoute();
// 定义Props
interface Props {
  scriptId?: string;
  windowId?: string;
  useDialog?: boolean;
}
const props = withDefaults(defineProps<Props>(), {
  scriptId: '',
  windowId: '',
  useDialog: true,
});

const getScriptId = (): string => {
  if (props.scriptId) {
    return props.scriptId;
  }
  if (route.query.id) {
    return route.query.id as string;
  }
  return '';
};
// 初始化脚本数据
const initScriptData = async () => {
  const scriptId = getScriptId();
  if (scriptId) {
    try {
      const res = await script.detail(scriptId);
      open(res);
      // Object.assign(scriptForm.value, res.data);
    } catch (error) {
      console.error('获取脚本详情失败:', error);
      ElMessage.error('获取脚本详情失败');
    }
  } else {
    open();
  }
};
onMounted(() => {
  getCloudeFuncs();
  initScriptData();
});
</script>

<style lang="scss" scoped>
.code-box {
  height: calc(100vh - 200px);
  width: 100%;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
}
</style>
