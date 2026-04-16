<template>
  <div class="step-domain">
    <div class="step-section-title">域名配置</div>

    <!-- 跳过开关 -->
    <div class="skip-row">
      <el-switch v-model="config.skipDomain" active-text="暂不配置域名" @change="onSkipChange" />
      <span class="skip-hint">跳过后可在部署完成后手动配置</span>
    </div>

    <template v-if="!config.skipDomain">
      <el-form :model="config" :disabled="readonly" label-width="110px" label-position="left" class="domain-form">
        <el-form-item label="Cloudflare 账号" required>
          <SelectAccount
            v-model="config.cfAccountId"
            :accountType="'cloudflare'"
            type="id"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="域名" required>
          <el-input
            v-model="config.domainName"
            placeholder="例如：example.com"
            clearable
          />
        </el-form-item>

        <el-form-item label="DNS 记录类型">
          <el-select v-model="config.dnsType" style="width: 120px">
            <el-option label="A" value="A" />
            <el-option label="CNAME" value="CNAME" />
            <el-option label="AAAA" value="AAAA" />
          </el-select>
        </el-form-item>

        <el-form-item :label="config.dnsType === 'CNAME' ? '目标别名' : '目标 IP'" required>
          <el-input
            v-model="config.dnsValue"
            :placeholder="config.dnsType === 'CNAME' ? '例如：xxx.cloudfront.net' : '例如：1.2.3.4'"
            clearable
          />
        </el-form-item>

        <el-form-item label="代理状态">
          <el-switch v-model="config.dnsProxied" active-text="已代理（橙色云朵）" inactive-text="仅 DNS" />
        </el-form-item>
      </el-form>

      <!-- 预览卡片 -->
      <div v-if="config.domainName" class="preview-card">
        <div class="preview-card__title">DNS 记录预览</div>
        <div class="preview-card__row">
          <span class="preview-card__label">类型</span>
          <el-tag size="small">{{ config.dnsType }}</el-tag>
        </div>
        <div class="preview-card__row">
          <span class="preview-card__label">名称</span>
          <span>{{ config.domainName }}</span>
        </div>
        <div class="preview-card__row">
          <span class="preview-card__label">目标</span>
          <span>{{ config.dnsValue || '-' }}</span>
        </div>
        <div class="preview-card__row">
          <span class="preview-card__label">代理</span>
          <el-tag :type="config.dnsProxied ? 'warning' : 'info'" size="small">
            {{ config.dnsProxied ? '已代理' : '仅 DNS' }}
          </el-tag>
        </div>
      </div>
    </template>

    <div v-else class="skip-placeholder">
      <el-icon size="40" color="var(--el-text-color-placeholder)"><Connection /></el-icon>
      <p>域名配置已跳过，部署后仍可通过主机 IP 访问</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Connection } from '@element-plus/icons-vue';
import SelectAccount from '@/components/selectAccount/index.vue';

const props = defineProps<{ modelValue: Record<string, any>; readonly?: boolean }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: Record<string, any>): void }>();

const config = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

const onSkipChange = () => {
  // 切换跳过时清空已填内容（避免误提交）
  if (config.value.skipDomain) {
    config.value.domainName = '';
    config.value.dnsValue = '';
  }
};
</script>

<style scoped lang="scss">
.step-domain {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.step-section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.skip-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.skip-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.domain-form {
  :deep(.el-form-item__label) {
    font-size: 13px;
  }
}

.preview-card {
  background: var(--el-fill-color-extra-light);
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;

  &__title {
    font-size: 12px;
    font-weight: 600;
    color: var(--el-text-color-secondary);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
  }

  &__row {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 13px;
    color: var(--el-text-color-primary);
  }

  &__label {
    width: 40px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    flex-shrink: 0;
  }
}

.skip-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  height: 120px;
  color: var(--el-text-color-placeholder);

  p { margin: 0; font-size: 13px; }
}
</style>
