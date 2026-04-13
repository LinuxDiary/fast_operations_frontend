<template>
  <div class="k8s-shell">
    <ClusterListPage
      v-if="page === 'list'"
      :loading="clusterListLoading"
      :clusters="clusterList"
      @refresh="refreshClusterList"
      @create="handleCreateCluster"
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
        />
      </div>

      <RawJsonDialog v-model:visible="rawDialogVisible" :title="rawDialogTitle" :text="rawDialogText" @copy="copyRaw" />
    </div>
  </div>
  <CreateKubernetes ref="createKubernetesRef" @refresh="refreshClusterList" />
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
const page = ref<'list' | 'detail'>('list');
const currentCluster = ref<ClusterInfo | null>(null);
const currentClusterName = computed(() => currentCluster.value?.cluster_name || '');
// 提取当前集群节点绑定的 EC2 instance_id（后端返回节点数据包含该字段）
const clusterInstanceIds = computed(() =>
  ((currentCluster.value?.nodes || []) as any[]).map((n: any) => n.instance_id).filter(Boolean)
);
const createKubernetesRef = useTemplateRef('createKubernetesRef');
const { loading: clusterListLoading, clusters: clusterList, refresh: refreshClusterList } = useK8sClusterList();
import { createK8sShellManager } from '@/utils/shellManager';
// 创建集群：逻辑入口保留（你后续实现）
const handleCreateCluster = () => {
  // eslint-disable-next-line no-console
  // console.warn('[k8s] handleCreateCluster placeholder');
  createKubernetesRef.value?.open();
};
const handleAddNodes = (c: ClusterInfo) => {
  // console.log(c);
  // currentCluster.value = c;
  if (!c) return;
  createKubernetesRef.value?.openAddNodes(c);
};
const deleteNode = (n: any) => {
  console.log(n);
  ElMessageBox.confirm('确定要删除该节点吗？', '提示', {
    type: 'warning',
  }).then(async () => {
    try {
      await k8s.deleteNode(clusterId.value, n.metadata.name);
      ElMessage.success('删除成功');
      refreshCurrent();
    } catch (error) {
      ElMessage.error('删除失败');
      console.error('删除失败:', error);
    }
  });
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
    } catch (error) {
      console.error('删除失败:', error);
      // ElMessage.error('删除失败');
    }
  });
};
// 创建 K8s Shell 管理器（复用 Shell 窗口，但连接 namespace 为 /k8s）
const k8sShellManager = createK8sShellManager();
const openPodShell = (pod: any) => {
  const podName = String(pod?.metadata?.name || '').trim();
  const namespace = String(pod?.metadata?.namespace || '').trim();
  const cluster = String(clusterId.value || '').trim();

  // containerName：优先取第一个容器；如果后端支持空则可为空
  const containerName = String(pod?.spec?.containers?.[0]?.name || '').trim();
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
