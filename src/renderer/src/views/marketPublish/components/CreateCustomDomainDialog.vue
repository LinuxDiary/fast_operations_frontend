<template>
  <el-dialog v-model="visible" title="创建 Amplify 自定义域" width="560px" :close-on-click-modal="false" append-to-body>
    <el-form :model="form" label-width="130px">
      <el-form-item label="当前应用">
        <el-input :value="currentAmplifyApp?.name || ''" disabled />
      </el-form-item>
      <el-form-item label="自定义域名" required>
        <el-select
          v-model="domainNameModel"
          filterable
          allow-create
          default-first-option
          placeholder="可从下方 Cloudflare 域名中选择，也可手动输入"
          style="width: 100%"
        >
          <el-option v-for="domain in createdDomains" :key="domain.id" :label="domain.name" :value="domain.name" />
        </el-select>
      </el-form-item>
      <el-form-item label="子域名">
        <el-input v-model="subdomainModel" placeholder="例如：www（可选）" />
      </el-form-item>
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="创建完成后，请根据下方的 DNS 验证记录在 Cloudflare 中添加解析，再保存发布项目。"
      />
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="creating" @click="emit('submit')">创建</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { AmplifyAppSnapshot } from '@/types/market-publish';
import type { DnsDomain } from '@/types/dns';

type CustomDomainForm = {
  domainName: string;
  subdomain: string;
};

const props = defineProps<{
  modelValue: boolean;
  form: CustomDomainForm;
  currentAmplifyApp: AmplifyAppSnapshot | null;
  createdDomains: DnsDomain[];
  creating: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  'update:form': [value: CustomDomainForm];
  submit: [];
}>();

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});

const domainNameModel = computed({
  get: () => props.form.domainName,
  set: (value: string) => emit('update:form', { ...props.form, domainName: value }),
});

const subdomainModel = computed({
  get: () => props.form.subdomain,
  set: (value: string) => emit('update:form', { ...props.form, subdomain: value }),
});
</script>
