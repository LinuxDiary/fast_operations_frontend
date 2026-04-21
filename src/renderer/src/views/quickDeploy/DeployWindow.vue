<template>
  <div class="deploy-window">

    <!-- 第1栏：快捷访问（可折叠） -->
    <div class="sidebar" :class="{ 'is-collapsed': !sidebarVisible }" :style="sidebarVisible ? { width: sidebarWidth + 'px' } : {}">
      <template v-if="sidebarVisible">
        <div class="sidebar__header">
          <span class="sidebar__title">快捷访问</span>
          <el-button link size="small" @click="toggleSidebar">
            <el-icon><ArrowLeft /></el-icon>
          </el-button>
        </div>
        <div class="sidebar__body">
          <div class="shortcut-grid">
            <div
              v-for="s in SHORTCUTS"
              :key="s.key"
              class="shortcut-card"
              :class="{ 'is-active': activeShortcut === s.key }"
              @click="toggleShortcut(s.key)"
            >
              <el-icon class="shortcut-card__icon"><component :is="s.icon" /></el-icon>
              <span class="shortcut-card__title">{{ s.title }}</span>
            </div>
          </div>
        </div>
        <div class="sidebar__resizer" @mousedown="startResize" />
      </template>
      <!-- 折叠态只显示展开按钮 -->
      <div v-else class="sidebar__expand-btn" @click="toggleSidebar">
        <el-icon><ArrowRight /></el-icon>
      </div>
    </div>

    <!-- 第1栏后：快捷访问页面嵌入栏（仅选中某卡片时显示） -->
    <div v-if="activeShortcut" class="embed-col">
      <div class="embed-col__header">
        <span class="embed-col__title">{{ activeShortcutTitle }}</span>
        <el-button link size="small" @click="activeShortcut = null">
          <el-icon><Close /></el-icon>
        </el-button>
      </div>
      <div class="embed-col__body">
        <!-- 直接复用原菜单页面组件，不改动其源码 -->
        <component :is="activeShortcutComp" v-if="activeShortcutComp" />
      </div>
    </div>

    <!-- 第2栏：步骤导航 -->
    <div class="steps-col">
      <div class="step-nav">
        <div
          v-for="(s, i) in steps"
          :key="i"
          class="step-item"
          :class="{
            'is-active': i === currentStep,
            'is-done': i < currentStep,
            'is-pending': i > currentStep,
          }"
          @click="tryJumpStep(i)"
        >
          <div class="step-item__indicator">
            <el-icon v-if="i < currentStep" class="done-icon"><Check /></el-icon>
            <span v-else>{{ i + 1 }}</span>
          </div>
          <div class="step-item__content">
            <div class="step-item__title">{{ s.title }}</div>
            <div v-if="stepDesc(i)" class="step-item__desc">{{ stepDesc(i) }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 第3栏：表单内容 -->
    <div class="form-col">
      <div class="form-col__body">
        <StepProject v-if="currentStep === 0" v-model="deployConfig" :readonly="isViewMode" />
        <StepHost
          v-else-if="currentStep === 1"
          v-model="deployConfig"
          :services="createdServices"
          :services-loading="loadingDetail || creatingProject"
          :project-id="createdProjectId"
          @refresh="reloadServices"
        />
        <StepRelease
          v-else-if="currentStep === 2"
          :run-id="releaseRunId"
          :project-id="createdProjectId"
          @update:run-id="(id) => releaseRunId = id"
        />
      </div>

      <!-- 步骤操作按钮 -->
      <div class="form-col__actions">
        <!-- 上一步：step 0 不显示；新建模式 step 1 且已创建项目则锁定 -->
        <el-button v-if="currentStep > 0 && (isViewMode || !(currentStep === 1 && createdProjectId))" @click="prevStep">
          <el-icon><ArrowLeft /></el-icon>上一步
        </el-button>
        <span v-else-if="!isViewMode && currentStep === 1 && createdProjectId" class="locked-hint">
          <el-icon style="vertical-align:-2px"><Lock /></el-icon>项目已创建
        </span>
        <span class="step-indicator">{{ currentStep + 1 }} / {{ steps.length }}</span>
        <!-- step 0：下一步；step 1：发布服务；step 2：无按钮 -->
        <el-button
          v-if="currentStep === 0"
          type="primary"
          :loading="creatingProject"
          @click="nextStep"
        >
          下一步<el-icon style="margin-left:4px"><ArrowRight /></el-icon>
        </el-button>
        <el-button
          v-else-if="currentStep === 1"
          type="primary"
          :loading="deploying"
          @click="handleRelease"
        >
          发布服务
        </el-button>
      </div>
    </div>

    <!-- 第4栏：配置摘要（激活快捷访问时隐藏，让出空间给嵌入页面） -->
    <div v-if="!activeShortcut" class="summary-col">
      <div class="summary-col__title">配置摘要</div>

      <div class="summary-col__body">
        <div class="summary-item">
          <span class="summary-item__label">项目名称</span>
          <span class="summary-item__value" :title="deployConfig.projectName">
            {{ deployConfig.projectName || '-' }}
          </span>
        </div>
        <div class="summary-item">
          <span class="summary-item__label">来源数量</span>
          <span class="summary-item__value">
            {{ deployConfig.sources.length > 0 ? `${deployConfig.sources.length} 个` : '-' }}
          </span>
        </div>

        <template v-if="deployConfig.sources.length > 0">
          <div v-for="(src, i) in deployConfig.sources" :key="i" class="summary-sub-item">
            <el-tag
              :type="src.type === 'resource' ? 'primary' : 'warning'"
              size="small"
              effect="plain"
              style="flex-shrink:0"
            >{{ src.type === 'resource' ? '资源' : 'Git' }}</el-tag>
            <span class="summary-sub-item__name" :title="src.name">{{ src.name }}</span>
          </div>
        </template>

        <div class="summary-divider" />

        <div class="summary-item">
          <span class="summary-item__label">服务数量</span>
          <span class="summary-item__value">
            {{ createdServices.length > 0 ? `${createdServices.length} 个` : '-' }}
          </span>
        </div>

        <template v-if="releaseRunId">
          <div class="summary-divider" />
          <div class="created-badge">
            <el-icon color="var(--el-color-primary)"><CircleCheckFilled /></el-icon>
            Run #{{ releaseRunId }}
          </div>
        </template>

        <template v-else-if="createdProjectId">
          <div class="summary-divider" />
          <div class="created-badge">
            <el-icon color="var(--el-color-success)"><CircleCheckFilled /></el-icon>
            项目 ID: {{ createdProjectId }}
          </div>
        </template>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import {
  ref, reactive, computed, onMounted, onUnmounted,
  defineAsyncComponent, markRaw, shallowRef,
} from 'vue';
import { ElMessage } from 'element-plus';
import {
  ArrowLeft, ArrowRight, Check, CircleCheckFilled, Lock, Close,
  Monitor, Cpu, Connection, Link, Promotion, User, Folder, Coin,
} from '@element-plus/icons-vue';
import { useRoute } from 'vue-router';
import StepProject from './steps/StepProject.vue';
import StepHost from './steps/StepHost.vue';
import StepRelease from './steps/StepRelease.vue';
import { releaseApi } from '@/api/index';

const route = useRoute();
/** 查看模式：从路由 query 读取已有项目 ID */
const viewProjectId = computed(() => {
  const id = route.query.id;
  return id ? Number(id) : null;
});
const isViewMode = computed(() => viewProjectId.value !== null);
const loadingDetail = ref(false);

// ── 侧边栏（快捷访问）— 默认展开以便直接看到卡片 ────────
// 单列卡片，默认较窄即可容纳
const sidebarVisible = ref(true);
const sidebarWidth = ref(140);

// ── 快捷访问：把主菜单常用页面以卡片形式放到左栏，点击后在右侧嵌入原页面
// loader 直接复用菜单路由里同一批页面组件，无需改动被嵌入的页面
const SHORTCUTS = [
  { key: 'cloudHost', title: '云主机管理', icon: Monitor,    loader: () => import('@/views/cloud/host/index.vue') },
  { key: 'server',    title: '服务器管理', icon: Cpu,        loader: () => import('@/views/server/index.vue') },
  { key: 'dns',       title: '域名解析',   icon: Link,       loader: () => import('@/views/cloud/dns/index.vue') },
  { key: 'workers',   title: 'Workers',    icon: Connection, loader: () => import('@/views/cloud/workers/index.vue') },
  { key: 'amplify',   title: 'AWS Amplify', icon: Promotion, loader: () => import('@/views/cloud/amplify/index.vue') },
  { key: 'account',   title: '云平台账号', icon: User,       loader: () => import('@/views/accountManagement/index.vue') },
  { key: 'resource',  title: '资源管理',   icon: Folder,     loader: () => import('@/views/resourceManagement/index.vue') },
  { key: 'registry',  title: '镜像仓库',   icon: Coin,       loader: () => import('@/views/registryManagement/index.vue') },
] as const;

type ShortcutKey = (typeof SHORTCUTS)[number]['key'];
const activeShortcut = ref<ShortcutKey | null>(null);
// 异步组件一次构建多次复用，避免切换时重新 resolve；shallowRef 避免响应式深追
const shortcutCompCache = shallowRef<Record<string, any>>({});
const getShortcutComp = (key: ShortcutKey) => {
  if (!shortcutCompCache.value[key]) {
    const meta = SHORTCUTS.find((s) => s.key === key);
    if (!meta) return null;
    shortcutCompCache.value[key] = markRaw(defineAsyncComponent(meta.loader));
  }
  return shortcutCompCache.value[key];
};
const activeShortcutComp = computed(() =>
  activeShortcut.value ? getShortcutComp(activeShortcut.value) : null,
);
const activeShortcutTitle = computed(() =>
  SHORTCUTS.find((s) => s.key === activeShortcut.value)?.title ?? '',
);
const toggleShortcut = (key: ShortcutKey) => {
  activeShortcut.value = activeShortcut.value === key ? null : key;
};

const toggleSidebar = () => { sidebarVisible.value = !sidebarVisible.value; };

let isResizing = false;
let resizeStartX = 0;
let resizeStartWidth = 0;

const startResize = (e: MouseEvent) => {
  isResizing = true;
  resizeStartX = e.clientX;
  resizeStartWidth = sidebarWidth.value;
  document.addEventListener('mousemove', onResizeMove);
  document.addEventListener('mouseup', stopResize);
};
const onResizeMove = (e: MouseEvent) => {
  if (!isResizing) return;
  sidebarWidth.value = Math.max(110, Math.min(400, resizeStartWidth + (e.clientX - resizeStartX)));
};
const stopResize = () => {
  isResizing = false;
  document.removeEventListener('mousemove', onResizeMove);
  document.removeEventListener('mouseup', stopResize);
};
onUnmounted(() => {
  document.removeEventListener('mousemove', onResizeMove);
  document.removeEventListener('mouseup', stopResize);
});

// ── 步骤 ──────────────────────────────────────────────────
const steps = [
  { title: '选择项目' },
  { title: '配置服务' },
  { title: '发布详情' },
];

const currentStep = ref(0);

const stepDesc = (step: number): string => ({
  0: deployConfig.sources.length > 0
    ? `${deployConfig.sources.length} 个来源`
    : (deployConfig.projectName || ''),
  1: createdServices.value.length > 0
    ? `${createdServices.value.length} 个服务`
    : '',
  2: releaseRunId.value ? `Run #${releaseRunId.value}` : '',
} as Record<number, string>)[step] ?? '';

const tryJumpStep = (i: number) => {
  // 查看模式：允许随意跳转到任意步骤
  if (isViewMode.value) { currentStep.value = i; return; }
  // 新建模式：只允许往前跳，且创建项目后不能回到第一步
  if (i >= currentStep.value) return;
  if (i === 0 && createdProjectId.value) return;
  currentStep.value = i;
};

const nextStep = async () => {
  // step 1：两种模式都触发发布服务
  if (currentStep.value === 1) {
    await handleRelease();
    return;
  }
  // 查看模式 step 0：直接跳转
  if (isViewMode.value) {
    if (currentStep.value < steps.length - 1) currentStep.value++;
    return;
  }
  if (!validateStep(currentStep.value)) return;
  // 离开第一步时调创建项目接口（仅首次，已创建则跳过）
  if (currentStep.value === 0 && !createdProjectId.value) {
    try {
      await createProject();
    } catch {
      return;
    }
  }
  if (currentStep.value < steps.length - 1) currentStep.value++;
};

const prevStep = () => {
  if (currentStep.value <= 0) return;
  // 新建模式：已创建项目后不允许回到第一步
  if (!isViewMode.value && currentStep.value === 1 && createdProjectId.value) return;
  currentStep.value--;
};

const validateStep = (step: number): boolean => {
  if (step === 0) {
    if (!deployConfig.projectName.trim()) { ElMessage.warning('请填写项目名称'); return false; }
    if (!deployConfig.awsAccountId) { ElMessage.warning('请选择 AWS 账号'); return false; }
    if (!deployConfig.cfAccountId) { ElMessage.warning('请选择 Cloudflare 账号'); return false; }
    if (!deployConfig.awsRegion) { ElMessage.warning('请选择 AWS 区域'); return false; }
    if (deployConfig.sources.length === 0) { ElMessage.warning('请至少添加一个项目来源'); return false; }
  }
  return true;
};

// ── 数据模型 ──────────────────────────────────────────────
const deployConfig = reactive<{
  projectName: string;
  sources: Array<{ type: 'resource' | 'gitlab'; name: string; path?: string; repo_url?: string; default_branch?: string; token?: string }>;
  gitlabToken: string;
  // step1 额外字段：云账号与区域
  awsAccountId: string | number;
  cfAccountId: string | number;
  awsRegion: string;
  // step2：服务选择（前后端各自多选）
  selectedBackendServiceIds: number[];
  selectedFrontendServiceIds: number[];
  /** step2：勾选待发布的服务 ID 列表 */
  selectedServiceIds: string[];
  // step2：后端服务配置
  hostMode: 'existing' | 'template' | 'new';
  selectedHost: any;
  selectedTemplate: any;
  newHostForm: Record<string, any>;
  // step3
  skipDomain: boolean;
  domainName: string;
  dnsType: string;
  dnsValue: string;
  dnsProxied: boolean;
  // step4
  skipCert: boolean;
  sslMode: string;
  httpsEnabled: boolean;
  applyCert: boolean;
}>({
  projectName: '',
  sources: [],
  gitlabToken: '',
  awsAccountId: '',
  cfAccountId: '',
  awsRegion: '',
  selectedBackendServiceIds: [],
  selectedFrontendServiceIds: [],
  selectedServiceIds: [],
  hostMode: 'existing',
  selectedHost: null,
  selectedTemplate: null,
  newHostForm: {},
  skipDomain: false,
  domainName: '',
  dnsType: 'A',
  dnsValue: '',
  dnsProxied: false,
  skipCert: false,
  sslMode: 'full',
  httpsEnabled: true,
  applyCert: false,
});

// ── 项目创建状态（第一步→第二步时触发） ──────────────────
const creatingProject = ref(false);
const createdProjectId = ref<number | null>(null);
/** 后端返回的服务列表，传给第二步使用 */
const createdServices = ref<any[]>([]);
/** 发布后返回的 run ID，传给第三步使用 */
const releaseRunId = ref<number | null>(null);

const createProject = async () => {
  const resourcePaths = deployConfig.sources
    .filter((s) => s.type === 'resource')
    .map((s) => s.path ?? '');

  const gitlabRepos = deployConfig.sources
    .filter((s) => s.type === 'gitlab')
    .map((s) => ({ repo_url: s.repo_url!, default_branch: s.default_branch || 'main' }));

  const token = deployConfig.gitlabToken
    || deployConfig.sources.find((s) => s.type === 'gitlab' && s.token)?.token
    || '';

  const payload: any = { name: deployConfig.projectName.trim() };
  if (gitlabRepos.length > 0) payload.gitlab = { gitlab_token: token, gitlab_repos: gitlabRepos };
  if (resourcePaths.length > 0) payload.resources = resourcePaths;
  if (deployConfig.awsAccountId) payload.aws_account_id = Number(deployConfig.awsAccountId);
  if (deployConfig.awsRegion) payload.region = deployConfig.awsRegion;
  if (deployConfig.cfAccountId) payload.cloudflare_account_id = Number(deployConfig.cfAccountId);

  creatingProject.value = true;
  try {
    const res = await releaseApi.createProject(payload);
    createdProjectId.value = res?.id ?? null;
    createdServices.value = Array.isArray(res?.services) ? res.services : [];
    // 默认勾选全部服务，用户可在第二步取消
    deployConfig.selectedServiceIds = createdServices.value.map((s: any) => s.id);
    ElMessage.success(`项目创建成功，已扫描到 ${createdServices.value.length} 个服务`);
  } catch (err: any) {
    ElMessage.error(err?.message ?? '创建项目失败');
    throw err;
  } finally {
    creatingProject.value = false;
  }
};

// ── 查看模式：加载详情并回显 ──────────────────────────────
const loadDetail = async (id: number) => {
  loadingDetail.value = true;
  try {
    const detail = await releaseApi.getProject(id);

    // 回显基本字段
    deployConfig.projectName = detail.name ?? '';
    deployConfig.awsAccountId = detail.aws_account_id ?? '';
    deployConfig.awsRegion = detail.region ?? '';
    deployConfig.cfAccountId = detail.cloudflare_account_id ?? '';

    // 重建来源列表：GitLab 仓库
    const sources: typeof deployConfig.sources = [];
    const repos: any[] = detail.gitlab?.gitlab_repos ?? [];
    for (const r of repos) {
      sources.push({
        type: 'gitlab',
        name: r.repo_url?.split('/').pop()?.replace(/\.git$/, '') || r.repo_url,
        repo_url: r.repo_url,
        default_branch: r.default_branch || 'main',
        token: detail.gitlab?.gitlab_token,
      });
    }
    // 重建来源列表：资源管理路径（project 级别 resource，无 service_id）
    const projectResources: any[] = (detail.resources ?? []).filter((r: any) => !r.service_id);
    for (const r of projectResources) {
      sources.push({
        type: 'resource',
        name: r.name || r.config_json?.path || r.remote_id || '',
        path: r.config_json?.path || r.remote_id || '',
      });
    }
    deployConfig.sources = sources;
    deployConfig.gitlabToken = detail.gitlab?.gitlab_token ?? '';

    // 服务列表（第 2 步展示）
    createdServices.value = Array.isArray(detail.services) ? detail.services : [];
    createdProjectId.value = id;
    // 默认勾选全部服务
    deployConfig.selectedServiceIds = createdServices.value.map((s: any) => s.id);

    // 若有历史发布记录，取最新的 runId 供第三步展示
    const latestReleases: any[] = detail.latest_releases ?? [];
    if (latestReleases.length > 0) {
      releaseRunId.value = latestReleases[0].id ?? null;
    }

    // 默认跳到第 2 步（可编辑），用户可点击步骤条跳转
    currentStep.value = 1;
  } catch (err: any) {
    ElMessage.error(err?.message ?? '加载项目详情失败');
  } finally {
    loadingDetail.value = false;
  }
};

onMounted(() => {
  if (viewProjectId.value) loadDetail(viewProjectId.value);
});

// 第二步新建服务后的轻量刷新：只拉项目详情并同步 services，不回退步骤
// 保留已有勾选，并默认把新增服务也选中
const reloadServices = async () => {
  if (!createdProjectId.value) return;
  try {
    const detail = await releaseApi.getProject(createdProjectId.value);
    const list = Array.isArray(detail?.services) ? detail.services : [];
    createdServices.value = list;
    const existing = new Set(deployConfig.selectedServiceIds ?? []);
    const allIds: string[] = list.map((s: any) => s.id);
    const prevIds = new Set(allIds);
    // 过滤掉已被删除的 id；新服务自动补入
    const preserved = Array.from(existing).filter((id) => prevIds.has(id));
    const added = allIds.filter((id) => !existing.has(id));
    deployConfig.selectedServiceIds = [...preserved, ...added];
  } catch (err: any) {
    ElMessage.error(err?.message ?? '刷新服务列表失败');
  }
};

// ── 发布服务 ──────────────────────────────────────────────
const deploying = ref(false);

const handleRelease = async () => {
  if (!createdProjectId.value) {
    ElMessage.warning('请先完成项目创建（第 1 步）');
    return;
  }
  const ids = deployConfig.selectedServiceIds;
  if (!ids || ids.length === 0) {
    ElMessage.warning('请至少勾选一个服务进行发布');
    return;
  }
  // 全部勾选时传 all，否则传逗号分隔的服务 ID
  const serviceId = ids.length === createdServices.value.length ? 'all' : ids.join(',');
  deploying.value = true;
  try {
    const res = await releaseApi.releaseService(createdProjectId.value, serviceId);
    releaseRunId.value = res?.id ?? null;
    ElMessage.success('发布任务已触发');
    currentStep.value = 2;
  } catch (err: any) {
    ElMessage.error(err?.message ?? '发布失败');
  } finally {
    deploying.value = false;
  }
};
</script>

<style scoped lang="scss">
// 窗口顶部操作栏高度（Electron 自定义标题栏）
$top-bar: 78px;

.deploy-window {
  display: flex;
  height: calc(100vh - #{$top-bar});
  overflow: hidden;
  background: var(--el-bg-color-page);
}

// ── 第1栏：备选栏 ──────────────────────────────────────────
.sidebar {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--el-bg-color);
  border-right: 1px solid var(--el-border-color-light);
  flex-shrink: 0;
  overflow: hidden;
  transition: width 0.25s ease;
  width: 220px;  // 展开态由 inline style 控制

  &.is-collapsed {
    width: 28px !important;
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 10px 10px;
    border-bottom: 1px solid var(--el-border-color-light);
    flex-shrink: 0;
  }

  &__title {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    white-space: nowrap;
  }

  &__body {
    flex: 1;
    padding: 12px;
    overflow-y: auto;
  }

  &__resizer {
    position: absolute;
    top: 0;
    right: 0;
    width: 4px;
    height: 100%;
    cursor: col-resize;
    background: transparent;
    &:hover { background: var(--el-color-primary-light-7); }
  }

  &__expand-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    cursor: pointer;
    color: var(--el-text-color-secondary);
    &:hover { color: var(--el-color-primary); }
  }
}

// ── 第2栏：步骤导航 ────────────────────────────────────────
.steps-col {
  width: 160px;
  flex-shrink: 0;
  padding: 20px 12px;
  border-right: 1px solid var(--el-border-color-lighter);
  background: var(--el-bg-color);
  overflow-y: auto;
}

.step-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.step-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 10px;
  border-radius: 8px;
  border-left: 3px solid transparent;
  cursor: pointer;
  transition: background 0.18s;

  &:hover { background: var(--el-fill-color-light); }

  &.is-active {
    background: var(--el-color-primary-light-9);
    border-left-color: var(--el-color-primary);

    .step-item__indicator {
      background: var(--el-color-primary);
      border-color: var(--el-color-primary);
      color: #fff;
    }
    .step-item__title {
      color: var(--el-color-primary);
      font-weight: 700;
    }
  }

  &.is-done {
    .step-item__indicator {
      background: var(--el-color-success);
      border-color: var(--el-color-success);
      color: #fff;
    }
    .step-item__title { color: var(--el-color-success); }
  }

  &.is-pending {
    .step-item__indicator {
      background: var(--el-fill-color);
      border-color: var(--el-border-color);
      color: var(--el-text-color-placeholder);
    }
    .step-item__title { color: var(--el-text-color-secondary); }
  }
}

.step-item__indicator {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 1.5px solid transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
  transition: background 0.18s, border-color 0.18s;

  .done-icon { font-size: 13px; }
}

.step-item__content {
  flex: 1;
  min-width: 0;
  padding-top: 2px;
}

.step-item__title {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  transition: color 0.18s;
}

.step-item__desc {
  font-size: 11px;
  color: var(--el-text-color-secondary);
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

// ── 第3栏：表单内容 ────────────────────────────────────────
.form-col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  &__body {
    flex: 1;
    overflow-y: auto;
    padding: 24px 28px;
  }

  &__actions {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 28px;
    border-top: 1px solid var(--el-border-color-light);
    background: var(--el-bg-color);
  }
}

.step-indicator {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.locked-hint {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

// ── 快捷访问卡片：单列、横排（窄栏下一行一个入口） ─────────
.shortcut-grid {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.shortcut-card {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 6px;
  cursor: pointer;
  color: var(--el-text-color-regular);
  background: var(--el-bg-color);
  transition: border-color 0.18s, color 0.18s, background 0.18s;

  &:hover {
    border-color: var(--el-color-primary);
    color: var(--el-color-primary);
  }

  &.is-active {
    border-color: var(--el-color-primary);
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
  }

  &__icon {
    font-size: 16px;
    flex-shrink: 0;
  }

  &__title {
    font-size: 12px;
    line-height: 1.2;
    flex: 1;
    min-width: 0;
    // 空间不足时省略，不把卡片撑宽
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

// ── 快捷访问：嵌入页面栏 ───────────────────────────────────
// 点击卡片后出现；占据剩余横向空间的一半（与 form-col 平分）
.embed-col {
  flex: 1;
  min-width: 320px;
  display: flex;
  flex-direction: column;
  background: var(--el-bg-color);
  border-right: 1px solid var(--el-border-color-light);
  overflow: hidden;

  &__header {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 1px solid var(--el-border-color-light);
  }

  &__title {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  &__body {
    flex: 1;
    overflow: auto;
    // 嵌入的原页面自带内边距，这里不再额外加
  }
}

// ── 第4栏：配置摘要（整体缩小） ───────────────────────────
.summary-col {
  width: 180px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: var(--el-bg-color);
  border-left: 1px solid var(--el-border-color-light);
  overflow: hidden;  // 整体不滚动

  &__title {
    flex-shrink: 0;
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    padding: 16px 16px 12px;
    border-bottom: 1px solid var(--el-border-color-light);
  }

  &__body {
    flex: 1;
    overflow-y: auto;  // 只有列表区域滚动
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
}

.summary-item {
  display: flex;
  flex-direction: column;
  gap: 3px;

  &__label {
    font-size: 11px;
    color: var(--el-text-color-placeholder);
    letter-spacing: 0.4px;
  }

  &__value {
    font-size: 13px;
    color: var(--el-text-color-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.summary-sub-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-left: 6px;

  &__name {
    font-size: 12px;
    color: var(--el-text-color-regular);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.summary-divider {
  height: 1px;
  background: var(--el-border-color-light);
  margin: 2px 0;
}

.created-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--el-color-success);
}
</style>
