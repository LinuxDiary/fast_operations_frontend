<template>
  <div>
    <el-drawer
      v-model="drawer"
      :title="title + '子网'"
      size="900px"
      @closed="closeCallBack"
      class="cloud-host-edit-drawer"
    >
      <div class="form-warp">
        <span class="form-title required">名称</span>
        <el-form-item>
          <el-input v-model="serverData.name" placeholder="请输入名称" clearable></el-input>
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title required">区域</span>
        <el-form-item>
          <el-select
            v-model="serverData.region"
            placeholder="请选择区域"
            style="width: 100%"
            @change="handleRegionChange"
          >
            <el-option
              v-for="region in regionList"
              :key="region.value"
              :label="`${region.value} ${region.label}`"
              :value="region.value"
            />
          </el-select>
        </el-form-item>
      </div>
      <div class="form-warp" v-if="serverData.region">
        <span class="form-title required">vpc</span>
        <el-form-item v-loading="vpcLoading">
          <el-select v-model="serverData.vpcid" placeholder="请选择vpc" filterable clearable>
            <template #header>
              <el-button type="primary" v-if="!isCreate" size="small" @click="isCreate = true">创建VPC</el-button>
              <div v-else class="create_box">
                <div>
                  <el-input v-model="currentAddVpc" label="cidr_block" placeholder="例:10.0.0.0/16" />
                </div>
                <div>
                  <el-button @click="isCreate = false">取消</el-button>
                  <el-button type="primary" @click="createVpc">确定</el-button>
                </div>
              </div>
            </template>
            <el-option
              v-for="item in vpcList"
              @click="getIpName(item)"
              :key="item.id"
              :label="item.name || item.vpc_name || item.id"
              :value="item.id"
              class="vpc-option"
            >
              <div class="option-content">
                <div class="option-main">
                  <div class="vpc-wrap">
                    <div class="vpc-name">
                      <span class="option-name">{{ item.name || item.vpc_name || item.id }}</span>
                      <el-tag v-if="item.IsDefault" size="small" type="warning" class="option-tag">默认</el-tag>
                    </div>
                    <div class="vpc-info">
                      <el-tag size="small" :type="item.State === 'available' ? 'success' : 'info'" class="vpc-status">{{ item.State ?? '-' }}</el-tag>
                      <span class="vpc-cidr">{{ item.cidr_block }}</span>
                      <span class="vpc-id">{{ item.id }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </el-option>
          </el-select>
        </el-form-item>
      </div>
      <div class="form-warp" v-if="serverData.vpcid">
        <span class="form-title">预期可用IP数量</span>
        <el-form-item>
          <el-select v-model="ipCount" @change="getSubnets" placeholder="请选择预期可用IP数量">
            <el-option :value="50" label="50" />
            <el-option :value="254" label="254" />
            <el-option :value="500" label="500" />
            <el-option :value="1000" label="1000" />
            <el-option :value="2000" label="2000" />
          </el-select>
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title required">子网网段</span>
        <el-form-item>
          <!-- <el-input v-model="serverData.cidr_block" placeholder="例:example: 10.0.0.0/24" /> -->
          <el-select v-model="serverData.cidr_block" placeholder="请选择子网网段" filterable clearable>
            <el-option v-for="item in subnetList" :key="item" :label="item.subnet" :value="item.subnet">
              <div class="vpc-option">
                <span>{{ item.subnet }}</span>
              </div>
            </el-option>
          </el-select>
        </el-form-item>
      </div>
      <div class="form-warp" v-if="serverData.region">
        <span class="form-title">可用区</span>
        <el-form-item v-loading="availableLoading">
          <el-select v-model="serverData.availability_zone" placeholder="请选择可用区" filterable clearable>
            <el-option v-for="item in availableList" :key="item.id" :label="item.name || item.id" :value="item.name">
              <div class="vpc-option">
                <span>{{ item.name }}</span>
                <span class="vpc-cidr">{{ item.id }}</span>
              </div>
            </el-option>
          </el-select>
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">标签类型</span>
        <el-form-item>
          <!-- <div class="tags-input-container">
            <div v-for="(tag, index) in serverData.tags" :key="index" class="tag-pair">
              <el-input v-model="tag.Key" placeholder="标签键" class="tag-input" />
              <el-input v-model="tag.Value" placeholder="标签值" class="tag-input" />
              <el-button type="danger" circle size="small" @click="removeTag(index)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
            <el-button type="primary" plain @click="addTag">添加标签</el-button>
          </div> -->
          <TagSelector style="width: 100%" v-model="serverData.tags" type="internalNetwork" />
        </el-form-item>
      </div>
      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" :loading="loading" :disabled="loading" @click="handleConfirm">确定</el-button>
      </template>
    </el-drawer>
  </div>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
// import { Delete } from '@element-plus/icons-vue';
import TagSelector from '@/components/TagSelector/index.vue';
// import { createAwsAccount,  updateAwsAccount } from '@/api'
import { internalNetwork } from '@/api/internal';
import { recommendSubnets, recommendPrefix } from '@/utils/subnet';
import { convertRegionsToOptions } from '@/utils/aws-regions';
import { ec2instance } from '@renderer/api';
import type { SubnetData, VpcItem } from '@/types/typeTeam/internal-network.d.ts';
import type { Response } from '@/types/internal';

const drawer = ref(false);
const loading = ref(false);

const title = ref('新建');

const serverData = ref<SubnetData>({
  name: '',
  vpcid: '',
  cidr_block: '',
  availability_zone: '',
  tags: [],
  region: '',
});
const closeCallBack = () => {
  serverData.value.name = '';
  serverData.value.region = '';
  serverData.value.vpcid = '';
  serverData.value.cidr_block = '';
  serverData.value.availability_zone = '';
  serverData.value.tags = [];
  ipCount.value = 0;
  currentIp.value = '';
  vpcList.value = [];
  subnetList.value = [];
  availableList.value = [];
  regionList.value = [];
};

const currentAwsId = ref();
// 开启弹框方法
const open = async (row: { aws_account_id: string; region?: string; vpcid?: string }) => {
  drawer.value = true;
  currentAwsId.value = row.aws_account_id;
  await getRegionList();

  if (row.region) {
    serverData.value.region = row.region;
    // 区域已知，立即加载 VPC 列表和可用区
    getVpcList();
    getAvailableList();
  }

  if (row.vpcid) {
    serverData.value.vpcid = row.vpcid;
    // VPC 已知，加载子网推荐（需等 vpcList 加载后获取 cidr）
    // 通过 watch 或在 getVpcList 完成后更新 currentIp
  }
};
const regionList = ref<{ label: string; value: string }[]>([]);
const getRegionList = async () => {
  try {
    const res = await ec2instance.regionList(currentAwsId.value);
    console.log(res);
    // 将字符串数组转换为包含 label 和 value 的选项格式
    regionList.value = convertRegionsToOptions(res.regions);
  } catch (error) {
    console.error('获取可用区列表失败:', error);
    ElMessage.error('获取可用区列表失败');
  }
};

const handleRegionChange = (val: string) => {
  if (val) {
    serverData.value.vpcid = '';
    serverData.value.availability_zone = '';
    vpcList.value = [];
    getVpcList();
    getAvailableList();
  }
};
/**
 * 检测数据完整性
 * @returns {boolean} 数据是否完整
 */
const validateFormData = () => {
  const requiredFields = [
    { key: 'name', label: '名称' },
    { key: 'region', label: '区域' },
    { key: 'vpcid', label: 'vpc' },
    { key: 'cidr_block', label: '子网网段' },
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

// 确认提交
const handleConfirm = async () => {
  try {
    // 检测数据完整性
    if (!validateFormData()) {
      return;
    }

    loading.value = true;

    const data = {
      ...serverData.value,
    };

    await internalNetwork.createSubnet(currentAwsId.value, data);
    ElMessage.success('创建成功');

    emit('close');
    drawer.value = false;
  } catch (error) {
    console.log(error);
    ElMessage.error('创建失败');
  } finally {
    loading.value = false;
  }
};
// VPC列表数据
const vpcList = ref<Response.vpsRes[]>([]);
// VPC列表加载状态
const vpcLoading = ref(false);
// 获取VPC列表
const getVpcList = async () => {
  try {
    vpcLoading.value = true;
    const res = await internalNetwork.getVpcList(currentAwsId.value, serverData.value.region);
    vpcList.value = res;
    // 如果已有预填 vpcid，自动同步 cidr 块用于子网推荐
    if (serverData.value.vpcid) {
      const found = vpcList.value.find(v => v.id === serverData.value.vpcid);
      if (found) currentIp.value = found.cidr_block;
    }
  } catch (error) {
    console.error('获取VPC列表失败:', error);
    ElMessage.error('获取VPC列表失败');
  } finally {
    vpcLoading.value = false;
  }
};
// 可用区列表数据
const availableList = ref<any[]>([]);
// 可用区列表加载状态
const availableLoading = ref(false);
// 获取可用区列表
const getAvailableList = async () => {
  try {
    availableLoading.value = true;
    const res = await internalNetwork.getAvailableList(currentAwsId.value, serverData.value.region);
    availableList.value = res;
  } catch (error) {
    console.error('获取可用区列表失败:', error);
    ElMessage.error('获取可用区列表失败');
  } finally {
    availableLoading.value = false;
  }
};
// 创建新VPC
const isCreate = ref(false);
const currentAddVpc = ref('');

const createVpc = async () => {
  if (!currentAddVpc.value || !currentAddVpc.value.trim()) {
    ElMessage.warning('请输入VPC');
    return;
  }
  console.log(currentAddVpc.value.trim(), '555');
  const data = {
    cidr_block: currentAddVpc.value.trim(),
  };

  try {
    const res = await internalNetwork.createVpc(currentAwsId.value, data);
    serverData.value.vpcid = res.Vpc.VpcId;
    isCreate.value = false;
    currentAddVpc.value = '';
    ElMessage.success('创建VPC列成功');
    getVpcList();
  } catch (error) {
    console.error('创建VPC列失败:', error);
    ElMessage.error('创建VPC列失败');
  }
};
// 标签
const addTag = () => {
  serverData.value.tags.push({ Key: '', Value: '' });
};
const removeTag = (index: number) => {
  serverData.value.tags.splice(index, 1);
  // if (serverData.value.tags.length === 0) {
  //   serverData.value.tags.push({ key: '', value: '' });
  // }
};

// 获取ip名
const currentIp = ref('');
const getIpName = (item: VpcItem) => {
  // console.log(item.cidr_block);
  currentIp.value = item.cidr_block;
};
// 期望可用ip数
const ipCount = ref(0);
// 子网网段列表
const subnetList = ref<any[]>([]);

const getSubnets = async () => {
  // console.log(currentIp.value, ipCount.value);
  if (currentIp.value && ipCount.value) {
    const prefix = recommendPrefix(currentIp.value, ipCount.value);
    console.log(`推荐子网掩码: /${prefix}`);
    // const existing: string[] | undefined = [];
    const existing = await internalNetwork.getVpcSubList(currentAwsId.value, serverData.value.vpcid);
    const res = recommendSubnets(existing, currentIp.value, prefix);
    console.log(res.slice(0, 5));
    subnetList.value = res.slice(0, 5);
  }
};

const emit = defineEmits(['close']);
defineExpose({
  open,
});
// watch(
//   () => currentAwsId.value,
//   newVal => {
//     if (newVal) {
//       getAvailableList();
//     }
//   },
//   { immediate: true }
// );
</script>

<style lang="scss" scoped>
:deep(.el-drawer__body) {
  // border-top: 1px solid #dedede;
}
.vpc-option {
  height: auto;
  padding: 8px 12px;
}

.option-content {
  width: 100%;
}

.option-main {
  display: flex;
  align-items: center;
  justify-content: space-between;

  .vpc-wrap {
    width: 100%;
    line-height: 14px;

    .vpc-name {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;

      .option-name {
        font-weight: 500;
        font-size: 16px;
        color: #303133;
      }
    }

    .vpc-info {
      margin: 4px 0 0;
      display: flex;
      align-items: center;
      gap: 8px;

      .vpc-status {
        font-size: 11px;
        padding: 2px 6px;
        flex-shrink: 0;
      }

      .vpc-cidr {
        font-size: 12px;
        color: #606266;
        font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
      }

      .vpc-id {
        font-size: 11px;
        color: #b0b3bb;
        font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
  }
}

.option-tag {
  font-size: 11px;
  padding: 2px 6px;
}

:deep(.el-select-dropdown__item) {
  height: auto;
  padding: 0;
}

:deep(.el-select-dropdown__item.hover) {
  background-color: #f5f7fa;
}

:deep(.el-select-dropdown__item.selected) {
  background-color: #ecf5ff;
  color: #409eff;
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
.create_box {
  display: flex;
  justify-content: space-between;
}
.tags-input-container {
  display: flex;
  flex-direction: column;
  gap: 10px;
  .tag-pair {
    display: flex;
    align-items: center;
    gap: 10px;
    .tag-input {
      width: 200px;
    }
    .el-button {
      flex-shrink: 0;
    }
  }
  .el-button {
    width: fit-content;
  }
}
</style>
