<template>
  <div class="step-host">

    <!-- 服务列表加载中 -->
    <div v-if="servicesLoading" class="services-loading">
      <el-icon class="is-loading" size="24"><Loading /></el-icon>
      <span>正在扫描项目服务，请稍候…</span>
    </div>

    <!-- 有服务列表 -->
    <template v-else-if="services.length > 0">

      <!-- 后端服务 -->
      <div v-if="backendServices.length > 0" class="service-group">
        <div class="service-group__header">
          <el-icon color="var(--el-color-primary)"><Monitor /></el-icon>
          <span class="service-group__title">后端服务</span>
          <el-tag type="primary" size="small" effect="plain">{{ backendServices.length }} 个</el-tag>
          <span class="service-group__hint">选择需要部署的后端服务</span>
        </div>

        <div class="service-list">
          <div
            v-for="svc in backendServices"
            :key="svc.id"
            class="service-card"
            :class="{ 'is-selected': isBackendSelected(svc.id) }"
            @click="toggleBackend(svc.id)"
          >
            <el-checkbox
              :model-value="isBackendSelected(svc.id)"
              style="pointer-events: none; margin-right: 8px"
            />
            <div class="service-card__info">
              <div class="service-card__name">{{ svc.service_name }}</div>
              <div class="service-card__meta">
                <el-tag size="small" type="info" effect="plain">{{ svc.service_key }}</el-tag>
                <span v-if="svc.resource_url" class="service-card__url">{{ svc.resource_url }}</span>
              </div>
            </div>
            <el-tag v-if="isBackendSelected(svc.id)" type="success" size="small">已选</el-tag>
          </div>
        </div>

        <!-- 已选后端服务的部署配置 -->
        <template v-if="config.selectedBackendServiceIds.length > 0">
          <div class="deploy-config">
            <div class="deploy-config__title">后端部署配置</div>

            <!-- 云主机选择模式 -->
            <div class="host-mode-cards">
              <div
                v-for="mode in hostModes"
                :key="mode.value"
                class="host-mode-card"
                :class="{ 'is-active': config.hostMode === mode.value }"
                @click="config.hostMode = mode.value"
              >
                <div class="host-mode-card__title">{{ mode.label }}</div>
                <div class="host-mode-card__desc">{{ mode.desc }}</div>
              </div>
            </div>

            <!-- 绑定现有云主机 -->
            <template v-if="config.hostMode === 'existing'">
              <div class="host-search">
                <el-input v-model="hostKeyword" placeholder="搜索主机名 / IP" clearable style="width: 260px" @input="debouncedSearch" />
                <el-button :loading="hostLoading" @click="loadHosts"><el-icon><Refresh /></el-icon></el-button>
              </div>
              <el-table
                :data="hostList"
                v-loading="hostLoading"
                border
                highlight-current-row
                max-height="240"
                @current-change="onHostSelect"
              >
                <el-table-column width="40" align="center">
                  <template #default="{ row }">
                    <el-radio :model-value="config.selectedHost?.id" :label="row.id" @change="onHostSelect(row)" />
                  </template>
                </el-table-column>
                <el-table-column prop="name" label="名称" min-width="130" show-overflow-tooltip />
                <el-table-column prop="region" label="区域" width="110" />
                <el-table-column label="IP" width="130">
                  <template #default="{ row }">{{ row.public_ip || row.private_ip || '-' }}</template>
                </el-table-column>
                <el-table-column label="状态" width="90" align="center">
                  <template #default="{ row }">
                    <el-tag :type="row.instance_state === 'running' ? 'success' : 'info'" size="small">
                      {{ row.instance_state || '-' }}
                    </el-tag>
                  </template>
                </el-table-column>
              </el-table>
              <div v-if="config.selectedHost" class="selected-hint">
                <el-icon color="var(--el-color-success)"><CircleCheckFilled /></el-icon>
                已选：{{ config.selectedHost.name }}
              </div>
            </template>

            <!-- 使用开机模版 -->
            <template v-else-if="config.hostMode === 'template'">
              <div v-if="templateLoading" class="loading-row">
                <el-icon class="is-loading"><Loading /></el-icon> 加载中…
              </div>
              <div v-else class="template-grid">
                <div
                  v-for="t in templates"
                  :key="t.id"
                  class="template-card"
                  :class="{ 'is-active': config.selectedTemplate?.id === t.id }"
                  @click="config.selectedTemplate = t"
                >
                  <div class="template-card__name">{{ t.name }}</div>
                  <div class="template-card__meta">
                    <el-tag size="small" type="info">{{ t.instance_type || '-' }}</el-tag>
                    <span>{{ t.region || '-' }}</span>
                  </div>
                </div>
              </div>
            </template>

            <!-- 新建云主机 -->
            <template v-else>
              <el-alert type="info" :closable="false" style="margin-bottom:12px">
                将在部署时按以下配置自动创建云主机
              </el-alert>
              <el-form :model="config.newHostForm" label-width="90px" label-position="left">
                <el-form-item label="AWS 账号">
                  <selectAwsAccount v-model="config.newHostForm.aws_account_id" style="width: 100%" />
                </el-form-item>
                <el-form-item label="区域">
                  <el-select v-model="config.newHostForm.region" filterable placeholder="请选择" style="width: 100%">
                    <el-option v-for="r in awsRegions" :key="r.value" :label="`${r.label}（${r.value}）`" :value="r.value" />
                  </el-select>
                </el-form-item>
                <el-form-item label="实例类型">
                  <el-input v-model="config.newHostForm.instance_type" placeholder="例如：t3.micro" />
                </el-form-item>
              </el-form>
            </template>
          </div>
        </template>
      </div>

      <!-- 前端服务 -->
      <div v-if="frontendServices.length > 0" class="service-group">
        <div class="service-group__header">
          <el-icon color="var(--el-color-success)"><Monitor /></el-icon>
          <span class="service-group__title">前端服务</span>
          <el-tag type="success" size="small" effect="plain">{{ frontendServices.length }} 个</el-tag>
          <span class="service-group__hint">选择需要部署的前端服务</span>
        </div>

        <div class="service-list">
          <div
            v-for="svc in frontendServices"
            :key="svc.id"
            class="service-card"
            :class="{ 'is-selected': isFrontendSelected(svc.id) }"
            @click="toggleFrontend(svc.id)"
          >
            <el-checkbox
              :model-value="isFrontendSelected(svc.id)"
              style="pointer-events: none; margin-right: 8px"
            />
            <div class="service-card__info">
              <div class="service-card__name">{{ svc.service_name }}</div>
              <div class="service-card__meta">
                <el-tag size="small" type="success" effect="plain">{{ svc.service_key }}</el-tag>
                <span v-if="svc.resource_url" class="service-card__url">{{ svc.resource_url }}</span>
              </div>
            </div>
            <el-tag v-if="isFrontendSelected(svc.id)" type="success" size="small">已选</el-tag>
          </div>
        </div>

        <!-- 已选前端服务的部署配置 -->
        <template v-if="config.selectedFrontendServiceIds.length > 0">
          <div class="deploy-config">
            <div class="deploy-config__title">前端部署配置</div>
            <el-form label-width="120px" label-position="left">
              <el-form-item label="Amplify App ID">
                <el-input v-model="frontendDeployConfig.amplify_app_id" placeholder="可选，填写已有的 Amplify App ID" clearable />
              </el-form-item>
              <el-form-item label="域名">
                <el-input v-model="frontendDeployConfig.domain" placeholder="可选，例如：www.example.com" clearable />
              </el-form-item>
              <el-form-item label="Worker 名称">
                <el-input v-model="frontendDeployConfig.worker_name" placeholder="可选，Cloudflare Worker 名称" clearable />
              </el-form-item>
              <el-form-item label="路由规则">
                <el-input v-model="frontendDeployConfig.route_pattern" placeholder="可选，例如：www.example.com/*" clearable />
              </el-form-item>
            </el-form>
          </div>
        </template>
      </div>
    </template>

    <!-- 无服务（项目未创建或扫描结果为空） -->
    <div v-else class="no-services">
      <el-empty description="请先在第一步完成项目配置，系统将自动扫描服务列表" :image-size="60" />
    </div>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, reactive } from 'vue';
import { Monitor, Refresh, CircleCheckFilled, Loading } from '@element-plus/icons-vue';
import selectAwsAccount from '@/components/selectAwsAccount/index.vue';
import { getCloudHost, hostTemplate } from '@/api/index';
import { AWS_REGION_MAP } from '@/utils/aws-regions';

interface ServiceItem {
  id: number;
  service_name: string;
  service_key: string;
  service_type: 'frontend' | 'backend';
  resource_url?: string;
  config_json?: Record<string, any>;
}

const props = defineProps<{
  modelValue: Record<string, any>;
  services: ServiceItem[];
  servicesLoading?: boolean;
}>();
const emit = defineEmits<{ (e: 'update:modelValue', v: Record<string, any>): void }>();

const config = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

// ── 服务分组 ──────────────────────────────────────────────
const backendServices = computed(() =>
  props.services.filter((s) => s.service_type === 'backend'),
);
const frontendServices = computed(() =>
  props.services.filter((s) => s.service_type === 'frontend'),
);

// ── 服务多选 ──────────────────────────────────────────────
const isBackendSelected = (id: number) => config.value.selectedBackendServiceIds?.includes(id);
const isFrontendSelected = (id: number) => config.value.selectedFrontendServiceIds?.includes(id);

const toggleBackend = (id: number) => {
  const arr: number[] = config.value.selectedBackendServiceIds ?? [];
  const idx = arr.indexOf(id);
  if (idx >= 0) arr.splice(idx, 1); else arr.push(id);
  config.value.selectedBackendServiceIds = [...arr];
};

const toggleFrontend = (id: number) => {
  const arr: number[] = config.value.selectedFrontendServiceIds ?? [];
  const idx = arr.indexOf(id);
  if (idx >= 0) arr.splice(idx, 1); else arr.push(id);
  config.value.selectedFrontendServiceIds = [...arr];
};

// ── 前端部署配置（本地维护，提交时合并） ─────────────────
const frontendDeployConfig = reactive({
  amplify_app_id: '',
  domain: '',
  worker_name: '',
  route_pattern: '',
});

// ── 云主机模式 ────────────────────────────────────────────
const hostModes = [
  { value: 'existing', label: '绑定现有主机', desc: '从列表中选择' },
  { value: 'template', label: '开机模版', desc: '按模版自动启动' },
  { value: 'new', label: '新建主机', desc: '部署时自动创建' },
];

const awsRegions = Object.entries(AWS_REGION_MAP).map(([value, label]) => ({ value, label }));

// ── 现有云主机 ────────────────────────────────────────────
const hostList = ref<any[]>([]);
const hostLoading = ref(false);
const hostKeyword = ref('');
let searchTimer: ReturnType<typeof setTimeout> | null = null;

const loadHosts = async () => {
  hostLoading.value = true;
  try {
    const res = await getCloudHost({ page: 1, size: 50, name: hostKeyword.value });
    hostList.value = Array.isArray(res?.list) ? res.list : (Array.isArray(res) ? res : []);
  } finally {
    hostLoading.value = false;
  }
};

const debouncedSearch = () => {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(loadHosts, 400);
};

const onHostSelect = (row: any) => { if (row) config.value.selectedHost = row; };

// ── 开机模版 ──────────────────────────────────────────────
const templates = ref<any[]>([]);
const templateLoading = ref(false);

const loadTemplates = async () => {
  templateLoading.value = true;
  try {
    const res = await hostTemplate.getList({ page: 1, size: 50 });
    templates.value = Array.isArray(res?.list) ? res.list : (Array.isArray(res) ? res : []);
  } finally {
    templateLoading.value = false;
  }
};

onMounted(() => {
  loadHosts();
  loadTemplates();
});
</script>

<style scoped lang="scss">
.step-host {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.services-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  height: 120px;
  color: var(--el-text-color-secondary);
  font-size: 14px;
}

.no-services {
  display: flex;
  justify-content: center;
  padding: 24px 0;
}

// ── 服务分组 ──────────────────────────────────────────────
.service-group {
  display: flex;
  flex-direction: column;
  gap: 12px;

  &__header {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__title {
    font-size: 14px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  &__hint {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-left: 4px;
  }
}

.service-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.service-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border: 2px solid var(--el-border-color);
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;

  &:hover { border-color: var(--el-color-primary-light-3); }

  &.is-selected {
    border-color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__name {
    font-size: 13px;
    font-weight: 500;
    color: var(--el-text-color-primary);
    margin-bottom: 4px;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  &__url {
    font-size: 11px;
    color: var(--el-text-color-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 200px;
  }
}

// ── 部署配置区域 ──────────────────────────────────────────
.deploy-config {
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  padding: 16px;
  background: var(--el-fill-color-extra-light);

  &__title {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    margin-bottom: 14px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--el-border-color-light);
  }
}

.host-mode-cards {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.host-mode-card {
  flex: 1;
  padding: 10px 12px;
  border: 2px solid var(--el-border-color);
  border-radius: 8px;
  cursor: pointer;
  text-align: center;
  transition: border-color 0.2s, background 0.2s;

  &:hover { border-color: var(--el-color-primary-light-3); }

  &.is-active {
    border-color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
  }

  &__title {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    margin-bottom: 2px;
  }

  &__desc {
    font-size: 11px;
    color: var(--el-text-color-secondary);
  }
}

.host-search {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}

.selected-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  font-size: 13px;
  color: var(--el-color-success);
}

.loading-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px;
  color: var(--el-text-color-secondary);
}

.template-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 10px;
}

.template-card {
  padding: 10px 12px;
  border: 2px solid var(--el-border-color);
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;

  &:hover { border-color: var(--el-color-primary-light-3); }

  &.is-active {
    border-color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
  }

  &__name {
    font-size: 13px;
    font-weight: 500;
    color: var(--el-text-color-primary);
    margin-bottom: 4px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--el-text-color-secondary);
  }
}
</style>
