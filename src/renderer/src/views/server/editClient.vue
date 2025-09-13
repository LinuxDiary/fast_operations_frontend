<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue';
import { deepClone } from '@/utils';
import { ElForm, ElMessage } from 'element-plus';
import { createServer, getProjectList, getTemplateList, updateServer } from '@/api/index';
import UploadDialog from './components/UploadDialog.vue';
import { useGuide } from '@/composables/useGuide';

const drawer = ref(false);

const clientTemplate = ref<Component.TemplateItem[]>([]); // 配置模板列表
const typeObj = ref<Record<string, string>>({}); // 类型对象
const title = ref('修改');
/**
 * IP地址格式验证
 * @param rule 验证规则
 * @param value 输入值
 * @param callback 回调函数
 */
const validateIP = (rule: Form.ValidationRule, value: string, callback: (error?: Error) => void): void => {
  if (!value) {
    callback(new Error('请输入服务器IP地址'));
    return;
  }

  // IPv4 正则表达式
  const ipv4Regex = /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;

  if (!ipv4Regex.test(value)) {
    callback(new Error('请输入有效的IPv4地址格式（如：192.168.1.1）'));
    return;
  }

  callback();
};

const serveRules = {
  name: {
    required: true,
    message: '请输入服务器名称',
  },
  ip: {
    required: true,
    validator: validateIP,
    trigger: 'blur',
  },
  ports: {
    required: true,
    message: '请选择服务器端口',
  },
  configs: {
    required: false,
    message: '请选择关联配置',
  },
  username: {
    required: true,
    message: '请输入用户名',
  },
};

// 开启弹框方法
const open = async (row?: API.ServerInfo): Promise<void> => {
  drawer.value = true;
  serverData.value = row
    ? { ...deepClone(row), ...{ id: row.id, secret_filename: row.secret } }
    : { type: 0, authType: 0, sshport: 22 };
  title.value = row ? '修改' : '保存';
  typeObj.value = {};

  // 检查是否是第一次打开抽屉，如果是则启动指引
  const guideKey = 'server_edit_drawer_guide_visited';
  const hasVisited = localStorage.getItem(guideKey);

  if (!hasVisited) {
    // 延迟执行指引，确保抽屉已完全打开
    await nextTick();
    startServerEditGuide();
    localStorage.setItem(guideKey, 'true');
  }
};

/**
 * 启动服务器编辑指引
 */
const startServerEditGuide = (): void => {
  const { serverEditDrawerGuide } = useGuide();
  serverEditDrawerGuide();
};

const serverRef = ref();
// 确认提交
const handleConfirm = async (): Promise<void> => {
  try {
    const valid = await serverRef.value.validate((valid: boolean) => valid);
    if (!valid) return;
    const params = {
      ...serverData.value,
      ports: [],
    };
    if (serverData.value.authType === 0) {
      params.secret_filename = '';
    }
    if (serverData.value.authType === 1) {
      params.passwd = '';
    }
    if (serverData.value.id) {
      await updateServer(params);
      ElMessage.success('修改成功');
    } else {
      await createServer(params);
      ElMessage.success('创建成功');
    }
    emit('close');
    drawer.value = false;
  } catch (error) {
    console.log(error);
  }
};

const getInit = async (): Promise<void> => {
  // 获取基础数据
  const { data: templateData } = await getTemplateList({
    page: 1,
    size: 999999,
  });
  clientTemplate.value = templateData;

  const { data: serverGroupData } = await getProjectList({
    page: 1,
    size: 999999,
  });
  configList.value = serverGroupData;
};
const configList = ref<API.ProjectInfo[]>([]);

onMounted(() => {
  getInit();
});

const emit = defineEmits(['close']);
defineExpose({
  open,
});

const serverData = ref<Partial<API.ServerInfo>>({
  name: '',
  ip: '',
  ports: [] as number[],
  remark: '',
  // configs: [],
  type: 0,
  authType: 0,
});

const uploadDialogVisible = ref(false);
const handleUploadKey = (): void => {
  uploadDialogVisible.value = true;
};

const handleUploadKeySuccess = (filename: string): void => {
  console.log(filename);
  serverData.value.secret_filename = filename;
};
</script>

<template>
  <div>
    <el-drawer v-model="drawer" title="设置服务器" size="900px" class="server-edit-drawer">
      <ElForm :model="serverData" label-width="100px" :rules="serveRules" ref="serverRef">
        <ElRow>
          <ElCol :span="12">
            <el-form-item label="服务器名称" prop="name" class="server-name-field">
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
            <el-form-item label="用户名" prop="username" class="server-user-field">
              <el-input v-model="serverData.username" placeholder="请输入用户名" style="width: 20rem" clearable />
            </el-form-item>
          </ElCol>
          <ElCol :span="12">
            <el-form-item label="验证方式" prop="authType" class="server-auth-field">
              <el-radio-group v-model="serverData.authType" placeholder="请选择验证方式" style="width: 20rem" clearable>
                <el-radio :value="0">密码</el-radio>
                <el-radio :value="1">密钥</el-radio>
              </el-radio-group>
            </el-form-item>
          </ElCol>
          <ElCol :span="12" v-if="serverData.authType === 1">
            <el-form-item label="密钥文件">
              <!-- <el-input v-model="serverData.privateKey" type="file" placeholder="请输入私钥" style="width: 20rem"
                clearable /> -->
              <el-tag :type="serverData.secret_filename ? 'success' : 'info'">{{
                serverData.secret_filename ? '已上传' : '未上传'
              }}</el-tag>
              <el-button style="margin-left: 10px" type="primary" plain size="small" @click="handleUploadKey"
                >上传密钥</el-button
              >
            </el-form-item>
          </ElCol>
          <ElCol :span="12" v-else>
            <el-form-item label="密码" prop="passwd">
              <el-input
                v-model="serverData.passwd"
                type="password"
                placeholder="请输入密码"
                style="width: 20rem"
                clearable
              />
            </el-form-item>
          </ElCol>
          <ElCol :span="12">
            <el-form-item label="服务器IP" prop="ip" class="server-ip-field">
              <el-input v-model="serverData.ip" placeholder="请输入服务器IP" style="width: 20rem" clearable />
            </el-form-item>
          </ElCol>
          <ElCol :span="12">
            <el-form-item label="ssh端口" prop="sshport" class="server-port-field">
              <el-input v-model="serverData.sshport" placeholder="请输入ssh端口" style="width: 20rem" clearable />
            </el-form-item>
          </ElCol>

          <ElCol :span="12">
            <el-form-item label="备注" prop="remark">
              <el-input v-model="serverData.remark" placeholder="请输入备注" style="width: 20rem" clearable />
            </el-form-item>
          </ElCol>
        </ElRow>
      </ElForm>
      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </template>
    </el-drawer>
  </div>
  <UploadDialog v-model="uploadDialogVisible" @success="handleUploadKeySuccess" />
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
