<template>
  <div class="edit-window">
    <div v-loading="fetchLoading" class="form-scroll">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" class="form-body">
        <!-- 基础信息 -->
        <el-divider content-position="left">基础信息</el-divider>

        <el-form-item label="项目名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入项目名称" />
        </el-form-item>

        <el-form-item label="标签">
          <TagSelector v-model="form.tags" type="template" style="width: 100%" />
        </el-form-item>

        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入项目描述" />
        </el-form-item>

        <el-form-item label="服务器">
          <selectHost v-model="form.hosts" placeholder="请选择服务器" style="width: 100%" />
        </el-form-item>

        <el-form-item label="云主机">
          <selectCloudHost v-model="form.cloud_hosts" placeholder="请选择云主机" style="width: 100%" />
        </el-form-item>

        <el-form-item label="资源配置">
          <ResourceConfig
            :model-value="form.resource_mapping"
            @change="form.resource_mapping = [...$event]"
          />
        </el-form-item>

        <!-- Git 仓库 -->
        <el-divider content-position="left">Git 仓库</el-divider>

        <el-form-item label="仓库地址" prop="gitRepo.repository">
          <el-select
            v-if="repoOptions.length > 0"
            v-model="form.gitRepo.repository"
            filterable
            allow-create
            default-first-option
            placeholder="搜索或输入仓库地址"
            style="width: 100%"
            :loading="repoLoading"
            @change="handleRepositoryChange(form.gitRepo.repository)"
          >
            <el-option
              v-for="repo in repoOptions"
              :key="repo.value"
              :label="repo.label"
              :value="repo.value"
            >
              <span style="font-size: 13px">{{ repo.label }}</span>
              <span style="font-size: 11px; color: #999; margin-left: 6px">{{ repo.value }}</span>
            </el-option>
          </el-select>
          <el-input
            v-else
            v-model="form.gitRepo.repository"
            placeholder="如：https://gitlab.example.com/group/repo（授权后可从下拉选择）"
            clearable
            @change="handleRepositoryChange"
          />
        </el-form-item>

        <el-form-item label="GitLab 地址">
          <el-input
            v-model="form.gitlabUrl"
            placeholder="如：https://gitlab.example.com（从仓库地址自动提取）"
            clearable
          />
        </el-form-item>

        <el-form-item label="Client ID">
          <el-select
            v-model="form.clientId"
            filterable
            allow-create
            default-first-option
            placeholder="GitLab OAuth Application Client ID"
            style="width: 100%"
          >
            <el-option
              v-for="id in cachedClientIds"
              :key="id"
              :label="id"
              :value="id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="授权状态">
          <div class="oauth-row">
            <el-tag v-if="accessToken" type="success" style="margin-right: 8px;">
              <div style="display: flex; align-items: center;">
                <el-icon><Check /></el-icon>
                <span style="margin-left: 4px">已授权</span>
              </div>
            </el-tag>
            <el-button
              :type="accessToken ? 'default' : 'primary'"
              :loading="oauthLoading"
              @click="handleAuthorize"
            >
              {{ accessToken ? '重新授权' : '授权 GitLab' }}
            </el-button>
            <el-button v-if="accessToken" type="default" plain @click="handleClearToken">清除授权</el-button>
          </div>
        </el-form-item>

        <el-form-item label="分支">
          <el-select
            v-model="form.gitRepo.branch"
            placeholder="请先完成授权"
            :disabled="!accessToken"
            filterable
            style="width: 100%"
          >
            <el-option v-for="b in branches" :key="b" :label="b" :value="b" />
          </el-select>
          <el-button
            v-if="accessToken"
            link
            type="primary"
            style="margin-left: 8px; white-space: nowrap"
            :loading="branchLoading"
            @click="fetchBranches"
          >
            刷新
          </el-button>
        </el-form-item>

        <el-form-item label="扫描正则">
          <el-input v-model="form.gitRepo.scan_regex" placeholder="可选，正则表达式" clearable />
        </el-form-item>
      </el-form>
    </div>

    <div class="form-footer">
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary" :loading="submitLoading" @click="handleSubmit">保存</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Check } from '@element-plus/icons-vue';
import { project } from '@/api';
import TagSelector from '@/components/TagSelector/index.vue';
import selectHost from '@/components/selectHost/index.vue';
import selectCloudHost from '@/components/selectCloudHost/index.vue';
import ResourceConfig from '@/views/templateManagement/components/resourceConfig/index.vue';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';
import { loadRememberedForm, saveRememberedForm } from '@/utils/persist';
import { toFormUrlEncoded } from '@/utils/form';
import request from '@/api/request';
import { windowCommunication } from '@/utils/windowCommunication';
import type { OAuthTokenRequestParams, OAuthTokenResponse, OAuthStoredToken } from '@/types/oauth';
import type { DeepLinkPayload } from '@/types/deeplink';

// 兼容 detail/index.vue 透传的 props
const props = withDefaults(
  defineProps<{
    projectId?: string | number;
    scriptId?: string | number;
    windowId?: string | number;
    useDialog?: boolean;
  }>(),
  { useDialog: false }
);

const route = useRoute();

const formRef = ref();
const submitLoading = ref(false);
const fetchLoading = ref(false);
const oauthLoading = ref(false);
const branchLoading = ref(false);
const accessToken = ref('');
const branches = ref<string[]>([]);
const repoOptions = ref<{ label: string; value: string }[]>([]);
const repoLoading = ref(false);

// 是否编辑模式（由 URL 参数 id 决定）
const editId = ref<string | number>('');
const isEdit = ref(false);

const TOKEN_STORAGE_KEY = 'projectV2.gitlabToken';
const CLIENT_IDS_KEY = 'projectV2.clientIds';

const cachedClientIds = ref<string[]>([]);

function loadClientIds(base: string): string[] {
  try {
    const raw = localStorage.getItem(`${CLIENT_IDS_KEY}.${encodeURIComponent(base)}`);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveClientId(base: string, clientId: string) {
  if (!base || !clientId) return;
  const ids = loadClientIds(base).filter(id => id !== clientId);
  ids.unshift(clientId);
  localStorage.setItem(`${CLIENT_IDS_KEY}.${encodeURIComponent(base)}`, JSON.stringify(ids.slice(0, 10)));
}

const defaultForm = () => ({
  name: '',
  tags: [] as string[],
  description: '',
  hosts: [] as number[],
  cloud_hosts: [] as number[],
  resource_mapping: [] as any[],
  gitlabUrl: '',
  clientId: '',
  gitRepo: {
    repository: '',
    branch: '',
    scan_regex: '',
  },
});

const form = reactive(defaultForm());

const rules = {
  name: [{ required: true, message: '请输入项目名称', trigger: 'blur' }],
};

const refreshClientIds = (base: string) => {
  const ids = loadClientIds(base.trim().replace(/\/+$/, ''));
  cachedClientIds.value = ids;
  if (ids.length > 0 && !form.clientId) {
    form.clientId = ids[0];
  }
};

const handleRepositoryChange = (val: string) => {
  try {
    const url = new URL(val.trim());
    form.gitlabUrl = url.origin;
    refreshClientIds(url.origin);
  } catch { /* 非法 URL 忽略 */ }
  if (accessToken.value) {
    form.gitRepo.branch = '';
    fetchBranches();
  }
};

const loadCachedToken = () => {
  const base = (form.gitlabUrl || '').trim().replace(/\/+$/, '');
  if (!base) return;
  const saved = loadRememberedForm<OAuthStoredToken & Record<string, unknown>>(`${TOKEN_STORAGE_KEY}.${base}`);
  const token = saved.data as Partial<OAuthStoredToken>;
  if (token?.access_token && token.expires_at && Date.now() < token.expires_at - 5000) {
    accessToken.value = token.access_token;
    if (!form.clientId && token.client_id) form.clientId = token.client_id;
    fetchRepos();
    fetchBranches();
  }
};

// 新建时：扫描所有已缓存 token，使用最近有效的授权
const autoLoadLastToken = () => {
  let best: (Partial<OAuthStoredToken> & { _base: string }) | null = null;

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(`${TOKEN_STORAGE_KEY}.`)) continue;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as { data?: Partial<OAuthStoredToken> };
      const token = parsed?.data;
      if (!token?.access_token || !token.expires_at) continue;
      if (Date.now() >= token.expires_at - 5000) continue;
      if (!best || (token.created_at ?? 0) > (best.created_at ?? 0)) {
        best = { ...token, _base: token.base_url ?? key.slice(`${TOKEN_STORAGE_KEY}.`.length) };
      }
    } catch { /* 数据损坏则跳过 */ }
  }

  if (!best) return;

  form.gitlabUrl = best._base;
  if (best.client_id) form.clientId = best.client_id;
  accessToken.value = best.access_token!;
  refreshClientIds(best._base);
  fetchRepos();
};

const handleAuthorize = () => {
  const base = (form.gitlabUrl || '').trim().replace(/\/+$/, '');
  const clientId = (form.clientId || '').trim();

  if (!base) { ElMessage.warning('请先填写 GitLab 地址'); return; }
  if (!clientId) { ElMessage.warning('请填写 Client ID'); return; }

  const saved = loadRememberedForm<OAuthStoredToken & Record<string, unknown>>(`${TOKEN_STORAGE_KEY}.${base}`);
  const token = saved.data as Partial<OAuthStoredToken>;
  const match = token?.base_url === base && token?.client_id === clientId ? (token as OAuthStoredToken) : undefined;
  const valid = match ? Date.now() < match.expires_at - 5000 : false;

  if (match && valid) {
    accessToken.value = match.access_token;
    fetchRepos();
    fetchBranches();
    return;
  }

  if (match?.refresh_token) {
    oauthLoading.value = true;
    const params = toFormUrlEncoded({ client_id: clientId, grant_type: 'refresh_token', refresh_token: match.refresh_token } as unknown as Record<string, string | number | boolean>);
    (request as any)
      .post(`${base}/oauth/token`, params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', token: '' },
        transformResponse: [(data: any) => {
          try { return { code: 200, data: typeof data === 'string' ? JSON.parse(data) : data }; }
          catch { return { code: 200, data }; }
        }],
      })
      .then((data: OAuthTokenResponse) => {
        storeToken(base, clientId, data);
        accessToken.value = data.access_token;
        fetchRepos();
        fetchBranches();
      })
      .catch(() => openOAuthBrowser(base, clientId))
      .finally(() => { oauthLoading.value = false; });
    return;
  }

  openOAuthBrowser(base, clientId);
  oauthLoading.value = false;
};

const openOAuthBrowser = (base: string, clientId: string) => {
  const authUrl = new URL(`${base}/oauth/authorize`);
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

const handleDeepLink = (payload: DeepLinkPayload) => {
  if (payload.path !== 'oauth/gitlab') return;
  const code = payload.query?.code;
  if (!code) return;

  const base = (form.gitlabUrl || '').trim().replace(/\/+$/, '');
  const clientId = (form.clientId || '').trim();
  if (!base || !clientId) return;

  const paramsObj: OAuthTokenRequestParams = {
    client_id: clientId,
    code,
    grant_type: 'authorization_code',
    redirect_uri: 'fastops://oauth/gitlab',
  };
  const parameters = toFormUrlEncoded(paramsObj as unknown as Record<string, string | number | boolean>);

  oauthLoading.value = true;
  ;(request as any)
    .post(`${base}/oauth/token`, parameters, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', token: '' },
      transformResponse: [(data: any) => {
        try { return { code: 200, data: typeof data === 'string' ? JSON.parse(data) : data }; }
        catch { return { code: 200, data }; }
      }],
    })
    .then((data: OAuthTokenResponse) => {
      storeToken(base, clientId, data);
      accessToken.value = data.access_token;
      fetchRepos();
      fetchBranches();
      ElMessage.success('GitLab 授权成功');
    })
    .catch(() => ElMessage.error('获取 access_token 失败'))
    .finally(() => { oauthLoading.value = false; });
};

const storeToken = (base: string, clientId: string, data: OAuthTokenResponse) => {
  const created = data.created_at ?? Math.floor(Date.now() / 1000);
  const stored: OAuthStoredToken = {
    base_url: base,
    client_id: clientId,
    access_token: data.access_token,
    token_type: data.token_type,
    expires_in: data.expires_in,
    created_at: created,
    expires_at: (created + data.expires_in) * 1000,
    refresh_token: data.refresh_token,
    scope: data.scope,
  };
  saveRememberedForm<OAuthStoredToken & Record<string, unknown>>(`${TOKEN_STORAGE_KEY}.${base}`, true, stored as any);
  saveClientId(base, clientId);
  cachedClientIds.value = loadClientIds(base);
};

const handleClearToken = () => {
  accessToken.value = '';
  branches.value = [];
  repoOptions.value = [];
  form.gitRepo.branch = '';
};

const fetchRepos = async () => {
  const base = (form.gitlabUrl || '').trim().replace(/\/+$/, '');
  if (!base || !accessToken.value) return;
  repoLoading.value = true;
  try {
    const url = `${base}/api/v4/projects?membership=true&simple=true&order_by=last_activity_at&per_page=100`;
    const data = await gitlabGetJsonWithFallback<{ name_with_namespace: string; http_url_to_repo: string }[]>(
      url,
      accessToken.value,
      {},
    );
    repoOptions.value = data.map(p => ({
      label: p.name_with_namespace,
      value: p.http_url_to_repo,
    }));
  } catch {
    repoOptions.value = [];
  } finally {
    repoLoading.value = false;
  }
};

const fetchBranches = async () => {
  const base = (form.gitlabUrl || '').trim().replace(/\/+$/, '');
  const repo = (form.gitRepo.repository || '').trim();
  if (!base || !repo || !accessToken.value) return;

  let projectPath = '';
  try {
    const repoUrl = new URL(repo);
    projectPath = repoUrl.pathname.replace(/^\//, '').replace(/\.git$/, '');
  } catch {
    ElMessage.warning('无法解析仓库地址');
    return;
  }

  branchLoading.value = true;
  try {
    const encodedPath = encodeURIComponent(projectPath);
    const url = `${base}/api/v4/projects/${encodedPath}/repository/branches`;
    const data = await gitlabGetJsonWithFallback<{ name: string }[]>(url, accessToken.value, { per_page: 100 });
    branches.value = data.map(b => b.name);
  } catch {
    ElMessage.error('拉取分支列表失败，请检查仓库地址和授权');
  } finally {
    branchLoading.value = false;
  }
};

const handleSubmit = async () => {
  await formRef.value?.validate();

  submitLoading.value = true;
  try {
    const payload: any = {
      name: form.name,
      tags: form.tags ?? [],
      description: form.description ?? '',
      hosts: form.hosts ?? [],
      cloud_hosts: form.cloud_hosts ?? [],
      resource_mapping: form.resource_mapping ?? [],
      config: [],
      params: [],
      form_str: '',
      script_groups: [],
    };

    if (form.gitRepo.repository) {
      payload.git_repo = {
        repository: form.gitRepo.repository,
        branch: form.gitRepo.branch,
        authorization: accessToken.value || '',
        scan_regex: form.gitRepo.scan_regex || undefined,
      };
    }

    if (isEdit.value) {
      await project.update({ id: editId.value as string, ...payload });
      ElMessage.success('修改成功');
    } else {
      await project.create(payload);
      ElMessage.success('创建成功');
    }

    // 通知主窗口刷新列表
    windowCommunication.sendOperationComplete('main', 'project-v2-save', true, {
      operation: isEdit.value ? 'update' : 'create',
    });

    // 关闭当前窗口
    closeCurrentWindow();
  } finally {
    submitLoading.value = false;
  }
};

const handleClose = () => {
  closeCurrentWindow();
};

const closeCurrentWindow = () => {
  if ((window as any).electronAPI?.closeCurrentWindow) {
    (window as any).electronAPI.closeCurrentWindow();
  } else if ((window as any).electronAPI?.close) {
    (window as any).electronAPI.close();
  }
};

// 用具名函数引用，保证 removeEventListener 能精准移除自己的监听器
const onDeepLinkEvent = (e: Event) =>
  handleDeepLink((e as CustomEvent<DeepLinkPayload>).detail);

onMounted(async () => {
  window.addEventListener('fastops:deeplink', onDeepLinkEvent);
  if (window.__DEEPLINK_LAST__) {
    handleDeepLink(window.__DEEPLINK_LAST__);
    window.__DEEPLINK_LAST__ = undefined;
  }

  // 从 URL query 或 props 读取 project id
  const idFromQuery = route.query.id as string;
  const id = idFromQuery || String(props.projectId ?? '');

  if (id) {
    // 编辑模式：拉取项目详情
    isEdit.value = true;
    editId.value = id;
    fetchLoading.value = true;
    try {
      const res = await project.detail(id);
      const row = res.data ?? res;
      form.name = row.name ?? '';
      form.tags = Array.isArray(row.tags) ? [...row.tags] : [];
      form.description = row.description ?? '';
      form.hosts = row.hosts ?? [];
      form.cloud_hosts = row.cloud_hosts ?? [];
      form.resource_mapping = row.resource_mapping ?? [];
      if (row.git_repo) {
        form.gitRepo.repository = row.git_repo.repository ?? '';
        form.gitRepo.branch = row.git_repo.branch ?? '';
        form.gitRepo.scan_regex = row.git_repo.scan_regex ?? '';
        try {
          const url = new URL(form.gitRepo.repository);
          form.gitlabUrl = url.origin;
        } catch { /* ignore */ }
      }
      if (form.gitlabUrl) refreshClientIds(form.gitlabUrl);
      loadCachedToken();
    } finally {
      fetchLoading.value = false;
    }
  } else {
    // 新建模式：自动使用最近有效授权
    autoLoadLastToken();
  }
});

onUnmounted(() => {
  window.removeEventListener('fastops:deeplink', onDeepLinkEvent);
});
</script>

<style scoped>
.edit-window {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.form-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 16px 0;
}

.form-body {
  max-width: 720px;
  margin: 0 auto;
  padding: 0 24px;
}

.form-footer {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  padding: 12px 24px;
  border-top: 1px solid #e4e7ed;
  background: #fff;
  flex-shrink: 0;
}

.oauth-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
