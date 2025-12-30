<template>
  <div class="k8s-management">
    <!-- 创建集群 -->
    <el-card class="create-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span>创建集群</span>
        </div>
      </template>
      <el-form ref="createFormRef" :model="k8sForm" :rules="rules" label-width="90px" class="create-form">
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="集群名称" prop="name">
              <el-input v-model="k8sForm.name" placeholder="例如：prod-k8s" clearable />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="集群类型" prop="type">
              <el-select v-model="k8sForm.type" placeholder="请选择" style="width: 100%" clearable>
                <el-option label="Kubernetes" value="k8s" />
                <el-option label="K3s" value="k3s" />
                <el-option label="EKS" value="eks" />
                <el-option label="ACK" value="ack" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="集群状态" prop="status">
              <el-select v-model="k8sForm.status" placeholder="请选择" style="width: 100%" clearable>
                <el-option label="正常" value="healthy" />
                <el-option label="告警" value="warning" />
                <el-option label="异常" value="error" />
                <el-option label="未知" value="unknown" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <div class="create-actions">
          <el-button type="primary" @click="handleCreate">创建</el-button>
          <el-button @click="resetCreateForm">重置</el-button>
        </div>
      </el-form>
    </el-card>

    <!-- 集群展示（块状） -->
    <div class="k8s-grid">
      <el-empty v-if="clusters.length === 0" description="暂无集群，请先创建" :image-size="90" />

      <el-card v-for="cluster in clusters" :key="cluster.id" class="cluster-card" shadow="hover">
        <template #header>
          <div class="cluster-header">
            <div class="cluster-title">
              <span class="cluster-name">{{ cluster.name }}</span>
              <el-tag size="small" :type="statusTagType(cluster.status)">{{ statusText(cluster.status) }}</el-tag>
              <el-tag size="small" type="info">{{ typeText(cluster.type) }}</el-tag>
            </div>
            <div class="cluster-actions">
              <el-button size="small" @click="openClusterLogs(cluster)">集群日志</el-button>
              <el-button size="small" type="danger" plain @click="removeCluster(cluster.id)">删除</el-button>
            </div>
          </div>
        </template>

        <div class="namespace-section">
          <div class="section-row">
            <div class="section-title">命名空间</div>
            <el-button size="small" type="primary" plain @click="openAddNamespace(cluster.id)">添加命名空间</el-button>
          </div>

          <el-collapse v-model="cluster.activeNamespaces" class="namespace-collapse">
            <el-collapse-item
              v-for="ns in cluster.namespaces"
              :key="ns.name"
              :name="ns.name"
              class="namespace-item"
            >
              <template #title>
                <div class="namespace-title">
                  <span class="namespace-name">{{ ns.name }}</span>
                  <el-tag size="small" type="info">{{ ns.ports.length }} 个端口</el-tag>
                </div>
              </template>

              <div class="ports-toolbar">
                <el-button size="small" type="primary" @click="openAddPort(cluster.id, ns.name)">添加端口</el-button>
              </div>

              <el-table :data="ns.ports" size="small" border style="width: 100%">
                <el-table-column prop="name" label="Port 名称" min-width="140" />
                <el-table-column prop="protocol" label="协议" width="90" />
                <el-table-column prop="port" label="端口" width="90" />
                <el-table-column label="计划副本" width="130">
                  <template #default="{ row }">
                    <el-input-number v-model="row.plannedReplicas" :min="0" :max="999" size="small" />
                  </template>
                </el-table-column>
                <el-table-column label="当前副本" width="110">
                  <template #default="{ row }">
                    <el-tag size="small" :type="row.currentReplicas === row.plannedReplicas ? 'success' : 'warning'">
                      {{ row.currentReplicas }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="操作" min-width="200">
                  <template #default="{ row }">
                    <el-button size="small" @click="openPodLogs(cluster, ns.name, row)">日志</el-button>
                    <el-button size="small" @click="openPodSsh(cluster, ns.name, row)">SSH</el-button>
                    <el-button
                      size="small"
                      type="danger"
                      plain
                      @click="removePort(cluster.id, ns.name, row.name)"
                    >
                      删除
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
            </el-collapse-item>
          </el-collapse>
        </div>
      </el-card>
    </div>

    <!-- 弹窗：端口日志 -->
    <el-dialog v-model="logDialogVisible" title="日志" width="720px">
      <div class="dialog-meta">
        <div>集群：{{ currentLogContext.clusterName }}</div>
        <div>命名空间：{{ currentLogContext.namespace }}</div>
        <div>Port：{{ currentLogContext.portName }}</div>
      </div>
      <el-input type="textarea" :rows="12" :model-value="currentLogContext.mockLog" readonly />
      <template #footer>
        <el-button type="primary" @click="logDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 弹窗：SSH -->
    <el-dialog v-model="sshDialogVisible" title="SSH" width="640px">
      <div class="dialog-meta">
        <div>集群：{{ currentSshContext.clusterName }}</div>
        <div>命名空间：{{ currentSshContext.namespace }}</div>
        <div>Port：{{ currentSshContext.portName }}</div>
      </div>
      <el-alert title="这里预留 SSH 功能入口（后续可接入 WebTerminal/远程终端窗口）。" type="info" show-icon />
      <template #footer>
        <el-button type="primary" @click="sshDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 弹窗：添加命名空间 -->
    <el-dialog v-model="addNamespaceDialogVisible" title="添加命名空间" width="520px">
      <el-form label-width="90px">
        <el-form-item label="命名空间" required>
          <el-input v-model="addNamespaceForm.name" placeholder="例如：default" clearable />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addNamespaceDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmAddNamespace">确定</el-button>
      </template>
    </el-dialog>

    <!-- 弹窗：添加端口 -->
    <el-dialog v-model="addPortDialogVisible" title="添加端口" width="620px">
      <el-form label-width="90px">
        <el-form-item label="Port 名称" required>
          <el-input v-model="addPortForm.name" placeholder="例如：http" clearable />
        </el-form-item>
        <el-form-item label="协议" required>
          <el-select v-model="addPortForm.protocol" placeholder="请选择" style="width: 100%">
            <el-option label="TCP" value="TCP" />
            <el-option label="UDP" value="UDP" />
          </el-select>
        </el-form-item>
        <el-form-item label="端口" required>
          <el-input-number v-model="addPortForm.port" :min="1" :max="65535" style="width: 100%" />
        </el-form-item>
        <el-form-item label="计划副本">
          <el-input-number v-model="addPortForm.plannedReplicas" :min="0" :max="999" style="width: 100%" />
        </el-form-item>
        <el-form-item label="当前副本">
          <el-input-number v-model="addPortForm.currentReplicas" :min="0" :max="999" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addPortDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmAddPort">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage, ElMessageBox } from 'element-plus';

type ClusterType = 'k8s' | 'k3s' | 'eks' | 'ack';
type ClusterStatus = 'healthy' | 'warning' | 'error' | 'unknown';

type K8sPort = {
  name: string;
  protocol: 'TCP' | 'UDP';
  port: number;
  plannedReplicas: number;
  currentReplicas: number;
};

type K8sNamespace = {
  name: string;
  ports: K8sPort[];
};

type K8sCluster = {
  id: string;
  name: string;
  type: ClusterType;
  status: ClusterStatus;
  namespaces: K8sNamespace[];
  activeNamespaces: string[];
};

const createFormRef = ref<FormInstance>();
const k8sForm = ref<{ name: string; type: ClusterType | ''; status: ClusterStatus | '' }>({
  name: '',
  type: '',
  status: '',
});

const rules: FormRules = {
  name: [{ required: true, message: '请输入集群名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择集群类型', trigger: 'change' }],
  status: [{ required: true, message: '请选择集群状态', trigger: 'change' }],
};

const uid = () => `k8s_${Date.now()}_${Math.random().toString(16).slice(2)}`;

const clusters = ref<K8sCluster[]>([
  {
    id: uid(),
    name: 'demo-k8s',
    type: 'k8s',
    status: 'healthy',
    activeNamespaces: ['default'],
    namespaces: [
      {
        name: 'default',
        ports: [
          { name: 'web', protocol: 'TCP', port: 80, plannedReplicas: 2, currentReplicas: 2 },
          { name: 'api', protocol: 'TCP', port: 8080, plannedReplicas: 3, currentReplicas: 2 },
        ],
      },
      {
        name: 'monitoring',
        ports: [{ name: 'grafana', protocol: 'TCP', port: 3000, plannedReplicas: 1, currentReplicas: 1 }],
      },
    ],
  },
]);

const statusText = (s: ClusterStatus) => {
  const map: Record<ClusterStatus, string> = {
    healthy: '正常',
    warning: '告警',
    error: '异常',
    unknown: '未知',
  };
  return map[s];
};
const statusTagType = (s: ClusterStatus) => {
  const map: Record<ClusterStatus, 'success' | 'warning' | 'danger' | 'info'> = {
    healthy: 'success',
    warning: 'warning',
    error: 'danger',
    unknown: 'info',
  };
  return map[s];
};
const typeText = (t: ClusterType) => {
  const map: Record<ClusterType, string> = {
    k8s: 'Kubernetes',
    k3s: 'K3s',
    eks: 'EKS',
    ack: 'ACK',
  };
  return map[t];
};

const resetCreateForm = () => {
  k8sForm.value = { name: '', type: '', status: '' };
  createFormRef.value?.clearValidate?.();
};

const handleCreate = async () => {
  const ok = await createFormRef.value?.validate?.().catch(() => false);
  if (!ok) return;
  const c: K8sCluster = {
    id: uid(),
    name: k8sForm.value.name.trim(),
    type: k8sForm.value.type as ClusterType,
    status: k8sForm.value.status as ClusterStatus,
    namespaces: [],
    activeNamespaces: [],
  };
  clusters.value.unshift(c);
  ElMessage.success('创建成功');
  resetCreateForm();
};

const removeCluster = async (id: string) => {
  const ok = await ElMessageBox.confirm('确认删除该集群吗？', '提示', { type: 'warning' })
    .then(() => true)
    .catch(() => false);
  if (!ok) return;
  clusters.value = clusters.value.filter(c => c.id !== id);
  ElMessage.success('已删除');
};

// 日志/SSH 弹窗
const logDialogVisible = ref(false);
const sshDialogVisible = ref(false);
const currentLogContext = ref<{ clusterName: string; namespace: string; portName: string; mockLog: string }>({
  clusterName: '',
  namespace: '',
  portName: '',
  mockLog: '',
});
const currentSshContext = ref<{ clusterName: string; namespace: string; portName: string }>({
  clusterName: '',
  namespace: '',
  portName: '',
});

const openPodLogs = (cluster: K8sCluster, ns: string, port: K8sPort) => {
  currentLogContext.value = {
    clusterName: cluster.name,
    namespace: ns,
    portName: port.name,
    mockLog: `[mock] ${cluster.name}/${ns}/${port.name}\n2025-01-01 00:00:00 INFO start...\n2025-01-01 00:00:01 INFO running...\n`,
  };
  logDialogVisible.value = true;
};
const openClusterLogs = (cluster: K8sCluster) => {
  currentLogContext.value = {
    clusterName: cluster.name,
    namespace: '-',
    portName: '-',
    mockLog: `[mock] cluster ${cluster.name}\n2025-01-01 00:00:00 INFO controller ok\n`,
  };
  logDialogVisible.value = true;
};
const openPodSsh = (cluster: K8sCluster, ns: string, port: K8sPort) => {
  currentSshContext.value = { clusterName: cluster.name, namespace: ns, portName: port.name };
  sshDialogVisible.value = true;
};

// 添加命名空间
const addNamespaceDialogVisible = ref(false);
const addNamespaceForm = ref<{ clusterId: string; name: string }>({ clusterId: '', name: '' });
const openAddNamespace = (clusterId: string) => {
  addNamespaceForm.value = { clusterId, name: '' };
  addNamespaceDialogVisible.value = true;
};
const confirmAddNamespace = () => {
  const name = addNamespaceForm.value.name.trim();
  if (!name) {
    ElMessage.warning('请输入命名空间名称');
    return;
  }
  const cluster = clusters.value.find(c => c.id === addNamespaceForm.value.clusterId);
  if (!cluster) return;
  if (cluster.namespaces.some(n => n.name === name)) {
    ElMessage.warning('命名空间已存在');
    return;
  }
  cluster.namespaces.push({ name, ports: [] });
  cluster.activeNamespaces = Array.from(new Set([...cluster.activeNamespaces, name]));
  addNamespaceDialogVisible.value = false;
  ElMessage.success('已添加命名空间');
};

// 添加端口
const addPortDialogVisible = ref(false);
const addPortForm = ref<{
  clusterId: string;
  namespace: string;
  name: string;
  protocol: 'TCP' | 'UDP';
  port: number;
  plannedReplicas: number;
  currentReplicas: number;
}>({
  clusterId: '',
  namespace: '',
  name: '',
  protocol: 'TCP',
  port: 80,
  plannedReplicas: 1,
  currentReplicas: 1,
});
const openAddPort = (clusterId: string, namespace: string) => {
  addPortForm.value = {
    clusterId,
    namespace,
    name: '',
    protocol: 'TCP',
    port: 80,
    plannedReplicas: 1,
    currentReplicas: 1,
  };
  addPortDialogVisible.value = true;
};
const confirmAddPort = () => {
  const name = addPortForm.value.name.trim();
  if (!name) {
    ElMessage.warning('请输入 Port 名称');
    return;
  }
  const cluster = clusters.value.find(c => c.id === addPortForm.value.clusterId);
  if (!cluster) return;
  const ns = cluster.namespaces.find(n => n.name === addPortForm.value.namespace);
  if (!ns) return;
  if (ns.ports.some(p => p.name === name)) {
    ElMessage.warning('该命名空间下已存在同名 Port');
    return;
  }
  ns.ports.push({
    name,
    protocol: addPortForm.value.protocol,
    port: addPortForm.value.port,
    plannedReplicas: addPortForm.value.plannedReplicas,
    currentReplicas: addPortForm.value.currentReplicas,
  });
  addPortDialogVisible.value = false;
  ElMessage.success('已添加端口');
};

const removePort = async (clusterId: string, namespace: string, portName: string) => {
  const ok = await ElMessageBox.confirm(`确认删除端口 ${portName} 吗？`, '提示', { type: 'warning' })
    .then(() => true)
    .catch(() => false);
  if (!ok) return;
  const cluster = clusters.value.find(c => c.id === clusterId);
  const ns = cluster?.namespaces.find(n => n.name === namespace);
  if (!ns) return;
  ns.ports = ns.ports.filter(p => p.name !== portName);
  ElMessage.success('已删除端口');
};
</script>
<style scoped>
.k8s-management {
  width: 100%;
  height: 100%;
  padding: 12px;
  overflow: auto;
}

.create-card {
  margin-bottom: 14px;
}
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.create-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.k8s-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
  gap: 14px;
}

.cluster-card {
  border-radius: 10px;
}
.cluster-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.cluster-title {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.cluster-name {
  font-weight: 700;
  font-size: 16px;
  color: #303133;
}
.cluster-actions {
  display: flex;
  gap: 8px;
}

.namespace-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.section-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.section-title {
  font-weight: 600;
  color: #606266;
}
.namespace-title {
  display: flex;
  align-items: center;
  gap: 10px;
}
.namespace-name {
  font-weight: 600;
}
.ports-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 8px;
}
.dialog-meta {
  font-size: 12px;
  color: #909399;
  margin-bottom: 10px;
  display: grid;
  gap: 2px;
}
</style>
