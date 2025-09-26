<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { account, createCloudHost, hostTemplate } from '@/api';
import { deepClone } from '@/utils';
import SystemSelector from '@/views/cloud/host/components/SystemSelector.vue';
import InstanceTypeSelector from '@/views/cloud/host/components/InstanceTypeSelector.vue';

onMounted(() => {
  getAwsAccountListDate();
});

const drawer = ref(false);

const title = ref('修改');

const isEdit = ref(false);
// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  serverData.value = row
    ? { ...deepClone(row), ...{ id: row.id, secret_filename: row.secret_path } }
    : { max_count: 1 };
  isEdit.value = row ? true : false;
  title.value = row ? '修改' : '创建';
};
const accoundOpen = (row: any) => {
  drawer.value = true;
  serverData.value = row ? { ...deepClone(row), ...{ max_count: 1 } } : { max_count: 1 };
  isEdit.value = false;
  title.value = '修改';
};
const serverData = ref<any>();
const selectedImageArchitecture = ref<string>('');

/**
 * 检测数据完整性
 * @returns {boolean} 数据是否完整
 */
const validateFormData = () => {
  const requiredFields = [
    { key: 'name', label: '名称' },
    { key: 'image_des', label: '系统' },
    { key: 'instance_type', label: '实例类型' },
    // { key: 'security_group_ids', label: '策略安全组' },
    { key: 'ssd_size', label: '磁盘大小' },
  ];

  for (const field of requiredFields) {
    const value = serverData.value[field.key];
    if (!value || (Array.isArray(value) && value.length === 0)) {
      ElMessage.warning(`请选择${field.label}`);
      return false;
    }
  }
  return true;
};
/**
 * 处理系统选择变化
 * @param imageInfo 选中的镜像信息
 */
const handleSystemChange = (imageInfo: any) => {
  if (imageInfo && imageInfo.Architecture) {
    selectedImageArchitecture.value = imageInfo.Architecture;
    // 清空当前选择的实例类型，因为架构可能不匹配
    serverData.value.instance_type = null;
  } else {
    selectedImageArchitecture.value = '';
  }
};

const awsAccountList = ref<any[]>([]);
const getAwsAccountListDate = async () => {
  const res = await account.getList({ page: 1, size: 999, type: 'aws' });
  awsAccountList.value = res.list;
};

const createLoading = ref(false);
// 确认提交
const handleConfirm = async () => {
  try {
    // 检测数据完整性
    if (!validateFormData()) {
      return;
    }
    createLoading.value = true;
    const data = {
      ...serverData.value,
      min_count: serverData.value.max_count || 1,
    };
    if (serverData.value.id) {
      await hostTemplate.update(data);
      ElMessage.success('修改成功');
    } else {
      await hostTemplate.create(data);
      ElMessage.success('创建成功');
    }
    emit('close');
    drawer.value = false;
  } catch (error) {
    console.log(error);
  } finally {
    createLoading.value = false;
  }
};

// 组件初始化时不需要额外的数据获取，各个组件会自行处理

const emit = defineEmits(['close']);
defineExpose({
  open,
  accoundOpen,
});
</script>

<template>
  <div>
    <el-drawer v-model="drawer" :title="title + '主机模板'" size="900px" class="cloud-host-edit-drawer">
      <div class="form-warp">
        <span class="form-title required">名称</span>
        <el-form-item label="名称：">
          <el-input v-model="serverData.name" placeholder="请输入名称" />
        </el-form-item>
      </div>
      <!-- <div class="form-warp">
        <span class="form-title">用户</span>
        <el-form-item label="用户：">
          <el-select v-model="serverData.aws_account_id" placeholder="请选择用户">
            <el-option v-for="item in awsAccountList" :label="item.name" :value="item.id" :key="item.id"></el-option>
          </el-select>
        </el-form-item>
      </div> -->
      <!-- <div class="form-warp">
        <span class="form-title">开机任务</span>
        <el-form-item label="开机任务：">
          <SelectStartupTask v-model="serverData.boot_task_id" />
        </el-form-item>
      </div> -->
      <!-- <div class="form-warp" >
        <span class="form-title">密钥</span>
        <el-form-item label="密钥：">
          <KeyPairSelector v-model="serverData.key_id" :aws_account_id="serverData.aws_account_id" />
        </el-form-item>
      </div> -->
      <div class="form-warp">
        <span class="form-title required">选择系统</span>
        <el-form-item label="系统：">
          <SystemSelector
            v-model="serverData.image_des"
            :aws_account_id="serverData.aws_account_id"
            @system-change="handleSystemChange"
          />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title required">实例</span>
        <el-form-item label="实例：">
          <InstanceTypeSelector
            v-model="serverData.instance_type"
            :aws_account_id="serverData.aws_account_id"
            :architecture-filter="selectedImageArchitecture"
          />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title required">硬盘配置</span>
        <el-form-item label="大小：">
          <el-input v-model="serverData.ssd_size" style="width: 200px" step="1" min="1" max="100">
            <template #append>
              <span>GB</span>
            </template>
          </el-input>
        </el-form-item>
      </div>
      <!-- <div class="form-warp" v-if="!isEdit">
        <span class="form-title">创建数量</span>
        <el-form-item label="创建数量：">
          <el-input-number v-model="serverData.max_count" style="width: 200px;" step="1" min="1"
            max="100"></el-input-number>
        </el-form-item>
      </div> -->
      <!-- <div class="form-warp" v-if="serverData.aws_account_id">
        <span class="form-title">策略安全组</span>
        <el-form-item label="策略安全组：">
          <SecurityGroupSelector v-model="serverData.security_group_ids" :aws_account_id="serverData.aws_account_id" />
        </el-form-item>
      </div> -->

      <!-- <div class="form-warp" v-if="serverData.aws_account_id">
        <span class="form-title">子网</span>
        <el-form-item label="子网：">
          <SubnetSelector v-model="serverData.subnet_id" :aws_account_id="serverData.aws_account_id" />
        </el-form-item>
      </div> -->
      <div class="form-warp">
        <span class="form-title">标签</span>
        <el-form-item label="标签：">
          <TagSelector v-model="serverData.tags" type="cloudHost" />
        </el-form-item>
      </div>
      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm" :loading="createLoading">确定</el-button>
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
