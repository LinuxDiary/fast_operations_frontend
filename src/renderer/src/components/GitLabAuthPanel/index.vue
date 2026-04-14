<template>
  <div class="gl-auth-panel">
    <!-- Client ID：下拉历史 + 手动输入 -->
    <el-select
      :model-value="clientId"
      filterable
      allow-create
      default-first-option
      placeholder="GitLab OAuth Application Client ID"
      style="width: 100%; margin-bottom: 8px"
      @update:model-value="onClientIdInput"
    >
      <el-option v-for="id in cachedClientIds" :key="id" :label="id" :value="id" />
    </el-select>

    <!-- 授权状态行 -->
    <div class="gl-auth-row">
      <el-tag v-if="isAuthorized" type="success" size="small" style="margin-right: 6px">
        <el-icon style="vertical-align: -1px"><Check /></el-icon>
        已授权
      </el-tag>
      <el-tag v-else type="info" size="small" style="margin-right: 6px">未授权</el-tag>

      <el-button
        :type="isAuthorized ? 'default' : 'primary'"
        :loading="loading"
        size="small"
        @click="authorize"
      >{{ isAuthorized ? '重新授权' : '授权 GitLab' }}</el-button>

      <el-button v-if="isAuthorized" size="small" plain @click="clearToken">清除授权</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { ElMessage } from 'element-plus';
import { Check } from '@element-plus/icons-vue';
import { loadRememberedForm, saveRememberedForm, clearRememberedForm } from '@/utils/persist';
import { toFormUrlEncoded } from '@/utils/form';
import request from '@/api/request';
import type {
  OAuthTokenRequestParams,
  OAuthTokenResponse,
  OAuthRefreshTokenRequestParams,
  OAuthStoredToken,
} from '@/types/oauth';
import type { DeepLinkPayload } from '@/types/deeplink';

// ── 公共存储 key，与 projectV2 完全共享 ──────────────────
const TOKEN_KEY_PREFIX = 'projectV2.gitlabToken';
const CLIENT_IDS_KEY_PREFIX = 'projectV2.clientIds';

const props = withDefaults(
  defineProps<{
    /** GitLab 实例根地址，如 https://gitlab.com */
    gitlabUrl: string;
    /** 父组件当前是否可见；仅可见时才处理 deep link，防止多实例冲突 */
    visible?: boolean;
    /** v-model：当前有效 access token */
    modelValue?: string;
    /** v-model:clientId：外部双向绑定 clientId */
    clientId?: string;
  }>(),
  { visible: true, modelValue: '', clientId: '' }
);

const emit = defineEmits<{
  (e: 'update:modelValue', token: string): void;
  (e: 'update:clientId', id: string): void;
  /** 新 token 取得（浏览器回调 / refresh），父组件可借此触发后续操作 */
  (e: 'authorized', token: string): void;
}>();

const loading = ref(false);
const cachedClientIds = ref<string[]>([]);

// ── 内部 token（从 modelValue 同步，但也可独立持有） ──────
const internalToken = ref(props.modelValue ?? '');

watch(() => props.modelValue, v => { internalToken.value = v ?? ''; });

const isAuthorized = computed(() => !!internalToken.value);

// ── 辅助：规范化 base URL ────────────────────────────────
const base = computed(() => props.gitlabUrl.trim().replace(/\/+$/, ''));

// ── Client ID 历史 ────────────────────────────────────────
const loadClientIds = (): string[] => {
  if (!base.value) return [];
  try {
    const raw = localStorage.getItem(`${CLIENT_IDS_KEY_PREFIX}.${encodeURIComponent(base.value)}`);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
};

const saveClientId = (clientId: string) => {
  if (!base.value || !clientId) return;
  const ids = loadClientIds().filter(id => id !== clientId);
  ids.unshift(clientId);
  localStorage.setItem(
    `${CLIENT_IDS_KEY_PREFIX}.${encodeURIComponent(base.value)}`,
    JSON.stringify(ids.slice(0, 10))
  );
};

const refreshClientIds = () => {
  const ids = loadClientIds();
  cachedClientIds.value = ids;
  // 若外部没有填 clientId，自动预填最近使用
  if (ids.length > 0 && !props.clientId) {
    emit('update:clientId', ids[0]);
  }
};

const onClientIdInput = (val: string) => {
  emit('update:clientId', val);
};

// ── Token 缓存读写 ────────────────────────────────────────
const tokenKey = () => `${TOKEN_KEY_PREFIX}.${base.value}`;

const storeToken = (clientId: string, data: OAuthTokenResponse) => {
  const created = data.created_at ?? Math.floor(Date.now() / 1000);
  const stored: OAuthStoredToken = {
    base_url: base.value,
    client_id: clientId,
    access_token: data.access_token,
    token_type: data.token_type,
    expires_in: data.expires_in,
    created_at: created,
    expires_at: (created + data.expires_in) * 1000,
    refresh_token: data.refresh_token,
    scope: data.scope,
  };
  saveRememberedForm<OAuthStoredToken & Record<string, unknown>>(tokenKey(), true, stored as any);
  saveClientId(clientId);
  cachedClientIds.value = loadClientIds();
};

const loadCachedToken = (): OAuthStoredToken | null => {
  if (!base.value) return null;
  const saved = loadRememberedForm<OAuthStoredToken & Record<string, unknown>>(tokenKey());
  const token = saved.data as Partial<OAuthStoredToken>;
  if (!token?.access_token) return null;
  return token as OAuthStoredToken;
};

// ── 自动加载（base 变化时或组件挂载时） ──────────────────
const tryAutoLoad = () => {
  if (!base.value) return;
  refreshClientIds();
  const token = loadCachedToken();
  if (!token) return;

  // 已过期但有 refresh_token，延迟 refresh（不阻塞挂载）
  if (Date.now() >= (token.expires_at ?? 0) - 5000) {
    if (token.refresh_token && props.clientId) {
      doRefresh(token.refresh_token, props.clientId);
    }
    return;
  }

  // 未过期，直接恢复
  if (token.client_id) emit('update:clientId', token.client_id);
  setToken(token.access_token);
};

const setToken = (token: string) => {
  internalToken.value = token;
  emit('update:modelValue', token);
};

// ── OAuth 流程 ────────────────────────────────────────────
const openOAuthBrowser = (clientId: string) => {
  const authUrl = new URL(`${base.value}/oauth/authorize`);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', 'fastops://oauth/gitlab');
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('state', Math.random().toString(36).substring(2));
  authUrl.searchParams.set('scope', 'api');
  if (window.electronAPI?.openExternal) {
    window.electronAPI.openExternal(authUrl.toString());
  } else {
    ElMessage.error('需要在 Electron 环境中运行');
  }
};

const doRefresh = (refreshToken: string, clientId: string) => {
  loading.value = true;
  const params = toFormUrlEncoded({
    client_id: clientId,
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  } as unknown as Record<string, string | number | boolean>);

  ;(request as any)
    .post(`${base.value}/oauth/token`, params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', token: '' },
      transformResponse: [(data: any) => {
        try { return { code: 200, data: typeof data === 'string' ? JSON.parse(data) : data }; }
        catch { return { code: 200, data }; }
      }],
    })
    .then((data: OAuthTokenResponse) => {
      storeToken(clientId, data);
      setToken(data.access_token);
      emit('authorized', data.access_token);
    })
    .catch(() => openOAuthBrowser(clientId))
    .finally(() => { loading.value = false; });
};

const authorize = () => {
  if (!base.value) { ElMessage.warning('请先填写 GitLab 地址'); return; }
  const clientId = (props.clientId || '').trim();
  if (!clientId) { ElMessage.warning('请填写 Client ID'); return; }

  const cached = loadCachedToken();
  const matchCached = cached?.client_id === clientId ? cached : null;

  // 未过期直接复用
  if (matchCached && Date.now() < (matchCached.expires_at ?? 0) - 5000) {
    setToken(matchCached.access_token);
    emit('authorized', matchCached.access_token);
    return;
  }

  // 尝试 refresh
  if (matchCached?.refresh_token) {
    doRefresh(matchCached.refresh_token, clientId);
    return;
  }

  openOAuthBrowser(clientId);
};

const clearToken = () => {
  internalToken.value = '';
  emit('update:modelValue', '');
  clearRememberedForm(tokenKey());
};

// ── Deep Link 回调 ────────────────────────────────────────
const handleDeepLink = (payload: DeepLinkPayload) => {
  if (!props.visible) return;
  if (payload.path !== 'oauth/gitlab') return;
  const code = payload.query?.code;
  if (!code) return;
  if (!base.value) return;
  const clientId = (props.clientId || '').trim();
  if (!clientId) return;

  const paramsObj: OAuthTokenRequestParams = {
    client_id: clientId,
    code,
    grant_type: 'authorization_code',
    redirect_uri: 'fastops://oauth/gitlab',
  };

  loading.value = true;
  ;(request as any)
    .post(`${base.value}/oauth/token`,
      toFormUrlEncoded(paramsObj as unknown as Record<string, string | number | boolean>),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', token: '' },
        transformResponse: [(data: any) => {
          try { return { code: 200, data: typeof data === 'string' ? JSON.parse(data) : data }; }
          catch { return { code: 200, data }; }
        }],
      }
    )
    .then((data: OAuthTokenResponse) => {
      storeToken(clientId, data);
      setToken(data.access_token);
      emit('authorized', data.access_token);
      ElMessage.success('GitLab 授权成功');
    })
    .catch(() => ElMessage.error('获取 access_token 失败'))
    .finally(() => { loading.value = false; });
};

const onDeepLinkEvent = (e: Event) => handleDeepLink((e as CustomEvent<DeepLinkPayload>).detail);

onMounted(() => {
  window.addEventListener('fastops:deeplink', onDeepLinkEvent);
  if (window.__DEEPLINK_LAST__) {
    handleDeepLink(window.__DEEPLINK_LAST__);
    window.__DEEPLINK_LAST__ = undefined;
  }
  tryAutoLoad();
});

onUnmounted(() => {
  window.removeEventListener('fastops:deeplink', onDeepLinkEvent);
});

// base 变化时重新加载（如切换了 gitlabUrl）
watch(base, (v, old) => { if (v && v !== old) tryAutoLoad(); });

// ── 暴露工具方法供父组件使用 ─────────────────────────────
defineExpose({ tryAutoLoad, clearToken });
</script>

<style scoped lang="scss">
.gl-auth-panel {
  width: 100%;
}
.gl-auth-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
</style>
