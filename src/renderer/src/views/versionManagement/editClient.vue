<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue';
import { deepClone } from '@/utils';
import { ElForm, ElMessage } from 'element-plus';
import { createServer, getProjectList, getTemplateList, updateServer } from '@/api/index';
import selectResource from '@/components/selectResource/index.vue';
import { version } from '@/api/index';

const drawer = ref(false);

const clientTemplate = ref<any[]>([]); // 配置模板列表
const typeObj = ref<any>({}); // 类型对象
const title = ref('修改');

const serveRules = {
  name: {
    required: true,
    message: '请输入服务器名称',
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
const selectResourceRef = ref();
// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  serverData.value = row ? { ...deepClone(row) } : { version: '', rs_id: '', available: true, desc: '' };
  title.value = row ? '修改' : '保存';
  typeObj.value = {};
  isEdit.value = !!row;
};

const isEdit = ref(false);

const serverRef = ref();
// 确认提交
const handleConfirm = async () => {
  try {
    const valid = await serverRef.value.validate((valid: any) => valid);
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
      await version.update(params);
      ElMessage.success('修改成功');
    } else {
      await version.create(params);
      ElMessage.success('创建成功');
    }
    emit('close');
    drawer.value = false;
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

  const { data: serverGroupData } = await getProjectList({
    page: 1,
    size: 999999,
  });
  configList.value = serverGroupData;
};
const configList = ref<any>([]);

onMounted(() => {
  getInit();
});

const emit = defineEmits(['close']);
defineExpose({
  open,
});

const handleSelectResourceChange = (val: any) => {
  console.log(val);
  serverData.value.file_path = val.path;
};

const serverData = ref<any>({
  version: '',
  rs_id: '',
  available: true,
  desc: '',
});

const uploadDialogVisible = ref(false);

const handleUploadKeySuccess = (filename: string) => {
  console.log(filename);
  serverData.value.secret_filename = filename;
};
</script>

<template>
  <div>
    <el-dialog v-model="drawer" title="设置服务器" size="900px" class="server-edit-drawer" width="500px">
      <ElForm :model="serverData" label-width="100px" :rules="serveRules" ref="serverRef">
        <!-- <el-form-item label="名称" prop="name" class="server-name-field">
          <el-input v-model="serverData.name" placeholder="请输入服务器名称" style="width: 20rem" clearable />
        </el-form-item> -->
        <el-form-item label="资源文件" prop="rs_id" class="server-name-field">
          <selectResource
            :disabled="isEdit"
            ref="selectResourceRef"
            style="width: 20rem"
            :multiple="false"
            v-model="serverData.rs_id"
            placeholder="请选择资源文件"
            :onlyDirectory="false"
            rootPath="/"
            @change="handleSelectResourceChange"
          />
        </el-form-item>
        <el-form-item label="版本号" prop="version">
          <el-input
            :disabled="isEdit"
            v-model="serverData.version"
            placeholder="请输入版本号"
            style="width: 20rem"
            clearable
          />
        </el-form-item>
        <el-form-item label="是否启用" prop="available">
          <el-switch
            v-model="serverData.available"
            :active-value="true"
            :inactive-value="false"
            active-text="是"
            inactive-text="否"
          />
        </el-form-item>
        <el-form-item label="描述" prop="desc">
          <el-input v-model="serverData.desc" placeholder="请输入描述" style="width: 20rem" clearable />
        </el-form-item>
      </ElForm>
      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </template>
    </el-dialog>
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
