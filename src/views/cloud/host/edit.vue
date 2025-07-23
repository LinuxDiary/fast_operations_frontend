<script setup lang="ts">
import { reactive, ref } from 'vue';
import { CloudHostEdit } from '@/business/cloud/cloudHostEdit';
import KeyPairSelector from './components/KeyPairSelector.vue';
import SystemSelector from './components/SystemSelector.vue';
import InstanceTypeSelector from './components/InstanceTypeSelector.vue';
import SecurityGroupSelector from './components/SecurityGroupSelector.vue';
import SubnetSelector from './components/SubnetSelector.vue';
import TagSelector from './components/TagSelector.vue';
import { ElMessage } from 'element-plus';

const emit = defineEmits(['close']);

// 创建云主机编辑业务实例
const cloudHostEdit = reactive(new CloudHostEdit());



const isEdit = ref(false);
// 打开抽屉
const open = (row?: any) => {
  cloudHostEdit.open(row);
};

// 关闭抽屉
const close = () => {
  cloudHostEdit.close();
  emit('close');
};


// 确认提交
const handleConfirm = async () => {
  const success = await cloudHostEdit.handleConfirm();
  if (success) {
    ElMessage.success(cloudHostEdit.isEdit ? '修改成功' : '创建成功');
    close();
  } else {
    ElMessage.error('操作失败');
  }
};

// 组件初始化时不需要额外的数据获取，各个组件会自行处理


defineExpose({
  open,
});
</script>

<template>
  <div>
    <el-drawer v-model="cloudHostEdit.detailVisible" :title="cloudHostEdit.title + '云主机'" size="900px"
      class="cloud-host-edit-drawer">
      <div class="form-warp">
        <span class="form-title">密钥</span>
        <el-form-item label="密钥：">
          <KeyPairSelector v-model="cloudHostEdit.serverData.key_name" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">选择系统</span>
        <el-form-item label="系统：">
          <SystemSelector v-model="cloudHostEdit.serverData.image_id" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">实例</span>
        <el-form-item label="实例：">
          <InstanceTypeSelector v-model="cloudHostEdit.serverData.instance_type" />
        </el-form-item>
      </div>
      <div class="form-warp" v-if="!isEdit">
        <span class="form-title">创建数量</span>
        <el-form-item label="创建数量：">
          <el-input-number v-model="cloudHostEdit.serverData.max_count" style="width: 200px;" step="1" min="1"
            max="100"></el-input-number>
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">策略安全组</span>
        <el-form-item label="策略安全组：">
          <SecurityGroupSelector v-model="cloudHostEdit.serverData.security_group_ids" />
        </el-form-item>
      </div>

      <div class="form-warp">
        <span class="form-title">子网</span>
        <el-form-item label="子网：">
          <SubnetSelector v-model="cloudHostEdit.serverData.subnet_id" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">标签</span>
        <el-form-item label="标签：">
          <TagSelector v-model="cloudHostEdit.serverData.tags" />
        </el-form-item>
      </div>
      <template #footer>
        <el-button @click="close">取消</el-button>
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
