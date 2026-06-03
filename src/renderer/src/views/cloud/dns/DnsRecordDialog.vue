<template>
  <el-dialog
    v-model="dialogVisible"
    :title="isEdit ? '编辑DNS记录' : '添加DNS记录'"
    width="600px"
    :before-close="handleClose"
  >
    <el-form ref="formRef" :model="formData" :rules="rules" label-width="100px" label-position="left">
      <el-form-item label="记录类型" prop="type">
        <el-select v-model="formData.type" placeholder="请选择记录类型" style="width: 100%" @change="handleTypeChange">
          <el-option v-for="item in recordTypes" :key="item.value" :label="item.label" :value="item.value">
            <div>
              <span>{{ item.label }}</span>
              <div style="font-size: 12px; color: #999; margin-top: 2px">
                {{ item.description }}
              </div>
            </div>
          </el-option>
        </el-select>
      </el-form-item>

      <el-form-item label="记录名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入记录名称" clearable />
      </el-form-item>

      <el-form-item label="记录内容" prop="content">
        <el-input v-model="formData.content" :placeholder="getContentPlaceholder()" clearable />
      </el-form-item>

      <el-form-item label="是否代理" prop="proxied">
        <el-switch v-model="formData.proxied" active-text="开启" inactive-text="关闭" />
      </el-form-item>

      <el-form-item label="TTL" prop="ttl" v-if="showAdvanced">
        <el-select v-model="formData.ttl" placeholder="请选择TTL" style="width: 100%">
          <el-option v-for="item in ttlOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>

      <!-- <el-form-item label="优先级" prop="priority" v-if="showPriority">
        <el-input-number
          v-model="formData.priority"
          :min="0"
          :max="65535"
          placeholder="请输入优先级"
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item>
        <el-button type="text" @click="showAdvanced = !showAdvanced" style="padding: 0; font-size: 12px">
          {{ showAdvanced ? '隐藏高级选项' : '显示高级选项' }}
        </el-button>
      </el-form-item> -->
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="loading">
          {{ isEdit ? '更新' : '创建' }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import type { DnsRecordForm, DnsRecordDialogParams, DnsRecord } from '@/types/dns';
import { cloudflare } from '@/api';

interface Props {
  visible: boolean;
  params?: DnsRecordDialogParams;
  editData?: DnsRecord;
}

interface Emits {
  (e: 'update:visible', value: boolean): void;
  (e: 'submit', data: DnsRecordForm & DnsRecordDialogParams): void;
}

const props = withDefaults(defineProps<Props>(), {
  visible: false,
  params: undefined,
  editData: undefined,
});

const emit = defineEmits<Emits>();

// 响应式数据
const formRef = ref<FormInstance>();
const loading = ref(false);
const showAdvanced = ref(false);

// 计算属性
const dialogVisible = computed({
  get: () => props.visible,
  set: value => emit('update:visible', value),
});

const isEdit = computed(() => !!props.editData);

const showPriority = computed(() => {
  return ['MX', 'SRV'].includes(formData.type);
});

// 表单数据
const formData = reactive<DnsRecordForm>({
  type: 'A',
  name: '',
  content: '',
  proxied: false,
  ttl: 300,
  priority: 10,
});

// 记录类型选项
const recordTypes = [
  { label: 'A', value: 'A', description: '将域名指向IPv4地址' },
  { label: 'AAAA', value: 'AAAA', description: '将域名指向IPv6地址' },
  { label: 'CNAME', value: 'CNAME', description: '将域名指向另一个域名' },
  { label: 'MX', value: 'MX', description: '邮件交换记录' },
  { label: 'TXT', value: 'TXT', description: '文本记录，常用于验证' },
  { label: 'NS', value: 'NS', description: '域名服务器记录' },
  { label: 'PTR', value: 'PTR', description: '反向解析记录' },
];

// TTL选项
const ttlOptions = [
  { label: '5分钟 (300秒)', value: 300 },
  { label: '10分钟 (600秒)', value: 600 },
  { label: '30分钟 (1800秒)', value: 1800 },
  { label: '1小时 (3600秒)', value: 3600 },
  { label: '6小时 (21600秒)', value: 21600 },
  { label: '12小时 (43200秒)', value: 43200 },
  { label: '1天 (86400秒)', value: 86400 },
];

// 表单验证规则
const rules: FormRules = {
  type: [{ required: true, message: '请选择记录类型', trigger: 'change' }],
  name: [{ required: true, message: '请输入记录名称', trigger: 'blur' }],
  content: [
    { required: true, message: '请输入记录内容', trigger: 'blur' },
    // { validator: validateContent, trigger: 'blur' },
  ],
  proxied: [{ required: true, message: '请选择是否代理', trigger: 'change' }],
};

// 内容验证器
function validateContent(rule: any, value: string, callback: any) {
  if (!value) {
    callback(new Error('请输入记录内容'));
    return;
  }

  const isValid = validateRecordValue(formData.type, value);
  if (!isValid) {
    callback(new Error(getContentValidationMessage()));
  } else {
    callback();
  }
}

// 验证记录值格式
function validateRecordValue(type: string, value: string): boolean {
  switch (type) {
    case 'A':
      // IPv4地址验证
      const ipv4Regex = /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
      return ipv4Regex.test(value);
    case 'AAAA':
      // IPv6地址验证（简化版）
      const ipv6Regex = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
      return ipv6Regex.test(value) || /^::1$/.test(value);
    case 'CNAME':
    case 'NS':
      // 域名格式验证
      const domainRegex =
        /^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/;
      return domainRegex.test(value);
    case 'MX':
      // MX记录格式验证（域名）
      const mxRegex = /^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/;
      return mxRegex.test(value);
    case 'TXT':
      // TXT记录可以是任意文本
      return value.length > 0;
    case 'PTR':
      // PTR记录域名格式验证
      return /^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/.test(
        value
      );
    default:
      return true;
  }
}

// 获取内容占位符
function getContentPlaceholder(): string {
  const placeholders: Record<string, string> = {
    A: '请输入IPv4地址，如：192.168.1.1',
    AAAA: '请输入IPv6地址，如：2001:db8::1',
    CNAME: '请输入目标域名，如：www.example.com',
    MX: '请输入邮件服务器，如：mail.example.com',
    TXT: '请输入文本内容',
    NS: '请输入域名服务器，如：ns1.example.com',
    PTR: '请输入目标域名，如：www.example.com',
  };
  return placeholders[formData.type] || '请输入记录值';
}

// 获取内容验证错误信息
function getContentValidationMessage(): string {
  const messages: Record<string, string> = {
    A: '请输入有效的IPv4地址',
    AAAA: '请输入有效的IPv6地址',
    CNAME: '请输入有效的域名',
    MX: '请输入有效的邮件服务器域名',
    TXT: '请输入文本内容',
    NS: '请输入有效的域名服务器',
    PTR: '请输入有效的域名',
  };
  return messages[formData.type] || '请输入有效的记录值';
}

// 处理类型变化
function handleTypeChange() {
  // 清空内容，让用户重新输入
  formData.content = '';
  // 重置优先级
  if (showPriority.value) {
    formData.priority = 10;
  }
}

// 处理关闭
function handleClose() {
  emit('update:visible', false);
  resetForm();
}

// 重置表单
function resetForm() {
  formRef.value?.resetFields();
  Object.assign(formData, {
    type: 'A',
    name: '',
    content: '',
    proxied: false,
    ttl: 300,
    priority: 10,
  });
  showAdvanced.value = false;
}

// 处理提交
function handleSubmit() {
  if (!props.params) {
    ElMessage.error('缺少必要参数');
    return;
  }

  formRef.value?.validate(async valid => {
    if (valid) {
      loading.value = true;

      try {
        const recordData = {
          type: formData.type,
          name: formData.name,
          content: formData.content,
          proxied: formData.proxied,
        };

        if (isEdit.value && props.params?.record_id) {
          // 编辑模式 - 调用更新API
          const updateData = {
            account_id: Number(props.params.account_id),
            zone_id: props.params.zone_id,
            record_id: props.params.record_id,
            record: recordData,
          };

          await cloudflare.updateDnsRecord(updateData);
          ElMessage.success('DNS记录更新成功');
        } else {
          // 创建模式 - 调用创建API
          const createData = {
            account_id: Number(props.params?.account_id),
            zone_id: props.params?.zone_id as string,
            record: recordData,
          };

          await cloudflare.createDnsRecord(createData);
          ElMessage.success('DNS记录创建成功');
        }

        // 通知父组件刷新数据
        const submitData = {
          ...formData,
          ...props.params,
        };
        emit('submit', submitData);

        handleClose();
      } catch (error) {
        console.error('DNS记录操作失败:', error);
        ElMessage.error(isEdit.value ? 'DNS记录更新失败' : 'DNS记录创建失败');
      } finally {
        loading.value = false;
      }
    }
  });
}

// 监听编辑数据变化
watch(
  () => props.editData,
  newData => {
    if (newData && props.visible) {
      Object.assign(formData, {
        type: newData.type,
        name: newData.name,
        content: newData.content,
        proxied: newData.proxied,
        ttl: newData.ttl || 300,
        priority: newData.priority || 10,
      });
    }
  },
  { immediate: true }
);

// 监听弹窗显示状态
watch(
  () => props.visible,
  visible => {
    if (visible) {
      // 打开弹窗时，如果有编辑数据，优先回填
      if (props.editData) {
        Object.assign(formData, {
          type: props.editData.type,
          name: props.editData.name,
          content: props.editData.content,
          proxied: props.editData.proxied,
          ttl: props.editData.ttl ?? 300,
          priority: props.editData.priority ?? 10,
        });
      } else {
        // 创建模式确保使用默认值
        resetForm();
      }
    } else {
      // 关闭时重置
      resetForm();
    }
  }
);
</script>

<style scoped>
.dialog-footer {
  text-align: right;
}

:deep(.el-select-dropdown__item) {
  height: auto;
  padding: 8px 20px;
}

:deep(.el-form-item__label) {
  font-weight: 500;
}
</style>
