<template>
  <div class="deploy-window">

    <!-- 第1栏：可折叠备选栏 -->
    <div class="sidebar" :class="{ 'is-collapsed': !sidebarVisible }" :style="sidebarVisible ? { width: sidebarWidth + 'px' } : {}">
      <template v-if="sidebarVisible">
        <div class="sidebar__header">
          <span class="sidebar__title">备选配置</span>
          <el-button link size="small" @click="toggleSidebar">
            <el-icon><ArrowLeft /></el-icon>
          </el-button>
        </div>
        <div class="sidebar__body">
          <el-empty description="暂无预设，敬请期待" :image-size="60" />
        </div>
        <div class="sidebar__resizer" @mousedown="startResize" />
      </template>
      <!-- 折叠态只显示展开按钮 -->
      <div v-else class="sidebar__expand-btn" @click="toggleSidebar">
        <el-icon><ArrowRight /></el-icon>
      </div>
    </div>

    <!-- 第2栏：步骤导航 -->
    <div class="steps-col">
      <el-steps :active="currentStep" direction="vertical" finish-status="success" class="step-nav">
        <el-step
          v-for="(s, i) in steps"
          :key="i"
          :title="s.title"
          :description="stepDesc(i)"
          style="cursor: pointer"
          @click="tryJumpStep(i)"
        />
      </el-steps>
    </div>

    <!-- 第3栏：表单内容 -->
    <div class="form-col">
      <div class="form-col__body">
        <StepProject v-if="currentStep === 0" v-model="deployConfig" />
        <StepHost v-else-if="currentStep === 1" v-model="deployConfig" />
        <StepDomain v-else-if="currentStep === 2" v-model="deployConfig" />
        <StepCert v-else-if="currentStep === 3" v-model="deployConfig" />
      </div>

      <!-- 步骤操作按钮 -->
      <div class="form-col__actions">
        <el-button v-if="currentStep > 0" @click="prevStep">
          <el-icon><ArrowLeft /></el-icon>上一步
        </el-button>
        <span class="step-indicator">{{ currentStep + 1 }} / {{ steps.length }}</span>
        <!-- 最后一步时显示创建并部署，否则显示下一步 -->
        <template v-if="currentStep < steps.length - 1">
          <el-button type="primary" @click="nextStep">
            下一步<el-icon style="margin-left:4px"><ArrowRight /></el-icon>
          </el-button>
        </template>
        <template v-else>
          <el-button
            type="primary"
            :disabled="!canDeploy"
            :loading="deploying"
            @click="handleDeploy"
          >
            {{ createdProjectId ? '已创建' : '创建并部署' }}
          </el-button>
        </template>
      </div>
    </div>

    <!-- 第4栏：配置摘要 -->
    <div class="summary-col">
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
          <span class="summary-item__label">云主机</span>
          <span class="summary-item__value">
            {{ deployConfig.hostMode === 'existing'
              ? (deployConfig.selectedHost?.name ?? '-')
              : deployConfig.hostMode === 'template'
                ? (deployConfig.selectedTemplate?.name ?? '-')
                : '自动新建' }}
          </span>
        </div>
        <div class="summary-item">
          <span class="summary-item__label">域名</span>
          <span class="summary-item__value">
            {{ deployConfig.skipDomain ? '跳过' : (deployConfig.domainName || '-') }}
          </span>
        </div>
        <div class="summary-item">
          <span class="summary-item__label">证书</span>
          <span class="summary-item__value">
            {{ deployConfig.skipCert ? '跳过' : (deployConfig.sslMode || '-') }}
          </span>
        </div>

        <template v-if="createdProjectId">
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
import { ref, reactive, computed, onUnmounted } from 'vue';
import { ElMessage } from 'element-plus';
import { ArrowLeft, ArrowRight, CircleCheckFilled } from '@element-plus/icons-vue';
import StepProject from './steps/StepProject.vue';
import StepHost from './steps/StepHost.vue';
import StepDomain from './steps/StepDomain.vue';
import StepCert from './steps/StepCert.vue';
import { releaseApi } from '@/api/index';

// ── 侧边栏 — 默认收起 ────────────────────────────────────
const sidebarVisible = ref(false);
const sidebarWidth = ref(220);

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
  sidebarWidth.value = Math.max(160, Math.min(400, resizeStartWidth + (e.clientX - resizeStartX)));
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
  { title: '选择云主机' },
  { title: '域名配置' },
  { title: '证书配置' },
];

const currentStep = ref(0);

const stepDesc = (step: number): string => ({
  0: deployConfig.sources.length > 0
    ? `${deployConfig.sources.length} 个来源`
    : (deployConfig.projectName || ''),
  1: deployConfig.hostMode === 'existing'
    ? (deployConfig.selectedHost?.name ?? '')
    : deployConfig.hostMode === 'template'
      ? (deployConfig.selectedTemplate?.name ?? '')
      : '新建',
  2: deployConfig.skipDomain ? '跳过' : (deployConfig.domainName || ''),
  3: deployConfig.skipCert ? '跳过' : (deployConfig.sslMode || ''),
} as Record<number, string>)[step] ?? '';

// 点击步骤标题可跳转（只允许往前跳）
const tryJumpStep = (i: number) => {
  if (i < currentStep.value) currentStep.value = i;
};

const nextStep = () => {
  if (!validateStep(currentStep.value)) return;
  if (currentStep.value < steps.length - 1) currentStep.value++;
};
const prevStep = () => {
  if (currentStep.value > 0) currentStep.value--;
};

const validateStep = (step: number): boolean => {
  if (step === 0) {
    if (!deployConfig.projectName.trim()) { ElMessage.warning('请填写项目名称'); return false; }
    if (deployConfig.sources.length === 0) { ElMessage.warning('请至少添加一个项目来源'); return false; }
  }
  if (step === 1) {
    if (deployConfig.hostMode === 'existing' && !deployConfig.selectedHost) {
      ElMessage.warning('请选择一台云主机'); return false;
    }
    if (deployConfig.hostMode === 'template' && !deployConfig.selectedTemplate) {
      ElMessage.warning('请选择一个开机模版'); return false;
    }
  }
  return true;
};

// ── 数据模型 ──────────────────────────────────────────────
const deployConfig = reactive<{
  projectName: string;
  sources: Array<{ type: 'resource' | 'gitlab'; name: string; path?: string; repo_url?: string; default_branch?: string; token?: string }>;
  gitlabToken: string;
  hostMode: 'existing' | 'template' | 'new';
  selectedHost: any;
  selectedTemplate: any;
  newHostForm: Record<string, any>;
  skipDomain: boolean;
  domainName: string;
  cfAccountId: string;
  dnsType: string;
  dnsValue: string;
  dnsProxied: boolean;
  skipCert: boolean;
  sslMode: string;
  httpsEnabled: boolean;
  applyCert: boolean;
}>({
  projectName: '',
  sources: [],
  gitlabToken: '',
  hostMode: 'existing',
  selectedHost: null,
  selectedTemplate: null,
  newHostForm: {},
  skipDomain: false,
  domainName: '',
  cfAccountId: '',
  dnsType: 'A',
  dnsValue: '',
  dnsProxied: false,
  skipCert: false,
  sslMode: 'full',
  httpsEnabled: true,
  applyCert: false,
});

// ── 创建并部署 ────────────────────────────────────────────
const deploying = ref(false);
const createdProjectId = ref<number | null>(null);

const canDeploy = computed(() =>
  !!deployConfig.projectName.trim() && deployConfig.sources.length > 0,
);

const handleDeploy = async () => {
  if (!validateStep(0)) return;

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

  deploying.value = true;
  try {
    const res = await releaseApi.createProject(payload);
    createdProjectId.value = res?.id ?? null;
    ElMessage.success(`项目「${deployConfig.projectName}」创建成功，正在扫描服务…`);
  } catch (err: any) {
    ElMessage.error(err?.message ?? '创建项目失败');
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
    padding: 16px;
    overflow-y: auto;
    display: flex;
    align-items: center;
    justify-content: center;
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
  padding: 28px 16px;
  border-right: 1px solid var(--el-border-color-light);
  background: var(--el-bg-color);
  overflow-y: auto;

  .step-nav {
    :deep(.el-step__title) {
      font-size: 13px;
      font-weight: 600;
      line-height: 1.4;
    }
    :deep(.el-step__description) {
      font-size: 11px;
      color: var(--el-text-color-secondary);
      margin-top: 2px;
    }
    :deep(.el-step) { cursor: pointer; }
  }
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

// ── 第4栏：配置摘要 ────────────────────────────────────────
.summary-col {
  width: 220px;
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
