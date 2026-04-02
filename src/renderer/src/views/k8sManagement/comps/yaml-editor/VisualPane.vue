<script setup lang="ts">
import { computed, ref } from 'vue';
import type { ParsedDoc } from '../YamlEditorPanel.vue';

const props = defineProps<{
  doc: ParsedDoc;
}>();

const obj = computed(() => props.doc.parsed);
const kind = computed(() => obj.value.kind as string);
const meta = computed(() => obj.value.metadata ?? {});
const spec = computed(() => obj.value.spec ?? {});

// 各 Section 默认全部展开
const openSections = ref<string[]>([
  'metadata', 'spec', 'podspec', 'containers', 'scheduling',
  'volumes', 'vct', 'ports', 'data', 'metrics', 'behavior',
  'ingress-rules', 'egress-rules', 'quota', 'limits',
]);

// ---- 通用辅助 ----

const probeDesc = (probe: any): string => {
  if (!probe) return '';
  if (probe.httpGet) return `HTTP GET ${probe.httpGet.path}:${probe.httpGet.port}`;
  if (probe.tcpSocket) return `TCP ${probe.tcpSocket.port}`;
  if (probe.exec) return `exec: ${probe.exec.command?.join(' ')}`;
  if (probe.grpc) return `gRPC ${probe.grpc.port}`;
  return '';
};

const detectVolumeType = (vol: any): string => {
  if (vol.emptyDir !== undefined) return 'emptyDir';
  if (vol.configMap) return 'configMap';
  if (vol.secret) return 'secret';
  if (vol.persistentVolumeClaim) return 'PVC';
  if (vol.hostPath) return 'hostPath';
  if (vol.projected) return 'projected';
  return 'other';
};

const volumeSource = (vol: any): string => {
  if (vol.configMap) return vol.configMap.name ?? '';
  if (vol.secret) return vol.secret.secretName ?? '';
  if (vol.persistentVolumeClaim) return vol.persistentVolumeClaim.claimName ?? '';
  if (vol.hostPath) return vol.hostPath.path ?? '';
  return '-';
};

const isWorkload = computed(() =>
  ['Deployment', 'DaemonSet', 'StatefulSet', 'CronJob'].includes(kind.value)
);

const podSpec = computed(() => {
  if (kind.value === 'CronJob') return spec.value.jobTemplate?.spec?.template?.spec ?? {};
  return spec.value.template?.spec ?? {};
});

// Secret 值遮罩：base64 不解码，只显示 ***
const maskSecret = (val: string) => (val ? '••••••' : '');

// 将 Record<string, string> 转为数组，便于 v-for 渲染
const toEntries = (obj: Record<string, string> | undefined) =>
  obj ? Object.entries(obj) : [];
</script>

<template>
  <div class="vis-pane">
    <!-- 资源头部 -->
    <div class="res-head">
      <div class="res-head-info">
        <h2>{{ meta.name || '(unnamed)' }}</h2>
        <p>
          {{ obj.apiVersion }} · {{ kind }}
          <span v-if="meta.namespace"> · ns: {{ meta.namespace }}</span>
        </p>
      </div>
    </div>

    <el-collapse v-model="openSections" class="vis-collapse">

      <!-- ===== Metadata ===== -->
      <el-collapse-item name="metadata" title="🏷️ Metadata">
        <div class="field-grid">
          <div class="field-row">
            <span class="fl">Name</span>
            <el-input v-model="obj.metadata.name" class="fi" size="small" />
          </div>
          <div v-if="meta.namespace !== undefined" class="field-row">
            <span class="fl">Namespace</span>
            <el-input v-model="obj.metadata.namespace" class="fi" size="small" />
          </div>
        </div>
        <!-- Labels -->
        <div v-if="meta.labels" class="kv-section">
          <div class="kv-label">Labels</div>
          <div v-for="[k, v] in toEntries(meta.labels)" :key="k" class="kv-row">
            <el-input :model-value="k" size="small" class="kv-input" placeholder="Key" readonly />
            <el-input :model-value="v" size="small" class="kv-input" placeholder="Value" />
          </div>
        </div>
        <!-- Annotations（折叠只显示条数） -->
        <div v-if="meta.annotations" class="kv-section">
          <div class="kv-label">Annotations <span class="badge">{{ Object.keys(meta.annotations).length }}</span></div>
          <div v-for="[k, v] in toEntries(meta.annotations)" :key="k" class="kv-row">
            <el-input :model-value="k" size="small" class="kv-input" placeholder="Key" readonly />
            <el-input :model-value="v" size="small" class="kv-input" placeholder="Value" />
          </div>
        </div>
      </el-collapse-item>

      <!-- ===== Deployment / DaemonSet Spec ===== -->
      <el-collapse-item v-if="kind === 'Deployment' || kind === 'DaemonSet'" name="spec" :title="`⚙️ ${kind} Spec`">
        <div class="field-grid">
          <div v-if="spec.replicas !== undefined" class="field-row">
            <span class="fl">Replicas</span>
            <el-input-number v-model="spec.replicas" :min="0" size="small" controls-position="right" />
          </div>
          <div v-if="spec.revisionHistoryLimit !== undefined" class="field-row">
            <span class="fl">Revision History</span>
            <el-input-number v-model="spec.revisionHistoryLimit" :min="0" size="small" controls-position="right" />
          </div>
          <div v-if="spec.strategy" class="field-row">
            <span class="fl">Strategy</span>
            <el-select v-model="spec.strategy.type" size="small">
              <el-option label="RollingUpdate" value="RollingUpdate" />
              <el-option label="Recreate" value="Recreate" />
            </el-select>
          </div>
          <template v-if="spec.strategy?.type === 'RollingUpdate' && spec.strategy?.rollingUpdate">
            <div class="field-row">
              <span class="fl">Max Unavailable</span>
              <el-input v-model="spec.strategy.rollingUpdate.maxUnavailable" size="small" class="fi-s" />
            </div>
            <div class="field-row">
              <span class="fl">Max Surge</span>
              <el-input v-model="spec.strategy.rollingUpdate.maxSurge" size="small" class="fi-s" />
            </div>
          </template>
          <div v-if="spec.selector?.matchLabels" class="field-row">
            <span class="fl">Selector</span>
            <div class="tag-list">
              <el-tag v-for="[k, v] in toEntries(spec.selector.matchLabels)" :key="k" size="small" type="info">
                {{ k }}={{ v }}
              </el-tag>
            </div>
          </div>
        </div>
      </el-collapse-item>

      <!-- ===== StatefulSet Spec ===== -->
      <el-collapse-item v-if="kind === 'StatefulSet'" name="spec" title="⚙️ StatefulSet Spec">
        <div class="field-grid">
          <div class="field-row">
            <span class="fl">Service Name</span>
            <el-input v-model="spec.serviceName" size="small" class="fi" />
          </div>
          <div v-if="spec.replicas !== undefined" class="field-row">
            <span class="fl">Replicas</span>
            <el-input-number v-model="spec.replicas" :min="0" size="small" controls-position="right" />
          </div>
          <div v-if="spec.podManagementPolicy" class="field-row">
            <span class="fl">Pod Management</span>
            <el-select v-model="spec.podManagementPolicy" size="small">
              <el-option label="OrderedReady" value="OrderedReady" />
              <el-option label="Parallel" value="Parallel" />
            </el-select>
          </div>
          <div v-if="spec.updateStrategy" class="field-row">
            <span class="fl">Update Strategy</span>
            <el-input :model-value="spec.updateStrategy.type" size="small" class="fi-s" readonly />
          </div>
          <div v-if="spec.selector?.matchLabels" class="field-row">
            <span class="fl">Selector</span>
            <div class="tag-list">
              <el-tag v-for="[k, v] in toEntries(spec.selector.matchLabels)" :key="k" size="small" type="info">
                {{ k }}={{ v }}
              </el-tag>
            </div>
          </div>
        </div>
      </el-collapse-item>

      <!-- ===== VolumeClaimTemplates (StatefulSet) ===== -->
      <el-collapse-item v-if="kind === 'StatefulSet' && spec.volumeClaimTemplates?.length" name="vct" title="💾 Volume Claim Templates">
        <div v-for="(vct, i) in spec.volumeClaimTemplates" :key="i" class="card">
          <div class="field-grid">
            <div class="field-row">
              <span class="fl">Name</span>
              <el-input :model-value="vct.metadata?.name" size="small" class="fi" readonly />
            </div>
            <div class="field-row">
              <span class="fl">Access Mode</span>
              <el-input :model-value="vct.spec?.accessModes?.[0]" size="small" class="fi" readonly />
            </div>
            <div v-if="vct.spec?.storageClassName" class="field-row">
              <span class="fl">Storage Class</span>
              <el-input :model-value="vct.spec.storageClassName" size="small" class="fi" readonly />
            </div>
            <div class="field-row">
              <span class="fl">Storage</span>
              <el-input :model-value="vct.spec?.resources?.requests?.storage" size="small" class="fi-s" />
            </div>
          </div>
        </div>
      </el-collapse-item>

      <!-- ===== CronJob Spec ===== -->
      <el-collapse-item v-if="kind === 'CronJob'" name="spec" title="⚙️ CronJob Spec">
        <div class="field-grid">
          <div class="field-row">
            <span class="fl">Schedule</span>
            <el-input v-model="spec.schedule" size="small" class="fi" />
          </div>
          <div v-if="spec.concurrencyPolicy" class="field-row">
            <span class="fl">Concurrency</span>
            <el-select v-model="spec.concurrencyPolicy" size="small">
              <el-option label="Allow" value="Allow" />
              <el-option label="Forbid" value="Forbid" />
              <el-option label="Replace" value="Replace" />
            </el-select>
          </div>
          <div v-if="spec.successfulJobsHistoryLimit !== undefined" class="field-row">
            <span class="fl">Success History</span>
            <el-input-number v-model="spec.successfulJobsHistoryLimit" :min="0" size="small" controls-position="right" />
          </div>
          <div v-if="spec.failedJobsHistoryLimit !== undefined" class="field-row">
            <span class="fl">Failed History</span>
            <el-input-number v-model="spec.failedJobsHistoryLimit" :min="0" size="small" controls-position="right" />
          </div>
        </div>
      </el-collapse-item>

      <!-- ===== PodSpec（工作负载共用） ===== -->
      <template v-if="isWorkload">
        <!-- 调度与亲和性 -->
        <el-collapse-item
          v-if="podSpec.nodeSelector || podSpec.tolerations?.length || podSpec.affinity || podSpec.topologySpreadConstraints?.length || podSpec.serviceAccountName"
          name="scheduling"
          title="🎯 Scheduling & Affinity"
        >
          <div class="field-grid">
            <div v-if="podSpec.serviceAccountName" class="field-row">
              <span class="fl">Service Account</span>
              <el-input v-model="podSpec.serviceAccountName" size="small" class="fi" />
            </div>
            <div v-if="podSpec.terminationGracePeriodSeconds !== undefined" class="field-row">
              <span class="fl">Grace Period</span>
              <el-input-number v-model="podSpec.terminationGracePeriodSeconds" :min="0" size="small" controls-position="right" />
            </div>
            <div v-if="podSpec.restartPolicy" class="field-row">
              <span class="fl">Restart Policy</span>
              <el-select v-model="podSpec.restartPolicy" size="small">
                <el-option label="Always" value="Always" />
                <el-option label="OnFailure" value="OnFailure" />
                <el-option label="Never" value="Never" />
              </el-select>
            </div>
          </div>
          <!-- Node Selector -->
          <div v-if="podSpec.nodeSelector" class="kv-section">
            <div class="kv-label">Node Selector</div>
            <div v-for="[k, v] in toEntries(podSpec.nodeSelector)" :key="k" class="kv-row">
              <el-input :model-value="k" size="small" class="kv-input" placeholder="Key" readonly />
              <el-input :model-value="v" size="small" class="kv-input" placeholder="Value" />
            </div>
          </div>
          <!-- Tolerations -->
          <div v-if="podSpec.tolerations?.length" class="kv-section">
            <div class="kv-label">Tolerations</div>
            <div class="tol-head kv-row">
              <span class="kv-col-head">Key</span>
              <span class="kv-col-head">Operator</span>
              <span class="kv-col-head">Value</span>
              <span class="kv-col-head">Effect</span>
            </div>
            <div v-for="(t, ti) in podSpec.tolerations" :key="ti" class="kv-row">
              <el-input :model-value="t.key ?? ''" size="small" class="kv-input" />
              <el-input :model-value="t.operator ?? ''" size="small" class="kv-input" />
              <el-input :model-value="t.value ?? ''" size="small" class="kv-input" />
              <el-input :model-value="t.effect ?? ''" size="small" class="kv-input" />
            </div>
          </div>
          <!-- Affinity 摘要 -->
          <div v-if="podSpec.affinity" class="kv-section">
            <div class="kv-label">Affinity</div>
            <template v-if="podSpec.affinity.podAntiAffinity">
              <div class="tag-list" style="margin-bottom: 4px">
                <el-tag size="small" type="danger">anti-affinity</el-tag>
                <template v-if="podSpec.affinity.podAntiAffinity.requiredDuringSchedulingIgnoredDuringExecution?.length">
                  <el-tag
                    v-for="(r, ri) in podSpec.affinity.podAntiAffinity.requiredDuringSchedulingIgnoredDuringExecution"
                    :key="'req-' + ri"
                    size="small"
                    type="info"
                  >required: {{ r.topologyKey }}</el-tag>
                </template>
                <template v-if="podSpec.affinity.podAntiAffinity.preferredDuringSchedulingIgnoredDuringExecution?.length">
                  <el-tag
                    v-for="(p, pi) in podSpec.affinity.podAntiAffinity.preferredDuringSchedulingIgnoredDuringExecution"
                    :key="'pref-' + pi"
                    size="small"
                    type="warning"
                  >preferred w:{{ p.weight }} {{ p.podAffinityTerm?.topologyKey }}</el-tag>
                </template>
              </div>
            </template>
          </div>
          <!-- Topology Spread -->
          <div v-if="podSpec.topologySpreadConstraints?.length" class="kv-section">
            <div class="kv-label">Topology Spread Constraints</div>
            <div v-for="(tsc, ti) in podSpec.topologySpreadConstraints" :key="ti" class="card" style="margin-bottom: 6px">
              <div class="field-grid">
                <div class="field-row">
                  <span class="fl">Max Skew</span>
                  <el-input-number v-model="tsc.maxSkew" :min="1" size="small" controls-position="right" />
                </div>
                <div class="field-row">
                  <span class="fl">Topology Key</span>
                  <el-input v-model="tsc.topologyKey" size="small" class="fi" />
                </div>
                <div class="field-row">
                  <span class="fl">When Unsatisfiable</span>
                  <el-select v-model="tsc.whenUnsatisfiable" size="small">
                    <el-option label="DoNotSchedule" value="DoNotSchedule" />
                    <el-option label="ScheduleAnyway" value="ScheduleAnyway" />
                  </el-select>
                </div>
              </div>
            </div>
          </div>
        </el-collapse-item>

        <!-- 容器列表 -->
        <el-collapse-item name="containers" :title="`📦 Containers (${podSpec.containers?.length ?? 0})`">
          <div v-for="(c, ci) in (podSpec.containers ?? [])" :key="ci" class="container-card">
            <div class="cc-title">
              <span class="cc-name">{{ c.name }}</span>
              <span class="cc-image">{{ c.image }}</span>
            </div>
            <div class="cc-body">
              <div class="field-grid">
                <div class="field-row">
                  <span class="fl">Name</span>
                  <el-input v-model="c.name" size="small" class="fi" />
                </div>
                <div class="field-row">
                  <span class="fl">Image</span>
                  <el-input v-model="c.image" size="small" class="fi" />
                </div>
                <div v-if="c.imagePullPolicy" class="field-row">
                  <span class="fl">Pull Policy</span>
                  <el-select v-model="c.imagePullPolicy" size="small">
                    <el-option label="IfNotPresent" value="IfNotPresent" />
                    <el-option label="Always" value="Always" />
                    <el-option label="Never" value="Never" />
                  </el-select>
                </div>
                <div v-if="c.command?.length" class="field-row">
                  <span class="fl">Command</span>
                  <el-input :model-value="c.command.join(' ')" size="small" class="fi" readonly />
                </div>
              </div>
              <!-- 端口 -->
              <div v-if="c.ports?.length" class="kv-section">
                <div class="kv-label">Ports <span class="badge">{{ c.ports.length }}</span></div>
                <div class="kv-row kv-head-row">
                  <span class="kv-col-head">Name</span>
                  <span class="kv-col-head">Port</span>
                  <span class="kv-col-head">Protocol</span>
                </div>
                <div v-for="(p, pi) in c.ports" :key="pi" class="kv-row">
                  <el-input :model-value="p.name ?? ''" size="small" class="kv-input" />
                  <el-input-number :model-value="p.containerPort" size="small" controls-position="right" style="flex:1" />
                  <el-input :model-value="p.protocol ?? 'TCP'" size="small" class="kv-input" />
                </div>
              </div>
              <!-- 环境变量 -->
              <div v-if="c.envFrom?.length || c.env?.length" class="kv-section">
                <div class="kv-label">Environment</div>
                <!-- envFrom 批量引用 -->
                <div v-for="(ef, efi) in (c.envFrom ?? [])" :key="'ef-' + efi" class="envfrom-tag">
                  <el-tag v-if="ef.configMapRef" size="small" type="warning">ConfigMap: {{ ef.configMapRef.name }}</el-tag>
                  <el-tag v-if="ef.secretRef" size="small" type="danger">Secret: {{ ef.secretRef.name }}</el-tag>
                </div>
                <!-- env 逐条 -->
                <div v-if="c.env?.length" class="kv-row kv-head-row">
                  <span class="kv-col-head">Name</span>
                  <span class="kv-col-head">Source</span>
                  <span class="kv-col-head">Value</span>
                </div>
                <div v-for="(ev, evi) in (c.env ?? [])" :key="evi" class="kv-row">
                  <el-input v-model="ev.name" size="small" class="kv-input" placeholder="Name" />
                  <el-input
                    size="small"
                    class="kv-input"
                    :model-value="ev.valueFrom ? (ev.valueFrom.secretKeyRef ? 'Secret' : ev.valueFrom.configMapKeyRef ? 'ConfigMap' : ev.valueFrom.fieldRef ? 'FieldRef' : 'Ref') : 'Value'"
                    readonly
                  />
                  <el-input
                    size="small"
                    class="kv-input"
                    :model-value="ev.value ?? (ev.valueFrom?.secretKeyRef ? `${ev.valueFrom.secretKeyRef.name}/${ev.valueFrom.secretKeyRef.key}` : ev.valueFrom?.configMapKeyRef ? `${ev.valueFrom.configMapKeyRef.name}/${ev.valueFrom.configMapKeyRef.key}` : ev.valueFrom?.fieldRef?.fieldPath ?? '')"
                  />
                </div>
              </div>
              <!-- 资源限制 -->
              <div v-if="c.resources" class="kv-section">
                <div class="kv-label">Resources</div>
                <div class="rgrid">
                  <div>
                    <div class="rgrid-label">Requests CPU</div>
                    <el-input v-model="c.resources.requests!.cpu" size="small" class="fi" />
                  </div>
                  <div>
                    <div class="rgrid-label">Requests Memory</div>
                    <el-input v-model="c.resources.requests!.memory" size="small" class="fi" />
                  </div>
                  <div>
                    <div class="rgrid-label">Limits CPU</div>
                    <el-input v-model="c.resources.limits!.cpu" size="small" class="fi" />
                  </div>
                  <div>
                    <div class="rgrid-label">Limits Memory</div>
                    <el-input v-model="c.resources.limits!.memory" size="small" class="fi" />
                  </div>
                </div>
              </div>
              <!-- 探针（只读摘要） -->
              <div v-if="c.readinessProbe || c.livenessProbe || c.startupProbe" class="kv-section">
                <div class="kv-label">Probes</div>
                <div v-if="c.readinessProbe" class="probe-row">
                  <el-tag size="small" type="success">Readiness</el-tag>
                  <span class="probe-desc">{{ probeDesc(c.readinessProbe) }}</span>
                </div>
                <div v-if="c.livenessProbe" class="probe-row">
                  <el-tag size="small" type="warning">Liveness</el-tag>
                  <span class="probe-desc">{{ probeDesc(c.livenessProbe) }}</span>
                </div>
                <div v-if="c.startupProbe" class="probe-row">
                  <el-tag size="small">Startup</el-tag>
                  <span class="probe-desc">{{ probeDesc(c.startupProbe) }}</span>
                </div>
              </div>
              <!-- 卷挂载 -->
              <div v-if="c.volumeMounts?.length" class="kv-section">
                <div class="kv-label">Volume Mounts <span class="badge">{{ c.volumeMounts.length }}</span></div>
                <div class="kv-row kv-head-row">
                  <span class="kv-col-head">Name</span>
                  <span class="kv-col-head">Mount Path</span>
                  <span class="kv-col-head">ReadOnly</span>
                </div>
                <div v-for="(vm, vmi) in c.volumeMounts" :key="vmi" class="kv-row">
                  <el-input v-model="vm.name" size="small" class="kv-input" />
                  <el-input v-model="vm.mountPath" size="small" class="kv-input" />
                  <el-checkbox v-model="vm.readOnly" size="small" style="flex-shrink:0" />
                </div>
              </div>
            </div>
          </div>

          <!-- initContainers 摘要 -->
          <div v-if="podSpec.initContainers?.length" style="margin-top: 8px">
            <div class="kv-label">Init Containers <span class="badge">{{ podSpec.initContainers.length }}</span></div>
            <div v-for="(ic, ici) in podSpec.initContainers" :key="'init-' + ici" class="field-row" style="margin-top: 4px">
              <el-tag size="small">{{ ic.name }}</el-tag>
              <span class="cc-image">{{ ic.image }}</span>
            </div>
          </div>
        </el-collapse-item>

        <!-- 卷定义 -->
        <el-collapse-item v-if="podSpec.volumes?.length" name="volumes" :title="`💾 Volumes (${podSpec.volumes.length})`">
          <div class="kv-row kv-head-row">
            <span class="kv-col-head">Name</span>
            <span class="kv-col-head">Type</span>
            <span class="kv-col-head">Source</span>
          </div>
          <div v-for="(vol, vi) in podSpec.volumes" :key="vi" class="kv-row">
            <el-input v-model="vol.name" size="small" class="kv-input" />
            <el-input :model-value="detectVolumeType(vol)" size="small" class="kv-input" readonly />
            <el-input :model-value="volumeSource(vol)" size="small" class="kv-input" readonly />
          </div>
        </el-collapse-item>
      </template>

      <!-- ===== Service ===== -->
      <el-collapse-item v-if="kind === 'Service'" name="spec" title="⚙️ Service Spec">
        <div class="field-grid">
          <div class="field-row">
            <span class="fl">Type</span>
            <el-select v-model="spec.type" size="small">
              <el-option label="ClusterIP" value="ClusterIP" />
              <el-option label="NodePort" value="NodePort" />
              <el-option label="LoadBalancer" value="LoadBalancer" />
              <el-option label="ExternalName" value="ExternalName" />
            </el-select>
          </div>
          <div v-if="spec.clusterIP" class="field-row">
            <span class="fl">Cluster IP</span>
            <el-input v-model="spec.clusterIP" size="small" class="fi" />
          </div>
          <div v-if="spec.externalName" class="field-row">
            <span class="fl">External Name</span>
            <el-input v-model="spec.externalName" size="small" class="fi" />
          </div>
          <div v-if="spec.sessionAffinity" class="field-row">
            <span class="fl">Session Affinity</span>
            <el-input :model-value="spec.sessionAffinity" size="small" class="fi" readonly />
          </div>
          <div v-if="spec.selector" class="field-row">
            <span class="fl">Selector</span>
            <div class="tag-list">
              <el-tag v-for="[k, v] in toEntries(spec.selector)" :key="k" size="small" type="info">{{ k }}={{ v }}</el-tag>
            </div>
          </div>
        </div>
      </el-collapse-item>
      <el-collapse-item v-if="kind === 'Service' && spec.ports?.length" name="ports" :title="`🔌 Ports (${spec.ports.length})`">
        <div class="kv-row kv-head-row">
          <span class="kv-col-head">Name</span>
          <span class="kv-col-head">Port</span>
          <span class="kv-col-head">TargetPort</span>
          <span class="kv-col-head">Protocol</span>
          <span v-if="spec.type === 'NodePort'" class="kv-col-head">NodePort</span>
        </div>
        <div v-for="(p, pi) in spec.ports" :key="pi" class="kv-row">
          <el-input v-model="p.name" size="small" class="kv-input" />
          <el-input-number v-model="p.port" size="small" controls-position="right" style="flex:1" />
          <el-input :model-value="String(p.targetPort ?? '')" size="small" class="kv-input" readonly />
          <el-input v-model="p.protocol" size="small" class="kv-input" />
          <el-input-number v-if="spec.type === 'NodePort'" v-model="p.nodePort" size="small" controls-position="right" style="flex:1" />
        </div>
      </el-collapse-item>

      <!-- ===== ConfigMap ===== -->
      <el-collapse-item v-if="kind === 'ConfigMap'" name="data" title="📄 Data">
        <div v-if="!obj.data || Object.keys(obj.data).length === 0" class="empty-hint">空</div>
        <div v-for="[k, v] in toEntries(obj.data ?? {})" :key="k" class="cm-item">
          <div class="cm-key">{{ k }}</div>
          <el-input
            :model-value="v"
            type="textarea"
            :autosize="{ minRows: 1, maxRows: 8 }"
            size="small"
            class="cm-val"
          />
        </div>
      </el-collapse-item>

      <!-- ===== Secret ===== -->
      <el-collapse-item v-if="kind === 'Secret'" name="data" title="🔐 Data">
        <div class="field-row" style="margin-bottom: 8px">
          <span class="fl">Type</span>
          <el-input :model-value="obj.type ?? ''" size="small" class="fi" readonly />
        </div>
        <div v-if="!obj.data || Object.keys(obj.data).length === 0" class="empty-hint">空</div>
        <div v-for="[k] in toEntries(obj.data ?? {})" :key="k" class="cm-item">
          <div class="cm-key">{{ k }}</div>
          <el-input model-value="••••••" type="password" show-password size="small" class="cm-val" />
        </div>
        <div v-if="obj.stringData" class="kv-section" style="margin-top: 8px">
          <div class="kv-label">stringData</div>
          <div v-for="[k, v] in toEntries(obj.stringData)" :key="k" class="cm-item">
            <div class="cm-key">{{ k }}</div>
            <el-input :model-value="v" type="password" show-password size="small" class="cm-val" />
          </div>
        </div>
      </el-collapse-item>

      <!-- ===== Ingress ===== -->
      <el-collapse-item v-if="kind === 'Ingress'" name="spec" title="⚙️ Ingress Spec">
        <div v-if="spec.ingressClassName" class="field-row" style="margin-bottom: 8px">
          <span class="fl">Class Name</span>
          <el-input v-model="spec.ingressClassName" size="small" class="fi" />
        </div>
        <!-- TLS -->
        <div v-if="spec.tls?.length" class="kv-section">
          <div class="kv-label">TLS</div>
          <div v-for="(tls, ti) in spec.tls" :key="ti" class="field-row">
            <el-tag size="small">{{ tls.secretName }}</el-tag>
            <span class="cc-image">{{ tls.hosts?.join(', ') }}</span>
          </div>
        </div>
      </el-collapse-item>
      <el-collapse-item v-if="kind === 'Ingress' && spec.rules?.length" name="ingress-rules" :title="`🌐 Rules (${spec.rules.length})`">
        <div v-for="(rule, ri) in spec.rules" :key="ri" class="card">
          <div class="field-row">
            <span class="fl">Host</span>
            <el-input :model-value="rule.host ?? '*'" size="small" class="fi" readonly />
          </div>
          <div v-if="rule.http?.paths?.length" class="kv-section">
            <div class="kv-row kv-head-row">
              <span class="kv-col-head">Path</span>
              <span class="kv-col-head">Type</span>
              <span class="kv-col-head">Service</span>
              <span class="kv-col-head">Port</span>
            </div>
            <div v-for="(p, pi) in rule.http.paths" :key="pi" class="kv-row">
              <el-input :model-value="p.path" size="small" class="kv-input" />
              <el-input :model-value="p.pathType" size="small" class="kv-input" readonly />
              <el-input :model-value="p.backend?.service?.name ?? ''" size="small" class="kv-input" />
              <el-input :model-value="String(p.backend?.service?.port?.number ?? p.backend?.service?.port?.name ?? '')" size="small" class="kv-input" />
            </div>
          </div>
        </div>
      </el-collapse-item>

      <!-- ===== HPA ===== -->
      <el-collapse-item v-if="kind === 'HorizontalPodAutoscaler'" name="spec" title="⚙️ HPA Spec">
        <div class="field-grid">
          <div class="field-row">
            <span class="fl">Target</span>
            <el-input :model-value="`${spec.scaleTargetRef?.kind} / ${spec.scaleTargetRef?.name}`" size="small" class="fi" readonly />
          </div>
          <div class="field-row">
            <span class="fl">Min / Max</span>
            <el-input-number v-model="spec.minReplicas" :min="1" size="small" controls-position="right" style="width: 90px" />
            <span style="color:#8b95a8; margin: 0 6px">—</span>
            <el-input-number v-model="spec.maxReplicas" :min="1" size="small" controls-position="right" style="width: 90px" />
          </div>
        </div>
      </el-collapse-item>
      <el-collapse-item v-if="kind === 'HorizontalPodAutoscaler' && spec.metrics?.length" name="metrics" :title="`📊 Metrics (${spec.metrics.length})`">
        <div v-for="(m, mi) in spec.metrics" :key="mi" class="card">
          <div class="field-row">
            <span class="fl">Type</span>
            <el-input :model-value="m.type" size="small" class="fi-s" readonly />
          </div>
          <template v-if="m.resource">
            <div class="field-row">
              <span class="fl">Resource</span>
              <el-input v-model="m.resource.name" size="small" class="fi-s" />
            </div>
            <div class="field-row">
              <span class="fl">Target Type</span>
              <el-input :model-value="m.resource.target?.type" size="small" class="fi-s" readonly />
            </div>
            <div v-if="m.resource.target?.averageUtilization !== undefined" class="field-row">
              <span class="fl">Utilization %</span>
              <el-input-number v-model="m.resource.target.averageUtilization" :min="0" :max="100" size="small" controls-position="right" />
            </div>
            <div v-if="m.resource.target?.averageValue" class="field-row">
              <span class="fl">Avg Value</span>
              <el-input v-model="m.resource.target.averageValue" size="small" class="fi-s" />
            </div>
          </template>
          <template v-if="m.pods">
            <div class="field-row">
              <span class="fl">Metric</span>
              <el-input :model-value="m.pods.metric?.name" size="small" class="fi" readonly />
            </div>
            <div class="field-row">
              <span class="fl">Avg Value</span>
              <el-input :model-value="m.pods.target?.averageValue" size="small" class="fi-s" readonly />
            </div>
          </template>
        </div>
      </el-collapse-item>
      <el-collapse-item v-if="kind === 'HorizontalPodAutoscaler' && spec.behavior" name="behavior" title="📈 Behavior">
        <template v-for="dir in ['scaleUp', 'scaleDown'] as const" :key="dir">
          <div v-if="spec.behavior[dir]" class="kv-section">
            <div class="kv-label">{{ dir === 'scaleUp' ? '⬆ Scale Up' : '⬇ Scale Down' }}</div>
            <div class="field-row">
              <span class="fl">Stabilization</span>
              <el-input-number v-model="spec.behavior[dir].stabilizationWindowSeconds" :min="0" size="small" controls-position="right" />
              <span style="color:#8b95a8; margin-left: 4px; font-size: 12px">s</span>
            </div>
            <div v-if="spec.behavior[dir].selectPolicy" class="field-row">
              <span class="fl">Select Policy</span>
              <el-select v-model="spec.behavior[dir].selectPolicy" size="small">
                <el-option label="Max" value="Max" />
                <el-option label="Min" value="Min" />
                <el-option label="Disabled" value="Disabled" />
              </el-select>
            </div>
            <div v-for="(pol, poli) in (spec.behavior[dir].policies ?? [])" :key="poli" class="field-row">
              <span class="fl">Policy</span>
              <el-tag size="small">{{ pol.type }} {{ pol.value }} / {{ pol.periodSeconds }}s</el-tag>
            </div>
          </div>
        </template>
      </el-collapse-item>

      <!-- ===== PDB ===== -->
      <el-collapse-item v-if="kind === 'PodDisruptionBudget'" name="spec" title="⚙️ PDB Spec">
        <div class="field-grid">
          <div v-if="spec.minAvailable !== undefined" class="field-row">
            <span class="fl">Min Available</span>
            <el-input v-model="spec.minAvailable" size="small" class="fi-s" />
          </div>
          <div v-if="spec.maxUnavailable !== undefined" class="field-row">
            <span class="fl">Max Unavailable</span>
            <el-input v-model="spec.maxUnavailable" size="small" class="fi-s" />
          </div>
          <div v-if="spec.selector?.matchLabels" class="field-row">
            <span class="fl">Selector</span>
            <div class="tag-list">
              <el-tag v-for="[k, v] in toEntries(spec.selector.matchLabels)" :key="k" size="small" type="info">{{ k }}={{ v }}</el-tag>
            </div>
          </div>
        </div>
      </el-collapse-item>

      <!-- ===== NetworkPolicy ===== -->
      <el-collapse-item v-if="kind === 'NetworkPolicy'" name="spec" title="⚙️ NetworkPolicy Spec">
        <div class="field-row">
          <span class="fl">Policy Types</span>
          <div class="tag-list">
            <el-tag v-for="t in (spec.policyTypes ?? [])" :key="t" size="small" type="info">{{ t }}</el-tag>
          </div>
        </div>
        <div v-if="spec.podSelector?.matchLabels" class="field-row" style="margin-top: 8px">
          <span class="fl">Pod Selector</span>
          <div class="tag-list">
            <el-tag v-for="[k, v] in toEntries(spec.podSelector.matchLabels)" :key="k" size="small">{{ k }}={{ v }}</el-tag>
          </div>
        </div>
      </el-collapse-item>
      <el-collapse-item v-if="kind === 'NetworkPolicy' && spec.ingress?.length" name="ingress-rules" :title="`⬇ Ingress Rules (${spec.ingress.length})`">
        <div v-for="(rule, ri) in spec.ingress" :key="ri" class="card">
          <div v-if="rule.from?.length" class="kv-section">
            <div class="kv-label">From</div>
            <div v-for="(peer, pi) in rule.from" :key="pi" class="tag-list" style="margin-bottom: 4px">
              <template v-if="peer.podSelector?.matchLabels">
                <el-tag v-for="[k, v] in toEntries(peer.podSelector.matchLabels)" :key="k" size="small">pod: {{ k }}={{ v }}</el-tag>
              </template>
              <template v-if="peer.namespaceSelector?.matchLabels">
                <el-tag v-for="[k, v] in toEntries(peer.namespaceSelector.matchLabels)" :key="k" size="small" type="warning">ns: {{ k }}={{ v }}</el-tag>
              </template>
              <el-tag v-if="peer.ipBlock" size="small" type="info">cidr: {{ peer.ipBlock.cidr }}</el-tag>
            </div>
          </div>
          <div v-if="rule.ports?.length" class="kv-section">
            <div class="kv-label">Ports</div>
            <div class="tag-list">
              <el-tag v-for="(p, pi) in rule.ports" :key="pi" size="small">{{ p.protocol ?? 'TCP' }}/{{ p.port }}</el-tag>
            </div>
          </div>
        </div>
      </el-collapse-item>
      <el-collapse-item v-if="kind === 'NetworkPolicy' && spec.egress?.length" name="egress-rules" :title="`⬆ Egress Rules (${spec.egress.length})`">
        <div v-for="(rule, ri) in spec.egress" :key="ri" class="card">
          <div v-if="rule.to?.length" class="kv-section">
            <div class="kv-label">To</div>
            <div v-for="(peer, pi) in rule.to" :key="pi" class="tag-list" style="margin-bottom: 4px">
              <template v-if="peer.podSelector?.matchLabels">
                <el-tag v-for="[k, v] in toEntries(peer.podSelector.matchLabels)" :key="k" size="small">pod: {{ k }}={{ v }}</el-tag>
              </template>
              <el-tag v-if="peer.ipBlock" size="small" type="info">{{ peer.ipBlock.cidr }}</el-tag>
            </div>
          </div>
          <div v-if="rule.ports?.length" class="kv-section">
            <div class="kv-label">Ports</div>
            <div class="tag-list">
              <el-tag v-for="(p, pi) in rule.ports" :key="pi" size="small">{{ p.protocol ?? 'TCP' }}/{{ p.port }}</el-tag>
            </div>
          </div>
        </div>
      </el-collapse-item>

      <!-- ===== Namespace ===== -->
      <el-collapse-item v-if="kind === 'Namespace'" name="spec" title="⚙️ Namespace">
        <div class="field-row">
          <span class="fl">Phase</span>
          <el-input :model-value="obj.status?.phase ?? ''" size="small" class="fi-s" readonly />
        </div>
      </el-collapse-item>

      <!-- ===== ResourceQuota ===== -->
      <el-collapse-item v-if="kind === 'ResourceQuota'" name="quota" title="📊 Resource Quota">
        <div v-for="[k, v] in toEntries(spec.hard ?? {})" :key="k" class="field-row">
          <span class="fl">{{ k }}</span>
          <el-input :model-value="String(v)" size="small" class="fi-s" />
        </div>
      </el-collapse-item>

      <!-- ===== LimitRange ===== -->
      <el-collapse-item v-if="kind === 'LimitRange'" name="limits" title="📊 Limit Range">
        <div v-for="(item, li) in (spec.limits ?? [])" :key="li" class="card">
          <div class="field-row">
            <span class="fl">Type</span>
            <el-input :model-value="item.type" size="small" class="fi-s" readonly />
          </div>
          <div v-if="item.default" class="kv-section">
            <div class="kv-label">Default</div>
            <div v-for="[k, v] in toEntries(item.default)" :key="k" class="field-row">
              <span class="fl">{{ k }}</span>
              <el-input :model-value="String(v)" size="small" class="fi-s" />
            </div>
          </div>
          <div v-if="item.defaultRequest" class="kv-section">
            <div class="kv-label">Default Request</div>
            <div v-for="[k, v] in toEntries(item.defaultRequest)" :key="k" class="field-row">
              <span class="fl">{{ k }}</span>
              <el-input :model-value="String(v)" size="small" class="fi-s" />
            </div>
          </div>
          <div v-if="item.max" class="kv-section">
            <div class="kv-label">Max</div>
            <div v-for="[k, v] in toEntries(item.max)" :key="k" class="field-row">
              <span class="fl">{{ k }}</span>
              <el-input :model-value="String(v)" size="small" class="fi-s" />
            </div>
          </div>
          <div v-if="item.min" class="kv-section">
            <div class="kv-label">Min</div>
            <div v-for="[k, v] in toEntries(item.min)" :key="k" class="field-row">
              <span class="fl">{{ k }}</span>
              <el-input :model-value="String(v)" size="small" class="fi-s" />
            </div>
          </div>
        </div>
      </el-collapse-item>

      <!-- ===== 通用（其余 kind）===== -->
      <el-collapse-item
        v-if="!isWorkload && !['Service', 'ConfigMap', 'Secret', 'Ingress', 'HorizontalPodAutoscaler', 'PodDisruptionBudget', 'NetworkPolicy', 'Namespace', 'ResourceQuota', 'LimitRange'].includes(kind)"
        name="spec"
        title="⚙️ Spec"
      >
        <pre class="generic-json">{{ JSON.stringify(spec, null, 2) }}</pre>
      </el-collapse-item>

    </el-collapse>
  </div>
</template>

<style scoped>
.vis-pane {
  padding: 16px 20px;
  color: #e2e8f0;
  background: #0b0e14;
  min-height: 100%;
}

.res-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.res-head-info h2 {
  font-size: 16px;
  font-weight: 600;
  color: #e2e8f0;
}

.res-head-info p {
  font-size: 12px;
  color: #8b95a8;
  margin-top: 2px;
}

/* 覆盖 el-collapse 以适配暗色 */
.vis-collapse {
  --el-collapse-header-bg-color: #161b22;
  --el-collapse-content-bg-color: #11151c;
  --el-collapse-border-color: #2a3040;
  --el-collapse-header-text-color: #e2e8f0;
  --el-collapse-header-height: 38px;
  --el-collapse-header-font-size: 12px;
  font-size: 12px;
}

:deep(.el-collapse-item__header) {
  font-size: 12px;
  font-weight: 500;
  background: #161b22;
  color: #e2e8f0;
  border-color: #2a3040;
  padding-left: 14px;
}

:deep(.el-collapse-item__content) {
  background: #11151c;
  border-color: #2a3040;
  padding: 12px 14px;
  font-size: 12px;
}

:deep(.el-collapse-item__wrap) {
  border-color: #2a3040;
}

:deep(.el-collapse-item) {
  margin-bottom: 6px;
  border: 1px solid #2a3040;
  border-radius: 6px;
  overflow: hidden;
}

:deep(.el-collapse) {
  border: none;
}

/* Field 布局 */
.field-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.fl {
  width: 120px;
  flex-shrink: 0;
  font-size: 12px;
  color: #8b95a8;
  text-align: right;
}

.fi {
  flex: 1;
}

.fi-s {
  max-width: 120px;
}

/* KV 表格 */
.kv-section {
  margin-top: 10px;
}

.kv-label {
  font-size: 11px;
  color: #8b95a8;
  font-weight: 500;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.kv-row {
  display: flex;
  gap: 6px;
  margin-bottom: 4px;
  align-items: center;
}

.kv-input {
  flex: 1;
}

.kv-head-row {
  margin-bottom: 4px;
}

.kv-col-head {
  flex: 1;
  font-size: 10px;
  color: #5c6578;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

/* Tag 列表 */
.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

/* 资源四格 */
.rgrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.rgrid-label {
  font-size: 10px;
  color: #5c6578;
  text-transform: uppercase;
  letter-spacing: 0.3px;
  margin-bottom: 2px;
}

/* 容器卡片 */
.container-card {
  background: #1c2333;
  border: 1px solid #2a3040;
  border-radius: 6px;
  margin-bottom: 6px;
  overflow: hidden;
}

.cc-title {
  padding: 7px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  background: #232b3a;
  border-bottom: 1px solid #2a3040;
}

.cc-name {
  font-weight: 600;
  font-family: monospace;
  color: #e2e8f0;
  font-size: 12px;
}

.cc-image {
  color: #5c6578;
  font-size: 11px;
  font-family: monospace;
}

.cc-body {
  padding: 10px 12px;
}

/* 探针 */
.probe-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.probe-desc {
  font-size: 11px;
  color: #8b95a8;
  font-family: monospace;
}

/* ConfigMap/Secret 数据行 */
.cm-item {
  margin-bottom: 8px;
}

.cm-key {
  font-size: 11px;
  font-family: monospace;
  color: #7ee787;
  margin-bottom: 3px;
}

.cm-val {
  width: 100%;
}

.envfrom-tag {
  display: flex;
  gap: 4px;
  margin-bottom: 6px;
}

/* 内嵌卡片 */
.card {
  background: #0b0e14;
  padding: 8px;
  border-radius: 6px;
  margin-bottom: 8px;
}

.badge {
  background: #232b3a;
  padding: 1px 6px;
  border-radius: 8px;
  font-size: 10px;
  color: #5c6578;
  font-weight: 400;
}

.empty-hint {
  color: #5c6578;
  font-size: 12px;
  padding: 8px 0;
}

.generic-json {
  font-family: 'JetBrains Mono', Consolas, monospace;
  font-size: 11px;
  color: #a5d6ff;
  white-space: pre-wrap;
  word-break: break-all;
  margin: 0;
}

.tol-head {
  margin-bottom: 2px;
}

/* 覆盖 Element Plus 输入框暗色 */
:deep(.el-input__wrapper),
:deep(.el-textarea__inner) {
  background: #0b0e14 !important;
  border-color: #2a3040 !important;
  color: #e2e8f0 !important;
  box-shadow: none !important;
}

:deep(.el-input__wrapper:hover),
:deep(.el-textarea__inner:hover) {
  border-color: #3a4560 !important;
}

:deep(.el-input__wrapper.is-focus),
:deep(.el-textarea__inner:focus) {
  border-color: #58a6ff !important;
}

:deep(.el-input__inner) {
  color: #e2e8f0 !important;
  background: transparent !important;
}

:deep(.el-select__wrapper) {
  background: #0b0e14 !important;
  border-color: #2a3040 !important;
  color: #e2e8f0 !important;
  box-shadow: none !important;
}

:deep(.el-input-number__decrease),
:deep(.el-input-number__increase) {
  background: #161b22 !important;
  border-color: #2a3040 !important;
  color: #8b95a8 !important;
}
</style>
