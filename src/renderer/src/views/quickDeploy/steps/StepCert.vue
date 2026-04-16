<template>
  <div class="step-cert">
    <div class="step-section-title">证书配置</div>

    <!-- 跳过开关 -->
    <div class="skip-row">
      <el-switch v-model="config.skipCert" active-text="暂不配置证书" />
      <span class="skip-hint">跳过后网站将使用 HTTP 访问</span>
    </div>

    <template v-if="!config.skipCert">
      <el-form :model="config" :disabled="readonly" label-width="120px" label-position="left" class="cert-form">
        <el-form-item label="SSL 模式">
          <el-select v-model="config.sslMode" style="width: 200px">
            <el-option label="Off（不加密）" value="off" />
            <el-option label="Flexible（边缘加密）" value="flexible" />
            <el-option label="Full（完全加密）" value="full" />
            <el-option label="Full Strict（严格模式）" value="strict" />
          </el-select>
          <div class="field-hint">{{ sslModeHint }}</div>
        </el-form-item>

        <el-form-item label="强制 HTTPS 跳转">
          <el-switch v-model="config.httpsEnabled" />
          <span class="switch-label">将所有 HTTP 请求自动重定向到 HTTPS</span>
        </el-form-item>

        <el-form-item label="申请 SSL 证书">
          <el-switch v-model="config.applyCert" />
          <span class="switch-label">通过 Cloudflare 为域名申请免费 SSL 证书</span>
        </el-form-item>
      </el-form>

      <!-- SSL 模式说明卡片 -->
      <div class="ssl-info-card" v-if="config.sslMode">
        <div class="ssl-info-card__mode">
          <el-tag :type="sslModeTagType" size="large">{{ config.sslMode.toUpperCase() }}</el-tag>
        </div>
        <div class="ssl-info-card__desc">{{ sslModeDesc }}</div>
        <div class="ssl-info-card__chain">
          <div class="chain-node">用户浏览器</div>
          <div class="chain-arrow">→</div>
          <div class="chain-node" :class="{ 'is-secure': config.sslMode !== 'off' }">
            Cloudflare
            <span class="chain-badge" v-if="config.sslMode !== 'off'">SSL</span>
          </div>
          <div class="chain-arrow">→</div>
          <div class="chain-node" :class="{ 'is-secure': config.sslMode === 'full' || config.sslMode === 'strict' }">
            服务器
            <span class="chain-badge" v-if="config.sslMode === 'full' || config.sslMode === 'strict'">SSL</span>
          </div>
        </div>
      </div>

      <el-alert
        v-if="config.applyCert"
        type="success"
        :closable="false"
      >
        将在部署完成后自动申请并安装 Cloudflare Universal SSL 证书，通常在 15 分钟内生效。
      </el-alert>
    </template>

    <div v-else class="skip-placeholder">
      <el-icon size="40" color="var(--el-text-color-placeholder)"><Lock /></el-icon>
      <p>证书配置已跳过，站点将仅支持 HTTP 访问</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Lock } from '@element-plus/icons-vue';

const props = defineProps<{ modelValue: Record<string, any>; readonly?: boolean }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: Record<string, any>): void }>();

const config = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

const sslModeHint = computed(() => ({
  off: '禁用 SSL，流量完全不加密',
  flexible: 'Cloudflare 与用户之间加密，Cloudflare 到服务器不加密',
  full: '全程加密，服务器可使用自签名证书',
  strict: '全程加密，服务器必须使用有效证书',
}[config.value.sslMode] ?? ''));

const sslModeDesc = computed(() => ({
  off: '不推荐：所有流量均未加密，用户数据存在安全风险',
  flexible: '适合快速启用 HTTPS，但服务器端仍为明文',
  full: '推荐：端到端加密，适合大多数场景',
  strict: '最安全：服务器必须配置有效的 CA 签发证书',
}[config.value.sslMode] ?? ''));

const sslModeTagType = computed((): any => ({
  off: 'danger',
  flexible: 'warning',
  full: 'success',
  strict: 'success',
}[config.value.sslMode] ?? 'info'));
</script>

<style scoped lang="scss">
.step-cert {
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

.cert-form {
  :deep(.el-form-item__label) {
    font-size: 13px;
  }
}

.field-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
  line-height: 1.4;
}

.switch-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-left: 10px;
}

.ssl-info-card {
  background: var(--el-fill-color-extra-light);
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;

  &__mode { display: flex; }

  &__desc {
    font-size: 13px;
    color: var(--el-text-color-secondary);
    line-height: 1.5;
  }

  &__chain {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
  }
}

.chain-node {
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 12px;
  background: var(--el-fill-color);
  border: 1px solid var(--el-border-color);
  position: relative;
  white-space: nowrap;

  &.is-secure {
    background: var(--el-color-success-light-9);
    border-color: var(--el-color-success-light-5);
    color: var(--el-color-success);
  }
}

.chain-badge {
  font-size: 10px;
  background: var(--el-color-success);
  color: #fff;
  border-radius: 2px;
  padding: 1px 4px;
  margin-left: 4px;
}

.chain-arrow {
  color: var(--el-text-color-secondary);
  font-size: 14px;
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
