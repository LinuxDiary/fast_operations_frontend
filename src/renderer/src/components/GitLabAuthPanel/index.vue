<template>
  <div class="gl-auth-panel">

    <!-- URL 输入区（仅 gitlabUrl prop 为空时显示） -->
    <template v-if="!props.gitlabUrl">
      <!-- 有已发现的 base，但用户主动切换 -->
      <div v-if="showUrlInput" class="gl-url-row">
        <el-input
          v-model="internalBase"
          placeholder="GitLab 实例地址，例如 https://gitlab.com"
          clearable
          size="default"
          style="flex: 1"
          @blur="onBaseInputBlur"
        >
          <template #prefix><el-icon><Connection /></el-icon></template>
        </el-input>
        <el-button size="default" @click="cancelSwitchAccount" v-if="lastSavedBase">取消</el-button>
      </div>

      <!-- 已有发现的 base，显示为只读信息行 -->
      <div v-else-if="internalBase" class="gl-base-info">
        <el-icon size="14" style="color:var(--el-text-color-secondary)"><Connection /></el-icon>
        <span class="gl-base-info__url" :title="internalBase">{{ internalBase }}</span>
        <el-button link size="small" @click="switchAccount">切换账号</el-button>
      </div>

      <!-- 完全没有 base 时，提示输入 -->
      <div v-else class="gl-url-row">
        <el-input
          v-model="internalBase"
          placeholder="GitLab 实例地址，例如 https://gitlab.com"
          clearable
          style="flex: 1"
          @blur="onBaseInputBlur"
        >
          <template #prefix><el-icon><Connection /></el-icon></template>
        </el-input>
      </div>
    </template>

    <!-- Client ID（已授权时折叠；未授权且有 base 时显示） -->
    <template v-if="!isAuthorized && base">
      <el-select
        :model-value="clientId"
        filterable
        allow-create
        default-first-option
        placeholder="GitLab OAuth Application Client ID"
        style="width: 100%; margin-bottom: 8px; margin-top: 8px"
        @update:model-value="onClientIdInput"
      >
        <el-option v-for="id in cachedClientIds" :key="id" :label="id" :value="id" />
      </el-select>
    </template>

    <!-- 授权状态行 -->
    <div class="gl-auth-row" v-if="base">
      <el-tag v-if="isAuthorized" type="success" size="small">
        <el-icon style="vertical-align: -1px"><Check /></el-icon>
        已授权
      </el-tag>
      <el-tag v-else type="info" size="small">未授权</el-tag>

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
import { Check, Connection } from '@element-plus/icons-vue';
import { loadRememberedForm, saveRememberedForm, clearRememberedForm } from '@/utils/persist';
import { toFormUrlEncoded } from '@/utils/form';
import request from '@/api/request';
import type {
  OAuthTokenRequestParams,
  OAuthTokenResponse,
  OAuthStoredToken,
} from '@/types/oauth';
import type { DeepLinkPayload } from '@/types/deeplink';

const TOKEN_KEY_PREFIX = 'projectV2.gitlabToken';
const CLIENT_IDS_KEY_PREFIX = 'projectV2.clientIds';
/** 记录上次成功授权的 GitLab 实例地址，跨组件实例复用 */
const LAST_BASE_KEY = 'projectV2.gitlabToken.lastBase';

const props = withDefaults(
  defineProps<{
    /** GitLab 实例根地址。可不传，组件会自动发现上次使用的地址 */
    gitlabUrl?: string;
    visible?: boolean;
    modelValue?: string;
    clientId?: string;
  }>(),
  { gitlabUrl: '', visible: true, modelValue: '', clientId: '' }
);

const emit = defineEmits<{
  (e: 'update:modelValue', token: string): void;
  (e: 'update:clientId', id: string): void;
  (e: 'authorized', token: string): void;
}>();

const loading = ref(false);
const cachedClientIds = ref<string[]>([]);

// 内部维护的 base URL（当 gitlabUrl prop 为空时使用）
const internalBase = ref('');
// 是否显示 URL 输入框（切换账号时用）
const showUrlInput = ref(false);
// 上次保存过的 base（用于"取消切换"恢复）
const lastSavedBase = ref('');

// 最终生效的 base：优先使用 prop，其次 internalBase
const base = computed(() => {
  const external = (props.gitlabUrl ?? '').trim().replace(/\/+$/, '');
  return external || internalBase.value.trim().replace(/\/+$/, '');
});

const internalToken = ref(props.modelValue ?? '');
watch(() => props.modelValue, v => { internalToken.value = v ?? ''; });
const isAuthorized = computed(() => !!internalToken.value);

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
  if (ids.length > 0 && !props.clientId) emit('update:clientId', ids[0]);
};

const onClientIdInput = (val: string) => emit('update:clientId', val);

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
  // 记录本次授权成功的 base，供下次自动发现
  localStorage.setItem(LAST_BASE_KEY, base.value);
  lastSavedBase.value = base.value;
};

const loadCachedToken = (): OAuthStoredToken | null => {
  if (!base.value) return null;
  const saved = loadRememberedForm<OAuthStoredToken & Record<string, unknown>>(tokenKey());
  const token = saved.data as Partial<OAuthStoredToken>;
  if (!token?.access_token) return null;
  return token as OAuthStoredToken;
};

// ── 自动发现上次使用的 base ───────────────────────────────
const discoverLastBase = () => {
  if (props.gitlabUrl) return; // 外部已传 URL，不需要自动发现
  const lastBase = localStorage.getItem(LAST_BASE_KEY);
  if (lastBase) {
    internalBase.value = lastBase;
    lastSavedBase.value = lastBase;
  } else {
    // 没有历史记录，直接显示输入框
    showUrlInput.value = true;
  }
};

// ── 自动加载 token ────────────────────────────────────────
const tryAutoLoad = () => {
  if (!base.value) return;
  refreshClientIds();
  const token = loadCachedToken();
  if (!token) return;

  if (Date.now() >= (token.expires_at ?? 0) - 5000) {
    if (token.refresh_token && props.clientId) doRefresh(token.refresh_token, props.clientId);
    return;
  }

  if (token.client_id) emit('update:clientId', token.client_id);
  setToken(token.access_token);
};

const setToken = (token: string) => {
  internalToken.value = token;
  emit('update:modelValue', token);
};

// ── 切换账号 UI ──────────────────────────────────────────
const switchAccount = () => {
  showUrlInput.value = true;
};

const cancelSwitchAccount = () => {
  showUrlInput.value = false;
  internalBase.value = lastSavedBase.value;
};

const onBaseInputBlur = () => {
  // 输入 base 后自动尝试加载历史 token
  if (internalBase.value) {
    showUrlInput.value = false;
    tryAutoLoad();
  }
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
  if (!base.value) { ElMessage.warning('请先填写 GitLab 实例地址'); return; }
  const clientId = (props.clientId || '').trim();
  if (!clientId) { ElMessage.warning('请填写 Client ID'); return; }

  const cached = loadCachedToken();
  const matchCached = cached?.client_id === clientId ? cached : null;

  if (matchCached && Date.now() < (matchCached.expires_at ?? 0) - 5000) {
    setToken(matchCached.access_token);
    emit('authorized', matchCached.access_token);
    return;
  }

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
  if (!code || !base.value) return;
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
  discoverLastBase();
  tryAutoLoad();
});

onUnmounted(() => {
  window.removeEventListener('fastops:deeplink', onDeepLinkEvent);
});

watch(base, (v, old) => { if (v && v !== old) tryAutoLoad(); });

defineExpose({ tryAutoLoad, clearToken, currentBase: base });
</script>

<style scoped lang="scss">
.gl-auth-panel {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.gl-url-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.gl-base-info {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  background: var(--el-fill-color-extra-light);
  border: 1px solid var(--el-border-color-light);
  border-radius: 6px;
  font-size: 12px;

  &__url {
    flex: 1;
    color: var(--el-text-color-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.gl-auth-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
</style>
