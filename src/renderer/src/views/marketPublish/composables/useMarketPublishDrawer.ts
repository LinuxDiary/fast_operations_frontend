import { ref, reactive, computed, onMounted, watch } from 'vue';
import { ElMessage } from 'element-plus';
import type { AmplifyAppSnapshot } from '@/types/market-publish';
import type { DnsDomain } from '@/types/dns';
import { cloudflareAmplifyProjects, amplify } from '@/api';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';
import { normalizeAmplifyAppSnapshot as normalizeAmplifyAppSnapshotRaw } from '@/utils/amplify';
import type { AppSlotKey } from '../types';
import { useCloudflareDomains } from './useCloudflareDomains';
import { useSlotOperations } from './useSlotOperations';

export interface MarketPublishDrawerProps {
  visible: boolean;
  editId?: number;
  defaultAwsAccountId?: string;
  defaultRegion?: string;
}

export type MarketPublishDrawerEmit = {
  (event: 'update:visible', visible: boolean): void;
  (event: 'saved'): void;
};

export const useMarketPublishDrawer = (props: Readonly<MarketPublishDrawerProps>, emit: MarketPublishDrawerEmit) => {

const drawerVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val),
});

const isEditMode = computed(() => !!props.editId);
const saving = ref(false);

const {
  slotOperations,
  resetAllSlotOperations,
  resetSlotOperation,
  startSlotOperation,
  updateSlotOperation,
  updateSlotOperationFromStream,
  getStreamMessage,
} = useSlotOperations();

// ====== 基础表单 ======
const formData = reactive({
  name: '',
  description: '',
  remark: '',
  bind_ip: '',
});

// ====== Amplify 上下文（账号/区域） ======
const createAppCtx = reactive({
  aws_account_id: '',
  region: '',
});

const handleAwsRegionTemplateChange = (value: { awsAccountId: string; region: string }) => {
  createAppCtx.aws_account_id = value.awsAccountId;
  createAppCtx.region = value.region;
};

// ====== Amplify 应用列表 ======
const frontendApp = ref<AmplifyAppSnapshot | null>(null);
const backendApp = ref<AmplifyAppSnapshot | null>(null);
const amplifyPickerVisible = ref(false);
const activeAppSlot = ref<'frontend_app' | 'backend_app'>('frontend_app');
// 跟踪每个应用槽位的创建状态
const appCreatingStatus = ref<Record<'frontend_app' | 'backend_app', boolean>>({
  frontend_app: false,
  backend_app: false,
});
const isAnyAppCreating = computed(() => appCreatingStatus.value.frontend_app || appCreatingStatus.value.backend_app);
const appSlots = computed(() => [
  { key: 'frontend_app' as const, title: '前端应用', app: frontendApp.value, creating: appCreatingStatus.value.frontend_app, operation: slotOperations.value.frontend_app },
  { key: 'backend_app' as const, title: '后端应用', app: backendApp.value, creating: appCreatingStatus.value.backend_app, operation: slotOperations.value.backend_app },
]);
const amplifyPickerLoading = ref(false);
const amplifyPickerOptions = ref<AmplifyAppSnapshot[]>([]);
const amplifyPickerQuery = reactive({
  name: '',
});

const filteredAmplifyOptions = computed(() => {
  const keyword = amplifyPickerQuery.name.trim().toLowerCase();
  if (!keyword) return amplifyPickerOptions.value;
  return amplifyPickerOptions.value.filter((app) => {
    return [app.name, app.appId, app.defaultDomain]
      .some((value) => String(value || '').toLowerCase().includes(keyword));
  });
});

const normalizeAmplifyAppSnapshot = (app: Record<string, unknown>): AmplifyAppSnapshot => {
  const fallback = { aws_account_id: Number(createAppCtx.aws_account_id), region: createAppCtx.region };
  const normalized = normalizeAmplifyAppSnapshotRaw(app, fallback);
  return (
    normalized ?? {
      aws_account_id: fallback.aws_account_id,
      region: fallback.region,
      appId: '',
      name: '',
      defaultDomain: '',
    }
  );
};

const getAllSelectedApps = () => [frontendApp.value, backendApp.value].filter(Boolean) as AmplifyAppSnapshot[];

const isAmplifyAppSelected = (app: AmplifyAppSnapshot) => {
  return getAllSelectedApps().some((item) => item.appId === app.appId && item.region === app.region);
};

const openAmplifyPickerDialog = (slot: 'frontend_app' | 'backend_app') => {
  if (!createAppCtx.aws_account_id || !createAppCtx.region) {
    ElMessage.warning('请先选择 AWS 账号和区域');
    return;
  }
  activeAppSlot.value = slot;
  amplifyPickerVisible.value = true;
  loadAmplifyAppOptions();
};

const setAppToSlot = (slot: 'frontend_app' | 'backend_app', app: AmplifyAppSnapshot | null) => {
  if (slot === 'frontend_app') frontendApp.value = app;
  else backendApp.value = app;
};

const loadAmplifyAppOptions = async () => {
  if (!createAppCtx.aws_account_id || !createAppCtx.region) return;
  amplifyPickerLoading.value = true;
  try {
    const res = await amplify.listApps({
      aws_account_id: Number(createAppCtx.aws_account_id),
      region: createAppCtx.region,
      maxResults: 100,
    });
    const apps = Array.isArray(res?.apps) ? res.apps : Array.isArray(res?.list) ? res.list : [];
    amplifyPickerOptions.value = apps.map((app: Record<string, unknown>) => normalizeAmplifyAppSnapshot(app));
  } catch {
    ElMessage.error('加载 Amplify 应用列表失败');
  } finally {
    amplifyPickerLoading.value = false;
  }
};

const resetAmplifyPickerQuery = () => {
  amplifyPickerQuery.name = '';
  loadAmplifyAppOptions();
};

const addAmplifyAppFromPicker = async (app: AmplifyAppSnapshot) => {
  if (isAmplifyAppSelected(app)) return;
  setAppToSlot(activeAppSlot.value, { ...app });
  amplifyPickerVisible.value = false;
  ElMessage.success('应用已设置');
};

const clearAppSlot = (slot: 'frontend_app' | 'backend_app') => {
  setAppToSlot(slot, null);
  resetSlotOperation(slot);
};

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success('已复制到剪贴板');
  } catch {
    ElMessage.warning('复制失败');
  }
};

const copyNsList = (nameServers: string[] | undefined) => {
  const list = Array.isArray(nameServers) ? nameServers.filter((ns) => typeof ns === 'string' && ns.trim()) : [];
  if (list.length === 0) {
    ElMessage.warning('暂无名称服务器');
    return;
  }
  void copyText(list.join('\n'));
};

const {
  cfAccountList,
  cfAccountLoading,
  selectedCfAccountIds,
  createdDomains,
  domainLoading,
  selectedCfAccounts,
  inlineDnsSubmitting,
  inlineDnsRecordForm,
  createDomainVisible,
  creatingDomain,
  createDomainForm,
  isDnsRecordsVisible,
  toggleDnsRecords,
  loadDomainsBySelectedAccounts,
  loadCfAccounts,
  addCreateDomainRow,
  openCreateDomainDialog,
  handleCreateDomain,
  removeDomain,
  startInlineDnsRecord,
  cancelInlineDnsRecord,
  submitInlineDnsRecord,
  handleDeleteDnsRecord,
  createDnsRecordFromAmplifyVerification,
  normalizeCloudflareDomain,
} = useCloudflareDomains({
  getAppForSlot: (slot) => (slot === 'frontend_app' ? frontendApp.value : backendApp.value),
  createAmplifyCustomDomainForSlot,
  updateSlotOperation,
});

// ====== 新建 Amplify 应用对话框 ======
const createAppVisible = ref(false);
const createLoading = ref(false);
const createAppMode = ref<'create' | 'update'>('create');
const editingApp = ref<AmplifyAppSnapshot | null>(null);
const zipUploadRef = ref();
const createAppForm = reactive({
  name: '',
  tags: [] as string[],
  platform: 'WEB',
  deployMode: 'zip' as 'zip' | 's3' | 'url' | 'gitlab' | 'resource',
  // ZIP
  zipFile: null as File | null,
  // S3
  deploy_s3: '',
  // URL
  deploy_url: '',
  // GitLab
  gitlab_repo: '',
  gitlab_branch: 'main',
  gitlab_client_id: '',
  // 资源部署
  resource_id: '',
  resource_name: '',
  resource_path: '',
});

// GitLab 相关
const glAccessToken = ref('');
const glBranches = ref<string[]>([]);
const glBranchLoading = ref(false);
const ampGitlabBase = computed(() => {
  try {
    return new URL(createAppForm.gitlab_repo.trim()).origin;
  } catch {
    return '';
  }
});

const onAmpGitlabAuthorized = (token: string) => {
  glAccessToken.value = token;
  fetchGitlabBranches();
};

const fetchGitlabBranches = async () => {
  const repo = createAppForm.gitlab_repo.trim();
  const base = ampGitlabBase.value;
  if (!base || !repo || !glAccessToken.value) {
    
    return;
  }
  let projectPath = '';
  try {
    projectPath = new URL(repo).pathname.replace(/^\//, '').replace(/\.git$/, '');
  } catch {
    ElMessage.warning('无法解析仓库地址');
    return;
  }
  glBranchLoading.value = true;
  try {
    const url = `${base}/api/v4/projects/${encodeURIComponent(projectPath)}/repository/branches`;
    const data = await gitlabGetJsonWithFallback<{ name: string }[]>(
      url,
      glAccessToken.value,
      { per_page: 100 },
    );
    glBranches.value = Array.isArray(data) ? data.map((item) => item.name).filter(Boolean) : [];
  } catch {
    ElMessage.error('获取 GitLab 分支失败');
  } finally {
    glBranchLoading.value = false;
  }
};

const handleDeployModeChange = () => {
  if (createAppForm.deployMode !== 'gitlab') {
    glAccessToken.value = '';
    glBranches.value = [];
  }
};

const handleZipChange = (f: { raw: File }) => {
  createAppForm.zipFile = f.raw;
};

const handleZipRemove = () => {
  createAppForm.zipFile = null;
};

// 资源部署
const ampResourceDrawerVisible = ref(false);

const handleSelectAmpResource = (row: { rs_id?: string; rs_name?: string; rs_path?: string }) => {
  createAppForm.resource_id = row.rs_id || '';
  createAppForm.resource_name = row.rs_name || row.rs_path || '';
  createAppForm.resource_path = row.rs_path || '';
};

// 自定义域
const createCustomDomainVisible = ref(false);
const creatingCustomDomain = ref(false);
const dnsGuideVisible = ref(false);
const dnsGuideDomain = ref<NonNullable<AmplifyAppSnapshot['customDomains']>[number] | null>(null);
const currentAmplifyApp = ref<AmplifyAppSnapshot | null>(null);
const currentCustomDomainSlot = ref<'frontend_app' | 'backend_app'>('frontend_app');
const createCustomDomainForm = reactive({
  domainName: '',
  subdomain: '',
});

const handleCustomDomainNameChange = (value: string) => {
  const nextValue = String(value || '').trim();
  if (!nextValue) {
    createCustomDomainForm.subdomain = '';
    return;
  }
  createCustomDomainForm.subdomain = `api.${nextValue}`;
};

const openCreateCustomDomainDialog = (slot: AppSlotKey, app: AmplifyAppSnapshot) => {
  currentCustomDomainSlot.value = slot;
  currentAmplifyApp.value = app;
  createCustomDomainForm.domainName = '';
  createCustomDomainForm.subdomain = '';
  createCustomDomainVisible.value = true;
};

const buildFallbackFqdn = (domainName: string, subdomain: string): string => {
  const d = String(domainName || '').trim().replace(/\.$/, '');
  const s = String(subdomain || '').trim().replace(/\.$/, '');
  if (!d) return s;
  if (!s) return d;
  if (s.includes('.')) return s;
  return `${s}.${d}`;
};

async function createAmplifyCustomDomainForSlot(slot: AppSlotKey, app: AmplifyAppSnapshot, domainName: string, subdomain: string) {
  if (!app.appId) return;
  const awsAccountId = Number(app.aws_account_id);
  if (!awsAccountId || !app.region) return;

  startSlotOperation(slot, '创建自定义域', `准备创建 ${buildFallbackFqdn(domainName, subdomain)}`);

  const onDomainStreamMessage = (event: unknown) => {
    const eventObj = event as Record<string, unknown>;
    const isDone = String(eventObj?.type || eventObj?.status || '').toLowerCase() === 'done';
    if (!isDone) {
      updateSlotOperationFromStream(slot, event);
      return;
    }

    const data = eventObj.data;
    const dataObj =
      data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
    const certificateObj =
      dataObj.certificate && typeof dataObj.certificate === 'object' && !Array.isArray(dataObj.certificate)
        ? (dataObj.certificate as Record<string, unknown>)
        : {};
    const record =
      typeof dataObj.certificateVerificationDNSRecord === 'string'
        ? dataObj.certificateVerificationDNSRecord
        : typeof certificateObj.certificateVerificationDNSRecord === 'string'
          ? certificateObj.certificateVerificationDNSRecord
          : '';
    const subDomainRecords = Array.isArray(dataObj.subDomains)
      ? dataObj.subDomains
        .map((item) => {
          const subDomainObj = item && typeof item === 'object' && !Array.isArray(item) ? (item as Record<string, unknown>) : {};
          return typeof subDomainObj.dnsRecord === 'string' ? subDomainObj.dnsRecord : '';
        })
        .filter((item) => item.trim())
      : [];
    const fqdn =
      typeof dataObj.domainName === 'string'
        ? dataObj.domainName
        : buildFallbackFqdn(domainName, subdomain);
    updateSlotOperation(slot, `${fqdn} 已创建，正在处理证书和访问 DNS`, 'running', 78);
    const dnsJobs: Array<() => Promise<void>> = [];
    if (record) {
      dnsJobs.push(() => createDnsRecordFromAmplifyVerification(fqdn, record, slot));
    }
    subDomainRecords.forEach((dnsRecord) => {
      dnsJobs.push(() => createDnsRecordFromAmplifyVerification(fqdn, dnsRecord, slot, domainName));
    });
    if (dnsJobs.length) {
      void (async () => {
        for (const runJob of dnsJobs) {
          await runJob();
        }
      })();
    } else {
      updateSlotOperation(slot, '未返回证书验证记录，请稍后手动检查 Amplify 域名状态', 'warning', 100);
    }
  };

  await amplify.createDomainStream({
    aws_account_id: awsAccountId,
    region: app.region,
    appId: app.appId,
    domainName,
    subdomain,
  }, onDomainStreamMessage);
}

const handleCreateCustomDomain = async () => {
  if (!currentAmplifyApp.value?.appId) {
    ElMessage.warning('请选择应用');
    return;
  }
  if (!createCustomDomainForm.domainName.trim()) {
    ElMessage.warning('请输入自定义域名');
    return;
  }
  creatingCustomDomain.value = true;
  const domainName = createCustomDomainForm.domainName.trim();
  createCustomDomainVisible.value = false;
  try {
    await createAmplifyCustomDomainForSlot(
      currentCustomDomainSlot.value,
      currentAmplifyApp.value,
      domainName,
      createCustomDomainForm.subdomain.trim(),
    );
    ElMessage.success('自定义域创建任务已提交');
  } catch {
    ElMessage.error('自定义域创建失败');
  } finally {
    creatingCustomDomain.value = false;
  }
};

const resetCreateAppForm = () => {
  Object.assign(createAppForm, {
    name: '',
    tags: [] as string[],
    platform: 'WEB',
    deployMode: 'zip' as const,
    zipFile: null as File | null,
    deploy_s3: '',
    deploy_url: '',
    gitlab_repo: '',
    gitlab_branch: 'main',
    gitlab_client_id: '',
    resource_id: '',
    resource_name: '',
    resource_path: '',
  });
  glAccessToken.value = '';
  glBranches.value = [];
  zipUploadRef.value?.clearFiles?.();
};

const openCreateDialog = (slot?: 'frontend_app' | 'backend_app') => {
  if (slot) activeAppSlot.value = slot;
  createAppMode.value = 'create';
  editingApp.value = null;
  resetCreateAppForm();
  createAppVisible.value = true;
};

const openUpdateAppDialog = (slot: 'frontend_app' | 'backend_app', app: AmplifyAppSnapshot) => {
  activeAppSlot.value = slot;
  createAppMode.value = 'update';
  editingApp.value = app;
  resetCreateAppForm();
  createAppForm.name = app.name || '';
  createAppForm.platform = app.platform || 'WEB';
  createAppForm.tags = app.tags ? Object.keys(app.tags) : [];
  createAppVisible.value = true;
};

const handleCreateApp = async () => {
  if (!createAppForm.name.trim()) {
    ElMessage.warning('请输入应用名称');
    return;
  }

  if (createAppMode.value === 'create') {
    if (createAppForm.deployMode === 'resource' && !createAppForm.resource_path) {
      ElMessage.warning('请选择资源');
      return;
    }
    if (createAppForm.deployMode === 'zip' && !createAppForm.zipFile) {
      ElMessage.warning('请选择 ZIP 文件');
      return;
    }
    if (createAppForm.deployMode === 's3' && !createAppForm.deploy_s3.trim()) {
      ElMessage.warning('请输入 S3 路径');
      return;
    }
    if (createAppForm.deployMode === 'url' && !createAppForm.deploy_url.trim()) {
      ElMessage.warning('请输入源 URL');
      return;
    }
    if (createAppForm.deployMode === 'gitlab') {
      if (!createAppForm.gitlab_repo.trim()) {
        ElMessage.warning('请输入 GitLab 仓库地址');
        return;
      }
      if (!glAccessToken.value) {
        ElMessage.warning('请先完成 GitLab 授权');
        return;
      }
    }
  }

  createLoading.value = true;
  const currentSlot = activeAppSlot.value;
  const actionLabel = createAppMode.value === 'create' ? '创建应用' : '更新应用';
  const onAppStreamMessage = (event: unknown) => handleAmplifyStreamMessage(event, currentSlot);
  appCreatingStatus.value[currentSlot] = true;
  createAppVisible.value = false;
  startSlotOperation(currentSlot, actionLabel, `${actionLabel} ${createAppForm.name.trim()}`);
  try {
    const base = {
      aws_account_id: Number(createAppCtx.aws_account_id),
      region: createAppCtx.region,
      name: createAppForm.name,
      tags: createAppForm.tags?.length ? Object.fromEntries(createAppForm.tags.map((t: string) => [t, ''])) : undefined,
      platform: createAppForm.platform,
    };

    if (createAppMode.value === 'update') {
      if (!editingApp.value?.appId) {
        ElMessage.warning('未找到待更新的应用');
        return;
      }
      const res = await amplify.updateAppStream({
        ...base,
        appId: editingApp.value.appId,
      }, onAppStreamMessage);
      pushAppSnapshot(res, currentSlot);
      updateSlotOperation(currentSlot, `应用 ${createAppForm.name.trim()} 更新成功`, 'success', 100);
      ElMessage.success('应用更新成功');
      createAppVisible.value = false;
      return;
    }

    if (createAppForm.deployMode === 'resource') {
      const res = await amplify.createAppStream({
        ...base,
        resource_url: createAppForm.resource_path,
        stream: true,
      }, onAppStreamMessage);
      pushAppSnapshot(res, currentSlot);
      updateSlotOperation(currentSlot, `资源部署成功：${createAppForm.name.trim()}`, 'success', 100);
      ElMessage.success('资源部署成功');
      createAppVisible.value = false;
      return;
    }

    if (createAppForm.deployMode === 'zip') {
      const fd = new FormData();
      Object.entries(base).forEach(([k, v]) => {
        if (v !== undefined) fd.append(k, String(v));
      });
      fd.append('file', createAppForm.zipFile!);
      fd.append('stream', 'true');
      const res = await amplify.createAppStream(fd, onAppStreamMessage);
      pushAppSnapshot(res, currentSlot);
    } else if (createAppForm.deployMode === 's3') {
      const res = await amplify.createAppStream({ ...base, deploy_s3: createAppForm.deploy_s3 ,stream: true}, onAppStreamMessage);
      pushAppSnapshot(res, currentSlot);
    } else if (createAppForm.deployMode === 'url') {
      const res = await amplify.createAppStream({ ...base, deploy_url: createAppForm.deploy_url ,stream: true}, onAppStreamMessage);
      pushAppSnapshot(res, currentSlot);
    } else {
      const res = await amplify.createAppStream({
        ...base,
        stream: true,
        deploy_gitlab: {
          gitlab_repo: createAppForm.gitlab_repo,
          gitlab_branch: createAppForm.gitlab_branch || 'main',
          gitlab_token: glAccessToken.value,
        },
      }, onAppStreamMessage);
      pushAppSnapshot(res, currentSlot);
    }

    updateSlotOperation(currentSlot, `应用 ${createAppForm.name.trim()} 创建成功`, 'success', 100);
    ElMessage.success('应用创建成功');
    createAppVisible.value = false;
  } catch (error: unknown) {
    console.error(error);
    updateSlotOperation(currentSlot, `${actionLabel}失败，请检查配置后重试`, 'error', 100);
    ElMessage.error(createAppMode.value === 'create' ? '创建失败' : '更新失败');
  } finally {
    createLoading.value = false;
    appCreatingStatus.value[currentSlot] = false;
  }
};
const handleAmplifyStreamMessage = (event: unknown, slot: AppSlotKey) => {
  const eventObj = event as Record<string, unknown>;
  const isDone = String(eventObj?.type || eventObj?.status || '').toLowerCase() === 'done';
  if (!isDone) {
    updateSlotOperationFromStream(slot, event);
  }

  if (isDone) {
    const data = eventObj.data as Record<string, unknown>;
    const local = data?.local as Record<string, unknown>;
    if (local) {
      const snapshot = normalizeAmplifyAppSnapshot(local);
      setAppToSlot(slot, snapshot);
    }
    const doneMessage = getStreamMessage(event);
    updateSlotOperation(slot, doneMessage || '应用操作完成', 'success', 100);
  }
};
const pushAppSnapshot = (res: unknown, slot: AppSlotKey) => {
  const resObj = res as Record<string, unknown>;
  const app = resObj?.app || (resObj?.data as Record<string, unknown>)?.app || res;
  const appObj = app as Record<string, string>;
  const snapshot: AmplifyAppSnapshot = {
    aws_account_id: Number(createAppCtx.aws_account_id),
    region: createAppCtx.region,
    appId: appObj.appId || appObj.app_id || '',
    appArn: appObj.appArn || appObj.app_arn,
    name: appObj.name || createAppForm.name,
    defaultDomain: appObj.defaultDomain || appObj.default_domain || '',
    platform: appObj.platform || 'WEB',
    tags: createAppForm.tags?.length ? Object.fromEntries(createAppForm.tags.map((t: string) => [t, ''])) : {},
    productionBranch: (app as Record<string, unknown>).productionBranch
      ? {
        branchName: ((app as Record<string, unknown>).productionBranch as Record<string, string>).branchName,
        lastDeployTime: ((app as Record<string, unknown>).productionBranch as Record<string, number>).lastDeployTime,
        status: ((app as Record<string, unknown>).productionBranch as Record<string, string>).status,
      }
      : null,
    createTime: (app as Record<string, number>).createTime || Date.now(),
    updateTime: (app as Record<string, number>).updateTime || Date.now(),
    customDomains: Array.isArray((app as Record<string, unknown>).customDomains)
      ? (app as Record<string, unknown>).customDomains as AmplifyAppSnapshot['customDomains']
      : [],
  };
  setAppToSlot(slot, snapshot);
};

const pageLoading = ref(false);
// ====== 加载编辑数据 ======
const loadEditData = async (id: number) => {
  try {
    pageLoading.value = true;
    const res = await cloudflareAmplifyProjects.detail(id);
    const data = res as {
      id: number;
      name: string;
      description: string;
      remark: string;
      cloudflare_account_ids: number[];
      frontend_app?: AmplifyAppSnapshot | null;
      backend_app?: AmplifyAppSnapshot | null;
      cloudflare_domains: DnsDomain[];
      bind_ip?: string;
    };
    formData.name = data.name;
    formData.description = data.description || '';
    formData.remark = data.remark || '';
    formData.bind_ip = data.bind_ip || '';
    createAppCtx.aws_account_id = String(
      data.frontend_app?.aws_account_id ?? data.backend_app?.aws_account_id ?? props.defaultAwsAccountId ?? '',
    );
    createAppCtx.region = String(data.frontend_app?.region ?? data.backend_app?.region ?? props.defaultRegion ?? '');
    frontendApp.value = data.frontend_app ? { ...data.frontend_app } : null;
    backendApp.value = data.backend_app ? { ...data.backend_app } : null;
    selectedCfAccountIds.value = data.cloudflare_account_ids || [];
    createdDomains.value = (data.cloudflare_domains || []).map((d) => normalizeCloudflareDomain(d as unknown as Record<string, unknown>));
    if (selectedCfAccountIds.value.length) {
      loadDomainsBySelectedAccounts();
    }
  } catch {
    ElMessage.error('加载项目数据失败');
  } finally {
    pageLoading.value = false;
  }
};

// ====== 保存 ======
const handleSave = async () => {
  if (!formData.name.trim()) {
    ElMessage.warning('请输入项目名称');
    return;
  }
  saving.value = true;
  try {
    const payload = {
      name: formData.name.trim(),
      description: formData.description,
      cloudflare_account_ids: selectedCfAccountIds.value,
      frontend_app: frontendApp.value,
      backend_app: backendApp.value,
      bind_ip: formData.bind_ip,
           remark: formData.remark,
      cloudflare_domains: createdDomains.value,
    };
    if (isEditMode.value) {
      await cloudflareAmplifyProjects.update(props.editId!, payload);
      ElMessage.success('更新成功');
    } else {
      await cloudflareAmplifyProjects.create(payload);
      ElMessage.success('创建成功');
    }
    emit('saved');
    drawerVisible.value = false;
  } catch {
    ElMessage.error('保存失败');
  } finally {
    saving.value = false;
  }
};

const handleClose = () => {
  if (!saving.value) {
    drawerVisible.value = false;
  }
};

// 重置所有数据
watch(
  () => props.visible,
  (val) => {
    if (val) {
      resetAllSlotOperations();
      if (props.editId) {

        loadEditData(props.editId);
      } else {
        formData.name = '';
        formData.description = '';
        formData.remark = '';
        formData.bind_ip = '';
        createAppCtx.aws_account_id = props.defaultAwsAccountId || '';
        createAppCtx.region = props.defaultRegion || '';
        frontendApp.value = null;
        backendApp.value = null;
        selectedCfAccountIds.value = [];
        createdDomains.value = [];
        currentAmplifyApp.value = null;
        dnsGuideDomain.value = null;
        dnsGuideVisible.value = false;
        createCustomDomainVisible.value = false;
        createDomainVisible.value = false;
        dnsGuideVisible.value = false;
      }
    }
  },
);

onMounted(() => {
  loadCfAccounts();
});

    return {
      drawerVisible,
      isEditMode,
      saving,
      formData,
      createAppCtx,
      handleAwsRegionTemplateChange,
      appSlots,
      isAnyAppCreating,
      amplifyPickerVisible,
      amplifyPickerQuery,
      amplifyPickerLoading,
      filteredAmplifyOptions,
      openAmplifyPickerDialog,
      loadAmplifyAppOptions,
      resetAmplifyPickerQuery,
      isAmplifyAppSelected,
      addAmplifyAppFromPicker,
      clearAppSlot,
      copyText,
      isDnsRecordsVisible,
      toggleDnsRecords,
      copyNsList,
      createAppVisible,
      createLoading,
      createAppMode,
      createAppForm,
      zipUploadRef,
      handleDeployModeChange,
      handleZipChange,
      handleZipRemove,
      glAccessToken,
      glBranches,
      glBranchLoading,
      ampGitlabBase,
      onAmpGitlabAuthorized,
      fetchGitlabBranches,
      ampResourceDrawerVisible,
      handleSelectAmpResource,
      createCustomDomainVisible,
      createCustomDomainForm,
      currentAmplifyApp,
      creatingCustomDomain,
      handleCustomDomainNameChange,
      openCreateCustomDomainDialog,
      handleCreateCustomDomain,
      dnsGuideVisible,
      dnsGuideDomain,
      openCreateDialog,
      openUpdateAppDialog,
      handleCreateApp,
      cfAccountList,
      cfAccountLoading,
      selectedCfAccountIds,
      createdDomains,
      domainLoading,
      selectedCfAccounts,
      loadDomainsBySelectedAccounts,
      createDomainVisible,
      creatingDomain,
      createDomainForm,
      addCreateDomainRow,
      openCreateDomainDialog,
      handleCreateDomain,
      removeDomain,
      inlineDnsSubmitting,
      inlineDnsRecordForm,
      startInlineDnsRecord,
      cancelInlineDnsRecord,
      submitInlineDnsRecord,
      handleDeleteDnsRecord,
      pageLoading,
      handleSave,
      handleClose,
    };
};
