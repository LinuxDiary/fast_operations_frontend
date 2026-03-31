<script setup lang="ts">
import { ref, onMounted, useTemplateRef } from 'vue';
import { ElMessage } from 'element-plus';
import { ec2instance, hostTemplate } from '@/api';
import { deepClone } from '@/utils';
import SystemSelector from '@/views/cloud/host/components/SystemSelector.vue';
import InstanceTypeSelector from '@/views/cloud/host/components/InstanceTypeSelector.vue';
import { nextTick } from 'vue';
import { convertRegionsToOptions } from '@renderer/utils/aws-regions';
import SelectAwsAccount from '@/components/selectAwsAccount/index.vue';
import SecurityGroupSelector from '@/views/cloud/host/components/SecurityGroupSelector.vue';
import SubnetSelector from '@/views/cloud/host/components/SubnetSelector.vue';
import SelectStartupTask from '@/components/selectStartupTask/index.vue';
import KeyPairSelector from '@/views/cloud/host/components/KeyPairSelector.vue';
import VpcSelector from '@/components/VpcSelector/index.vue';
import type { Response } from '@/types/internal';

onMounted(() => {});

const drawer = ref(false);

const title = ref('修改');
const systemSelectorRef = useTemplateRef('systemSelectorRef');
const instanceTypeRef = useTemplateRef('instanceTypeRef');
const isEdit = ref(false);
// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  serverData.value = row
    ? { ...deepClone(row), ...{ id: row.id, secret_filename: row.secret_path } }
    : {
        max_count: 1,
        boot_task_id: '',
        vpc_id: '',
        security_group_ids: [],
        subnet_id: '',
        image_des: '',
      };
  isEdit.value = row ? true : false;
  title.value = row ? '修改' : '创建';
  await nextTick();
  if (!row) {
    selectedImageArchitecture.value = '';
    instanceTypeRef.value?.clearValue();
  }
  if (row?.account_id) {
    getRegionList();
  }
  if (row.image_des) {
    await systemSelectorRef.value?.fetchDecsImageInfo(row.image_des);
  } else if (row.image_id) {
    await systemSelectorRef.value?.fetchImageInfo(row.image_id);
  }
  if (row.instance_type) {
    await instanceTypeRef.value?.getSelectedInstanceTypeDetail(row.instance_type);
  }
};
const accoundOpen = (row: any) => {
  drawer.value = true;
  serverData.value = row
    ? { ...deepClone(row), ...{ max_count: 1 } }
    : {
        max_count: 1,
        boot_task_id: '',
        vpc_id: '',
        security_group_ids: [],
        subnet_id: '',
        image_des: '',
      };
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
    { key: 'region', label: '地区' },
    { key: 'account_id', label: '账户' },
    { key: 'ssd_size', label: '磁盘大小' },
  ];

  for (const field of requiredFields) {
    const value = serverData.value[field.key];
    if (!value || (Array.isArray(value) && value.length === 0)) {
      ElMessage.warning(`请选择${field.label}`);
      return false;
    }
  }
  if (serverData.value.region) {
    if (!serverData.value.vpc_id) {
      ElMessage.warning('请选择 VPC');
      return false;
    }
    const sg = serverData.value.security_group_ids;
    if (!sg || (Array.isArray(sg) && sg.length === 0)) {
      ElMessage.warning('请选择策略安全组');
      return false;
    }
    if (!serverData.value.subnet_id) {
      ElMessage.warning('请选择子网');
      return false;
    }
    if (!serverData.value.key_id) {
      ElMessage.warning('请选择密钥');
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

// const awsAccountList = ref<any[]>([]);
// const getAwsAccountListDate = async () => {
//   try {
//     accountLoading.value = true;
//     const res = await account.getList({ page: 1, size: 999, type: 'aws' });
//     awsAccountList.value = res.list;
//   } catch (error) {
//     console.error('获取 AWS 账号列表失败:', error);
//   } finally {
//     accountLoading.value = false;
//   }
// };
const accountLoading = ref(false);
const handleAccountChange = (val: any) => {
  if (val) {
    // const find = awsAccountList.value.find(item => item.id === val);
    // console.log('find', find);
    // serverData.value.account_id = val;
    // serverData.value.key_id = null;
    serverData.value.region = '';
    serverData.value.vpc_id = '';
    serverData.value.subnet_id = '';
    serverData.value.security_group_ids = [];
    serverData.value.key_id = '';
    getRegionList();
    // serverData.value.region = find?.extra_info?.region || '';
  }
};
const regionList = ref<{ label: string; value: string }[]>([]);
const getRegionList = async () => {
  try {
    regionLoading.value = true;
    const res = await ec2instance.regionList(serverData.value.account_id);
    // 将字符串数组转换为包含 label 和 value 的选项格式
    regionList.value = convertRegionsToOptions(res.regions);
  } catch (error) {
    console.error('获取可用区列表失败:', error);
    ElMessage.error('获取可用区列表失败');
  } finally {
    regionLoading.value = false;
  }
};
const regionLoading = ref(false);
const handleRegionChange = (val: any) => {
  if (val) {
    serverData.value.vpc_id = '';
    serverData.value.subnet_id = '';
    serverData.value.security_group_ids = [];
    serverData.value.key_id = '';
  }
};

const handleVpcChange = (item: Response.vpsRes | null) => {
  serverData.value.subnet_id = '';
  serverData.value.security_group_ids = [];
  if (item) {
    serverData.value.vpc_cidr = item.cidr_block;
  } else {
    serverData.value.vpc_cidr = '';
  }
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
      subnet_id: serverData.value.subnet_id || null,
      boot_task_id: serverData.value.boot_task_id || null,
      key_id: serverData.value.key_id || null,
      vpc_id: serverData.value.vpc_id || null,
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

      <div class="form-warp">
        <span class="form-title required">用户</span>
        <el-form-item label="用户：" v-loading="accountLoading">
          <selectAwsAccount
            v-model:objValue="serverData.account_id"
            placeholder="请选择用户"
            @change="handleAccountChange"
            style="width: 100%"
            accountType="aws"
          ></selectAwsAccount>
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title required">地区</span>
        <el-form-item label="地区：" v-loading="regionLoading">
          <el-select
            :disabled="!serverData.account_id"
            v-model="serverData.region"
            placeholder="请选择区域"
            style="width: 100%"
            @change="handleRegionChange"
          >
            <el-option v-for="region in regionList" :key="region.value" :label="region.label" :value="region.value" />
          </el-select>
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title required">选择系统</span>
        <el-form-item label="系统：">
          <SystemSelector
            ref="systemSelectorRef"
            v-model="serverData.image_des"
            :aws_account_id="serverData.aws_account_id"
            @system-change="handleSystemChange"
            :disabled="!serverData.region"
            :region="serverData.region"
          />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title required">实例</span>
        <el-form-item label="实例：">
          <InstanceTypeSelector
            ref="instanceTypeRef"
            v-model="serverData.instance_type"
            :aws_account_id="serverData.aws_account_id"
            :architecture-filter="selectedImageArchitecture"
          />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">开机任务</span>
        <el-form-item label="开机任务：">
          <SelectStartupTask v-model="serverData.boot_task_id" style="width: 100%" />
        </el-form-item>
      </div>
      <div class="form-warp" v-if="serverData.region">
        <span class="form-title required">VPC</span>
        <el-form-item label="VPC：">
          <VpcSelector
            v-model="serverData.vpc_id"
            :aws_account_id="serverData.account_id"
            :region="serverData.region"
            @change="handleVpcChange"
          />
        </el-form-item>
      </div>
      <div class="form-warp" v-if="serverData.vpc_id">
        <span class="form-title required">策略安全组</span>
        <el-form-item label="策略安全组：">
          <SecurityGroupSelector
            v-model="serverData.security_group_ids"
            :aws_account_id="serverData.account_id"
            :region="serverData.region"
            :vpc_id="serverData.vpc_id"
          />
        </el-form-item>
      </div>
      <div class="form-warp" v-if="serverData.vpc_id">
        <span class="form-title required">子网</span>
        <el-form-item label="子网：">
          <SubnetSelector
            v-model="serverData.subnet_id"
            :aws_account_id="serverData.account_id"
            :region="serverData.region"
            :vpc_id="serverData.vpc_id"
          />
        </el-form-item>
      </div>
      <div class="form-warp" v-if="serverData.region">
        <span class="form-title required">密钥</span>
        <el-form-item label="密钥：">
          <KeyPairSelector
            v-model="serverData.key_id"
            :aws_account_id="serverData.account_id"
            :region="serverData.region"
            hasSecret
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
