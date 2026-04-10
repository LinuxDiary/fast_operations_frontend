<script setup lang="ts">
import { ref, onMounted, useTemplateRef } from 'vue';
import { ElMessage } from 'element-plus';
import { ec2instance } from '@/api';
import { deepClone } from '@/utils';
import KeyPairSelector from './components/KeyPairSelector.vue';
import SystemSelector from './components/SystemSelector.vue';
import InstanceTypeSelector from './components/InstanceTypeSelector.vue';
import SecurityGroupSelector from './components/SecurityGroupSelector.vue';
import SubnetSelector from './components/SubnetSelector.vue';
import SelectStartupTask from '@/components/selectStartupTask/index.vue';
import selectHostTemplate from '@/components/selectHostTemplate/index.vue';
import { windowCommunication } from '@renderer/utils/windowCommunication';
import AddView from '@/views/internalNetworkManagement/add.vue';
import { convertRegionsToOptions, reorderOptionsByRecent, addRecentRegion } from '@renderer/utils/aws-regions';
import SelectAwsAccount from '@/components/selectAwsAccount/index.vue';
import VpcSelector from '@/components/VpcSelector/index.vue';
import type { Response } from '@/types/internal';

onMounted(() => {
  // getAwsAccountListDate();
  open();
});

const drawer = ref(false);

const title = ref('修改');

const isEdit = ref(false);
// 开启弹框方法
const open = async (row?: any) => {
  drawer.value = true;
  serverData.value = row
    ? { ...deepClone(row), ...{ id: row.id, secret_filename: row.secret_path } }
    : { max_count: 1 };
  isEdit.value = row ? true : false;
  title.value = row ? '修改' : '创建';

  // // 检查是否是第一次打开抽屉，如果是则启动指引
  // const guideKey = 'cloud_host_edit_drawer_guide_visited';
  // if (!localStorage.getItem(guideKey)) {
  //   setTimeout(() => {
  //     startCloudHostEditGuide();
  //     localStorage.setItem(guideKey, 'true');
  //   }, 300);
  // }
};
const accoundOpen = (row: any) => {
  drawer.value = true;
  serverData.value = row ? { ...deepClone(row), ...{ max_count: 1 } } : { max_count: 1 };
  isEdit.value = false;
  title.value = '修改';
};
const serverData = ref<any>({});
const selectedImageArchitecture = ref<string>('');

/**
 * 检测数据完整性
 * @returns {boolean} 数据是否完整
 */
const validateFormData = () => {
  const requiredFields = [
    { key: 'name', label: '名称' },
    { key: 'account_id', label: '用户' },
    { key: 'key_id', label: '密钥' },
    { key: 'instance_type', label: '实例类型' },
    { key: 'max_count', label: '创建数量' },
    { key: 'region', label: '地区' },
    { key: 'size', label: '硬盘大小' },
    // { key: 'security_group_ids', label: '策略安全组' },
    { key: 'subnet_id', label: '子网' },
  ];

  for (const field of requiredFields) {
    const value = serverData.value[field.key];
    if (!value || (Array.isArray(value) && value.length === 0)) {
      ElMessage.warning(`请选择${field.label}`);
      return false;
    }
  }

  // 快速启动传 image_id，全部镜像传 image_des，两者至少有一个
  if (!serverData.value.image_id && !serverData.value.image_des) {
    ElMessage.warning('请选择系统镜像');
    return false;
  }

  return true;
};
/**
 * 处理系统选择变化
 * @param imageInfo 选中的镜像信息，快速启动时含 _source: 'quickstart'
 */
const handleSystemChange = (imageInfo: any) => {
  if (imageInfo?._source === 'quickstart') {
    // 快速启动：只传 image_id，清空 image_des
    serverData.value.image_id = imageInfo.ImageId;
    serverData.value.image_des = '';
  } else {
    // 全部镜像：只传 image_des，清空 image_id
    serverData.value.image_id = '';
  }

  if (imageInfo?.Architecture) {
    selectedImageArchitecture.value = imageInfo.Architecture;
    serverData.value.instance_type = null;
    instanceTypeRef.value?.clearValue();
  } else {
    selectedImageArchitecture.value = '';
  }
};

// const awsAccountList = ref<any[]>([]);
// const getAwsAccountListDate = async () => {
//   const res = await account.getList({ page: 1, size: 999, type: 'aws' });
//   awsAccountList.value = res.list;
// };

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
      security_group_ids:
        Array.isArray(serverData.value.security_group_ids) && serverData.value.security_group_ids.length === 0
          ? null
          : serverData.value.security_group_ids,
      ssdOptions: [{ size: serverData.value.size }],
      min_count: serverData.value.max_count || 1,
    };
    if (serverData.value.id) {
      // await createCloudHost(data)
      ElMessage.success('修改成功');
    } else {
      // if (serverData.value.template_id) {
      //   const params = {
      //     template_id: serverData.value.template_id,
      //     aws_account_id: serverData.value.account_id,
      //     count: serverData.value.max_count || 1,
      //     boot_task_id: serverData.value.boot_task_id,
      //     subnet_id: serverData.value.subnet_id,
      //     key_id: serverData.value.key_id,
      //     name: serverData.value.name,
      //     tags: serverData.value.tags,
      //     ssd_size: serverData.value.size,
      //     region: serverData.value.region,
      //     security_group_ids:
      //       Array.isArray(serverData.value.security_group_ids) && serverData.value.security_group_ids.length === 0
      //         ? null
      //         : serverData.value.security_group_ids,
      //   };
      //   await ec2instance.createByTemplate(params);
      // } else {
      await ec2instance.create(data);
      // }
      ElMessage.success('创建成功');
    }
    windowCommunication.sendOperationComplete('main', 'host-save', true, {
      operation: isEdit.value ? 'update' : 'create',
    });
    windowCommunication.sendOperationComplete('cloud-host', 'host-save', true, {
      operation: isEdit.value ? 'update' : 'create',
    });
    setTimeout(() => {
      if (window.electronAPI) {
        window.electronAPI.closeCurrentWindow();
      }
    }, 500);
    drawer.value = false;
  } catch (error) {
    console.log(error);
  } finally {
    createLoading.value = false;
  }
};
const systemSelectorRef = useTemplateRef('systemSelectorRef');
const instanceTypeRef = useTemplateRef('instanceTypeRef');
const handleTemplateChange = async (val: any) => {
  console.log(val);
  // serverData.value.image_id = val.image_id || '';
  if (val) {
    serverData.value.name = val.name;
    serverData.value.size = val.ssd_size;
    serverData.value.tags = val.tags;
    serverData.value.region = val.region;
    serverData.value.account_id = val.account_id;

    serverData.value.image_des = val.image_des;
    serverData.value.instance_type = val.instance_type;
    serverData.value.boot_task_id = val.boot_task_id;
    serverData.value.security_group_ids = val.security_group_ids;
    serverData.value.subnet_id = val.subnet_id;
    serverData.value.key_id = val.key_id;
    if (val.account_id) {
      getRegionList();
    }
    if (val.image_id) {
      // await systemSelectorRef.value?.fetchImageInfo(val.image_id);
    }
    if (val.image_des) {
      await systemSelectorRef.value?.fetchDecsImageInfo(val.image_des);
    }
    if (val.instance_type) {
      await instanceTypeRef.value?.getSelectedInstanceTypeDetail(val.instance_type);
    }
  }
};
const addRef = ref();
const subnetSelectorRef = ref();
// 创建子网
const handleCreateSubnet = () => {
  addRef.value.open({
    aws_account_id: serverData.value.account_id,
    region: serverData.value.region,
    vpcid: serverData.value.vpc_id,
  });
};
// 创建子网回调
const getCloseCallBack = () => {
  // 刷新子网列表
  subnetSelectorRef.value?.refresh();
};
const handleRegionChange = (val: any) => {
  if (val) {
    addRecentRegion(String(val));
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
const handleAccountChange = (val: any) => {
  if (val) {
    // const find = awsAccountList.value.find(item => item.id === val);
    // console.log('find', find);
    // serverData.value.account_id = val;
    // serverData.value.key_id = null;
    serverData.value.region = '';
    getRegionList();
    // serverData.value.region = find?.extra_info?.region || '';
  }
};
const regionList = ref<{ label: string; value: string }[]>([]);
const loadRegion = ref(false);
const getRegionList = async () => {
  try {
    loadRegion.value = true;
    const res = await ec2instance.regionList(serverData.value.account_id);
    // 将字符串数组转换为包含 label 和 value 的选项格式
    regionList.value = reorderOptionsByRecent(convertRegionsToOptions(res.regions));
  } catch (error) {
    console.error('获取可用区列表失败:', error);
    ElMessage.error('获取可用区列表失败');
  } finally {
    loadRegion.value = false;
  }
};
const emit = defineEmits(['close']);
defineExpose({
  open,
  accoundOpen,
});
</script>

<template>
  <el-row :gutter="20">
    <el-col :span="12">
      <el-row :gutter="20">
        <el-col :span="12">
          <div class="form-warp" v-if="!isEdit">
            <span class="form-title">开机模板(可选)</span>
            <el-form-item label="模板：">
              <selectHostTemplate
                style="width: 100%"
                v-model:objValue="serverData.template_id"
                placeholder="请选择模板"
                @change="handleTemplateChange"
              />
            </el-form-item>
          </div>
        </el-col>
        <el-col :span="12">
          <div class="form-warp">
            <span class="form-title required">名称</span>
            <el-form-item label="名称：">
              <el-input v-model="serverData.name" placeholder="请输入名称" />
            </el-form-item>
          </div>
        </el-col>
      </el-row>
    </el-col>

    <el-col :span="12">
      <el-row :gutter="20">
        <el-col :span="8">
          <div class="form-warp">
            <span class="form-title required">用户</span>
            <el-form-item label="用户：">
              <!-- <el-select v-model="serverData.account_id" placeholder="请选择用户" @change="handleAccountChange">
                <el-option
                  v-for="item in awsAccountList"
                  :label="item.name"
                  :value="item.id"
                  :key="item.id"
                ></el-option>
              </el-select> -->
              <selectAwsAccount
                v-model:objValue="serverData.account_id"
                placeholder="请选择用户"
                @change="handleAccountChange"
                style="width: 100%"
                accountType="aws"
              ></selectAwsAccount>
            </el-form-item></div
        ></el-col>
        <el-col :span="8">
          <div class="form-warp" v-if="serverData.account_id">
            <span class="form-title required">地区</span>
            <el-form-item label="地区：" v-loading="loadRegion">
              <el-select
                v-model="serverData.region"
                placeholder="请选择区域"
                style="width: 100%"
                @change="handleRegionChange"
              >
                <el-option
                  v-for="region in regionList"
                  :key="region.value"
                  :label="region.label"
                  :value="region.value"
                />
              </el-select>
            </el-form-item>
          </div>
        </el-col>
        <el-col :span="8">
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
        </el-col>
      </el-row>
    </el-col>
    <el-col :span="12">
      <div class="form-warp">
        <span class="form-title">开机任务</span>
        <el-form-item label="开机任务：">
          <SelectStartupTask v-model="serverData.boot_task_id" style="width: 100%" />
        </el-form-item>
      </div>
    </el-col>

    <el-col :span="12">
      <el-row :gutter="20">
        <el-col :span="12">
          <div class="form-warp" v-if="!isEdit">
            <span class="form-title required">创建数量</span>
            <el-form-item label="创建数量：">
              <el-input-number
                v-model="serverData.max_count"
                style="width: 200px"
                step="1"
                min="1"
                max="100"
              ></el-input-number>
            </el-form-item>
          </div>
        </el-col>
        <el-col :span="12">
          <div class="form-warp">
            <span class="form-title required">硬盘配置</span>
            <el-form-item label="大小：">
              <el-input v-model="serverData.size" style="width: 200px" step="1" min="1" max="100">
                <template #append>
                  <span>GB</span>
                </template>
              </el-input>
            </el-form-item>
          </div>
        </el-col>
      </el-row>
    </el-col>
    <el-col :span="12">
      <div class="form-warp">
        <span class="form-title required">选择系统</span>
        <el-form-item label="系统：">
          <SystemSelector
            ref="systemSelectorRef"
            v-model="serverData.image_des"
            @system-change="handleSystemChange"
            :disabled="!serverData.region"
            :region="serverData.region"
          />
        </el-form-item>
      </div>
    </el-col>
    <el-col :span="12">
      <div class="form-warp">
        <span class="form-title required">实例</span>
        <el-form-item label="实例：">
          <InstanceTypeSelector
            v-model="serverData.instance_type"
            :architecture-filter="selectedImageArchitecture"
            :disabled="!serverData.image_des&&!serverData.image_id"
            ref="instanceTypeRef"
          />
        </el-form-item>
      </div>
    </el-col>

    <el-col :span="12" v-if="serverData.region">
      <el-row :gutter="20">
        <el-col :span="12">
          <div class="form-warp">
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
        </el-col>
        <el-col :span="12">
          <div class="form-warp" v-if="serverData.vpc_id">
            <span class="form-title">策略安全组</span>
            <el-form-item label="策略安全组：">
              <SecurityGroupSelector
                v-model="serverData.security_group_ids"
                :aws_account_id="serverData.account_id"
                :region="serverData.region"
                :vpc_id="serverData.vpc_id"
              />
            </el-form-item>
          </div>
        </el-col>
      </el-row>
    </el-col>
    <el-col :span="12" v-if="serverData.vpc_id">
      <div class="form-warp">
        <span class="form-title required"
          >子网<el-button
            type="primary"
            style="margin-left: 20px; padding: 10px; height: 16px"
            @click="handleCreateSubnet"
            >新建子网</el-button
          ></span
        >
        <el-form-item label="子网：">
          <SubnetSelector
            ref="subnetSelectorRef"
            v-model="serverData.subnet_id"
            :aws_account_id="serverData.account_id"
            :region="serverData.region"
            :vpc_id="serverData.vpc_id"
          />
        </el-form-item>
      </div>
    </el-col>
    <el-col :span="12">
      <div class="form-warp">
        <span class="form-title">标签</span>
        <el-form-item label="标签：">
          <TagSelector v-model="serverData.tags" type="cloudHost" />
        </el-form-item>
      </div>
    </el-col>
    <el-col :span="12">
      <div class="form-warp">
        <span class="form-title">描述</span>
        <el-form-item label="描述：">
          <el-input v-model="serverData.desc" type="textarea" placeholder="请输入描述" rows="3" :resize="false" />
        </el-form-item>
      </div>
    </el-col>
  </el-row>

  <div class="comfirm-buttom">
    <el-button type="primary" @click="handleConfirm" :loading="createLoading">{{ isEdit ? '保存' : '创建' }}</el-button>
  </div>
  <AddView ref="addRef" @close="getCloseCallBack"></AddView>
</template>

<style lang="scss" scoped>
:deep(.el-drawer__body) {
  // border-top: 1px solid #dedede;
}

.form-warp {
  margin-bottom: 40px;
}
.comfirm-buttom {
  display: flex;
  justify-content: end;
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
