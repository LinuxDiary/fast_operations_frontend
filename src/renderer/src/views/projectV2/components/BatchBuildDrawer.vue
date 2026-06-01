<template>
  <el-drawer
    v-model="visible"
    title="批量构建"
    size="78%"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="batch-build-drawer">
      <el-form
        v-if="phase === 'form'"
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="110px"
      >
        <el-alert
          type="info"
          :closable="false"
          show-icon
          class="target-alert"
          :title="`已选择 ${selectedProjects.length} 个项目，开始后会并发发起构建请求`"
        />

        <el-form-item label="项目列表">
          <div class="selected-projects">
            <el-tag
              v-for="projectItem in selectedProjects"
              :key="projectItem.id"
              class="project-tag"
            >
              {{ projectItem.name }}
            </el-tag>
          </div>
        </el-form-item>

        <el-form-item label="镜像标签" prop="image_tag">
          <el-input v-model="form.image_tag" placeholder="如：v1.0.0 或 latest" clearable />
        </el-form-item>

        <el-form-item label="统一分支">
          <el-input
            v-model="form.branch"
            placeholder="留空则使用每个项目自己的分支配置"
            clearable
          />
        </el-form-item>

        <el-form-item label="GitLab 授权">
          <GitLabAuthPanel
            :gitlab-url="form.gitlabUrl"
            :visible="visible"
            :auto-discover="true"
            v-model="accessToken"
            v-model:client-id="form.clientId"
            @authorized="handleAuthorized"
          />
        </el-form-item>

        <el-form-item label="镜像名预览">
          <div class="preview-list">
            <div
              v-for="projectItem in selectedProjects"
              :key="`preview-${projectItem.id}`"
              class="preview-item"
            >
              <span class="preview-name">{{ projectItem.name }}</span>
              <span class="preview-image">{{ buildProjectImageName(projectItem.name) }}:{{ form.image_tag }}</span>
            </div>
          </div>
        </el-form-item>
      </el-form>

      <template v-else>
        <div class="summary-bar">
          <el-tag type="info" effect="light">总数 {{ cards.length }}</el-tag>
          <el-tag type="warning" effect="light">进行中 {{ runningCount }}</el-tag>
          <el-tag type="success" effect="light">成功 {{ successCount }}</el-tag>
          <el-tag type="danger" effect="light">失败 {{ failedCount }}</el-tag>
          <el-tag v-if="cancelledCount > 0" type="warning" effect="light">已取消 {{ cancelledCount }}</el-tag>
          <el-button link class="summary-action" @click="copyAllLogs">复制全部日志</el-button>
        </div>

        <div class="card-list">
          <div
            v-for="card in cards"
            :key="card.projectId"
            class="build-card"
            :class="card.status"
          >
            <div class="card-header" @click="toggleCard(card.projectId)">
              <div class="card-main">
                <div class="card-title-row">
                  <span class="card-title">{{ card.projectName }}</span>
                  <el-tag size="small" effect="light" :type="getTagType(card.status)">
                    {{ getStatusText(card.status) }}
                  </el-tag>
                </div>
                <div class="card-subtitle">
                  <span>{{ card.imageName }}:{{ form.image_tag }}</span>
                  <span class="card-divider">|</span>
                  <span>{{ card.branch || '未配置分支' }}</span>
                </div>
              </div>
              <div class="card-actions">
                <el-button link size="small" @click.stop="copyCardLogs(card)">复制日志</el-button>
                <span class="card-toggle">{{ card.expanded ? '收起' : '展开' }}</span>
              </div>
            </div>

            <div v-if="card.expanded" class="card-body">
              <div class="card-scroll">
                <div class="card-meta">
                  <span>仓库：{{ card.repository || '未配置仓库' }}</span>
                </div>

                <template v-if="card.steps.length > 0">
                  <div
                    v-for="step in card.steps"
                    :key="`${card.projectId}-${step.name}`"
                    class="step-block"
                    :class="step.status"
                  >
                    <div class="step-head">
                      <span class="step-name">{{ step.name }}</span>
                      <span v-if="step.duration != null" class="step-duration">
                        {{ formatBuildDuration(step.duration) }}
                      </span>
                    </div>
                    <div v-if="step.logs.length > 0" class="step-log-list">
                      <div
                        v-for="(logLine, logIndex) in step.logs"
                        :key="`${card.projectId}-${step.name}-${logIndex}`"
                        class="log-line"
                        :class="logLine.type"
                      >
                        {{ logLine.text }}
                      </div>
                    </div>
                  </div>
                </template>

                <div
                  v-for="(logLine, index) in card.globalLogs"
                  :key="`${card.projectId}-global-${index}`"
                  class="log-line"
                  :class="logLine.type"
                >
                  {{ logLine.text }}
                </div>

                <div v-if="!card.steps.length && !card.globalLogs.length" class="empty-log">
                  等待构建日志输出...
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>

    <template #footer>
      <template v-if="phase === 'form'">
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" @click="startBatchBuild">开始批量构建</el-button>
      </template>
      <template v-else-if="phase === 'running'">
        <el-tag type="warning" effect="light" style="margin-right: 10px">批量构建中…</el-tag>
        <el-button type="danger" plain @click="cancelBatchBuild">中止全部</el-button>
      </template>
      <template v-else>
        <el-button @click="resetToForm">重新配置</el-button>
        <el-button type="primary" @click="visible = false">关闭</el-button>
      </template>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules, TagProps } from 'element-plus';
import type {
  BatchBuildCardState,
  BatchBuildFormModel,
  BuildCardStatus,
  BuildRuntimeState,
  ProjectListItem,
} from '@/types/project-v2-build';
import GitLabAuthPanel from '@/components/GitLabAuthPanel/index.vue';
import { routeInterceptor } from '@/utils/routeInterceptor';
import { useUserStore } from '@/stores/user';
import {
  PROJECT_V2_GITLAB_TOKEN_KEY,
  applyBuildEventToRuntimeState,
  buildProjectImageName,
  createBuildRequestBody,
  createBuildRuntimeState,
  extractGitlabOrigin,
  formatBuildDuration,
  loadLatestGitlabToken,
  markBuildCancelled,
  markBuildConnectionError,
  resetBuildRuntimeState,
  streamProjectBuild,
} from '../composables/useProjectBuild';

const visible = ref(false);
const phase = ref<'form' | 'running' | 'done'>('form');
const accessToken = ref('');
const selectedProjects = ref<ProjectListItem[]>([]);
const cards = ref<BatchBuildCardState[]>([]);
const formRef = ref<FormInstance>();
const controllerMap = new Map<string, AbortController>();

const form = reactive<BatchBuildFormModel>({
  image_tag: 'latest',
  branch: '',
  gitlabUrl: '',
  clientId: '',
});

const rules: FormRules<BatchBuildFormModel> = {
  image_tag: [{ required: true, message: '请填写镜像标签', trigger: 'blur' }],
};

const runningCount = computed(() => cards.value.filter((card) => card.status === 'running').length);
const successCount = computed(() => cards.value.filter((card) => card.status === 'success').length);
const failedCount = computed(() => cards.value.filter((card) => card.status === 'failed').length);
const cancelledCount = computed(() => cards.value.filter((card) => card.status === 'cancelled').length);

const createBatchCardState = (projectItem: ProjectListItem): BatchBuildCardState => {
  const runtimeState = createBuildRuntimeState('running');
  return {
    ...runtimeState,
    projectId: projectItem.id,
    projectName: projectItem.name,
    imageName: buildProjectImageName(projectItem.name),
    repository: projectItem.git_repo?.repository ?? '',
    branch: form.branch.trim() || (projectItem.git_repo?.branch ?? ''),
    status: 'pending',
    expanded: true,
  };
};

const getCardByProjectId = (projectId: string | number): BatchBuildCardState | undefined =>
  cards.value.find((card) => card.projectId === projectId);

const getProjectAuthorization = (projectItem: ProjectListItem): string =>
  accessToken.value.trim() || projectItem.git_repo?.authorization?.trim() || '';

const syncCardStatus = (card: BatchBuildCardState): void => {
  if (card.phase === 'running') {
    card.status = 'running';
    return;
  }

  if (card.phase === 'done') {
    card.status = card.buildResult === 'success' ? 'success' : 'failed';
  }
};

const refreshBatchPhase = (): void => {
  if (cards.value.some((card) => card.status === 'running' || card.status === 'pending')) {
    phase.value = 'running';
    return;
  }

  phase.value = cards.value.length > 0 ? 'done' : 'form';
};

const handleAuthorized = (token: string) => {
  accessToken.value = token;
};

const autoLoadLastToken = (): void => {
  const tokenInfo = loadLatestGitlabToken(PROJECT_V2_GITLAB_TOKEN_KEY);
  if (!tokenInfo) {
    return;
  }

  accessToken.value = tokenInfo.access_token ?? '';
  form.gitlabUrl = tokenInfo._base;
  if (tokenInfo.client_id) {
    form.clientId = tokenInfo.client_id;
  }
};

const copyCardLogs = (card: BatchBuildCardState): void => {
  const lines: string[] = [];

  for (const step of card.steps) {
    lines.push(`[${step.name}] (${step.status})`);
    for (const logLine of step.logs) {
      lines.push(`  ${logLine.text}`);
    }
  }

  for (const logLine of card.globalLogs) {
    lines.push(logLine.text);
  }

  navigator.clipboard.writeText(lines.join('\n')).then(() => ElMessage.success(`[${card.projectName}] 日志已复制`));
};

const copyAllLogs = (): void => {
  const lines: string[] = [];

  for (const card of cards.value) {
    lines.push(`==== ${card.projectName} (${getStatusText(card.status)}) ====`);
    for (const step of card.steps) {
      lines.push(`[${step.name}] (${step.status})`);
      for (const logLine of step.logs) {
        lines.push(`  ${logLine.text}`);
      }
    }
    for (const logLine of card.globalLogs) {
      lines.push(logLine.text);
    }
    lines.push('');
  }

  navigator.clipboard.writeText(lines.join('\n')).then(() => ElMessage.success('已复制全部日志'));
};

const toggleCard = (projectId: string | number): void => {
  const card = getCardByProjectId(projectId);
  if (!card) {
    return;
  }
  card.expanded = !card.expanded;
};

const getStatusText = (status: BuildCardStatus): string => {
  switch (status) {
    case 'running':
      return '构建中';
    case 'success':
      return '成功';
    case 'failed':
      return '失败';
    case 'cancelled':
      return '已取消';
    default:
      return '等待中';
  }
};

const getTagType = (status: BuildCardStatus): TagProps['type'] => {
  switch (status) {
    case 'running':
      return 'warning';
    case 'success':
      return 'success';
    case 'failed':
      return 'danger';
    case 'cancelled':
      return 'info';
    default:
      return 'info';
  }
};

const finalizeUnexpectedStreamClose = (card: BatchBuildCardState): void => {
  if (card.phase === 'done') {
    return;
  }

  card.globalLogs.push({
    text: '✗ 构建流已结束，但未收到完成事件',
    type: 'error',
  });
  card.buildResult = 'failed';
  card.phase = 'done';
  card.status = 'failed';
};

const startSingleBuild = async (projectItem: ProjectListItem): Promise<void> => {
  const card = getCardByProjectId(projectItem.id);
  if (!card) {
    return;
  }

  const authorization = getProjectAuthorization(projectItem);
  const controller = new AbortController();
  controllerMap.set(String(projectItem.id), controller);

  resetBuildRuntimeState(card as BuildRuntimeState, 'running');
  card.status = 'running';

  const baseUrl = routeInterceptor.getBaseURL();
  const userStore = useUserStore();
  const buildForm = {
    image_name: card.imageName,
    image_tag: form.image_tag,
    repository: card.repository,
    branch: card.branch,
  };

  try {
    await streamProjectBuild({
      projectId: projectItem.id,
      baseUrl,
      token: userStore.token,
      body: createBuildRequestBody(buildForm, authorization),
      signal: controller.signal,
      onEvent: (event) => {
        applyBuildEventToRuntimeState(card, event);
        syncCardStatus(card);
      },
    });

    finalizeUnexpectedStreamClose(card);
    syncCardStatus(card);
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      markBuildCancelled(card);
      card.status = 'cancelled';
    } else {
      markBuildConnectionError(card, error);
      card.status = 'failed';
    }
  } finally {
    controllerMap.delete(String(projectItem.id));
    refreshBatchPhase();
  }
};

const startBatchBuild = async (): Promise<void> => {
  await formRef.value?.validate();

  const invalidProjects = selectedProjects.value.filter(
    (projectItem) => !getProjectAuthorization(projectItem),
  );
  if (invalidProjects.length > 0) {
    ElMessage.warning(`以下项目缺少 GitLab 授权：${invalidProjects.map((item) => item.name).join('、')}`);
    return;
  }

  phase.value = 'running';
  cards.value = selectedProjects.value.map((projectItem) => createBatchCardState(projectItem));
  await Promise.allSettled(selectedProjects.value.map((projectItem) => startSingleBuild(projectItem)));
  refreshBatchPhase();
};

const cancelBatchBuild = (): void => {
  for (const controller of controllerMap.values()) {
    controller.abort();
  }
};

const resetToForm = (): void => {
  phase.value = 'form';
  cards.value = [];
  controllerMap.clear();
};

const handleClose = (): void => {
  if (phase.value === 'running') {
    cancelBatchBuild();
  }
};

const open = (projectItems: ProjectListItem[]): void => {
  selectedProjects.value = [...projectItems];
  cards.value = [];
  phase.value = 'form';
  form.image_tag = 'latest';
  form.branch = '';
  form.clientId = '';
  form.gitlabUrl = extractGitlabOrigin(projectItems[0]?.git_repo?.repository ?? '');
  accessToken.value = '';
  visible.value = true;
  autoLoadLastToken();
};

defineExpose({ open });
</script>

<style scoped>
.batch-build-drawer {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.target-alert {
  margin-bottom: 18px;
}

.selected-projects {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.project-tag {
  margin: 0;
}

.preview-list {
  width: 100%;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  overflow: hidden;
}

.preview-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-bottom: 1px solid #ebeef5;
  font-size: 13px;
}

.preview-item:last-child {
  border-bottom: none;
}

.preview-name {
  color: #303133;
  font-weight: 500;
}

.preview-image {
  color: #606266;
}

.summary-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.summary-action {
  margin-left: auto;
}

.card-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 12px;
}

.build-card {
  border: 1px solid #dcdfe6;
  border-radius: 10px;
  overflow: hidden;
  background: #fff;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.build-card.pending {
  border-color: #dcdfe6;
}

.build-card.running {
  border-color: #409eff;
  box-shadow: 0 0 0 1px rgba(64, 158, 255, 0.1);
}

.build-card.success {
  border-color: #67c23a;
  box-shadow: 0 0 0 1px rgba(103, 194, 58, 0.1);
}

.build-card.failed {
  border-color: #f56c6c;
  box-shadow: 0 0 0 1px rgba(245, 108, 108, 0.1);
}

.build-card.cancelled {
  border-color: #e6a23c;
  box-shadow: 0 0 0 1px rgba(230, 162, 60, 0.1);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  cursor: pointer;
  background: #fafafa;
}

.card-main {
  flex: 1;
  min-width: 0;
}

.card-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.card-subtitle {
  margin-top: 6px;
  font-size: 12px;
  color: #909399;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-divider {
  margin: 0 6px;
}

.card-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.card-toggle {
  font-size: 12px;
  color: #909399;
}

.card-body {
  height: 260px;
  border-top: 1px solid #ebeef5;
}

.card-scroll {
  height: 100%;
  overflow-y: auto;
  padding: 12px 14px;
  background: #1e1e1e;
}

.card-meta {
  margin-bottom: 10px;
  color: #909399;
  font-size: 12px;
  word-break: break-all;
}

.step-block {
  margin-bottom: 12px;
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.04);
}

.step-block.running {
  border-left: 3px solid #409eff;
}

.step-block.success {
  border-left: 3px solid #67c23a;
}

.step-block.failed {
  border-left: 3px solid #f56c6c;
}

.step-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.step-name {
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
}

.step-duration {
  color: #909399;
  font-size: 12px;
}

.step-log-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.log-line {
  color: #d4d4d4;
  white-space: pre-wrap;
  word-break: break-all;
  font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.65;
}

.log-line.done {
  color: #4ec9b0;
}

.log-line.error {
  color: #f48771;
}

.empty-log {
  color: #909399;
  font-size: 12px;
}
</style>
