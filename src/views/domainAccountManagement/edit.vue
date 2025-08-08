<script setup lang="ts">
import { ref } from "vue";
import { ElMessage } from "element-plus";
import {   createCloudflareAccount,   updateCloudflareAccount } from '@/api'
import { deepClone } from '@/utils'

const drawer = ref(false);

const title = ref('修改');

const isEdit = ref(false);
// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  serverData.value = row ? { ...deepClone(row)}:{};
  isEdit.value = row ? true : false;
  title.value = row ? '修改' : '创建';

};
const serverData = ref<any>()

/**
 * 检测数据完整性
 * @returns {boolean} 数据是否完整
 */
const validateFormData = () => {
  const requiredFields = [
    { key: 'name', label: '名称' },
    { key: 'token', label: 'token' },
    { key: 'cfid', label: 'cloudflareID' },
  ];

  for (const field of requiredFields) {
    // 编辑模式下跳过access_key_id和secret_access_key的校验
    if (isEdit.value && (field.key === 'access_key_id' || field.key === 'secret_access_key')) {
      continue;
    }

    const value = serverData.value[field.key];
    if (!value || (Array.isArray(value) && value.length === 0)) {
      ElMessage.warning(`请输入${field.label}`);
      return false;
    }
  }
  return true;
};

// 确认提交
const handleConfirm = async () => {
  try {
    // 检测数据完整性
    if (!validateFormData()) {
      return;
    }

    const data = {
      ...serverData.value,
    }
    if (serverData.value.id) {
      await updateCloudflareAccount(data)
      ElMessage.success("修改成功");
    } else {
      await createCloudflareAccount(data)
      ElMessage.success("创建成功");
    }
    emit('close')
    drawer.value = false;
  } catch (error) {
    console.log(error);
  }
};



const emit = defineEmits(["close"]);
defineExpose({
  open,
});
</script>

<template>
  <div>
    <el-drawer v-model="drawer" :title="title + '账号'" size="900px" class="cloud-host-edit-drawer">
      <div class="form-warp">
        <span class="form-title">名称</span>
        <el-form-item >
          <el-input v-model="serverData.name" placeholder="请输入名称" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">token</span>
        <el-form-item >
          <el-input v-model="serverData.token" placeholder="请输入token" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">cloudflareID</span>
        <el-form-item >
          <el-input :disabled="isEdit" v-model="serverData.cfid" placeholder="请输入cloudflareID" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">备注</span>
        <el-form-item >
          <el-input v-model="serverData.remark" placeholder="请输入备注" />
        </el-form-item>
      </div>

      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </template>
    </el-drawer>



  </div>

</template>

<style lang="scss" scoped>
:deep(.el-drawer__body) {
  // border-top: 1px solid #dedede;
}

.form-warp {
  margin-bottom: 40px;
}



.form-title {
  display: inline-block;
  margin-bottom: 20px;
  height: 16px;
  font-weight: 800;
  font-size: 16px;
  color: rgba(0, 0, 0, 0.8);
  line-height: 16px;
  margin-left: 10px;
  position: relative;

  &::before {
    content: ' ';
    height: 16px;
    width: 3px;
    background: var(--el-color-primary);
    position: absolute;
    top: 0;
    left: -10px;
  }
}

</style>
