<template>
  <el-dialog v-model="localVisible" title="创建客户端证书" width="600px" append-to-body @close="handleClose">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="120px">
      <!-- <el-form-item label="域名 (CN)" prop="subject.CN">
        <el-input v-model="form.subject.CN" placeholder="例如：example.com" />
      </el-form-item>
      <el-form-item label="组织 (O)" prop="subject.O">
        <el-input v-model="form.subject.O" placeholder="组织名称" />
      </el-form-item>
      <el-form-item label="组织单位 (OU)" prop="subject.OU">
        <el-input v-model="form.subject.OU" placeholder="部门或单位" />
      </el-form-item>
      <el-form-item label="国家 (C)" prop="subject.C">
        <el-input v-model="form.subject.C" placeholder="国家代码，如 CN/US" />
      </el-form-item>
      <el-form-item label="省份 (ST)" prop="subject.ST">
        <el-input v-model="form.subject.ST" placeholder="省份/州" />
      </el-form-item>
      <el-form-item label="城市 (L)" prop="subject.L">
        <el-input v-model="form.subject.L" placeholder="城市" />
      </el-form-item> -->
      <el-form-item label="csr" prop="csr">
        <el-input v-model="form.csr" type="textarea" :rows="3" placeholder="请输入CSR" />
      </el-form-item>
      <el-form-item label="有效期(天)">
        <el-input-number v-model="form.validity_days" :min="1" :max="3650" />
      </el-form-item>
      <el-form-item label="账户/区域">
        <div style="display: flex; gap: 12px; align-items: center; font-size: 12px; color: #606266">
          <el-tag type="info" v-if="form.account_id">account_id: {{ form.account_id }}</el-tag>
          <el-tag type="info" v-if="form.zone_id">zone_id: {{ form.zone_id }}</el-tag>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="handleCancel">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="handleSubmit">创建</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { cloudflare } from '@/api/index';
import type { Param } from '@/types/indexApi';
import type { DnsDomain } from '@/types/dns';

const props = defineProps<{
  visible: boolean;
  domain: DnsDomain | null;
}>();
const emit = defineEmits<{
  (e: 'update:visible', v: boolean): void;
  (e: 'created'): void;
}>();

const localVisible = computed({
  get: () => props.visible,
  set: v => emit('update:visible', v),
});

const formRef = ref();
const submitting = ref(false);
const form = ref<Param.cloudflareCreateClientCertReq>({
  account_id: 0,
  zone_id: '',
  // subject: { CN: '', O: '', OU: '', C: '', ST: '', L: '' },
  csr: '',
  validity_days: 365,
});

const rules = {
  // 'subject.CN': [{ required: true, message: '请输入域名(CN)', trigger: 'blur' }],
  // 'subject.O': [{ required: true, message: '请输入组织(O)', trigger: 'blur' }],
  // 'subject.OU': [{ required: true, message: '请输入组织单位(OU)', trigger: 'blur' }],
  // 'subject.C': [{ required: true, message: '请输入国家代码(C)', trigger: 'blur' }],
  // 'subject.ST': [{ required: true, message: '请输入省份(ST)', trigger: 'blur' }],
  // 'subject.L': [{ required: true, message: '请输入城市(L)', trigger: 'blur' }],
  csr: [{ required: true, message: '请输入CSR', trigger: 'blur' }],
};

watch(
  () => props.domain,
  d => {
    if (d) {
      form.value.account_id = Number((d as any).account_id);
      form.value.zone_id = d.id;
      // form.value.subject.CN = d.name || '';
      form.value.csr = '';
    }
  },
  { immediate: true }
);

const handleCancel = () => {
  localVisible.value = false;
};

const handleClose = () => {
  formRef.value?.resetFields?.();
};

const handleSubmit = async () => {
  try {
    await formRef.value?.validate?.();
    submitting.value = true;
    //  subject: { ...form.value.subject },
    await cloudflare.createClientCert({
      account_id: form.value.account_id,
      zone_id: form.value.zone_id,
      csr: form.value.csr,
      validity_days: form.value.validity_days,
    });
    ElMessage.success('客户端证书创建成功');
    localVisible.value = false;
    emit('created');
  } catch (error) {
    if (error !== 'cancel') {
      console.error('创建客户端证书失败:', error);
      ElMessage.error('创建客户端证书失败');
    }
  } finally {
    submitting.value = false;
  }
};
</script>
