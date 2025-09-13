<script setup lang="ts">
import { ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { integration } from '@/api';
import customFieldBuilder from '@/components/fast-form/builder/index.vue';
import anylysisScript from '@/components/fast-form/renderer/analysis/index.vue';
import TypeParser from '@/components/fast-form/utils/analysis';
import { deepClone } from '@/utils';
const drawer = ref(false);

const title = ref('修改');

const isEdit = ref(false);
// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  if (row) {
    serverData.value = deepClone(row);
  } else {
    serverData.value = { isc_type: 'webhook', isc_enabled: true, isc_config_form: '' };
  }

  isEdit.value = row ? true : false;
  title.value = row ? '修改' : '创建';
};
const serverData = ref<any>({
  isc_config_form: '',
});

// 用于强制重新渲染anylysisScript组件的key
const analysisScriptKey = ref(0);

/**
 * 检测数据完整性
 * @returns {boolean} 数据是否完整
 */
const validateFormData = () => {
  // 通用必填字段
  const commonFields = [
    { key: 'isc_name', label: '名称' },
    { key: 'isc_type', label: '集成服务类型' },
    { key: 'isc_config_form', label: '配置表单' },
    // { key: 'isc_config', label: '配置参数' },
  ];

  // 校验通用字段
  for (const field of commonFields) {
    const value = serverData.value[field.key];
    if (!value || (Array.isArray(value) && value.length === 0)) {
      ElMessage.warning(`请输入${field.label}`);
      return false;
    }
  }

  return true;
};
watch(
  () => serverData.value.isc_config_form,
  (newVal, oldVal) => {
    if (newVal !== oldVal && !isEdit.value) {
      serverData.value.isc_config = TypeParser.typeChange(TypeParser.parseType(newVal));
      analysisScriptKey.value++;
    }
  },
  { deep: true }
);
// 确认提交
const handleConfirm = async () => {
  try {
    // 检测数据完整性
    if (!validateFormData()) {
      return;
    }

    const data = {
      ...serverData.value,
    };
    if (isEdit.value) {
      await integration.update(data);
      ElMessage.success('修改成功');
    } else {
      await integration.create(data);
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

<template>
  <div>
    <el-drawer v-model="drawer" :title="title + '账号'" size="900px" class="cloud-host-edit-drawer">
      <div class="form-warp">
        <span class="form-title required">名称</span>
        <el-form-item>
          <el-input v-model="serverData.isc_name" placeholder="请输入名称" :disabled="isEdit" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title required">集成服务类型</span>
        <el-form-item>
          <el-radio-group v-model="serverData.isc_type" :disabled="isEdit">
            <el-radio label="email" disabled>email</el-radio>
            <el-radio label="sms" disabled>sms</el-radio>
            <el-radio label="webhook">webhook</el-radio>
            <el-radio label="telegram" disabled>telegram</el-radio>
          </el-radio-group>
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title required">配置表单</span>
        <el-form-item>
          <customFieldBuilder v-model="serverData.isc_config_form" :disabled="isEdit" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">配置参数</span>
        <el-form-item>
          <!-- <customFieldBuilder v-model="serverData.isc_config_form" /> -->
          <anylysisScript
            v-if="serverData.isc_config_form"
            style="width: 100%"
            :key="analysisScriptKey"
            :typeObj="TypeParser.parseType(serverData.isc_config_form)"
            v-model="serverData.isc_config"
          />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">是否启用</span>
        <el-form-item>
          <el-switch active-text="激活" v-model="serverData.isc_enabled" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">描述</span>
        <el-form-item>
          <el-input
            type="textarea"
            v-model="serverData.isc_description"
            placeholder="请输入描述"
            :disabled="isEdit"
            rows="4"
            :resize="false"
          />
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
:deep(.form-builder) {
  width: 100%;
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
