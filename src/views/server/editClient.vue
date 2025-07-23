<script setup lang="ts">
import { ref, onMounted, nextTick, reactive } from "vue";
import { ElForm } from "element-plus";
import UploadDialog from './components/UploadDialog.vue';
import { useGuide } from '@/composables/useGuide';
import { ServerEdit } from '@/business/server/serverEdit';

// 创建服务器编辑业务实例
const serverEditManager = reactive(new ServerEdit());



// 开启弹框方法
const open = async (row: any) => {
  serverEditManager.open(row);

  // 检查是否是第一次打开抽屉，如果是则启动指引
  const guideKey = 'server_edit_drawer_guide_visited';
  const hasVisited = localStorage.getItem(guideKey);

  if (!hasVisited) {
    // 延迟执行指引，确保抽屉已完全打开
    await nextTick()
    startServerEditGuide();
    localStorage.setItem(guideKey, 'true');
  }
};

/**
 * 启动服务器编辑指引
 */
const startServerEditGuide = () => {
  const { serverEditDrawerGuide } = useGuide();
  serverEditDrawerGuide();
};


const serverRef = ref()
// 确认提交
const handleConfirm = async () => {
  await serverEditManager.handleConfirm(serverRef.value, () => {
    emit('close')
  });
};

onMounted(() => {
  serverEditManager.init();
});

const emit = defineEmits(["close"]);
defineExpose({
  open,
});

const handleUploadKey = () => {
  serverEditManager.handleUploadKey()
}

const handleUploadKeySuccess = (filename: string) => {
  serverEditManager.handleUploadKeySuccess(filename)
}
</script>

<template>
  <div>
    <el-drawer v-model="serverEditManager.drawerVisible" :title="serverEditManager.title" size="40%" class="server-edit-drawer">
      <ElForm :model="serverEditManager.serverData" label-width="100px" :rules="serverEditManager.serveRules" ref="serverRef">
        <ElRow>
          <ElCol :span="12">
            <el-form-item label="服务器名称" prop="name" class="server-name-field">
              <el-input v-model="serverEditManager.serverData.name" placeholder="请输入服务器名称" style="width: 20rem" clearable />
            </el-form-item>
          </ElCol>
          <ElCol :span="12">
            <el-form-item label="服务器类型" prop="type">
              <el-radio-group v-model="serverEditManager.serverData.type" placeholder="请输入服务器名称" style="width: 20rem" clearable>
                <el-radio :value="0">主机</el-radio>
                <el-radio :value="1">集群</el-radio>
              </el-radio-group>
            </el-form-item>
          </ElCol>
          <ElCol :span="12">
            <el-form-item label="用户名" prop="username" class="server-user-field">
              <el-input v-model="serverEditManager.serverData.username" placeholder="请输入用户名" style="width: 20rem" clearable />
            </el-form-item>
          </ElCol>
          <ElCol :span="12">
            <el-form-item label="验证方式" prop="authType" class="server-auth-field">
              <el-radio-group v-model="serverEditManager.serverData.authType" placeholder="请选择验证方式" style="width: 20rem" clearable>
                <el-radio :value="0">密码</el-radio>
                <el-radio :value="1">密钥</el-radio>
              </el-radio-group>
            </el-form-item>
          </ElCol>
          <ElCol :span="12" v-if="serverEditManager.serverData.authType === 1">
            <el-form-item label="密钥文件">
              <!-- <el-input v-model="serverEditManager.serverData.privateKey" type="file" placeholder="请输入私钥" style="width: 20rem"
                clearable /> -->
              <el-tag :type="serverEditManager.serverData.secret_filename ? 'success' : 'info'">{{ serverEditManager.serverData.secret_filename ? '已上传' :
                '未上传'
              }}</el-tag>
              <el-button style="margin-left: 10px;" type="primary" plain size="small"
                @click="handleUploadKey">上传密钥</el-button>
            </el-form-item>
          </ElCol>
          <ElCol :span="12" v-else>
            <el-form-item label="密码" prop="passwd">
              <el-input v-model="serverEditManager.serverData.passwd" type="password" placeholder="请输入密码" style="width: 20rem"
                clearable />
            </el-form-item>
          </ElCol>
          <ElCol :span="12">
            <el-form-item label="服务器IP" prop="ip" class="server-ip-field">
              <el-input v-model="serverEditManager.serverData.ip" placeholder="请输入服务器IP" style="width: 20rem" clearable />
            </el-form-item>
          </ElCol>
          <ElCol :span="12">
            <el-form-item label="ssh端口" prop="sshport" class="server-port-field">
              <el-input v-model="serverEditManager.serverData.sshport" placeholder="请输入ssh端口" style="width: 20rem" clearable />
            </el-form-item>
          </ElCol>

          <ElCol :span="12">
            <el-form-item label="所属项目" prop="projectId">
              <el-select v-model="serverEditManager.serverData.projectId" placeholder="请选择项目" style="width: 20rem" clearable>
                <el-option v-for="item in serverEditManager.configList" :key="item.id" :label="item.name" :value="item.id" />
              </el-select>
            </el-form-item>
          </ElCol>
          <ElCol :span="12">
            <el-form-item label="备注" prop="remark">
              <el-input v-model="serverEditManager.serverData.remark" placeholder="请输入备注" style="width: 20rem" clearable />
            </el-form-item>
          </ElCol>
        </ElRow>
      </ElForm>


      <template #footer>
        <el-button @click="serverEditManager.drawerVisible = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </template>
    </el-drawer>

    <!-- <editAnalysis ref="editAnalysisRef" @close="getEditAnalysisClose" /> -->
  </div>
  <UploadDialog v-model="serverEditManager.uploadDialogVisible" @success="handleUploadKeySuccess" />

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
