<template>
  <div class="k8s-shell">
    <ClusterListPage
      v-if="page === 'list'"
      :loading="clusterListLoading"
      :clusters="clusterList"
      @refresh="refreshClusterList"
      @create="handleCreateCluster"
      @import="openImportClusterDialog"
      @open="openClusterDetail"
      @delete="deleteCluster"
      @add-nodes="handleAddNodes"
    />

    <div v-else class="k8s-management">
      <div class="detail-header">
        <el-button @click="page = 'list'">返回</el-button>
        <div class="detail-title">
          <div class="name">{{ currentClusterName || '集群详情' }}</div>
          <div class="sub">选择集群后浏览节点 / 命名空间 / 工作负载</div>
        </div>
      </div>

      <K8sToolbar
        v-model:cluster-id="clusterId"
        v-model:active-tab="activeTab"
        v-model:keyword="keyword"
        v-model:auto-refresh="autoRefresh"
        v-model:auto-refresh-interval-ms="autoRefreshIntervalMs"
        :clusters="clusterList"
        :recent-cluster-ids="recentClusterIds"
        :loading="loading"
        :loading-all="loadingAll"
        :last-updated-text="lastUpdatedText"
        @remember-cluster-id="rememberClusterId"
        @refresh-current="refreshCurrent"
        @refresh-all="refreshAll"
        @add-nodes="handleAddNodes"
      />

      <div class="content">
        <template v-if="activeTab === 'yaml-editor'">
          <YamlEditorPanel />
        </template>

        <template v-else-if="activeTab === 'nodes'">
          <el-empty v-if="!loading && filteredCurrentItems.length === 0" description="暂无数据" :image-size="90" />
          <NodesPanel v-else :items="filteredCurrentItems" @open-raw="openRaw" @delete="deleteNode" />
        </template>

        <template v-else-if="activeTab === 'pvs'">
          <el-empty v-if="!loading && filteredCurrentItems.length === 0" description="暂无数据" :image-size="90" />
          <PvPanel v-else :items="filteredCurrentItems" @open-raw="openRaw" />
        </template>

        <template v-else-if="activeTab === 'hosts'">
          <CloudHostsPanel :instance-ids="clusterInstanceIds" />
        </template>

        <NamespacePanel
          v-else
          v-model:ns-tab="nsTab"
          v-model:namespace-keyword="namespaceKeyword"
          v-model:opened-namespaces="openedNamespaces"
          :loading-namespaces="loadingNamespaces"
          :loading-overview="loadingOverview"
          :loading-workloads="loadingWorkloads"
          :deployment-action-loading-key="deploymentActionLoadingKey"
          :selected-namespace="selectedNamespace"
          :selected-namespace-label="selectedNamespaceLabel"
          :all-namespace-count="allNamespaceCount"
          :filtered-namespaces="filteredNamespaces"
          :namespace-count-map="namespaceCountMap"
          :grouped-by-namespace="groupedByNamespace"
          :items="filteredCurrentItems"
          :overview-stats="overviewStats"
          :overview-health="overviewHealth"
          :deployments-in-selected-namespace="deploymentsInSelectedNamespace"
          :pods-in-selected-namespace="podsInSelectedNamespace"
          @refresh-namespaces="refreshNamespaces"
          @refresh-current="refreshCurrent"
          @refresh-overview="refreshOverview"
          @refresh-workloads="refreshWorkloads"
          @select-namespace="selectNamespace"
          @open-raw="openRaw"
          @shell="openPodShell"
          @scale-deployment="handleScaleDeployment"
          @restart-deployment="handleRestartDeployment"
        />
      </div>

      <RawJsonDialog v-model:visible="rawDialogVisible" :title="rawDialogTitle" :text="rawDialogText" @copy="copyRaw" />
    </div>
  </div>
  <CreateKubernetes ref="createKubernetesRef" @refresh="refreshClusterList" />

  <el-dialog v-model="importClusterVisible" title="导入集群" width="720px" :close-on-click-modal="false">
    <el-form ref="importFormRef" :model="importForm" :rules="importRules" label-width="110px">
      <el-form-item label="云主机" prop="cloudHostIds">
        <selectCloudHost v-model:objValue="importForm.cloudHostIds" placeholder="请选择云主机" style="width: 100%" />
      </el-form-item>
      <el-form-item label="集群名称" prop="clusterName">
        <el-input v-model="importForm.clusterName" placeholder="请输入集群名称" />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="importForm.remark" type="textarea" :rows="3" placeholder="可选" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="importClusterVisible = false">取消</el-button>
      <el-button type="primary" :loading="importClusterLoading" @click="submitImportCluster">导入</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch, useTemplateRef } from 'vue';
import ClusterListPage from './comps/ClusterListPage.vue';
import K8sToolbar from './comps/K8sToolbar.vue';
import YamlEditorPanel from './comps/YamlEditorPanel.vue';
import NodesPanel from './comps/NodesPanel.vue';
import NamespacePanel from './comps/NamespacePanel.vue';
import PvPanel from './comps/PvPanel.vue';
import RawJsonDialog from './comps/RawJsonDialog.vue';
import { useK8sExplorer } from './composables/useK8sExplorer';
import { useK8sClusterList } from './composables/useK8sClusterList';
import type { ClusterInfo } from './composables/useK8sClusterList';
import CreateKubernetes from './comps/CreateKubernetes.vue';
import CloudHostsPanel from './comps/CloudHostsPanel.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { k8s } from '@renderer/api';
import request from '@renderer/api/request';
import selectCloudHost from '@renderer/components/selectCloudHost/index.vue';
import type { FormInstance, FormRules } from 'element-plus';
import type { Param } from '@renderer/types/indexApi';
const page = ref<'list' | 'detail'>('list');
const currentCluster = ref<ClusterInfo | null>(null);
const currentClusterName = computed(() => currentCluster.value?.cluster_name || '');
// 提取当前集群节点绑定的 EC2 instance_id（后端返回节点数据包含该字段）
const clusterInstanceIds = computed(() => {
  const nodes = currentCluster.value?.nodes ?? [];
  return nodes
    .map((n) => (typeof n.instance_id === 'string' ? n.instance_id : ''))
    .filter((id): id is string => Boolean(id));
});
const createKubernetesRef = useTemplateRef('createKubernetesRef');
const { loading: clusterListLoading, clusters: clusterList, refresh: refreshClusterList } = useK8sClusterList();
import { createK8sShellManager } from '@/utils/shellManager';

const importClusterVisible = ref(false);
const importClusterLoading = ref(false);
const importFormRef = ref<FormInstance>();
const importForm = ref({
  cloudHostIds: [] as string[],
  clusterName: '',
  remark: '',
});
const importRules: FormRules = {
  cloudHostIds: [
    {
      validator: (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
        const ids = Array.isArray(value) ? value : [];
        if (ids.length === 0) return callback(new Error('请选择云主机'));
        callback();
      },
      trigger: 'change',
    },
  ],
  clusterName: [{ required: true, message: '请输入集群名称', trigger: 'blur' }],
};

watch(
  () => importForm.value.cloudHostIds,
  (ids) => {
    if (!Array.isArray(ids) || ids.length <= 1) return;
    const last = ids[ids.length - 1];
    importForm.value.cloudHostIds = last ? [last] : [];
  },
  { deep: true },
);

const openImportClusterDialog = () => {
  importForm.value = {
    cloudHostIds: [],
    clusterName: '',
    remark: '',
  };
  importFormRef.value?.clearValidate();
  importClusterVisible.value = true;
};

const submitImportCluster = async () => {
  const ok = await importFormRef.value?.validate().catch(() => false);
  if (!ok) return;
  const hostIdStr = importForm.value.cloudHostIds[0] || '';
  const cloudHostId = Number(hostIdStr);
  if (!Number.isFinite(cloudHostId) || !Number.isInteger(cloudHostId) || cloudHostId <= 0) {
    ElMessage.warning('云主机 ID 不合法');
    return;
  }
  const clusterName = importForm.value.clusterName.trim();
  if (!clusterName) {
    ElMessage.warning('请输入集群名称');
    return;
  }
  const payload: Param.importClusterReq = {
    cloudHostId,
    clusterName,
    remark: importForm.value.remark.trim() ? importForm.value.remark.trim() : undefined,
  };
  importClusterLoading.value = true;
  try {
    await request.post('/kubernetes/import-cluster', payload) as unknown as Param.importClusterResp;
    ElMessage.success('导入集群成功');
    importClusterVisible.value = false;
    refreshClusterList();
  } catch {
    ElMessage.error('导入集群失败');
  } finally {
    importClusterLoading.value = false;
  }
};

// 创建集群：逻辑入口保留（你后续实现）
const handleCreateCluster = () => {
  // eslint-disable-next-line no-console
  // console.warn('[k8s] handleCreateCluster placeholder');
  createKubernetesRef.value?.open();
};
type ClusterOption = { cluster_id: string; cluster_name: string };
const handleAddNodes = (c: ClusterInfo | ClusterOption | undefined) => {
  if (!c) return;
  const cluster = clusterList.value.find((x) => x.cluster_id === c.cluster_id) ?? null;
  const next: ClusterInfo =
    cluster ??
    ({
      cluster_id: c.cluster_id,
      cluster_name: c.cluster_name,
      nodes: [],
    } satisfies ClusterInfo);
  createKubernetesRef.value?.openAddNodes(next);
};
type K8sNodeLike = { metadata?: { name?: string } };
const deleteNode = (n: K8sNodeLike) => {
  const nodeName = String(n.metadata?.name || '').trim();
  if (!nodeName) {
    ElMessage.warning('节点名称为空');
    return;
  }
  ElMessageBox.confirm('确定要删除该节点吗？', '提示', {
    type: 'warning',
  }).then(async () => {
    try {
      await k8s.deleteNode(clusterId.value, nodeName);
      ElMessage.success('删除成功');
      refreshCurrent();
    } catch (_error: unknown) {
      ElMessage.error('删除失败');
    }
  });
};

type K8sDeploymentLike = {
  metadata?: { name?: string; namespace?: string };
  spec?: { replicas?: number };
};

const deploymentActionLoadingKey = ref('');

const deploymentActionKey = (deployment: K8sDeploymentLike, action: 'scale' | 'restart') => {
  const namespace = String(deployment.metadata?.namespace || '');
  const name = String(deployment.metadata?.name || '');
  return `${action}:${namespace}:${name}`;
};

const getDeploymentTarget = (deployment: K8sDeploymentLike) => {
  const cluster = String(clusterId.value || '').trim();
  const namespace = String(deployment.metadata?.namespace || '').trim();
  const name = String(deployment.metadata?.name || '').trim();
  if (!cluster) {
    ElMessage.warning('请先选择集群');
    return null;
  }
  if (!namespace || !name) {
    ElMessage.warning('Deployment 信息不完整');
    return null;
  }
  return { cluster, namespace, name };
};

const assertK8sSuccess = (res: any) => {
  if (res && typeof res === 'object' && res.success === false) {
    throw new Error(String(res.message || '操作失败'));
  }
};

const refreshAfterDeploymentAction = async () => {
  if (activeTab.value !== 'namespaces') {
    await refreshCurrent();
    return;
  }
  if (nsTab.value === 'overview') await refreshOverview();
  else if (nsTab.value === 'workloads') await refreshWorkloads();
  else await refreshCurrent();
};

const handleScaleDeployment = async (deployment: K8sDeploymentLike) => {
  const target = getDeploymentTarget(deployment);
  if (!target) return;
  const currentReplicas = Number(deployment.spec?.replicas ?? 1);
  const { value } = await ElMessageBox.prompt(`Deployment：${target.name}`, '伸缩 Deployment', {
    inputValue: String(Number.isFinite(currentReplicas) ? currentReplicas : 1),
    inputPattern: /^\d+$/,
    inputErrorMessage: '副本数必须是非负整数',
    confirmButtonText: '确定',
    cancelButtonText: '取消',
  }).catch(() => ({ value: '' }));
  if (value === '') return;
  const replicas = Number(value);
  if (!Number.isInteger(replicas) || replicas < 0) {
    ElMessage.warning('副本数必须是非负整数');
    return;
  }
  deploymentActionLoadingKey.value = deploymentActionKey(deployment, 'scale');
  try {
    const res = await k8s.scaleDeployment({
      cluster_id: target.cluster,
      namespace: target.namespace,
      deployment_name: target.name,
      replicas,
    });
    assertK8sSuccess(res);
    ElMessage.success('伸缩操作已提交');
    await refreshAfterDeploymentAction();
  } catch (error: any) {
    ElMessage.error(error?.message || '伸缩操作失败');
  } finally {
    deploymentActionLoadingKey.value = '';
  }
};

const handleRestartDeployment = async (deployment: K8sDeploymentLike) => {
  const target = getDeploymentTarget(deployment);
  if (!target) return;
  const confirmed = await ElMessageBox.confirm(`确定要重启 Deployment「${target.name}」吗？`, '重启 Deployment', {
    type: 'warning',
    confirmButtonText: '重启',
    cancelButtonText: '取消',
  }).then(() => true).catch(() => false);
  if (!confirmed) return;
  deploymentActionLoadingKey.value = deploymentActionKey(deployment, 'restart');
  try {
    const res = await k8s.restartDeployment({
      cluster_id: target.cluster,
      namespace: target.namespace,
      deployment_name: target.name,
      reason: '',
    });
    assertK8sSuccess(res);
    ElMessage.success('重启操作已提交');
    await refreshAfterDeploymentAction();
  } catch (error: any) {
    ElMessage.error(error?.message || '重启操作失败');
  } finally {
    deploymentActionLoadingKey.value = '';
  }
};

const {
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
  filteredNamespaces,
  groupedByNamespace,
  filteredCurrentItems,
  allNamespaceCount,
  selectedNamespaceLabel,
  namespaceCountMap,
  rememberClusterId,
  refreshCurrent,
  refreshAll,
  refreshNamespaces,
  refreshOverview,
  refreshWorkloads,
  selectNamespace,
  rawDialogVisible,
  rawDialogTitle,
  rawDialogText,
  openRaw,
  copyRaw,
  overviewStats,
  overviewHealth,
  deploymentsInSelectedNamespace,
  podsInSelectedNamespace,
} = useK8sExplorer();

const openClusterDetail = (c: ClusterInfo) => {
  currentCluster.value = c;
  page.value = 'detail';
  rememberClusterId(c.cluster_id);
  activeTab.value = 'namespaces';
  nsTab.value = 'overview';
};
const deleteCluster = (c: ClusterInfo) => {
  ElMessageBox.confirm('确定要删除该集群记录吗？', '提示', {
    type: 'warning',
  }).then(async () => {
    try {
      await k8s.deleteCluster(c.cluster_id);
      ElMessage.success('删除成功');
      refreshClusterList();
    } catch (_error: unknown) {
      ElMessage.error('删除失败');
    }
  });
};
// 创建 K8s Shell 管理器（复用 Shell 窗口，但连接 namespace 为 /k8s）
const k8sShellManager = createK8sShellManager();
type PodLike = {
  metadata?: { name?: string; namespace?: string };
  spec?: { containers?: Array<{ name?: string }> };
};
const openPodShell = (pod: PodLike) => {
  const podName = String(pod.metadata?.name || '').trim();
  const namespace = String(pod.metadata?.namespace || '').trim();
  const cluster = String(clusterId.value || '').trim();

  // containerName：优先取第一个容器；如果后端支持空则可为空
  const containerName = String(pod.spec?.containers?.[0]?.name || '').trim();
  k8sShellManager.handlePodShell({
    clusterId: cluster,
    namespace,
    podName,
    containerName,
  });
};
watch(
  () => clusterId.value,
  id => {
    if (page.value !== 'detail') return;
    if (!id) return;
    currentCluster.value = clusterList.value.find(x => x.cluster_id === id) || null;
    // 切换集群时，重置命名空间选择，避免旧 namespace 过滤导致“无数据”
    selectedNamespace.value = '__all__';
    openedNamespaces.value = [];
    if (activeTab.value === 'namespaces') {
      refreshNamespaces();
      if (nsTab.value === 'overview') refreshOverview();
      else if (nsTab.value === 'workloads') refreshWorkloads();
      else refreshCurrent();
    } else {
      refreshCurrent();
    }
  }
);
</script>

<style scoped>
.k8s-shell {
  width: 100%;
  height: 100%;
  padding: 12px;
  overflow: auto;
  background: #f5f7fa;
}

.k8s-management {
  width: 100%;
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.detail-title .name {
  font-size: 16px;
  font-weight: 800;
  color: #303133;
}
.detail-title .sub {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}

.content {
  width: 100%;
  flex: 1;
  overflow: auto;
}
</style>
