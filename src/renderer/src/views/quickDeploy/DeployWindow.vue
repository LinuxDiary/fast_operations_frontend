<template>
  <div class="deploy-window">
    <!-- 左侧备选栏 -->
    <transition name="sidebar-slide">
      <div v-show="sidebarVisible" class="sidebar" :style="{ width: sidebarWidth + 'px' }" ref="sidebarRef">
        <div class="sidebar__header">
          <span class="sidebar__title">备选配置</span>
          <el-button link size="small" @click="toggleSidebar">
            <el-icon><ArrowLeft /></el-icon>
          </el-button>
        </div>
        <div class="sidebar__body">
          <el-empty description="暂无预设，敬请期待" :image-size="60" />
        </div>
        <!-- 拖拽手柄 -->
        <div class="sidebar__resizer" @mousedown="startResize" />
      </div>
    </transition>

    <!-- 折叠时的展开按钮 -->
    <div v-show="!sidebarVisible" class="sidebar-expand-btn" @click="toggleSidebar">
      <el-icon><ArrowRight /></el-icon>
    </div>

    <!-- 中间主区域 -->
    <div class="main-area">
      <div class="main-area__inner">
        <!-- 步骤条 -->
        <el-steps :active="currentStep" direction="vertical" class="step-nav" finish-status="success">
          <el-step v-for="(s, i) in steps" :key="i" :title="s.title" :description="stepDesc(i)" />
        </el-steps>

        <!-- 步骤内容 -->
        <div class="step-content">
          <StepProject v-if="currentStep === 0" v-model="deployConfig" />
          <StepHost v-else-if="currentStep === 1" v-model="deployConfig" />
          <StepDomain v-else-if="currentStep === 2" v-model="deployConfig" />
          <StepCert v-else-if="currentStep === 3" v-model="deployConfig" />
        </div>

        <!-- 步骤操作 -->
        <div class="step-actions">
          <el-button v-if="currentStep > 0" @click="prevStep">
            <el-icon><ArrowLeft /></el-icon>上一步
          </el-button>
          <span class="step-indicator">{{ currentStep + 1 }} / {{ steps.length }}</span>
          <el-button v-if="currentStep < steps.length - 1" type="primary" @click="nextStep">
            下一步<el-icon><ArrowRight /></el-icon>
          </el-button>
        </div>
      </div>
    </div>

    <!-- 右侧摘要 -->
    <div class="summary-panel">
      <div class="summary-panel__title">配置摘要</div>
      <div class="summary-list">
        <div class="summary-item" v-for="item in summaryItems" :key="item.label">
          <span class="summary-item__label">{{ item.label }}</span>
          <span class="summary-item__value" :title="item.value">{{ item.value || '-' }}</span>
        </div>
      </div>
      <div class="summary-panel__footer">
        <el-button type="primary" class="deploy-btn" :disabled="!canDeploy" @click="handleDeploy">
          开始部署
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onUnmounted } from 'vue';
import { ElMessage } from 'element-plus';
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue';
import StepProject from './steps/StepProject.vue';
import StepHost from './steps/StepHost.vue';
import StepDomain from './steps/StepDomain.vue';
import StepCert from './steps/StepCert.vue';

// ── 侧边栏折叠/拖拽 ───────────────────────────────────────
const sidebarVisible = ref(true);
const sidebarWidth = ref(240);
const sidebarRef = ref<HTMLElement | null>(null);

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
  const delta = e.clientX - resizeStartX;
  sidebarWidth.value = Math.max(160, Math.min(400, resizeStartWidth + delta));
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

// ── 步骤数据 ──────────────────────────────────────────────
const steps = [
  { title: '选择项目' },
  { title: '选择云主机' },
  { title: '域名配置' },
  { title: '证书配置' },
];

const currentStep = ref(0);

// 部署配置数据模型
const deployConfig = reactive<{
  // step1
  projectSource: 'resource' | 'gitlab';
  selectedResource: any;
  gitlabUrl: string;
  gitlabClientId: string;
  gitlabToken: string;
  gitlabRepo: string;
  gitlabBranch: string;
  // step2
  hostMode: 'existing' | 'template' | 'new';
  selectedHost: any;
  selectedTemplate: any;
  newHostForm: Record<string, any>;
  // step3
  skipDomain: boolean;
  domainName: string;
  cfAccountId: string;
  dnsType: string;
  dnsValue: string;
  // step4
  skipCert: boolean;
  sslMode: string;
  httpsEnabled: boolean;
  applyCert: boolean;
}>({
  projectSource: 'resource',
  selectedResource: null,
  gitlabUrl: '',
  gitlabClientId: '',
  gitlabToken: '',
  gitlabRepo: '',
  gitlabBranch: '',
  hostMode: 'existing',
  selectedHost: null,
  selectedTemplate: null,
  newHostForm: {},
  skipDomain: false,
  domainName: '',
  cfAccountId: '',
  dnsType: 'A',
  dnsValue: '',
  skipCert: false,
  sslMode: 'full',
  httpsEnabled: true,
  applyCert: false,
});

// ── 步骤导航 ──────────────────────────────────────────────
const stepDesc = (step: number): string => {
  const descs: Record<number, string> = {
    0: deployConfig.projectSource === 'gitlab'
      ? (deployConfig.gitlabRepo ? deployConfig.gitlabRepo : '未选择')
      : (deployConfig.selectedResource?.name ?? '未选择'),
    1: deployConfig.hostMode === 'existing'
      ? (deployConfig.selectedHost?.name ?? '未绑定')
      : deployConfig.hostMode === 'template'
        ? (deployConfig.selectedTemplate?.name ?? '未选模版')
        : '新建云主机',
    2: deployConfig.skipDomain ? '跳过' : (deployConfig.domainName || '未配置'),
    3: deployConfig.skipCert ? '跳过' : deployConfig.sslMode || '未配置',
  };
  return descs[step] ?? '';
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
    if (deployConfig.projectSource === 'resource' && !deployConfig.selectedResource) {
      ElMessage.warning('请先选择一个资源');
      return false;
    }
    if (deployConfig.projectSource === 'gitlab' && (!deployConfig.gitlabToken || !deployConfig.gitlabRepo)) {
      ElMessage.warning('请完成 GitLab 授权并选择仓库');
      return false;
    }
  }
  if (step === 1) {
    if (deployConfig.hostMode === 'existing' && !deployConfig.selectedHost) {
      ElMessage.warning('请选择一台云主机');
      return false;
    }
    if (deployConfig.hostMode === 'template' && !deployConfig.selectedTemplate) {
      ElMessage.warning('请选择一个开机模版');
      return false;
    }
  }
  return true;
};

// ── 右侧摘要 ──────────────────────────────────────────────
const summaryItems = computed(() => [
  {
    label: '项目',
    value: deployConfig.projectSource === 'gitlab'
      ? (deployConfig.gitlabRepo ? `${deployConfig.gitlabRepo}${deployConfig.gitlabBranch ? ' / ' + deployConfig.gitlabBranch : ''}` : '')
      : (deployConfig.selectedResource?.name ?? ''),
  },
  {
    label: '云主机',
    value: deployConfig.hostMode === 'existing'
      ? (deployConfig.selectedHost?.name ?? '')
      : deployConfig.hostMode === 'template'
        ? `模版: ${deployConfig.selectedTemplate?.name ?? ''}`
        : '自动新建',
  },
  { label: '域名', value: deployConfig.skipDomain ? '跳过' : deployConfig.domainName },
  { label: '证书', value: deployConfig.skipCert ? '跳过' : (deployConfig.sslMode ? `SSL: ${deployConfig.sslMode}` : '') },
]);

const canDeploy = computed(() => {
  const hasProject = deployConfig.projectSource === 'resource'
    ? !!deployConfig.selectedResource
    : !!deployConfig.gitlabToken && !!deployConfig.gitlabRepo;
  const hasHost = deployConfig.hostMode !== 'existing' || !!deployConfig.selectedHost;
  return hasProject && hasHost;
});

const handleDeploy = () => {
  ElMessage.success('已保存配置，等待后端接口对接');
};
</script>

<style scoped lang="scss">
.deploy-window {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: var(--el-bg-color-page);
  position: relative;
}

// ── 左侧备选栏 ─────────────────────────────────────────────
.sidebar {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--el-bg-color);
  border-right: 1px solid var(--el-border-color-light);
  min-width: 160px;
  flex-shrink: 0;
  transition: width 0.25s ease;
  overflow: hidden;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 12px 10px;
    border-bottom: 1px solid var(--el-border-color-light);
    flex-shrink: 0;
  }

  &__title {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-primary);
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
}

.sidebar-slide-enter-active,
.sidebar-slide-leave-active {
  transition: width 0.25s ease, opacity 0.2s ease;
}
.sidebar-slide-enter-from,
.sidebar-slide-leave-to {
  width: 0 !important;
  opacity: 0;
}

.sidebar-expand-btn {
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 48px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-left: none;
  border-radius: 0 6px 6px 0;
  cursor: pointer;
  color: var(--el-text-color-secondary);
  box-shadow: 2px 0 6px rgba(0, 0, 0, 0.06);

  &:hover {
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
  }
}

// ── 中间主区域 ─────────────────────────────────────────────
.main-area {
  flex: 1;
  overflow-y: auto;
  padding: 24px 28px;

  &__inner {
    max-width: 680px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 24px;
    min-height: 100%;
  }
}

.step-nav {
  // 调整垂直步骤条的紧凑度
  :deep(.el-step__title) {
    font-size: 14px;
    font-weight: 600;
  }
  :deep(.el-step__description) {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

.step-content {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: 10px;
  padding: 24px;
  min-height: 280px;
}

.step-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0 16px;
}

.step-indicator {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

// ── 右侧摘要 ───────────────────────────────────────────────
.summary-panel {
  width: 220px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: var(--el-bg-color);
  border-left: 1px solid var(--el-border-color-light);
  padding: 20px 16px;

  &__title {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    margin-bottom: 16px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--el-border-color-light);
  }

  &__footer {
    margin-top: auto;
    padding-top: 16px;
    border-top: 1px solid var(--el-border-color-light);
  }
}

.summary-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  flex: 1;
}

.summary-item {
  display: flex;
  flex-direction: column;
  gap: 3px;

  &__label {
    font-size: 11px;
    color: var(--el-text-color-placeholder);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  &__value {
    font-size: 13px;
    color: var(--el-text-color-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.deploy-btn {
  width: 100%;
}
</style>
