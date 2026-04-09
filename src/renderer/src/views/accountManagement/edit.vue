<script setup lang="ts">
import { ref, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { account } from '@/api';
import { deepClone } from '@/utils';
import TagSelector from '@/components/TagSelector/index.vue';
// import { AWS_REGION_MAP } from '@/utils/aws-regions';

const drawer = ref(false);

const title = ref('修改');

const isEdit = ref(false);
const cloudflareAuthTab = ref<'token' | 'apikey'>('token');
// 开启弹框方法，defaultType 用于新建时预设当前 Tab 类型
const open = async (row: any, defaultType: string = 'aws') => {
  drawer.value = true;
  serverData.value = row
    ? { ...deepClone(row), ...{ id: row.id, secret_filename: row.secret_path } }
    : { type: defaultType, extra_info: {} };
  isEdit.value = row ? true : false;
  title.value = row ? '修改' : '创建';
};
const serverData = ref<any>();

/**
 * 检测数据完整性
 * @returns {boolean} 数据是否完整
 */
const validateFormData = () => {
  // 通用必填字段
  const commonFields = [{ key: 'name', label: '名称' }];

  // 根据账号类型定义不同的必填字段
  let typeSpecificFields = [] as ReadonlyArray<{ key: string; label: string; path?: string }>;

  if (serverData.value.type === 'aws') {
    typeSpecificFields = [
      { key: 'access_key_id', label: 'access_key_id', path: 'extra_info' },
      { key: 'secret_access_key', label: 'secret_access_key', path: 'extra_info' },
    ];
  } else if (serverData.value.type === 'aws_s3') {
    typeSpecificFields = [
      { key: 'access_key_id', label: 'access_key_id', path: 'extra_info' },
      { key: 'secret_access_key', label: 'secret_access_key', path: 'extra_info' },
      { key: 'region', label: 'region', path: 'extra_info' },
      { key: 's3_bucket', label: 's3_bucket', path: 'extra_info' },
    ];
  } else if (serverData.value.type === 'cloudflare') {
    const ei = serverData.value?.extra_info ?? {};
    const cfidOk = String((ei as Record<string, unknown>).cfid ?? '').trim().length > 0;
    if (!cfidOk) {
      ElMessage.warning('请输入 cloudflareID');
      return false;
    }
    if (cloudflareAuthTab.value === 'token') {
      const tokenOk = String((ei as Record<string, unknown>).token ?? '').trim().length > 0;
      if (!tokenOk) {
        ElMessage.warning('请输入 token');
        return false;
      }
    } else {
      const apiKeyOk = String((ei as Record<string, unknown>).apiKey ?? '').trim().length > 0 || isEdit.value;
      const apiEmailOk = String((ei as Record<string, unknown>).apiEmail ?? '').trim().length > 0 || isEdit.value;
      if (!apiKeyOk || !apiEmailOk) {
        ElMessage.warning('请输入 apiKey 与 apiEmail');
        return false;
      }
    }
  }

  // 校验通用字段
  for (const field of commonFields) {
    const value = serverData.value[field.key];
    if (!value || (Array.isArray(value) && value.length === 0)) {
      ElMessage.warning(`请输入${field.label}`);
      return false;
    }
  }

  // 校验类型特定字段
  for (const field of typeSpecificFields) {
    // 编辑模式下跳过敏感凭证字段（密钥可不重填）
    if (isEdit.value && (field.key === 'access_key_id' || field.key === 'secret_access_key' || field.key === 'cfid')) {
      continue;
    }

    const value = field.path ? serverData.value[field.path][field.key] : serverData.value[field.key];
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

    const data = {
      ...serverData.value,
      min_count: serverData.value.max_count || 1,
    } as Record<string, unknown>;
    if (serverData.value.type === 'cloudflare') {
      const ei = serverData.value?.extra_info ?? {};
      const cfid = (ei as Record<string, unknown>).cfid ?? '';
      if (cloudflareAuthTab.value === 'token') {
        data.extra_info = {
          cfid,
          token: (ei as Record<string, unknown>).token ?? '',
        };
      } else {
        data.extra_info = {
          cfid,
          apiKey: (ei as Record<string, unknown>).apiKey ?? '',
          apiEmail: (ei as Record<string, unknown>).apiEmail ?? '',
        };
      }
    }
    if (serverData.value.id) {
      await account.update(data);
      ElMessage.success('修改成功');
    } else {
      await account.create(data);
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
    <el-drawer v-model="drawer" :title="title + '账号'" size="900px" class="cloud-host-edit-drawer custom-drawer">
      <div class="form-warp">
        <span class="form-title">账号类型</span>
        <el-form-item>
          <!-- <el-input v-model="serverData.name" placeholder="请输入名称" /> -->
          <el-radio-group v-model="serverData.type">
            <el-radio label="aws">AWS 账号</el-radio>
            <el-radio label="cloudflare">Cloudflare 账号</el-radio>
            <el-radio label="aws_s3">S3 账号</el-radio>
          </el-radio-group>
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title required">名称</span>
        <el-form-item>
          <el-input v-model="serverData.name" placeholder="请输入名称" />
        </el-form-item>
      </div>
      <template v-if="serverData.type === 'aws'">
        <!--<div class="form-warp">
          <span class="form-title required">区域</span>
           <el-form-item>
            <el-select v-model="serverData.extra_info.region" placeholder="请选择区域" style="width: 100%">
              <el-option
                v-for="(label, value) in AWS_REGION_MAP"
                :key="value"
                :label="label"
                :value="value"
              />
            </el-select>
          </el-form-item>
        </div> -->
        <div class="form-warp">
          <span class="form-title required">access_key_id</span>
          <el-form-item>
            <el-input
              :disabled="isEdit"
              v-model="serverData.extra_info.access_key_id"
              placeholder="请输入access_key_id"
            />
          </el-form-item>
        </div>
        <div class="form-warp" v-if="!isEdit">
          <span class="form-title required">secret_access_key</span>
          <el-form-item>
            <el-input
              :disabled="isEdit"
              v-model="serverData.extra_info.secret_access_key"
              placeholder="请输入secret_access_key"
            />
          </el-form-item>
        </div>
      </template>
      <template v-else-if="serverData.type === 'aws_s3'">
        <div class="form-warp">
          <span class="form-title required">access_key_id</span>
          <el-form-item>
            <el-input
              :disabled="isEdit"
              v-model="serverData.extra_info.access_key_id"
              placeholder="请输入 access_key_id"
            />
          </el-form-item>
        </div>
        <div class="form-warp" v-if="!isEdit">
          <span class="form-title required">secret_access_key</span>
          <el-form-item>
            <el-input
              v-model="serverData.extra_info.secret_access_key"
              placeholder="请输入 secret_access_key"
            />
          </el-form-item>
        </div>
        <div class="form-warp">
          <span class="form-title required">region</span>
          <el-form-item>
            <el-input
              v-model="serverData.extra_info.region"
              placeholder="如：us-east-1"
            />
          </el-form-item>
        </div>
        <div class="form-warp">
          <span class="form-title required">s3_bucket</span>
          <el-form-item>
            <el-input
              v-model="serverData.extra_info.s3_bucket"
              placeholder="S3 存储桶名称"
            />
          </el-form-item>
        </div>
      </template>
      <template v-else-if="serverData.type === 'cloudflare'">
        <div class="form-warp">
          <span class="form-title required">cloudflareID</span>
          <el-form-item>
            <el-input :disabled="isEdit" v-model="serverData.extra_info.cfid" placeholder="请输入cloudflareID" />
          </el-form-item>
        </div>
        <el-tabs v-model="cloudflareAuthTab">
          <el-tab-pane label="Token验证" name="token">
            <div class="form-warp">
              <span class="form-title required">token</span>
              <el-form-item>
                <el-input v-model="serverData.extra_info.token" placeholder="请输入token" />
              </el-form-item>
            </div>
          </el-tab-pane>
          <el-tab-pane label="API Key验证" name="apikey">
            <div class="form-warp">
              <span class="form-title required">apiKey</span>
              <el-form-item>
                <el-input :disabled="isEdit" v-model="serverData.extra_info.apiKey" placeholder="请输入apiKey" />
              </el-form-item>
            </div>
            <div class="form-warp">
              <span class="form-title required">apiEmail</span>
              <el-form-item>
                <el-input :disabled="isEdit" v-model="serverData.extra_info.apiEmail" placeholder="请输入apiEmail" />
              </el-form-item>
            </div>
          </el-tab-pane>
        </el-tabs>
      </template>
      <div class="form-warp">
        <span class="form-title">标签</span>
        <el-form-item>
          <TagSelector v-model="serverData.tags" type="account" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">邮箱</span>
        <el-form-item>
          <el-input v-model="serverData.email" placeholder="请输入邮箱" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">备注</span>
        <el-form-item>
          <el-input v-model="serverData.remark" placeholder="请输入备注" />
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
