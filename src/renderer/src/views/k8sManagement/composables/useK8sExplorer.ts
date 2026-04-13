import { computed, onUnmounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { k8s } from '@/api';

export type ResourceTab = 'nodes' | 'namespaces' | 'pvs' | 'yaml-editor' | 'hosts';
export type NsResourceTab =
  | 'overview'
  | 'workloads'
  | 'services'
  | 'deployments'
  | 'pods'
  | 'ingresses'
  | 'configmaps'
  | 'secrets'
  | 'pvcs';

export const ALL_NAMESPACE = '__all__';

const STORAGE_KEY_CLUSTER_ID = 'k8sManagement.clusterId';
const STORAGE_KEY_RECENT_CLUSTER_IDS = 'k8sManagement.recentClusterIds';

const safeParseJsonArray = (raw: string | null): string[] => {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter(Boolean).map(String) : [];
  } catch {
    return [];
  }
};

export function useK8sExplorer() {
  const clusterId = ref<string>(localStorage.getItem(STORAGE_KEY_CLUSTER_ID) || '');
  const recentClusterIds = ref<string[]>(safeParseJsonArray(localStorage.getItem(STORAGE_KEY_RECENT_CLUSTER_IDS)));

  const rememberClusterId = (val: unknown) => {
    const id = String(val || '').trim();
    clusterId.value = id;
    localStorage.setItem(STORAGE_KEY_CLUSTER_ID, id);

    if (!id) return;
    const next = [id, ...recentClusterIds.value.filter(x => x !== id)].slice(0, 20);
    recentClusterIds.value = next;
    localStorage.setItem(STORAGE_KEY_RECENT_CLUSTER_IDS, JSON.stringify(next));
  };

  const activeTab = ref<ResourceTab>('nodes');
  const nsTab = ref<NsResourceTab>('deployments');

  const keyword = ref('');
  const namespaceKeyword = ref('');

  const loading = ref(false);
  const loadingAll = ref(false);
  const loadingNamespaces = ref(false);
  const loadingOverview = ref(false);
  const loadingWorkloads = ref(false);

  const lastUpdatedAt = ref<number | null>(null);

  const autoRefresh = ref(false);
  const autoRefreshIntervalMs = ref<number>(60_000);

  const openedNamespaces = ref<string[]>([]);
  const selectedNamespace = ref<string>(ALL_NAMESPACE);

  const nodes = ref<any[]>([]);
  const namespaces = ref<any[]>([]);
  const services = ref<any[]>([]);
  const deployments = ref<any[]>([]);
  const pods = ref<any[]>([]);
  const ingresses = ref<any[]>([]);
  const configmaps = ref<any[]>([]);
  const secrets = ref<any[]>([]);
  const pvs = ref<any[]>([]);
  const pvcs = ref<any[]>([]);

  const rawDialogVisible = ref(false);
  const rawDialogTitle = ref('');
  const rawDialogText = ref('');

  const normalizeList = (res: any): any[] => {
    return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
  };

  const requireClusterId = (): string | null => {
    const id = clusterId.value.trim();
    if (!id) {
      ElMessage.warning('请先输入 cluster_id');
      return null;
    }
    return id;
  };

  const fetchNodes = async () => {
    const id = requireClusterId();
    if (!id) return;
    const res = await k8s.getList({ cluster_id: id });
    nodes.value = normalizeList(res);
  };
  const fetchNamespaces = async () => {
    const id = requireClusterId();
    if (!id) return;
    const res = await k8s.getNamespaces({ cluster_id: id });
    namespaces.value = normalizeList(res);
  };
  const fetchServices = async () => {
    const id = requireClusterId();
    if (!id) return;
    const res = await k8s.getServices({ cluster_id: id, namespace: currentNamespaceParam() });
    services.value = normalizeList(res);
  };
  const fetchDeployments = async () => {
    const id = requireClusterId();
    if (!id) return;
    const res = await k8s.getDeployments({ cluster_id: id, namespace: currentNamespaceParam() });
    deployments.value = normalizeList(res);
  };

  const currentNamespaceParam = (): string => {
    // 后端接口已改为必须携带 namespace 参数；“全部命名空间”用空字符串表示（由后端决定是否视为全部）
    return selectedNamespace.value === ALL_NAMESPACE ? '' : selectedNamespace.value;
  };

  const fetchPods = async () => {
    const id = requireClusterId();
    if (!id) return;
    const res = await k8s.getPods({ cluster_id: id, namespace: currentNamespaceParam() });
    pods.value = normalizeList(res);
  };
  const fetchIngresses = async () => {
    const id = requireClusterId();
    if (!id) return;
    const res = await k8s.getIngresses({ cluster_id: id, namespace: currentNamespaceParam() });
    ingresses.value = normalizeList(res);
  };
  const fetchConfigMaps = async () => {
    const id = requireClusterId();
    if (!id) return;
    const res = await k8s.getConfigMaps({ cluster_id: id, namespace: currentNamespaceParam() });
    configmaps.value = normalizeList(res);
  };
  const fetchSecrets = async () => {
    const id = requireClusterId();
    if (!id) return;
    const res = await k8s.getSecrets({ cluster_id: id, namespace: currentNamespaceParam() });
    secrets.value = normalizeList(res);
  };
  const fetchPVs = async () => {
    const id = requireClusterId();
    if (!id) return;
    const res = await k8s.getPersistentVolumes({ cluster_id: id });
    pvs.value = normalizeList(res);
  };
  const fetchPVCs = async () => {
    const id = requireClusterId();
    if (!id) return;
    const res = await k8s.getPersistentVolumeClaims({ cluster_id: id, namespace: currentNamespaceParam() });
    pvcs.value = normalizeList(res);
  };

  const refreshNamespaces = async () => {
    if (loadingNamespaces.value) return;
    loadingNamespaces.value = true;
    try {
      await fetchNamespaces();
    } catch (e: any) {
      ElMessage.error(e?.message || '获取命名空间失败');
    } finally {
      loadingNamespaces.value = false;
    }
  };

  const refreshCurrent = async () => {
    if (loading.value) return;
    loading.value = true;
    try {
      if (activeTab.value === 'nodes') await fetchNodes();
      else if (activeTab.value === 'pvs') await fetchPVs();
      else if (activeTab.value === 'namespaces') {
        if (!namespaces.value.length) await fetchNamespaces();
        if (nsTab.value === 'overview') {
          // 概览使用单独的 refreshOverview()，这里不做事情
        } else if (nsTab.value === 'workloads') {
          // 工作负载使用单独的 refreshWorkloads()，这里不做事情
        } else if (nsTab.value === 'services') await fetchServices();
        else if (nsTab.value === 'deployments') await fetchDeployments();
        else if (nsTab.value === 'pods') await fetchPods();
        else if (nsTab.value === 'ingresses') await fetchIngresses();
        else if (nsTab.value === 'configmaps') await fetchConfigMaps();
        else if (nsTab.value === 'secrets') await fetchSecrets();
        else if (nsTab.value === 'pvcs') await fetchPVCs();
      }
      lastUpdatedAt.value = Date.now();
    } catch (e: any) {
      ElMessage.error(e?.message || '拉取失败');
    } finally {
      loading.value = false;
    }
  };

  const refreshAll = async () => {
    if (loadingAll.value) return;
    loadingAll.value = true;
    try {
      await fetchNodes();
      await fetchNamespaces();
      await fetchServices();
      await fetchDeployments();
      await fetchPods();
      await fetchIngresses();
      await fetchConfigMaps();
      await fetchSecrets();
      await fetchPVs();
      await fetchPVCs();
      lastUpdatedAt.value = Date.now();
      ElMessage.success('已刷新全部');
    } catch (e: any) {
      ElMessage.error(e?.message || '刷新全部失败');
    } finally {
      loadingAll.value = false;
    }
  };

  const matchesKeyword = (item: any, kw: string): boolean => {
    if (!kw) return true;
    const name = String(item?.metadata?.name || '');
    const ns = String(item?.metadata?.namespace || '');
    const node = String(item?.spec?.nodeName || '');
    return `${name} ${ns} ${node}`.toLowerCase().includes(kw);
  };

  const currentItems = computed<any[]>(() => {
    if (activeTab.value === 'nodes') return nodes.value;
    if (activeTab.value === 'pvs') return pvs.value;
    if (activeTab.value === 'namespaces') {
      // overview 不展示列表，仍返回当前 tab 对应数据（用于侧边栏计数和过滤逻辑）
      if (nsTab.value === 'overview') return deployments.value;
      if (nsTab.value === 'workloads') return deployments.value;
      if (nsTab.value === 'services') return services.value;
      if (nsTab.value === 'deployments') return deployments.value;
      if (nsTab.value === 'pods') return pods.value;
      if (nsTab.value === 'ingresses') return ingresses.value;
      if (nsTab.value === 'configmaps') return configmaps.value;
      if (nsTab.value === 'secrets') return secrets.value;
      if (nsTab.value === 'pvcs') return pvcs.value;
      return namespaces.value;
    }
    return [];
  });

  const filteredCurrentItems = computed<any[]>(() => {
    const kw = keyword.value.trim().toLowerCase();
    let list = currentItems.value.filter(it => matchesKeyword(it, kw));

    if (activeTab.value === 'namespaces' && selectedNamespace.value !== ALL_NAMESPACE) {
      list = list.filter(it => String(it?.metadata?.namespace || '') === selectedNamespace.value);
    }

    return list.sort((a, b) => String(a?.metadata?.name || '').localeCompare(String(b?.metadata?.name || '')));
  });

  const groupedByNamespace = computed(() => {
    const map = new Map<string, any[]>();
    filteredCurrentItems.value.forEach(it => {
      const ns = String(it?.metadata?.namespace || 'default');
      const arr = map.get(ns) || [];
      arr.push(it);
      map.set(ns, arr);
    });
    return Array.from(map.entries())
      .map(([namespace, items]) => ({ namespace, items }))
      .sort((a, b) => a.namespace.localeCompare(b.namespace));
  });

  const filteredNamespaces = computed(() => {
    const kw = namespaceKeyword.value.trim().toLowerCase();
    const list = namespaces.value.filter(ns => {
      const name = String(ns?.metadata?.name || '');
      return !kw || name.toLowerCase().includes(kw);
    });
    return list.sort((a, b) => String(a?.metadata?.name || '').localeCompare(String(b?.metadata?.name || '')));
  });

  const allNamespaceCount = computed(() => currentItems.value.length);
  const selectedNamespaceLabel = computed(() =>
    selectedNamespace.value === ALL_NAMESPACE ? '全部命名空间' : selectedNamespace.value || '-'
  );

  const selectNamespace = (ns: string) => {
    selectedNamespace.value = ns || ALL_NAMESPACE;

    // 切换命名空间后：立即触发重新拉取（后端已按 namespace 过滤）
    if (activeTab.value !== 'namespaces') return;
    if (nsTab.value === 'overview') void refreshOverview();
    else if (nsTab.value === 'workloads') void refreshWorkloads();
    else void refreshCurrent();
  };

  const refreshOverview = async () => {
    if (loadingOverview.value) return;
    loadingOverview.value = true;
    try {
      const id = requireClusterId();
      if (!id) return;
      if (!namespaces.value.length) await fetchNamespaces();
      // kuboard 风格概览：优先展示“运行的应用”=> deployments + pods + services
      await Promise.all([fetchDeployments(), fetchPods(), fetchServices()]);
      lastUpdatedAt.value = Date.now();
    } catch (e: any) {
      ElMessage.error(e?.message || '获取概览失败');
    } finally {
      loadingOverview.value = false;
    }
  };

  const refreshWorkloads = async () => {
    if (loadingWorkloads.value) return;
    loadingWorkloads.value = true;
    try {
      const id = requireClusterId();
      if (!id) return;
      if (!namespaces.value.length) await fetchNamespaces();
      // kuboard 风格工作负载：至少 deployments + pods + services
      await Promise.all([fetchDeployments(), fetchPods(), fetchServices()]);
      lastUpdatedAt.value = Date.now();
    } catch (e: any) {
      ElMessage.error(e?.message || '获取工作负载失败');
    } finally {
      loadingWorkloads.value = false;
    }
  };

  const namespaceCountMap = computed<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    const list = currentItems.value;
    for (const it of list) {
      const ns = String(it?.metadata?.namespace || '');
      if (!ns) continue;
      map[ns] = (map[ns] || 0) + 1;
    }
    return map;
  });

  const inSelectedNs = (item: any): boolean => {
    if (selectedNamespace.value === ALL_NAMESPACE) return true;
    return String(item?.metadata?.namespace || '') === selectedNamespace.value;
  };

  const overviewStats = computed(() => {
    const dep = deployments.value.filter(inSelectedNs);
    const pod = pods.value.filter(inSelectedNs);
    const svc = services.value.filter(inSelectedNs);

    const podsByPhase: Record<string, number> = {};
    for (const p of pod) {
      const phase = String(p?.status?.phase || 'Unknown');
      podsByPhase[phase] = (podsByPhase[phase] || 0) + 1;
    }

    const deploymentReady = dep.reduce(
      (acc, d) => {
        acc.planned += Number(d?.spec?.replicas ?? 0) || 0;
        acc.ready += Number(d?.status?.readyReplicas ?? 0) || 0;
        acc.available += Number(d?.status?.availableReplicas ?? 0) || 0;
        return acc;
      },
      { planned: 0, ready: 0, available: 0 }
    );

    return {
      deployments: {
        count: dep.length,
        planned: deploymentReady.planned,
        ready: deploymentReady.ready,
        available: deploymentReady.available,
      },
      pods: {
        count: pod.length,
        byPhase: podsByPhase,
      },
      services: {
        count: svc.length,
      },
    };
  });

  const overviewHealth = computed(() => {
    const notReadyReasons: string[] = [];
    const dep = overviewStats.value.deployments;
    const pods = overviewStats.value.pods.byPhase;

    if (dep.planned > 0 && dep.ready < dep.planned) notReadyReasons.push(`Deployment Ready ${dep.ready}/${dep.planned}`);
    if (dep.planned > 0 && dep.available < dep.planned) notReadyReasons.push(`Deployment Available ${dep.available}/${dep.planned}`);

    const pending = Number(pods.Pending || 0);
    const failed = Number(pods.Failed || 0);
    const unknown = Number(pods.Unknown || 0);
    if (pending > 0) notReadyReasons.push(`Pod Pending ${pending}`);
    if (failed > 0) notReadyReasons.push(`Pod Failed ${failed}`);
    if (unknown > 0) notReadyReasons.push(`Pod Unknown ${unknown}`);

    const ok = notReadyReasons.length === 0;
    return {
      ok,
      tagType: ok ? ('success' as const) : ('danger' as const),
      text: ok ? 'Ready' : 'NotReady',
      detail: ok ? '所有关键资源处于健康状态' : notReadyReasons.join('；'),
    };
  });

  const deploymentsInSelectedNamespace = computed<any[]>(() => {
    const list = deployments.value.filter(inSelectedNs);
    return list.sort((a, b) => String(a?.metadata?.name || '').localeCompare(String(b?.metadata?.name || '')));
  });
  const podsInSelectedNamespace = computed<any[]>(() => {
    const list = pods.value.filter(inSelectedNs);
    return list.sort((a, b) => String(a?.metadata?.name || '').localeCompare(String(b?.metadata?.name || '')));
  });

  watch(
    () => groupedByNamespace.value,
    groups => {
      if (activeTab.value !== 'namespaces') return;
      if (selectedNamespace.value !== ALL_NAMESPACE) return;
      if (!openedNamespaces.value.length && groups.length) openedNamespaces.value = [groups[0].namespace];
    },
    { immediate: true }
  );

  watch(
    () => activeTab.value,
    async tab => {
      if (tab !== 'namespaces') return;
      if (!namespaces.value.length) await refreshNamespaces();
    },
    { immediate: true }
  );

  watch(
    () => nsTab.value,
    () => {
      if (activeTab.value !== 'namespaces') return;
      if (nsTab.value === 'overview') refreshOverview();
      else if (nsTab.value === 'workloads') refreshWorkloads();
      else refreshCurrent();
    }
  );

  // 切换命名空间：需要重新请求（后端 pods 接口已按 namespace 过滤）
  watch(
    () => selectedNamespace.value,
    () => {
      if (activeTab.value !== 'namespaces') return;
      if (nsTab.value === 'overview') refreshOverview();
      else if (nsTab.value === 'workloads') refreshWorkloads();
      else refreshCurrent();
    }
  );

  // auto refresh
  let refreshTimer: number | null = null;
  const setupAutoRefresh = () => {
    if (refreshTimer) {
      window.clearInterval(refreshTimer);
      refreshTimer = null;
    }
    if (!autoRefresh.value) return;
    refreshTimer = window.setInterval(() => {
      refreshCurrent();
    }, autoRefreshIntervalMs.value);
  };
  watch([autoRefresh, autoRefreshIntervalMs], setupAutoRefresh, { immediate: true });
  onUnmounted(() => {
    if (refreshTimer) window.clearInterval(refreshTimer);
  });

  const lastUpdatedText = computed(() => (lastUpdatedAt.value ? new Date(lastUpdatedAt.value).toLocaleString() : '-'));

  const openRaw = (kind: string, obj: any) => {
    const name = obj?.metadata?.name ? String(obj.metadata.name) : '-';
    const ns = obj?.metadata?.namespace ? String(obj.metadata.namespace) : '';
    rawDialogTitle.value = ns ? `${kind} ${ns}/${name}` : `${kind} ${name}`;
    try {
      rawDialogText.value = JSON.stringify(obj, null, 2);
    } catch {
      rawDialogText.value = String(obj);
    }
    rawDialogVisible.value = true;
  };

  const copyRaw = async () => {
    const text = rawDialogText.value || '';
    try {
      await navigator.clipboard.writeText(text);
      ElMessage.success('已复制');
    } catch {
      ElMessage.warning('复制失败，请手动复制');
    }
  };

  return {
    // state
    clusterId,
    recentClusterIds,
    activeTab,
    nsTab,
    keyword,
    namespaceKeyword,
    loading,
    loadingAll,
    loadingNamespaces,
    loadingOverview,
    loadingWorkloads,
    autoRefresh,
    autoRefreshIntervalMs,
    lastUpdatedText,
    openedNamespaces,
    selectedNamespace,

    // lists
    namespaces,
    filteredNamespaces,
    filteredCurrentItems,
    groupedByNamespace,
    namespaceCountMap,

    // labels
    allNamespaceCount,
    selectedNamespaceLabel,

    // actions
    rememberClusterId,
    refreshCurrent,
    refreshAll,
    refreshNamespaces,
    refreshOverview,
    refreshWorkloads,
    selectNamespace,

    // raw dialog
    rawDialogVisible,
    rawDialogTitle,
    rawDialogText,
    openRaw,
    copyRaw,

    // for overview panel
    overviewStats,
    overviewHealth,
    deploymentsInSelectedNamespace,
    podsInSelectedNamespace,
  };
}

export type K8sExplorer = ReturnType<typeof useK8sExplorer>;
