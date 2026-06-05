import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { k8s } from '@/api';

export type ClusterNodeInfo = {
  id: number;
  node_name: string;
  node_role: string;
  private_ipv4?: string;
  public_ipv4?: string;
  instance_id?: string;
  status?: string;
  instance_type?: string;
};

export type ClusterInfo = {
  cluster_id: string;
  cluster_name: string;
  cluster_version?: string;
  network_plugin?: string;
  pod_cidr?: string;
  service_cidr?: string;
  create_time?: string;
  update_time?: string;
  status?: string;
  nodes?: ClusterNodeInfo[];
};

const asArray = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export function useK8sClusterList() {
  const loading = ref(false);
  const clusters = ref<ClusterInfo[]>([]);

  const refresh = async () => {
    if (loading.value) return;
    loading.value = true;
    try {
      const res = await k8s.getClusterList();
      // 兼容多种返回：{data: []} / [] / {success,data}
      const data = (res && (res.data ?? res)) as unknown;
      clusters.value = asArray<ClusterInfo>(data).map(c => ({
        ...c,
        nodes: asArray<ClusterNodeInfo>(
          c && typeof c === 'object' && !Array.isArray(c) ? (c as Record<string, unknown>).nodes : undefined,
        ),
      }));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : '获取集群列表失败';
      ElMessage.error(msg);
    } finally {
      loading.value = false;
    }
  };

  const sortedClusters = computed(() => {
    return [...clusters.value].sort((a, b) => String(a.cluster_name || '').localeCompare(String(b.cluster_name || '')));
  });

  onMounted(() => {
    refresh();
  });

  return {
    loading,
    clusters: sortedClusters,
    refresh,
  };
}

