<template>
  <div class="gl-auth-panel">

    <template v-if="repoPicker">
      <el-form-item :label="repositoryLabel" :prop="repositoryProp || undefined">
        <el-select v-if="isAuthorized" v-model="repository" filterable remote clearable
          :remote-method="handleRepoSearch" :loading="repoLoading" placeholder="搜索或选择仓库" style="width: 100%"
          @visible-change="handleRepoDropdownVisibleChange" @change="onRepoChange">
          <el-option v-for="repo in repoOptions" :key="repo.value" :label="repo.label" :value="repo.value">
            <span style="font-size: 13px">{{ repo.label }}</span>
            <span style="font-size: 11px; color: #999; margin-left: 6px">{{ repo.value }}</span>
          </el-option>
        </el-select>
        <el-input v-else :model-value="repository" disabled placeholder="请先完成 GitLab 授权" />
      </el-form-item>
    </template>
    <el-form-item label="GitLab 授权">
      <template v-if="fixedProjectV2 && effectiveBase">
        <div class="gl-base-info">
          <el-icon size="13" style="color:var(--el-text-color-secondary)">
            <Connection />
          </el-icon>
          <span class="gl-base-info__url" :title="effectiveBase">{{ effectiveBase }}</span>
        </div>
      </template>
    </el-form-item>
    <!-- ══ autoDiscover 模式 ══════════════════════════════ -->
    <el-form-item>
      <template v-if="autoDiscover">

        <!-- 正常状态：有缓存地址，直接展示，不暴露输入框 -->
        <template v-if="!showSwitchForm && internalBase">
          <div class="gl-base-info">
            <el-icon size="13" style="color:var(--el-text-color-secondary)">
              <Connection />
            </el-icon>
            <span class="gl-base-info__url" :title="internalBase">{{ internalBase }}</span>
          </div>
          <div class="gl-auth-row">
            <el-tag v-if="isAuthorized" type="success" size="small">
              <div style="display:flex;align-items:center;gap:3px;white-space:nowrap">
                <el-icon>
                  <Check />
                </el-icon>已授权
              </div>
            </el-tag>
            <el-tag v-else type="info" size="small">未授权</el-tag>

            <el-button :type="isAuthorized ? 'default' : 'primary'" :loading="loading" size="small"
              @click="authorize">{{ isAuthorized ? '重新授权' : '授权 GitLab' }}</el-button>

            <el-button size="small" plain @click="enterSwitchMode">切换账号</el-button>
          </div>
        </template>

        <!-- 切换 / 首次使用：展示完整配置表单 -->
        <template v-else>
          <div class="gl-url-row">
            <el-input v-model="internalBase" placeholder="GitLab 实例地址，例如 https://gitlab.com" clearable style="flex: 1"
              @blur="onBaseInputBlur">
              <template #prefix><el-icon>
                  <Connection />
                </el-icon></template>
            </el-input>
            <el-button v-if="lastSavedBase" size="default" @click="cancelSwitchAccount">取消</el-button>
          </div>

          <el-select :model-value="clientId" filterable allow-create default-first-option
            placeholder="GitLab OAuth Application Client ID" style="width: 100%; margin-bottom: 8px"
            @update:model-value="onClientIdInput">
            <el-option v-for="id in cachedClientIds" :key="id" :label="id" :value="id" />
          </el-select>

          <div class="gl-auth-row">
            <el-button type="primary" :loading="loading" size="small" @click="authorize">
              授权 GitLab
            </el-button>
          </div>
        </template>

      </template>

      <!-- ══ 非 autoDiscover 模式（Workers / Amplify 等）══════ -->
      <template v-else>
        <el-select v-if="!fixedProjectV2 && !isAuthorized" :model-value="clientId" filterable allow-create
          default-first-option placeholder="GitLab OAuth Application Client ID"
          style="width: 100%; margin-bottom: 8px; margin-top: 6px" @update:model-value="onClientIdInput">
          <el-option v-for="id in cachedClientIds" :key="id" :label="id" :value="id" />
        </el-select>

        <div class="gl-auth-row">
          <el-tag v-if="isAuthorized" type="success" size="small">
            <div style="display:flex;align-items:center;gap:3px;white-space:nowrap">
              <el-icon>
                <Check />
              </el-icon>已授权
            </div>
          </el-tag>
          <el-tag v-else type="info" size="small">未授权</el-tag>

          <el-button :type="isAuthorized ? 'default' : 'primary'" :loading="loading" size="small" @click="authorize">{{
            isAuthorized ? '重新授权' : '授权 GitLab' }}</el-button>

          <el-button v-if="isAuthorized" size="small" plain @click="clearToken">清除授权</el-button>
        </div>
      </template>
    </el-form-item>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { ElMessage } from 'element-plus';
import { Check, Connection } from '@element-plus/icons-vue';
import { loadRememberedForm, saveRememberedForm, clearRememberedForm } from '@/utils/persist';
import { toFormUrlEncoded } from '@/utils/form';
import type { OAuthTokenResponse, OAuthStoredToken } from '@/types/oauth';
import type { DeepLinkPayload } from '@/types/deeplink';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';

const TOKEN_KEY_PREFIX = 'projectV2.gitlabToken';
const CLIENT_IDS_KEY_PREFIX = 'projectV2.clientIds';
/** 记录上次成功授权的 GitLab 实例地址（origin only），供 autoDiscover 模式使用 */
const LAST_BASE_KEY = 'projectV2.gitlabToken.lastBase';

const FIXED_GITLAB_BASE = 'https://team.superbullb.com';
const FIXED_GITLAB_CLIENT_ID = '439710e142a3213f6238dd903c75daac7da6ec181e0c801c2e62a8339332cba4';

const props = withDefaults(
  defineProps<{
    /** GitLab 实例根地址，由父组件传入（Workers / Amplify 等场景） */
    gitlabUrl?: string;
    /**
     * 开启后自动从 localStorage 发现上次账号并静默恢复。
     * 仅在无需提前填写仓库地址的场景开启（如 StepProject 添加 GitLab 对话框）。
     */
    autoDiscover?: boolean;
    visible?: boolean;
    modelValue?: string;
    clientId?: string;
    fixedProjectV2?: boolean;
    repoPicker?: boolean;
    repositoryProp?: string;
    repositoryLabel?: string;
  }>(),
  {
    gitlabUrl: '',
    autoDiscover: false,
    visible: true,
    modelValue: '',
    clientId: '',
    fixedProjectV2: true,
    repoPicker: true,
    repositoryProp: '',
    repositoryLabel: '仓库地址',
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', token: string): void;
  (e: 'update:clientId', id: string): void;
  (e: 'authorized', token: string): void;
  (e: 'onRepoChange', repo: string): void;
}>();
const onRepoChange = (repo: string) => {
  emit('onRepoChange', repo);
};
const repository = defineModel<string>('repository', { default: '' });

const loading = ref(false);
const cachedClientIds = ref<string[]>([]);
const repoLoading = ref(false);
const repoOptions = ref<Array<{ label: string; value: string }>>([]);
const lastRepoQuery = ref('');
const repoFetchSeq = ref(0);

// autoDiscover 内部状态
const internalBase = ref('');
const lastSavedBase = ref('');
/** true = 显示完整配置表单（切换账号或首次使用） */
const showSwitchForm = ref(false);

const internalToken = ref(props.modelValue ?? '');
watch(() => props.modelValue, v => { internalToken.value = v ?? ''; });
const isAuthorized = computed(() => !!internalToken.value);

// 最终生效的 base：外部 prop 优先，autoDiscover 时回退到 internalBase
const base = computed(() => {
  if (props.fixedProjectV2) return FIXED_GITLAB_BASE;
  const external = (props.gitlabUrl ?? '').trim().replace(/\/+$/, '');
  return external || (props.autoDiscover ? internalBase.value.trim().replace(/\/+$/, '') : '');
});

const effectiveBase = computed(() => (base.value ? base.value.trim().replace(/\/+$/, '') : ''));
const effectiveClientId = computed(() => {
  if (props.fixedProjectV2) return FIXED_GITLAB_CLIENT_ID;
  return (props.clientId || cachedClientIds.value[0] || '').trim();
});

// ── Client ID 历史 ────────────────────────────────────────
const loadClientIds = (): string[] => {
  if (!base.value) return [];
  try {
    const raw = localStorage.getItem(`${CLIENT_IDS_KEY_PREFIX}.${encodeURIComponent(base.value)}`);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
};

const saveClientId = (id: string) => {
  if (!base.value || !id) return;
  const ids = loadClientIds().filter(i => i !== id);
  ids.unshift(id);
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
  saveRememberedForm<OAuthStoredToken & Record<string, unknown>>(
    tokenKey(),
    true,
    stored as OAuthStoredToken & Record<string, unknown>,
  );
  saveClientId(clientId);
  cachedClientIds.value = loadClientIds();
  // 只存 origin，防止路径污染
  if (props.autoDiscover) {
    try {
      const origin = new URL(base.value).origin;
      localStorage.setItem(LAST_BASE_KEY, origin);
      lastSavedBase.value = origin;
    } catch { /* 无效 URL 不写入 */ }
  }
};

const loadCachedToken = (): OAuthStoredToken | null => {
  if (!base.value) return null;
  const saved = loadRememberedForm<OAuthStoredToken & Record<string, unknown>>(tokenKey());
  const token = saved.data as Partial<OAuthStoredToken>;
  if (!token?.access_token) return null;
  return token as OAuthStoredToken;
};

// ── autoDiscover：从 localStorage 静默恢复上次账号 ─────────
const discoverLastBase = () => {
  if (!props.autoDiscover) return;
  const lastBase = localStorage.getItem(LAST_BASE_KEY);
  if (!lastBase) {
    // 首次使用，直接展示表单
    showSwitchForm.value = true;
    return;
  }
  // 旧版 bug 可能存了完整 repo URL，取 origin 规范化
  try {
    const origin = new URL(lastBase).origin;
    internalBase.value = origin;
    lastSavedBase.value = origin;
    showSwitchForm.value = false; // 有缓存，正常状态
  } catch {
    showSwitchForm.value = true;
  }
};

// ── 自动加载 token ────────────────────────────────────────
const tryAutoLoad = () => {
  if (!base.value) return;
  refreshClientIds();
  const token = loadCachedToken();
  if (!token) return;

  // 用 token 里存的 client_id，mount 时 props.clientId 可能还是空
  const clientId = token.client_id || props.clientId || cachedClientIds.value[0] || '';

  if (Date.now() >= (token.expires_at ?? 0) - 5000) {
    if (token.refresh_token && clientId) doRefresh(token.refresh_token, clientId);
    return;
  }

  if (clientId) emit('update:clientId', clientId);
  setToken(token.access_token);
  // 静默恢复时也通知父组件 authorized，触发仓库加载等后续动作
  emit('authorized', token.access_token);
};

const setToken = (token: string) => {
  internalToken.value = token;
  emit('update:modelValue', token);
};

// ── 切换账号 ─────────────────────────────────────────────
const enterSwitchMode = () => {
  showSwitchForm.value = true;
  // 清除当前 token，等重新授权
  internalToken.value = '';
  emit('update:modelValue', '');
};

const cancelSwitchAccount = () => {
  showSwitchForm.value = false;
  internalBase.value = lastSavedBase.value;
  tryAutoLoad(); // 恢复原账号的 token
};

const onBaseInputBlur = () => {
  if (!internalBase.value) return;
  // 用户可能粘贴了完整 repo URL，规范化为 origin
  try {
    internalBase.value = new URL(internalBase.value.trim()).origin;
  } catch { /* 保持原值 */ }
};

// ── OAuth 流程 ────────────────────────────────────────────
const openOAuthBrowser = (clientId: string) => {
  const authUrl = new URL(`${effectiveBase.value}/oauth/authorize`);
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

const parseOAuthTokenResponse = (raw: unknown): OAuthTokenResponse => {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return {
    access_token: typeof obj.access_token === 'string' ? obj.access_token : '',
    token_type: typeof obj.token_type === 'string' ? obj.token_type : 'Bearer',
    expires_in: typeof obj.expires_in === 'number' ? obj.expires_in : 0,
    refresh_token: typeof obj.refresh_token === 'string' ? obj.refresh_token : undefined,
    scope: typeof obj.scope === 'string' ? obj.scope : undefined,
    created_at: typeof obj.created_at === 'number' ? obj.created_at : undefined,
  };
};

const requestOAuthToken = async (params: Record<string, string | number | boolean>): Promise<OAuthTokenResponse> => {
  const res = await fetch(`${effectiveBase.value}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: toFormUrlEncoded(params),
  });
  if (!res.ok) throw new Error('OAuth token 请求失败');
  const json = (await res.json()) as unknown;
  return parseOAuthTokenResponse(json);
};

const doRefresh = (refreshToken: string, clientId: string) => {
  loading.value = true;
  requestOAuthToken({
    client_id: clientId,
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  })
    .then((data) => {
      storeToken(clientId, data);
      setToken(data.access_token);
      emit('authorized', data.access_token);
    })
    .catch(() => openOAuthBrowser(clientId))
    .finally(() => { loading.value = false; });
};

const authorize = () => {
  if (!base.value) {
    ElMessage.warning(props.autoDiscover ? '请先填写 GitLab 实例地址' : '请先填写 GitLab 仓库地址');
    return;
  }

  const clientId = effectiveClientId.value;

  // 没有 Client ID：正常态下自动切换到配置表单让用户填写
  if (!clientId) {
    if (props.autoDiscover && !showSwitchForm.value) {
      showSwitchForm.value = true;
      ElMessage.info('请填写 Client ID 后再授权');
    } else {
      ElMessage.warning('请填写 Client ID');
    }
    return;
  }

  if (!props.clientId) emit('update:clientId', clientId);

  // 已授权时点"重新授权"：直接走浏览器授权，不复用缓存
  if (isAuthorized.value) {
    openOAuthBrowser(clientId);
    return;
  }

  const cached = loadCachedToken();
  const matchCached = cached?.client_id === clientId ? cached : null;

  if (matchCached && Date.now() < (matchCached.expires_at ?? 0) - 5000) {
    // token 仍然有效，静默恢复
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
  const clientId = effectiveClientId.value;
  if (!clientId) return;

  loading.value = true;
  requestOAuthToken({
    client_id: clientId,
    code,
    grant_type: 'authorization_code',
    redirect_uri: 'fastops://oauth/gitlab',
  })
    .then((data) => {
      storeToken(clientId, data);
      setToken(data.access_token);
      emit('authorized', data.access_token);
      if (props.autoDiscover) showSwitchForm.value = false;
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
  discoverLastBase(); // 从缓存恢复 base，仅 autoDiscover 时生效
  tryAutoLoad();      // 从缓存恢复 token
});

onUnmounted(() => {
  window.removeEventListener('fastops:deeplink', onDeepLinkEvent);
});

watch(base, (v, old) => { if (v && v !== old) tryAutoLoad(); });

defineExpose({ tryAutoLoad, clearToken, currentBase: base });

const handleRepoDropdownVisibleChange = (visible: boolean) => {
  if (!visible) return;
  if (!isAuthorized.value) return;
  if (repoOptions.value.length > 0) return;
  void fetchRepoOptions('');
};

const handleRepoSearch = (query: string) => {
  lastRepoQuery.value = query;
  void fetchRepoOptions(query);
};

const fetchRepoOptions = async (query: string) => {
  if (!effectiveBase.value || !internalToken.value) return;
  const seq = ++repoFetchSeq.value;
  repoLoading.value = true;
  try {
    const url = `${effectiveBase.value}/api/v4/projects`;
    const params: Record<string, string | number | boolean> = {
      membership: true,
      simple: true,
      order_by: 'last_activity_at',
      per_page: 100,
    };
    const q = String(query || '').trim();
    if (q) params.search = q;
    const data = await gitlabGetJsonWithFallback<Array<{ name_with_namespace: string; http_url_to_repo: string }>>(
      url,
      internalToken.value,
      params,
    );
    if (seq !== repoFetchSeq.value) return;
    repoOptions.value = data
      .filter((p) => typeof p?.http_url_to_repo === 'string')
      .map((p) => ({
        label: p.name_with_namespace || p.http_url_to_repo,
        value: p.http_url_to_repo,
      }));
  } catch {
    if (seq !== repoFetchSeq.value) return;
    repoOptions.value = [];
  } finally {
    if (seq === repoFetchSeq.value) repoLoading.value = false;
  }
};

watch(
  () => isAuthorized.value,
  (ok) => {
    if (!ok) {
      repoOptions.value = [];
      repoLoading.value = false;
      lastRepoQuery.value = '';
      return;
    }
    if (!props.repoPicker) return;
    void fetchRepoOptions(lastRepoQuery.value);
  },
);

watch(
  () => effectiveBase.value,
  () => {
    repoFetchSeq.value++;
    repoOptions.value = [];
    repoLoading.value = false;
    lastRepoQuery.value = '';
  },
);
</script>

<style scoped lang="scss">
.gl-auth-panel {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0;
}

.gl-url-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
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
  margin-bottom: 6px;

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
