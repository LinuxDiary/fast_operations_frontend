<template>
  <div>
    <el-drawer v-model="drawer" :title="title" size="900px" class="cloud-host-edit-drawer">
      <div class="form-warp">
        <span class="form-title required">权限名称</span>
        <el-form-item>
          <el-input v-model="serverData.permission_name" placeholder="请输入权限名称" clearable />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title required">权限键</span>
        <el-form-item>
          <el-input v-model="serverData.permission_key" placeholder="请输入权限键" clearable />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title required">权限组</span>
        <el-form-item>
          <el-input v-model="serverData.permission_group" placeholder="请输入权限组" clearable />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">描述</span>
        <el-form-item>
          <el-input v-model="serverData.permission_description" placeholder="请输入描述" clearable type="textarea" />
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
import { permissionApi } from '@/api/permission';
import { deepClone } from '@/utils';
import type { Param } from '@/types/permission';
import type { PermissionEditData } from '@/types/permission';

const drawer = ref(false);
const title = ref('新建权限');
const isEdit = ref(false);

const open = async (row?: PermissionEditData) => {
  drawer.value = true;
  serverData.value = row ? { ...deepClone(row) } : {};
  isEdit.value = !!row;
  title.value = row ? '编辑权限' : '新建权限';
};
const serverData = ref<PermissionEditData>({});

const validateFormData = (): boolean => {
  const requiredFields: Array<{ key: keyof PermissionEditData; label: string }> = [
    { key: 'permission_name', label: '权限名称' },
    { key: 'permission_key', label: '权限键' },
    { key: 'permission_group', label: '权限组' },
  ];
  for (const field of requiredFields) {
    const value = serverData.value[field.key];
    if (!value || (Array.isArray(value) && value.length === 0)) {
      ElMessage.warning(`请输入${field.label}`);
      return false;
    }
  }
  return true;
};

const handleConfirm = async () => {
  try {
    if (!validateFormData()) return;

    const { permission_name, permission_key, permission_group, permission_description } = serverData.value;
    if (isEdit.value) {
      if (!serverData.value.permission_id) {
        ElMessage.error('缺少权限ID，无法编辑');
        return;
      }
      const params: Param.UpdatePermissionParam = {
        permission_id: serverData.value.permission_id,
        permission_name: permission_name!,
        permission_key: permission_key!,
        permission_group: permission_group!,
        permission_description,
      };
      await permissionApi.updatePermission(params);
      ElMessage.success('修改成功');
    } else {
      const params: Param.CreatePermissionParam = {
        permission_name: permission_name!,
        permission_key: permission_key!,
        permission_group: permission_group!,
        permission_description,
      };
      await permissionApi.createPermission(params);
      ElMessage.success('创建成功');
    }
    emit('close');
    drawer.value = false;
  } catch (error) {
    console.log(error);
  }
};

const emit = defineEmits(['close']);
defineExpose({ open });
</script>

<style lang="scss" scoped>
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
