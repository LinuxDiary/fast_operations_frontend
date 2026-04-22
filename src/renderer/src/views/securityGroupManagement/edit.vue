<script setup lang="ts">
import { nextTick, onMounted, ref, useTemplateRef, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { account, ec2instance, project, security } from '@/api';
import TagSelector from '@/components/TagSelector/index.vue';
import { internalNetwork } from '@/api/internal';
import { convertRegionsToOptions } from '@/utils/aws-regions';

const drawer = ref(false);

const title = ref('修改');

const isEdit = ref(false);
// 开启弹框方法
const open = async (row?: any) => {
  drawer.value = true;
  serverData.value = {
    aws_account_id: '',
    vpc_id: '',
    name: '',
    description: '',
    rules: [],
    type: 1,
  };
  if (row) {
    loading.value = true;
    try {
      const res = await security.detail(row.id!);
      let rules: any[] = [];
      const isUserIdGroupPairs = res.group.IpPermissions.some(permission => permission.UserIdGroupPairs?.length > 0);
      if (res.group.IpPermissions && res.group.IpPermissions.length > 0) {
        rules = res.group.IpPermissions.map(permission => {
          // 获取第一个IP范围的信息（如果存在）
          const firstIpRange = permission.IpRanges && permission.IpRanges.length > 0 ? permission.IpRanges[0] : {};
          const userIdGroupPairs = permission.UserIdGroupPairs?.length > 0;
          return {
            fromPort: permission.FromPort || 0,
            toPort: permission.ToPort || 0,
            protocol: permission.IpProtocol === '-1' ? '-1' : permission.IpProtocol || 'tcp',
            oldCidr: firstIpRange.CidrIp || '0.0.0.0/0',
            newCidr: firstIpRange.CidrIp || '0.0.0.0/0',
            description: firstIpRange.Description || '',
            userIdGroupPairs,
          };
        });
      }
      serverData.value = { ...res, rules: rules, vpc_id: res.group.VpcId, userIdGroupPairs: isUserIdGroupPairs };
    } catch {
      console.error('失败');
    } finally {
      loading.value = false;
    }
  } else {
    serverData.value = {
      aws_account_id: '',
      vpc_id: '',
      name: '',
      description: '',
      rules: [],
      type: 1,
    };
  }
  isEdit.value = row ? true : false;
  title.value = row ? '修改' : '创建';
};
const handleAwsAccountChange = (val: string) => {
  if (val) {
    serverData.value.region = '';
    serverData.value.vpc_id = '';
    vpcList.value = [];
    regionList.value = [];
    getRegionList();
  }
};
const regionList = ref<{ label: string; value: string }[]>([]);
const regionLoading = ref(false);
const getRegionList = async () => {
  try {
    regionLoading.value = true;
    const res = await ec2instance.regionList(serverData.value.aws_account_id);
    // 将字符串数组转换为包含 label 和 value 的选项格式
    regionList.value = convertRegionsToOptions(res.regions);
  } catch (error) {
    console.error('获取可用区列表失败:', error);
  } finally {
    regionLoading.value = false;
  }
};
const handleRegionChange = (val: string) => {
  if (val) {
    serverData.value.vpc_id = '';
    vpcList.value = [];
    getVpcListDate(serverData.value.aws_account_id, val);
    // getAvailableList();
  }
};
const serverData = ref<any>({
  aws_account_id: '',
  vpc_id: '',
  name: '',
  description: '',
  rules: [],
  type: 1,
});

const projectList = ref<any[]>([]);
const getProjectList = async () => {
  const res = await project.getList({ page: 1, size: 999 });
  projectList.value = res.data;
};
getProjectList();
/**
 * 检测数据完整性
 * @returns {boolean} 数据是否完整
 */
const validateFormData = () => {
  // 通用必填字段
  const commonFields = [
    { key: 'description', label: '输入描述' },
    { key: 'region', label: '选择区域' },
    { key: 'type', label: '选择类型' },
    { key: 'aws_account_id', label: '选择用户' },
    { key: 'rules', label: '输入规则' },
  ];
  const reg = /^[a-zA-Z0-9\s\-:.]*$/;
  // 描述只能是英文
  if (serverData.value.description && !reg.test(serverData.value.description)) {
    ElMessage.warning('描述只能是英文');
    return false;
  }
  const typeSpecificFields = [{ key: 'aws_account_id', label: '用户' }];

  // 校验通用字段
  for (const field of commonFields) {
    const value = serverData.value[field.key];
    if (!value || (Array.isArray(value) && value.length === 0)) {
      ElMessage.warning(`请${field.label}`);
      return false;
    }
  }

  // 校验类型特定字段
  for (const field of typeSpecificFields) {
    // 编辑模式下跳过敏感字段的校验
    if (isEdit.value && (field.key === 'access_key_id' || field.key === 'secret_access_key' || field.key === 'cfid')) {
      continue;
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
      rules: serverData.value.rules.map((rule: any) => ({
        ...rule,
        userIdGroupPairs: serverData.value.userIdGroupPairs,
      })),
    };
    if (serverData.value.id) {
      await security.update(data);
      await security.updateRule({ group_id: data.group_id, aws_account_id: data.aws_account_id, rules: data.rules });
      ElMessage.success('修改成功');
    } else {
      await security.create(data);
      ElMessage.success('创建成功');
    }
    emit('close');
    drawer.value = false;
  } catch (error) {
    console.log(error);
  } finally {
    loading.value = false;
  }
};
const awsAccountList = ref<any[]>([]);
const getAwsAccountListDate = async () => {
  const res = await account.getList({ page: 1, page_size: 999, type: 'aws' });
  awsAccountList.value = res.list;
};
// VPC列表加载状态
const vpcLoading = ref(false);
const vpcList = ref<any[]>([]);
const getVpcListDate = async (id: string, region: string) => {
  try {
    vpcLoading.value = true;
    const res = await internalNetwork.getVpcList(id, region);
    vpcList.value = res;
  } catch (error) {
    console.error('获取VPC列表失败:', error);
    ElMessage.error('获取VPC列表失败');
  } finally {
    vpcLoading.value = false;
  }
};
onMounted(() => {
  getAwsAccountListDate();
});
watch(
  () => serverData.value.aws_account_id,
  async id => {
    if (serverData.value.aws_account_id) {
      getRegionList();
    }
    if (id && serverData.value.region) {
      await getVpcListDate(id, serverData.value.region);
    }
  }
);

// 删除安全组规则
const removeSecurityGroupRule = (index: number) => {
  if (serverData.value.rules.length > 1) {
    serverData.value.rules.splice(index, 1);
  }
};
const securityGroupContentRef = useTemplateRef('securityGroupContentRef');
// 新增安全组规则
const addSecurityGroupRule = () => {
  serverData.value.rules.push({
    fromPort: 80,
    toPort: 80,
    protocol: 'tcp',
    oldCidr: '0.0.0.0/0',
    newCidr: '0.0.0.0/0',
    description: '',
    new: true,
  });
  nextTick(() => {
    if (securityGroupContentRef.value) {
      securityGroupContentRef.value.scrollTop = securityGroupContentRef.value.scrollHeight;
    }
  });
};
const emit = defineEmits(['close']);
const loading = ref(false);
defineExpose({
  open,
});
</script>

<template>
  <div>
    <el-drawer v-model="drawer" :title="title + '安全组'" size="900px" class="cloud-host-edit-drawer">
      <div v-loading="loading">
        <div class="form-warp">
          <span class="form-title required">描述</span>
          <el-form-item>
            <el-input v-model="serverData.description" placeholder="请输入描述（只支持英文）" />
          </el-form-item>
        </div>
        <div class="form-warp">
          <span class="form-title required">类型</span>
          <el-form-item>
            <el-radio-group v-model="serverData.type" style="margin-left: 10px">
              <el-radio :value="1">公有</el-radio>
              <el-radio :value="2">项目公有</el-radio>
              <el-radio :value="3">私有</el-radio>
            </el-radio-group>
          </el-form-item>
        </div>
        <div class="form-warp">
          <span class="form-title required">用户</span>
          <el-form-item>
            <el-select v-model="serverData.aws_account_id" placeholder="请选择用户" @change="handleAwsAccountChange">
              <el-option v-for="item in awsAccountList" :label="item.name" :value="item.id" :key="item.id"></el-option>
            </el-select>
          </el-form-item>
        </div>
        <div class="form-warp" v-if="serverData.aws_account_id">
          <span class="form-title required">区域</span>
          <el-form-item v-loading="regionLoading">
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
        <div class="form-warp" v-if="serverData.aws_account_id">
          <span class="form-title">VPC</span>
          <el-form-item v-loading="vpcLoading">
            <el-select v-model="serverData.vpc_id" placeholder="请选择VPC" filterable clearable style="width:100%">
              <el-option
                v-for="item in vpcList"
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
        <div class="form-warp">
          <span class="form-title">关联项目</span>
          <el-form-item>
            <el-select v-model="serverData.project_id" placeholder="请选择关联项目" multiple>
              <el-option v-for="item in projectList" :key="item.id" :label="item.name" :value="item.id" />
            </el-select>
          </el-form-item>
        </div>
        <div class="form-warp">
          <span class="form-title">内网规则</span>
          <el-form-item>
            <el-form-item prop="userIdGroupPairs">
              <el-checkbox
                :disabled="isEdit"
                :true-value="true"
                :false-value="false"
                v-model="serverData.userIdGroupPairs"
                label="是否启用内网规则"
              />
            </el-form-item>
          </el-form-item>
        </div>
        <div class="form-warp">
          <span class="form-title required">规则</span>

          <el-form-item>
            <div class="security-group-content" ref="securityGroupContentRef">
              <template v-for="(item, index) in serverData.rules" :key="index">
                <div class="security-rule-card">
                  <div class="rule-header">
                    <span class="rule-title">规则 {{ index + 1 }}</span>
                    <el-button
                      type="danger"
                      size="small"
                      icon="Delete"
                      circle
                      @click="removeSecurityGroupRule(index)"
                      :disabled="serverData.rules.length <= 1"
                    />
                  </div>

                  <el-form :model="item" :rules="serverData.rules" ref="formRef" label-width="100px" class="rule-form">
                    <el-row :gutter="20">
                      <el-col :span="8">
                        <el-form-item label="fromPort" prop="fromPort">
                          <el-input-number
                            v-model="item.fromPort"
                            :min="0"
                            :max="65535"
                            placeholder="fromPort"
                            style="width: 100%"
                          />
                        </el-form-item>
                      </el-col>

                      <el-col :span="8">
                        <el-form-item label="toPort" prop="toPort">
                          <el-input-number
                            v-model="item.toPort"
                            :min="0"
                            :max="65535"
                            placeholder="toPort"
                            style="width: 100%"
                          />
                        </el-form-item>
                      </el-col>

                      <el-col :span="8">
                        <el-form-item label="协议" prop="protocol">
                          <el-select v-model="item.protocol" placeholder="选择协议" style="width: 100%">
                            <el-option label="TCP" value="tcp" />
                            <el-option label="UDP" value="udp" />
                            <el-option label="ICMP" value="icmp" />
                            <el-option label="所有协议" value="-1" />
                          </el-select>
                        </el-form-item>
                      </el-col>
                    </el-row>

                    <el-row :gutter="20" v-if="!serverData.userIdGroupPairs">
                      <el-col :span="12" v-if="!item.new">
                        <el-form-item label="原CIDR" prop="oldCidr">
                          <el-input v-model="item.oldCidr" placeholder="例如: 0.0.0.0/0" />
                        </el-form-item>
                      </el-col>

                      <el-col :span="12">
                        <el-form-item label="新CIDR" prop="newCidr">
                          <el-input v-model="item.newCidr" placeholder="例如: 0.0.0.0/0" />
                        </el-form-item>
                      </el-col>
                    </el-row>

                    <el-form-item label="描述" prop="description">
                      <el-input
                        v-model="item.description"
                        type="textarea"
                        :rows="2"
                        :disabled="isEdit"
                        placeholder="请输入规则描述信息"
                        maxlength="200"
                        show-word-limit
                      />
                    </el-form-item>
                  </el-form>
                </div>
              </template>
              <!-- 空状态 -->
              <div v-if="serverData.rules.length === 0" class="empty-state">
                <el-empty description="暂无安全组规则">
                  <el-button type="primary" @click="addSecurityGroupRule">添加第一条规则</el-button>
                </el-empty>
              </div>
              <el-button v-else style="width: 100%" type="primary" icon="Plus" @click="addSecurityGroupRule"
                >新增规则</el-button
              >
            </div>
          </el-form-item>
        </div>
        <!-- <div class="form-warp">
          <span class="form-title required">描述</span>
          <el-form-item>
            <el-input v-model="serverData.description" placeholder="请输入描述" />
          </el-form-item>
        </div> -->
        <div class="form-warp">
          <span class="form-title">标签</span>
          <el-form-item>
            <TagSelector v-model="serverData.tags" style="width: 100%" type="securityGroup" />
          </el-form-item>
        </div>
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

.security-group-content {
  max-height: 500px;
  overflow-y: auto;
  width: 100%;

  .security-rule-card {
    border: 1px solid #ebeef5;
    border-radius: 8px;
    padding: 20px;
    margin-bottom: 16px;
    background-color: #fafafa;

    .rule-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;

      .rule-title {
        font-weight: 600;
        color: #303133;
        font-size: 16px;
      }
    }

    .rule-form {
      .el-form-item {
        margin-bottom: 16px;
      }
    }
  }

  .empty-state {
    text-align: center;
    padding: 40px 0;
  }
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
</style>
