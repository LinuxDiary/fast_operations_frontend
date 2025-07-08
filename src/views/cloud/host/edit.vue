<script setup lang="ts">
import { ref, onMounted } from "vue";
import { ElMessage } from "element-plus";
import { createCloudHost } from '@/api'
import { deepClone } from '@/utils'
import KeyPairSelector from './components/KeyPairSelector.vue'
import SystemSelector from './components/SystemSelector.vue'
import InstanceTypeSelector from './components/InstanceTypeSelector.vue'
import SecurityGroupSelector from './components/SecurityGroupSelector.vue'
import SubnetSelector from './components/SubnetSelector.vue'
import TagSelector from './components/TagSelector.vue'


const drawer = ref(false);

const title = ref('修改');


// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  serverData.value = row ? { ...deepClone(row), ...{ id: row.id, secret_filename: row.secret_path } } : { max_count: 1 };
  title.value = row ? '修改' : '创建';
};
const serverData = ref<any>()

const serverRef = ref()
// 确认提交
const handleConfirm = async () => {
  try {

    const valid = await serverRef.value.validate((valid: any) => valid)
    if (!valid) return
    const data = {
      ...serverData.value,
      min_count: serverData.value.max_count || 1,
    }
    if (serverData.value.id) {
      // await createCloudHost(data)
      ElMessage.success("修改成功");
    } else {
      await createCloudHost(data)
      ElMessage.success("创建成功");
    }
    emit('close')
    drawer.value = false;
  } catch (error) {
    console.log(error);
  }
};

// 组件初始化时不需要额外的数据获取，各个组件会自行处理

const emit = defineEmits(["close"]);
defineExpose({
  open,
});
</script>

<template>
  <div>
    <el-drawer v-model="drawer" :title="title + '云主机'" size="40%">
      <div class="form-warp">
        <span class="form-title">密钥</span>
        <el-form-item label="密钥：">
          <KeyPairSelector v-model="serverData.key_name" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">选择系统</span>
        <el-form-item label="系统：">
          <SystemSelector v-model="serverData.image_id" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">实例</span>
        <el-form-item label="实例：">
          <InstanceTypeSelector v-model="serverData.shili" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">创建数量</span>
        <el-form-item label="创建数量：">
          <el-input-number v-model="serverData.max_count" style="width: 200px;" step="1" min="1"
            max="100"></el-input-number>
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">策略安全组</span>
        <el-form-item label="策略安全组：">
          <SecurityGroupSelector v-model="serverData.security_group_ids" />
        </el-form-item>
      </div>

      <div class="form-warp">
        <span class="form-title">子网</span>
        <el-form-item label="子网：">
          <SubnetSelector v-model="serverData.subnet_id" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">标签</span>
        <el-form-item label="标签：">
          <TagSelector v-model="serverData.tags" />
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
  border-top: 1px solid #dedede;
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
  color: #000000;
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