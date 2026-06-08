<template>
  <el-dialog v-model="visible" title="如何配置 DNS" width="720px" append-to-body :close-on-click-modal="false">
    <div v-if="domain" class="dns-guide-panel">
      <el-alert type="info" :closable="false" show-icon title="业务顺序：先创建 Amplify 自定义域 → 获取验证记录 → 去 Cloudflare 配 DNS → 返回后再保存发布项目。" />
      <el-steps direction="vertical" :active="3" class="dns-guide-steps">
        <el-step title="步骤 1" description="确认这是一个 Amplify 自定义域，不是 Cloudflare 域名记录本身。" />
        <el-step title="步骤 2" description="在 Cloudflare 里添加对应的 CNAME 解析，让访问流量指向 Amplify。" />
        <el-step title="步骤 3" description="补充下方验证记录，等待 Amplify 证书验证完成后，再保存发布项目。" />
      </el-steps>
      <div class="dns-guide-box">
        <div class="dns-guide-row">
          <span class="dns-guide-label">自定义域</span>
          <span class="dns-guide-value">{{ domain.domainName }}</span>
        </div>
        <div v-if="domain.autoSubDomain" class="dns-guide-row">
          <span class="dns-guide-label">自动子域</span>
          <span class="dns-guide-value">{{ domain.autoSubDomain }}</span>
        </div>
        <div v-if="domain.certificateVerificationDNSRecord" class="dns-guide-row">
          <span class="dns-guide-label">验证记录</span>
          <span class="dns-guide-value mono">{{ domain.certificateVerificationDNSRecord }}</span>
          <el-button size="small" text @click="emit('copy-text', domain.certificateVerificationDNSRecord)">复制</el-button>
        </div>
      </div>
    </div>
    <template #footer>
      <el-button @click="visible = false">先去配置 DNS</el-button>
      <el-button type="primary" @click="visible = false">我已完成，继续保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { AmplifyAppSnapshot } from '@/types/market-publish';

type CustomDomainSnapshot = NonNullable<AmplifyAppSnapshot['customDomains']>[number];

const props = defineProps<{
  modelValue: boolean;
  domain: CustomDomainSnapshot | null;
}>();

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void;
  (event: 'copy-text', value: string): void;
}>();

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});
</script>
