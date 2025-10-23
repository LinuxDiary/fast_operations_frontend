<template>
  <div>
    <el-drawer v-model="drawer" :title="title" size="900px" class="cloud-host-edit-drawer custom-drawer">
      <div class="form-warp">
        <span class="form-title required">管理员名称</span>
        <el-form-item>
          <el-input v-model="serverData.username" :disabled="isEdit" placeholder="请输入用户名" clearable />
        </el-form-item>
      </div>
      <div class="form-warp" v-if="!isEdit">
        <span class="form-title required">密码</span>
        <el-form-item>
          <el-input v-model="serverData.password" :disabled="isEdit" placeholder="请输入密码" clearable />
        </el-form-item>
      </div>
      <div class="form-warp" v-if="isEdit">
        <span class="form-title required">新密码</span>
        <el-form-item>
          <el-input v-model="serverData.newPassword" placeholder="请输入新密码" clearable />
        </el-form-item>
      </div>
      <div class="form-warp" v-if="isEdit">
        <span class="form-title required">确认新密码</span>
        <el-form-item>
          <el-input v-model="serverData.newPasswordAgain" placeholder="请再次输入新密码" clearable />
        </el-form-item>
      </div>
      <div class="form-warp" v-if="!isEdit">
        <span class="form-title">是否超级管理员</span>
        <el-form-item>
          <el-switch v-model="serverData.is_super" :active-value="true" :inactive-value="false" />
        </el-form-item>
      </div>

      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </template>
    </el-drawer>
  </div>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { administrator } from '@/api/internal';
import { deepClone } from '@/utils';
import type { AdminFormData, CreateAdminParams, ChangeAdminPasswordParams } from '@/types/typeTeam/admin-management';

const drawer = ref(false);

const title = ref('修改');

const isEdit = ref(false);
// 修改密码
// const newPassword = ref('');
// const newPasswordAgain = ref('');

// 开启弹框方法
const open = async (row: AdminFormData) => {
  drawer.value = true;
  serverData.value = row ? { ...deepClone(row) } : { is_super: false };
  isEdit.value = row ? true : false;
  title.value = row ? '修改密码' : '新建管理员';
};
const serverData = ref<AdminFormData>({});

/**
 * 检测数据完整性
 * @returns {boolean} 数据是否完整
 */
const validateFormData = () => {
  const requiredFields = !isEdit.value
    ? [
        { key: 'username', label: '用户名' },
        { key: 'password', label: '密码' },
      ]
    : [
        { key: 'newPassword', label: '新密码' },
        { key: 'newPasswordAgain', label: '二次确认新密码' },
      ];

  for (const field of requiredFields) {
    const value = serverData.value?.[field.key as keyof AdminFormData];
    console.log(value);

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

    const data: CreateAdminParams = {
      username: serverData.value?.username || '',
      password: serverData.value?.password || '',
      is_super: serverData.value?.is_super || false,
    };
    if (serverData.value?.id) {
      // await updateAwsAccount(data)
      if (serverData.value.newPassword !== serverData.value.newPasswordAgain) {
        ElMessage.warning('两次密码不一致');
        return;
      }
      const params: ChangeAdminPasswordParams = {
        id: serverData.value.id,
        password: serverData.value.newPasswordAgain || '',
      };
      // await administrator.updateAdministrator(params);
      await administrator.changeAdminPassword(params);
      ElMessage.success('修改成功');
    } else {
      await administrator.createAdmin(data);
      ElMessage.success('创建成功');
    }
    emit('close');
    drawer.value = false;
  } catch (error) {
    console.log(error);
  }
};

const emit = defineEmits(['close']);
defineExpose({
  open,
});
</script>

<style lang="scss" scoped>
// :deep(.el-drawer__body) {
//   // border-top: 1px solid #dedede;
// }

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

  &.required::before {
    content: ' * ';
    color: var(--el-color-danger);
  }

  &::after {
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
