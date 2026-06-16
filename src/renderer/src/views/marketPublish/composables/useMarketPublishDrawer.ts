import { ref, reactive, computed, onMounted, watch } from 'vue';
import { ElMessage } from 'element-plus';
import type { AmplifyAppSnapshot, AmplifyCustomDomainSnapshot } from '@/types/market-publish';
import { cloudflareAmplifyProjects, amplify } from '@/api';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';
import { normalizeAmplifyAppSnapshot as normalizeAmplifyAppSnapshotRaw } from '@/utils/amplify';
import type { AppListRow, AppSlotKey } from '../types';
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
    set: val => emit('update:visible', val),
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
  const frontendApps = ref<AmplifyAppSnapshot[]>([]);
  const backendApps = ref<AmplifyAppSnapshot[]>([]);
  const amplifyPickerVisible = ref(false);
  const activeAppSlot = ref<'frontend_app' | 'backend_app'>('frontend_app');
  // 跟踪每个应用槽位的创建状态
  const appCreatingStatus = ref<Record<'frontend_app' | 'backend_app', boolean>>({
    frontend_app: false,
    backend_app: false,
  });
  const isAnyAppCreating = computed(() => appCreatingStatus.value.frontend_app || appCreatingStatus.value.backend_app);
  const appSlots = computed(() => [
    {
      key: 'frontend_app' as const,
      title: '前端应用',
      count: frontendApps.value.length,
      creating: appCreatingStatus.value.frontend_app,
      operation: slotOperations.value.frontend_app,
    },
    {
      key: 'backend_app' as const,
      title: '后端应用',
      count: backendApps.value.length,
      creating: appCreatingStatus.value.backend_app,
      operation: slotOperations.value.backend_app,
    },
  ]);
  const buildAppRowKey = (slot: AppSlotKey, app: AmplifyAppSnapshot) =>
    `${slot}:${app.aws_account_id || createAppCtx.aws_account_id}:${app.region || createAppCtx.region}:${app.appId || app.name}`;
  const appRows = computed<AppListRow[]>(() => [
    ...frontendApps.value.map(app => ({
      rowKey: buildAppRowKey('frontend_app', app),
      slot: 'frontend_app' as const,
      slotTitle: '前端应用',
      app,
    })),
    ...backendApps.value.map(app => ({
      rowKey: buildAppRowKey('backend_app', app),
      slot: 'backend_app' as const,
      slotTitle: '后端应用',
      app,
    })),
  ]);
  const appDomainMap = ref<Record<string, AmplifyCustomDomainSnapshot[]>>({});
  const appDomainLoadingMap = ref<Record<string, boolean>>({});
  const appDomainDetailVisible = ref(false);
  const currentDomainDetailRow = ref<AppListRow | null>(null);
  const amplifyPickerLoading = ref(false);
  const amplifyPickerOptions = ref<AmplifyAppSnapshot[]>([]);
  const amplifyPickerQuery = reactive({
    name: '',
  });

  const filteredAmplifyOptions = computed(() => {
    const keyword = amplifyPickerQuery.name.trim().toLowerCase();
    if (!keyword) return amplifyPickerOptions.value;
    return amplifyPickerOptions.value.filter(app => {
      return [app.name, app.appId, app.defaultDomain].some(value =>
        String(value || '')
          .toLowerCase()
          .includes(keyword)
      );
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

  const getAppsForSlot = (slot: AppSlotKey) => (slot === 'frontend_app' ? frontendApps.value : backendApps.value);

  const setAppsForSlot = (slot: AppSlotKey, apps: AmplifyAppSnapshot[]) => {
    if (slot === 'frontend_app') frontendApps.value = apps;
    else backendApps.value = apps;
  };

  const normalizeAppIdentity = (app: AmplifyAppSnapshot) => `${app.aws_account_id}:${app.region}:${app.appId}`;
  const buildAppBindTarget = (slot: AppSlotKey, app: AmplifyAppSnapshot) => `${slot}:${normalizeAppIdentity(app)}`;

  const getAllSelectedApps = () => [...frontendApps.value, ...backendApps.value];

  const amplifyBindOptions = computed(() =>
    appRows.value.map(row => ({
      label: `${row.slotTitle} · ${row.app.name || row.app.appId}`,
      value: buildAppBindTarget(row.slot, row.app),
    }))
  );

  const isAmplifyAppSelected = (app: AmplifyAppSnapshot) => {
    const identity = normalizeAppIdentity(app);
    return getAllSelectedApps().some(item => normalizeAppIdentity(item) === identity);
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

  const upsertAppToSlot = (slot: AppSlotKey, app: AmplifyAppSnapshot, previousApp?: AmplifyAppSnapshot | null) => {
    const apps = getAppsForSlot(slot);
    const previousIdentity = previousApp ? normalizeAppIdentity(previousApp) : normalizeAppIdentity(app);
    const appIdentity = normalizeAppIdentity(app);
    const next = apps.filter(
      item => normalizeAppIdentity(item) !== previousIdentity && normalizeAppIdentity(item) !== appIdentity
    );
    setAppsForSlot(slot, [...next, app]);
  };

  const removeAppFromSlot = (slot: AppSlotKey, app: AmplifyAppSnapshot) => {
    const targetIdentity = normalizeAppIdentity(app);
    setAppsForSlot(
      slot,
      getAppsForSlot(slot).filter(item => normalizeAppIdentity(item) !== targetIdentity)
    );
    delete appDomainMap.value[buildAppRowKey(slot, app)];
    if (getAppsForSlot(slot).length === 0) resetSlotOperation(slot);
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

  const parseTimeMs = (value: unknown): number | undefined => {
    if (typeof value === 'number' && Number.isFinite(value)) return value < 1e12 ? value * 1000 : value;
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    if (/^\d+$/.test(trimmed)) {
      const n = Number(trimmed);
      return Number.isFinite(n) ? (n < 1e12 ? n * 1000 : n) : undefined;
    }
    const t = Date.parse(trimmed);
    return Number.isNaN(t) ? undefined : t;
  };

  const normalizeAmplifyDomain = (domain: unknown): AmplifyCustomDomainSnapshot | null => {
    const item =
      domain && typeof domain === 'object' && !Array.isArray(domain) ? (domain as Record<string, unknown>) : {};
    const certificate =
      item.certificate && typeof item.certificate === 'object' && !Array.isArray(item.certificate)
        ? (item.certificate as Record<string, unknown>)
        : {};
    const domainName = typeof item.domainName === 'string' ? item.domainName : '';
    if (!domainName) return null;
    const subDomains = Array.isArray(item.subDomains)
      ? item.subDomains
          .map(subDomain => {
            const subDomainObj =
              subDomain && typeof subDomain === 'object' && !Array.isArray(subDomain)
                ? (subDomain as Record<string, unknown>)
                : {};
            const setting =
              subDomainObj.subDomainSetting &&
              typeof subDomainObj.subDomainSetting === 'object' &&
              !Array.isArray(subDomainObj.subDomainSetting)
                ? (subDomainObj.subDomainSetting as Record<string, unknown>)
                : {};
            return {
              dnsRecord: typeof subDomainObj.dnsRecord === 'string' ? subDomainObj.dnsRecord : undefined,
              verified: typeof subDomainObj.verified === 'boolean' ? subDomainObj.verified : undefined,
              subDomainSetting: {
                branchName: typeof setting.branchName === 'string' ? setting.branchName : undefined,
                prefix: typeof setting.prefix === 'string' ? setting.prefix : undefined,
              },
            };
          })
          .filter(
            subDomain =>
              subDomain.dnsRecord || subDomain.subDomainSetting.branchName || subDomain.subDomainSetting.prefix
          )
      : undefined;

    return {
      domainName,
      subdomain: typeof item.subdomain === 'string' ? item.subdomain : undefined,
      status: typeof item.status === 'string' ? item.status : undefined,
      domainStatus: typeof item.domainStatus === 'string' ? item.domainStatus : undefined,
      statusReason: typeof item.statusReason === 'string' ? item.statusReason : undefined,
      autoSubDomain: typeof item.autoSubDomain === 'string' ? item.autoSubDomain : undefined,
      certificateVerificationDNSRecord:
        typeof item.certificateVerificationDNSRecord === 'string'
          ? item.certificateVerificationDNSRecord
          : typeof certificate.certificateVerificationDNSRecord === 'string'
            ? certificate.certificateVerificationDNSRecord
            : undefined,
      certificateVerificationCname:
        typeof item.certificateVerificationCname === 'string'
          ? item.certificateVerificationCname
          : typeof certificate.certificateVerificationCname === 'string'
            ? certificate.certificateVerificationCname
            : undefined,
      createTime: parseTimeMs(item.createTime),
      updateTime: parseTimeMs(item.updateTime),
      subDomains,
    };
  };

  const extractAmplifyDomains = (res: unknown): AmplifyCustomDomainSnapshot[] => {
    const obj = res && typeof res === 'object' && !Array.isArray(res) ? (res as Record<string, unknown>) : {};
    const rawList = Array.isArray(res)
      ? res
      : Array.isArray(obj.domainAssociations)
        ? obj.domainAssociations
        : Array.isArray(obj.domains)
          ? obj.domains
          : Array.isArray(obj.list)
            ? obj.list
            : [];
    return rawList
      .map(domain => normalizeAmplifyDomain(domain))
      .filter((domain): domain is AmplifyCustomDomainSnapshot => Boolean(domain));
  };

  const mergeAppDomains = (
    amplifyDomains: AmplifyCustomDomainSnapshot[],
    boundDomains: AmplifyCustomDomainSnapshot[] = []
  ) => {
    const domainMap = new Map<string, AmplifyCustomDomainSnapshot>();
    boundDomains.forEach(domain => {
      if (domain.domainName) domainMap.set(domain.domainName, domain);
    });
    amplifyDomains.forEach(domain => {
      if (!domain.domainName) return;
      const matchedBoundDomains = Array.from(domainMap.values()).filter(
        item => item.domainName === domain.domainName || item.rootDomain === domain.domainName
      );
      if (matchedBoundDomains.length) {
        matchedBoundDomains.forEach(existing => {
          domainMap.set(existing.domainName, { ...domain, ...existing, subDomains: domain.subDomains });
        });
        return;
      }
      domainMap.set(domain.domainName, domain);
    });
    return Array.from(domainMap.values());
  };

  const getAppBoundDomains = (app: AmplifyAppSnapshot): AmplifyCustomDomainSnapshot[] =>
    Array.isArray(app.cloudflare_domains) ? app.cloudflare_domains : [];

  const getAppDomains = (row: AppListRow): AmplifyCustomDomainSnapshot[] =>
    mergeAppDomains(appDomainMap.value[row.rowKey] || row.app.customDomains || [], getAppBoundDomains(row.app));

  const getProjectCloudflareAccountIds = () =>
    Array.from(
      new Set(
        getAllSelectedApps()
          .flatMap(app => getAppBoundDomains(app))
          .map(domain => Number(domain.cloudflareAccountId || 0))
          .filter(id => id > 0)
      )
    );

  const setAppBoundDomains = (slot: AppSlotKey, app: AmplifyAppSnapshot, domains: AmplifyCustomDomainSnapshot[]) => {
    const targetIdentity = normalizeAppIdentity(app);
    setAppsForSlot(
      slot,
      getAppsForSlot(slot).map(item =>
        normalizeAppIdentity(item) === targetIdentity
          ? {
              ...item,
              cloudflare_domains: domains,
              customDomains: mergeAppDomains(item.customDomains || [], domains),
              updateTime: item.updateTime ?? Date.now(),
            }
          : item
      )
    );
  };

  const upsertAppBoundDomain = (slot: AppSlotKey, app: AmplifyAppSnapshot, domain: AmplifyCustomDomainSnapshot) => {
    const existingDomains = getAppBoundDomains(app);
    const nextDomains = [domain, ...existingDomains.filter(item => item.domainName !== domain.domainName)];
    setAppBoundDomains(slot, app, nextDomains);
    const rowKey = buildAppRowKey(slot, app);
    appDomainMap.value = {
      ...appDomainMap.value,
      [rowKey]: mergeAppDomains(appDomainMap.value[rowKey] || app.customDomains || [], nextDomains),
    };
  };

  const appendAppBoundDomainRecord = (
    slot: AppSlotKey,
    app: AmplifyAppSnapshot,
    zoneId: string,
    record: NonNullable<AmplifyCustomDomainSnapshot['dnsRecords']>[number]
  ) => {
    const currentApp =
      getAppsForSlot(slot).find(item => normalizeAppIdentity(item) === normalizeAppIdentity(app)) || app;
    const rowKey = buildAppRowKey(slot, currentApp);
    const sourceDomains = getAppBoundDomains(currentApp).length
      ? getAppBoundDomains(currentApp)
      : appDomainMap.value[rowKey] || currentApp.customDomains || [];
    const nextDomains = sourceDomains.map(domain => {
      if (domain.cloudflareZoneId !== zoneId) return domain;
      const records = Array.isArray(domain.dnsRecords) ? domain.dnsRecords : [];
      return {
        ...domain,
        dnsRecords: [record, ...records.filter(item => item.id !== record.id)],
        updateTime: Date.now(),
      };
    });
    setAppBoundDomains(slot, currentApp, nextDomains);
    appDomainMap.value = {
      ...appDomainMap.value,
      [rowKey]: mergeAppDomains(appDomainMap.value[rowKey] || currentApp.customDomains || [], nextDomains),
    };
  };

  const updateAppDomainsSnapshot = (row: AppListRow, domains: AmplifyCustomDomainSnapshot[]) => {
    const targetIdentity = normalizeAppIdentity(row.app);
    setAppsForSlot(
      row.slot,
      getAppsForSlot(row.slot).map(app =>
        normalizeAppIdentity(app) === targetIdentity
          ? {
              ...app,
              customDomains: mergeAppDomains(domains, getAppBoundDomains(app)),
              updateTime: app.updateTime ?? Date.now(),
            }
          : app
      )
    );
  };

  const loadAppDomains = async (row: AppListRow, refresh = false) => {
    if (!row.app.appId || !row.app.aws_account_id || !row.app.region) return;
    if (!refresh && appDomainMap.value[row.rowKey]) return;
    appDomainLoadingMap.value = { ...appDomainLoadingMap.value, [row.rowKey]: true };
    try {
      const res = await amplify.listDomains({
        aws_account_id: Number(row.app.aws_account_id),
        region: row.app.region,
        appId: row.app.appId,
        refresh,
        maxResults: 100,
      });
      const domains = mergeAppDomains(extractAmplifyDomains(res), getAppBoundDomains(row.app));
      appDomainMap.value = { ...appDomainMap.value, [row.rowKey]: domains };
      updateAppDomainsSnapshot(row, domains);
    } catch {
      ElMessage.error('加载 Amplify 自定义域列表失败');
    } finally {
      appDomainLoadingMap.value = { ...appDomainLoadingMap.value, [row.rowKey]: false };
    }
  };

  const handleAppRowExpand = (row: AppListRow, expanded: boolean) => {
    if (expanded) void loadAppDomains(row);
  };

  const refreshAppDomains = (row: AppListRow) => {
    void loadAppDomains(row, true);
  };

  const refreshDomainsForApp = async (slot: AppSlotKey, app: AmplifyAppSnapshot) => {
    const row = appRows.value.find(
      item => item.slot === slot && normalizeAppIdentity(item.app) === normalizeAppIdentity(app)
    ) ?? {
      rowKey: buildAppRowKey(slot, app),
      slot,
      slotTitle: slot === 'frontend_app' ? '前端应用' : '后端应用',
      app,
    };
    await loadAppDomains(row, true);
  };

  const openAppDomainDetail = (row: AppListRow) => {
    currentDomainDetailRow.value = row;
    appDomainDetailVisible.value = true;
  };

  const addAmplifyAppFromPicker = async (app: AmplifyAppSnapshot) => {
    if (isAmplifyAppSelected(app)) return;
    upsertAppToSlot(activeAppSlot.value, { ...app });
    amplifyPickerVisible.value = false;
    ElMessage.success('应用已添加');
  };

  const clearAppSlot = (slot: 'frontend_app' | 'backend_app', app: AmplifyAppSnapshot) => {
    removeAppFromSlot(slot, app);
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
    const list = Array.isArray(nameServers) ? nameServers.filter(ns => typeof ns === 'string' && ns.trim()) : [];
    if (list.length === 0) {
      ElMessage.warning('暂无名称服务器');
      return;
    }
    void copyText(list.join('\n'));
  };

  const getActiveDomainTarget = () =>
    currentAmplifyApp.value ? { slot: currentCustomDomainSlot.value, app: currentAmplifyApp.value } : null;

  const {
    cfAccountList,
    cfAccountLoading,
    createdDomains,
    inlineDnsSubmitting,
    inlineDnsRecordForm,
    createDomainVisible,
    creatingDomain,
    createDomainForm,
    createDomainAccountDomains,
    createDomainAccountLoading,
    isDnsRecordsVisible,
    toggleDnsRecords,
    loadDomainsByAccountIds,
    loadCreateDomainAccountDomains,
    loadCfAccounts,
    addCreateDomainRow,
    openCreateDomainDialog,
    openCreateDomainDialogWithPreset,
    handleCreateDomain,
    startInlineDnsRecord,
    cancelInlineDnsRecord,
    submitInlineDnsRecord,
    handleDeleteDnsRecord,
    createDnsRecordFromAmplifyVerification,
    createApiBindARecord,
  } = useCloudflareDomains({
    getAppForBindTarget: bindTarget => {
      const target = appRows.value.find(row => buildAppBindTarget(row.slot, row.app) === bindTarget);
      return target ? { slot: target.slot, app: target.app } : null;
    },
    getBindIp: () => formData.bind_ip,
    getDomainsForApp: (slot, app) => getAppDomains({ rowKey: buildAppRowKey(slot, app), slot, slotTitle: '', app }),
    getCurrentDomainTarget: getActiveDomainTarget,
    onCloudflareDomainBound: upsertAppBoundDomain,
    onCloudflareDomainRecordCreated: appendAppBoundDomainRecord,
    createAmplifyCustomDomainForSlot,
    onAmplifyCustomDomainCreated: refreshDomainsForApp,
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
  const zipAutoTag = ref('');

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
      const data = await gitlabGetJsonWithFallback<{ name: string }[]>(url, glAccessToken.value, { per_page: 100 });
      glBranches.value = Array.isArray(data) ? data.map(item => item.name).filter(Boolean) : [];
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
    const fileName = f.raw?.name?.trim();
    if (!fileName) return;
    const tags = createAppForm.tags.filter(tag => tag && tag !== zipAutoTag.value);
    createAppForm.tags = tags.includes(fileName) ? tags : [...tags, fileName];
    zipAutoTag.value = fileName;
  };

  const handleZipRemove = () => {
    createAppForm.zipFile = null;
    if (zipAutoTag.value) {
      createAppForm.tags = createAppForm.tags.filter(tag => tag !== zipAutoTag.value);
      zipAutoTag.value = '';
    }
  };

  // 资源部署
  const ampResourceDrawerVisible = ref(false);

  const handleSelectAmpResource = (row: { rs_id?: string; rs_name?: string; rs_path?: string }) => {
    createAppForm.resource_id = row.rs_id || '';
    createAppForm.resource_name = row.rs_name || row.rs_path || '';
    createAppForm.resource_path = row.rs_path || '';
  };

  // 自定义域
  const dnsGuideVisible = ref(false);
  const dnsGuideDomain = ref<NonNullable<AmplifyAppSnapshot['customDomains']>[number] | null>(null);
  const currentAmplifyApp = ref<AmplifyAppSnapshot | null>(null);
  const currentCustomDomainSlot = ref<'frontend_app' | 'backend_app'>('frontend_app');

  const openCreateCustomDomainDialog = (slot: AppSlotKey, app: AmplifyAppSnapshot) => {
    currentCustomDomainSlot.value = slot;
    currentAmplifyApp.value = app;
    openCreateDomainDialog(buildAppBindTarget(slot, app));
  };

  const openAddSubdomainDialog = (domain: AmplifyCustomDomainSnapshot) => {
    const row = currentDomainDetailRow.value;
    if (!row) {
      ElMessage.warning('请先选择应用');
      return;
    }
    currentCustomDomainSlot.value = row.slot;
    currentAmplifyApp.value = row.app;
    openCreateDomainDialogWithPreset({
      account_id: domain.cloudflareAccountId,
      name: domain.rootDomain || domain.domainName,
      bind_target: buildAppBindTarget(row.slot, row.app),
    });
  };

  const buildFallbackFqdn = (domainName: string, subdomain: string): string => {
    const d = String(domainName || '')
      .trim()
      .replace(/\.$/, '');
    const s = String(subdomain || '')
      .trim()
      .replace(/\.$/, '');
    if (!d) return s;
    if (!s) return d;
    if (s.includes('.')) return s;
    return `${s}.${d}`;
  };

  async function createAmplifyCustomDomainForSlot(
    slot: AppSlotKey,
    app: AmplifyAppSnapshot,
    domainName: string,
    subdomain: string
  ) {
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
      const dataObj = data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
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
            .map(item => {
              const subDomainObj =
                item && typeof item === 'object' && !Array.isArray(item) ? (item as Record<string, unknown>) : {};
              return typeof subDomainObj.dnsRecord === 'string' ? subDomainObj.dnsRecord : '';
            })
            .filter(item => item.trim())
        : [];
      const fqdn =
        typeof dataObj.domainName === 'string' ? dataObj.domainName : buildFallbackFqdn(domainName, subdomain);
      updateSlotOperation(slot, `${fqdn} 已创建，正在处理证书和访问 DNS`, 'running', 78);
      const dnsJobs: Array<() => Promise<void>> = [];
      if (record) {
        dnsJobs.push(() => createDnsRecordFromAmplifyVerification(fqdn, record, slot));
      }
      subDomainRecords.forEach(dnsRecord => {
        dnsJobs.push(() => createDnsRecordFromAmplifyVerification(fqdn, dnsRecord, slot));
      });
      if (dnsJobs.length) {
        void (async () => {
          for (const runJob of dnsJobs) {
            await runJob();
          }
          await createApiBindARecord(domainName, slot);
        })();
      } else {
        updateSlotOperation(slot, '未返回证书验证记录，请稍后手动检查 Amplify 域名状态', 'warning', 100);
      }
    };

    await amplify.createDomainStream(
      {
        aws_account_id: awsAccountId,
        region: app.region,
        appId: app.appId,
        domainName,
        subdomain,
      },
      onDomainStreamMessage
    );
  }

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
    zipAutoTag.value = '';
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
        tags: createAppForm.tags?.length
          ? Object.fromEntries(createAppForm.tags.map((t: string) => [t, '']))
          : undefined,
        platform: createAppForm.platform,
      };

      if (createAppMode.value === 'update') {
        if (!editingApp.value?.appId) {
          ElMessage.warning('未找到待更新的应用');
          return;
        }
        const res = await amplify.updateAppStream(
          {
            ...base,
            appId: editingApp.value.appId,
          },
          onAppStreamMessage
        );
        pushAppSnapshot(res, currentSlot, editingApp.value);
        updateSlotOperation(currentSlot, `应用 ${createAppForm.name.trim()} 更新成功`, 'success', 100);
        ElMessage.success('应用更新成功');
        createAppVisible.value = false;
        return;
      }

      if (createAppForm.deployMode === 'resource') {
        const res = await amplify.createAppStream(
          {
            ...base,
            resource_url: createAppForm.resource_path,
            stream: true,
          },
          onAppStreamMessage
        );
        pushAppSnapshot(res, currentSlot);
        updateSlotOperation(currentSlot, `资源部署成功：${createAppForm.name.trim()}`, 'success', 100);
        ElMessage.success('资源部署成功');
        createAppVisible.value = false;
        return;
      }

      if (createAppForm.deployMode === 'zip') {
        const fd = new FormData();
        Object.entries(base).forEach(([k, v]) => {
          if (v !== undefined) fd.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
        });
        fd.append('file', createAppForm.zipFile!);
        fd.append('stream', 'true');
        const res = await amplify.createAppStream(fd, onAppStreamMessage);
        pushAppSnapshot(res, currentSlot);
      } else if (createAppForm.deployMode === 's3') {
        const res = await amplify.createAppStream(
          { ...base, deploy_s3: createAppForm.deploy_s3, stream: true },
          onAppStreamMessage
        );
        pushAppSnapshot(res, currentSlot);
      } else if (createAppForm.deployMode === 'url') {
        const res = await amplify.createAppStream(
          { ...base, deploy_url: createAppForm.deploy_url, stream: true },
          onAppStreamMessage
        );
        pushAppSnapshot(res, currentSlot);
      } else {
        const res = await amplify.createAppStream(
          {
            ...base,
            stream: true,
            deploy_gitlab: {
              gitlab_repo: createAppForm.gitlab_repo,
              gitlab_branch: createAppForm.gitlab_branch || 'main',
              gitlab_token: glAccessToken.value,
            },
          },
          onAppStreamMessage
        );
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
        upsertAppToSlot(slot, snapshot, editingApp.value);
      }
      const doneMessage = getStreamMessage(event);
      updateSlotOperation(slot, doneMessage || '应用操作完成', 'success', 100);
    }
  };
  const pushAppSnapshot = (res: unknown, slot: AppSlotKey, previousApp?: AmplifyAppSnapshot | null) => {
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
            lastDeployTime: ((app as Record<string, unknown>).productionBranch as Record<string, number>)
              .lastDeployTime,
            status: ((app as Record<string, unknown>).productionBranch as Record<string, string>).status,
          }
        : null,
      createTime: (app as Record<string, number>).createTime || Date.now(),
      updateTime: (app as Record<string, number>).updateTime || Date.now(),
      customDomains: Array.isArray((app as Record<string, unknown>).customDomains)
        ? ((app as Record<string, unknown>).customDomains as AmplifyAppSnapshot['customDomains'])
        : [],
    };
    upsertAppToSlot(slot, snapshot, previousApp);
  };

  const normalizeAppList = (value: unknown): AmplifyAppSnapshot[] => {
    const rawList = Array.isArray(value) ? value : value ? [value] : [];
    return rawList.map(item => normalizeAmplifyAppSnapshot(item as Record<string, unknown>)).filter(app => app.appId);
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
        frontend_app?: AmplifyAppSnapshot[] | AmplifyAppSnapshot | null;
        backend_app?: AmplifyAppSnapshot[] | AmplifyAppSnapshot | null;
        bind_ip?: string;
      };
      formData.name = data.name;
      formData.description = data.description || '';
      formData.remark = data.remark || '';
      formData.bind_ip = data.bind_ip || '';
      frontendApps.value = normalizeAppList(data.frontend_app);
      backendApps.value = normalizeAppList(data.backend_app);
      const firstApp = [...frontendApps.value, ...backendApps.value][0];
      createAppCtx.aws_account_id = String(firstApp?.aws_account_id ?? props.defaultAwsAccountId ?? '');
      createAppCtx.region = String(firstApp?.region ?? props.defaultRegion ?? '');
      appDomainMap.value = {};
      appRows.value.forEach(row => {
        const domains = getAppDomains(row);
        if (domains.length) appDomainMap.value[row.rowKey] = domains;
      });
      const accountIds = getProjectCloudflareAccountIds();
      if (accountIds.length) void loadDomainsByAccountIds(accountIds);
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
      const cloudflareAccountIds = getProjectCloudflareAccountIds();
      const payload = {
        name: formData.name.trim(),
        description: formData.description,
        cloudflare_account_ids: cloudflareAccountIds,
        frontend_app: frontendApps.value,
        backend_app: backendApps.value,
        bind_ip: formData.bind_ip,
        remark: formData.remark,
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
    val => {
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
          frontendApps.value = [];
          backendApps.value = [];
          appDomainMap.value = {};
          appDomainLoadingMap.value = {};
          createdDomains.value = [];
          currentAmplifyApp.value = null;
          currentDomainDetailRow.value = null;
          appDomainDetailVisible.value = false;
          dnsGuideDomain.value = null;
          dnsGuideVisible.value = false;
          createDomainVisible.value = false;
          dnsGuideVisible.value = false;
        }
      }
    }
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
    appRows,
    appDomainMap,
    appDomainLoadingMap,
    appDomainDetailVisible,
    currentDomainDetailRow,
    getAppDomains,
    amplifyBindOptions,
    isAnyAppCreating,
    amplifyPickerVisible,
    amplifyPickerQuery,
    amplifyPickerLoading,
    filteredAmplifyOptions,
    openAmplifyPickerDialog,
    handleAppRowExpand,
    refreshAppDomains,
    openAppDomainDetail,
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
    currentAmplifyApp,
    openCreateCustomDomainDialog,
    openAddSubdomainDialog,
    dnsGuideVisible,
    dnsGuideDomain,
    openCreateDialog,
    openUpdateAppDialog,
    handleCreateApp,
    cfAccountList,
    cfAccountLoading,
    createdDomains,
    createDomainVisible,
    creatingDomain,
    createDomainForm,
    createDomainAccountDomains,
    createDomainAccountLoading,
    loadCreateDomainAccountDomains,
    addCreateDomainRow,
    openCreateDomainDialog,
    handleCreateDomain,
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
