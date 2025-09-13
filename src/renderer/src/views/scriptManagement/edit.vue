<template>
  <el-dialog v-model="dialogVisble" fullscreen :title="isEdit ? '编辑脚本' : '新增脚本'">
    <el-form ref="scriptFormRef" :model="scriptForm" :rules="actionRules" label-width="100px" class="demo-form">
      <el-row>
        <el-col :span="8">
          <el-form-item label="名称" prop="name">
            <el-input v-model="scriptForm.name" placeholder="请输入名称" clearable style="width: 300px" />
          </el-form-item>
          <!-- <el-form-item label="排序" prop="index">
            <el-input-number :min="1" v-model="scriptForm.index" placeholder="请输入" clearable />
          </el-form-item> -->
          <el-form-item label="类型" prop="script_type">
            <el-radio-group :disabled="isEdit" v-model="scriptForm.script_type" @change="handleScriptTypeChange">
              <el-radio v-for="item in typeList" :key="item" :value="item" :label="item">{{ item }}</el-radio>
            </el-radio-group>
            <!-- <el-select v-model="scriptForm.script_type" placeholder="请选择类型" clearable style="width: 300px;"
              @change="handleScriptTypeChange">
              <el-option v-for="item in typeList" :key="item" :value="item" :label="item">{{ item
              }}</el-option>
            </el-select> -->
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
          <!-- <el-form-item label="描述" prop="description">
            <el-input v-model="scriptForm.description" placeholder="请输入描述" clearable style="width: 300px;" />
          </el-form-item> -->
          <el-form-item label="描述">
            <el-input v-model="scriptForm.description" placeholder="请输入描述" clearable style="width: 300px" />
          </el-form-item>
          <el-form-item label="标签">
            <TagSelector v-model="scriptForm.tags" type="script" />
          </el-form-item>
          <!-- <el-form-item label="环境" prop="env">
            <el-input v-model="scriptForm.env" placeholder="请输入环境" clearable style="width: 300px;" />
          </el-form-item>
          <el-form-item label="工作目录" prop="work_dir">
            <el-input v-model="scriptForm.work_dir" placeholder="请输入工作目录" clearable style="width: 300px;" />
          </el-form-item> -->
          <!-- <el-form-item label="本地执行" prop="local">
            <el-switch v-model="scriptForm.local" active-text="是" inactive-text="否" />
          </el-form-item> -->
          <!-- <el-form-item label="配置文件名称" prop="cfg">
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
                </el-empty>
              </template>
</el-select>
</el-form-item> -->

          <el-form-item label="云函数变量" prop="cloud_params" v-if="scriptForm.script_type === 'cloud_func'">
            <anylysisScript
              v-if="scriptForm.form_str && scriptForm.cloud_params"
              :key="cloudParamsKeys"
              :typeObj="TypeParser.parseType(scriptForm.form_str)"
              v-model="scriptForm.cloud_params"
              style="width: 100%"
            />
          </el-form-item>

          <el-form-item label="自定义字段" prop="env" v-else>
            <!-- <ObjectInput :model-value="scriptForm.parameters" @update:modelValue="(val: any) => {
              scriptForm.parameters = val
            }" /> -->
            <customFieldBuilder v-model="scriptForm.form_str" style="width: 100%; max-height: calc(100vh - 380px)" />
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
    <template #footer>
      <el-button @click="dialogVisble = false">取消</el-button>
      <el-button type="primary" @click="handleAddScriptConfirm">确定</el-button>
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

<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';
// import ObjectInput from "@/views/templateManagement/components/ObjectInput.vue";
import codeEdit from '@/components/codeEdit/index.vue';
import { getCloudFuncs, getTaskList, script } from '@/api';
import { ElMessage } from 'element-plus';
import TagSelector from '@/components/TagSelector/index.vue';
import customFieldBuilder from '@/components/fast-form/builder/index.vue';
import anylysisScript from '@/components/fast-form/renderer/analysis/index.vue';
import TypeParser from '@/components/fast-form/utils/analysis';
const typeList = ['shell', 'javascript', 'ansible', 'cloud_func'];
const dialogVisble = ref(false);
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
    dialogVisble.value = true;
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
    dialogVisble.value = true;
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
          // #!/bin/bash
          // #=============================================
          // # Flutter 多环境打包脚本 (macOS 兼容)
          // # 用法: PROJECT_NAME=superbullb ./build.sh
          // #=============================================

          // set -euo pipefail

          // # ==============================================
          // # 1. 环境变量参数处理（使用默认值）
          // # ==============================================
          // echo "🔧 1. 环境变量参数处理"

          // PROJECT_NAME="${PROJECT_NAME:-superbullb}"
          // APP_DIR="${APP_DIR:-/Users/caiweiyan/Documents/project/appchat}"
          // APP_DISPLAY_NAME="${APP_DISPLAY_NAME:-超牛的}"
          // PACKAGE_ID="${PACKAGE_ID:-com.ht.imapp}"
          // ICON_PATH="${ICON_PATH:-assets/logo/launcher.png}"
          // BASE_URL="${BASE_URL:-im.superbullb.com}"
          // THEME="${THEME:-defaultTheme}"
          // JPUSH_KEY="${JPUSH_KEY:-bb570f67ff883a3b26472729}"
          // MAIN_VERSION="${MAIN_VERSION:-1.3.3}"
          // TEAM_ID="${TEAM_ID:-3R6SZD5M6A}"

          // # 校验必填参数
          // if [ -z "$PROJECT_NAME" ]; then
          //   echo "❌ 错误：请通过环境变量 PROJECT_NAME 指定项目名"
          //   exit 1
          // fi

          // echo "✅ 当前项目名: $PROJECT_NAME"
          // echo "✅ 应用目录: $APP_DIR"

          // # ==============================================
          // # 2. 进入 app 目录
          // # ==============================================
          // echo "📁 2. 进入 app 目录并检查"

          // if [ ! -d "$APP_DIR" ]; then
          //   echo "❌ 错误：目录 $APP_DIR 不存在"
          //   exit 1
          // fi

          // cd "$APP_DIR" || {
          //   echo "❌ 无法进入目录 $APP_DIR"
          //   exit 1
          // }

          // echo "✅ 已进入目录: $(pwd)"

          // # ==============================================
          // # 3. 修改 pubspec.yaml
          // # ==============================================
          // echo "📝 3. 修改 pubspec.yaml 配置"

          // PUBSPEC_FILE="pubspec.yaml"
          // if [ ! -f "$PUBSPEC_FILE" ]; then
          //   echo "❌ 错误：$PUBSPEC_FILE 文件不存在"
          //   exit 1
          // fi

          // # 3.1 备份原文件
          // BACKUP_FILE="${PUBSPEC_FILE}.backup.$(date +%Y%m%d_%H%M%S)"
          // cp "$PUBSPEC_FILE" "$BACKUP_FILE"
          // echo "✅ 已备份原文件: $BACKUP_FILE"

          // # 3.2 更新版本号（macOS sed 语法）
          // sed -i '' "s/version: .*/version: $MAIN_VERSION/" "$PUBSPEC_FILE"
          // echo "✅ 版本号已更新为: $MAIN_VERSION"

          // # 3.3 生成新的 flavors 配置（临时文件）
          // TEMP_FLAVORS=$(mktemp)
          // cat > "$TEMP_FLAVORS" << EOF
          //     $PROJECT_NAME:
          //       app:
          //         name: "$APP_DISPLAY_NAME"
          //         bundleId: "$PACKAGE_ID"
          //       android:
          //         applicationId: "$PACKAGE_ID"
          //         icon: "$ICON_PATH"
          //       ios:
          //         bundleId: "$PACKAGE_ID"
          //         icon: "$ICON_PATH"
          //         infoPlist:

          // EOF

          // # 3.4 使用 awk 替换 flavors 区域
          // awk -v project="$PROJECT_NAME" \
          //     -v content_file="$TEMP_FLAVORS" \
          //     '
          // BEGIN { in_flavors = 0; flavors_found = 0 }

          // # 匹配 flavors: 行
          // /^[[:space:]]*flavors:[[:space:]]*$/ {
          //     print $0
          //     while ((getline line < content_file) > 0) {
          //         print line
          //     }
          //     close(content_file)
          //     in_flavors = 1
          //     flavors_found = 1
          //     if (match($0, /^[[:space:]]*/)) {
          //         indent = RLENGTH
          //     } else {
          //         indent = 0
          //     }
          //     next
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
  if (isEdit.value) {
    try {
      if (params.cloud_params === '') {
        params.cloud_params = [];
      }
      await script.update({
        ...params,
      });
      ElMessage.success('修改成功');
      dialogVisble.value = false;
      emit('close');
    } catch {}
    return;
  }
  // const params = {
  //   ...scriptForm.value,
  // }
  if (params.cloud_params === '') {
    params.cloud_params = [];
  }
  try {
    await script.create(params);
    ElMessage.success('添加成功');
    dialogVisble.value = false;
    emit('close');
  } catch {}
};

const cloudFuncsList = ref<any>([]);
const getCloudeFuncs = async () => {
  const res = await getCloudFuncs();
  cloudFuncsList.value = res;
};
const cloudParamsKeys = ref<any>(0);
const currentCloudParam = ref<any>({});
const formatData = (find: any) => {
  if (find) {
    if (!scriptForm.value.parameters) {
      scriptForm.value.parameters = {};
    }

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
        if (param.type === 'script') {
          return `${param.key}:<{"type":"select","placeholder":"${escapedDesc}","required":"${param.required}","options":${JSON.stringify(cloudScriptMachine.value)}${param.default ? ',"default":"' + escapedDefault + '"' : ''}}>`;
        }
        if (param.type === 'input') {
          return `${param.key}:<{"type":"string","placeholder":"${escapedDesc}","required":"${param.required}"${param.default ? ',"default":"' + escapedDefault + '"' : ',"default":""'}}>`;
        }
        if (param.type === 'boolean') {
          return `${param.key}:<{"type":"switch","placeholder":"${escapedDesc}","required":"${param.required}"${param.default ? ',"default":"' + escapedDefault + '"' : ''}}>`;
        }
        return `${param.key}:<{"type":"${param.type}","placeholder":"${escapedDesc}","required":"${param.required}"${param.default ? ',"default":"' + escapedDefault + '"' : ''}}>`;
      });
      scriptForm.value.form_str = `{${cloudParams.toString()}}`;
      scriptForm.value.cloud_params = TypeParser.typeChange(TypeParser.parseType(scriptForm.value.form_str));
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
// [
//     {
//       "label": "",
//       "value": ""
//     },
//     {
//       "label": "",
//       "value": ""
//     }
//   ]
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
getCloudScriptMachine();
const handleScriptTypeChange = (value: string) => {
  if (value !== 'cloud_func') {
    scriptForm.value.cloud_name = '';
  }
  scriptForm.value.cloud_params = '';
  scriptForm.value.form_str = '';
};
/**
 * 处理云函数参数更新
 * @param params 更新后的参数列表
 */
const handleCloudParamsUpdate = (params: any[]) => {
  scriptForm.value.cloud_params = params;
};

const isCover = ref(false);

/**
 * 打开上传弹窗
 * @param id - 关联的模板ID
 */
const uploadFile = (cover = false) => {
  isCover.value = cover;
  // currentUploadId.value = formData.value.id;
  uploadDialogVisible.value = true;
};
// 上传弹窗相关状态
const uploadDialogVisible = ref(false);
const currentUploadId = ref('');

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

/**
 * 上传成功回调
 * @param files - 上传成功的文件列表
 */
const handleUploadSuccess = async (fileName: string) => {
  // ElMessage.success('文件上传成功');
  console.log('fileName', fileName);
  uploadDialogVisible.value = false;
  // 可以在这里刷新列表或执行其他操作
  // getData();
  // await getFileListData(formData.value.id)
  if (isCover.value && !scriptForm.value.config_file_name) {
    scriptForm.value.config_file_name = fileName;
  }
};
onMounted(() => {
  getCloudeFuncs();
});
defineExpose({ open });

/**
 * 上传失败回调
 * @param error - 错误信息
 */
const handleUploadError = (error: any) => {
  console.error('上传失败:', error);
  ElMessage.error('文件上传失败');
};
</script>

<style lang="scss" scoped>
.code-box {
  height: calc(100vh - 200px);
  width: 100%;
}
</style>
