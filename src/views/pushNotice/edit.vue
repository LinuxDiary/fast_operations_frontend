<template>
  <div>
    <el-drawer v-model="drawer" :title="title + '配置'" size="900px" class="cloud-host-edit-drawer">
      <div>
        <span class="form-title">配置详情</span>
        <div class="detail">
          <el-form-item class="half-width">
            <div>项目</div>

            <el-select v-model="serverData.name" placeholder="请选择类型" clearable>
              <el-option label="类型1" value="type1" />
              <el-option label="类型2" value="type2" />
              <el-option label="类型3" value="type3" />
            </el-select>
          </el-form-item>
          <el-form-item class="half-width">
            <div>事件名</div>
            <el-select v-model="serverData.type" placeholder="请选择事件名" clearable>
              <el-option label="事件1" value="type1" />
              <el-option label="事件2" value="type2" />
              <el-option label="事件3" value="type3" />
            </el-select>
          </el-form-item>
        </div>
      </div>
      <div class="form-warp">
        <!-- <span class="form-title">配置服务</span> -->
        <div class="detail">
          <el-form-item class="half-width">
            <div>服务</div>
            <el-select v-model="serverData.server" placeholder="请选择服务" clearable>
              <el-option label="服务1" value="type1" />
              <el-option label="服务2" value="type2" />
              <el-option label="服务3" value="type3" />
            </el-select>
          </el-form-item>
          <el-form-item class="half-width"> </el-form-item>
        </div>
      </div>
      <div class="form-warp">
        <span class="form-title">调用配置</span>
        <div class="detail">
          <el-form-item class="half-width">
            <div>动态配置字段</div>
            <el-input v-model="serverData.field" placeholder="请输入动态配置字段" />
          </el-form-item>
          <el-form-item class="half-width"> </el-form-item>
        </div>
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

const drawer = ref(false);

const title = ref('修改');

const isEdit = ref(false);
// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  serverData.value = row ? { ...deepClone(row), ...{ id: row.id, secret_filename: row.secret_path } } : {};
  isEdit.value = row ? true : false;
  title.value = row ? '修改' : '新增';
};
const serverData = ref<any>();

/**
 * 检测数据完整性
 * @returns {boolean} 数据是否完整
 */
const validateFormData = () => {
  const requiredFields = [
    { key: 'name', label: '名称' },
    { key: 'region', label: '区域' },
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

    // const data = {
    //   ...serverData.value,
    //   min_count: serverData.value.max_count || 1,
    // };
    if (serverData.value.id) {
      // await updateAwsAccount(data)
      ElMessage.success('修改成功');
    } else {
      // await createAwsAccount(data)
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
.detail {
  display: flex;
  gap: 20px;
  .half-width {
    flex: 1;
  }
}

.form-title {
  display: inline-block;
  margin-bottom: 10px;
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
