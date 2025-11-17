<template>
  <div>
    <el-drawer v-model="drawer" :title="title + '文件夹'" size="900px" class="cloud-host-edit-drawer">
      <div class="form-warp">
        <span class="form-title required">名称</span>
        <el-form-item>
          <el-input v-model="serverData.rs_name" placeholder="请输入文件名" clearable />
        </el-form-item>
      </div>
      <!-- <div class="form-warp">
        <span class="form-title">路径</span>
        <el-form-item>
          <el-input v-model="serverData.rs_path" :disabled="isEdit" placeholder="请输入路径" />
        </el-form-item>
      </div> -->
      <div class="form-warp">
        <span class="form-title required">描述</span>
        <el-form-item>
          <el-input type="textarea" :rows="5" v-model="serverData.rs_description" placeholder="请输入描述" clearable />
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
// import { createAwsAccount,  updateAwsAccount } from '@/api'
import { deepClone } from '@/utils';
import { resourceSpace } from '@/api/internal';
import type { ResourceInfo, CreateResourceParams, UpdateResourceParams } from '@/types/typeTeam/resource-management';

const drawer = ref(false);

const title = ref('修改');

const isEdit = ref(false);
// 开启弹框方法
const open = async (type: string, row: ResourceInfo | string): Promise<void> => {
  console.log(type, row);

  drawer.value = true;
  if (type == 'add') {
    serverData.value = {
      rs_path: typeof row === 'string' ? row : '',
    };

    title.value = '创建';
    isEdit.value = false;
  } else {
    const resourceRow = row as ResourceInfo;
    serverData.value = { ...deepClone(resourceRow), ...{ id: resourceRow.rs_id } };
    isEdit.value = true;
    title.value = '修改';
  }
};
const serverData = ref<Partial<ResourceInfo>>({});

/**
 * 检测数据完整性
 * @returns 数据是否完整
 */
const validateFormData = (): boolean => {
  const requiredFields = [
    { key: 'rs_name', label: '名称' },
    // { key: 'rs_path', label: '区域' },
  ];

  for (const field of requiredFields) {
    // 编辑模式下跳过access_key_id和secret_access_key的校验
    if (isEdit.value && (field.key === 'access_key_id' || field.key === 'secret_access_key')) {
      continue;
    }

    const value = serverData.value?.[field.key as keyof ResourceInfo];
    if (!value || (Array.isArray(value) && value.length === 0)) {
      ElMessage.warning(`请输入${field.label}`);
      return false;
    }
  }
  return true;
};

// 确认提交
const handleConfirm = async (): Promise<void> => {
  try {
    // 检测数据完整性
    if (!validateFormData()) {
      return;
    }

    // const data = {
    //   ...serverData.value,
    // };

    if (serverData.value?.rs_id || title.value == '修改') {
      // console.log(serverData.value.id, data);
      const params: UpdateResourceParams = {
        rs_name: serverData.value.rs_name,
        rs_description: serverData.value.rs_description,
      };

      await resourceSpace.updateResourceSpace(serverData.value.rs_id!, params);

      ElMessage.success('修改成功');
    } else {
      const params: CreateResourceParams = {
        rs_name: serverData.value?.rs_name || '',
        rs_path: (serverData.value?.rs_path || '') + (serverData.value?.rs_name || '') + '/',
        rs_description: serverData.value?.rs_description,
      };
      console.log(params);

      // await createAwsAccount(data)
      await resourceSpace.createResource(params);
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
