<template>
  <div class="step-release">
    <!-- 等待触发发布 -->
    <div v-if="!runId" class="release-empty">
      <el-empty description="尚未触发发布，请点击「发布服务」" :image-size="80" />
    </div>

    <!-- 加载中 -->
    <div v-else-if="loading" class="release-loading">
      <el-icon class="spinning"><Loading /></el-icon>
      <span>加载发布详情...</span>
    </div>

    <!-- 发布详情 -->
    <div v-else class="release-detail">
      <!-- 概览区 -->
      <div class="release-overview">
        <div class="overview-left">
          <el-tag :type="statusTagType" size="large" effect="dark">
            <el-icon v-if="runDetail?.status === 'running'" class="spinning" style="margin-right:4px"><Loading /></el-icon>
            {{ statusLabel }}
          </el-tag>
          <span class="run-id">Run #{{ runId }}</span>
        </div>
        <div class="overview-right">
          <span v-if="runDetail?.started_at" class="timing-text">
            开始：{{ formatTime(runDetail.started_at) }}
          </span>
          <span v-if="runDetail?.finished_at" class="timing-text">
            耗时：{{ calcDuration(runDetail.started_at, runDetail.finished_at) }}
          </span>
          <el-button
            v-if="runDetail?.status === 'failed'"
            type="warning"
            size="small"
            :loading="retrying"
            @click="handleRerelease"
          >
            重新发布
          </el-button>
        </div>
      </div>

      <!-- 步骤列表 -->
      <div class="steps-timeline">
        <div
          v-for="step in runSteps"
          :key="step.id"
          class="step-row"
          :class="`is-${step.status}`"
        >
          <div class="step-icon">
            <el-icon v-if="step.status === 'success'" class="icon-success"><CircleCheckFilled /></el-icon>
            <el-icon v-else-if="step.status === 'failed'" class="icon-failed"><CircleCloseFilled /></el-icon>
            <el-icon v-else-if="step.status === 'running'" class="icon-running spinning"><Loading /></el-icon>
            <el-icon v-else-if="step.status === 'skipped'" class="icon-skipped"><Remove /></el-icon>
            <el-icon v-else class="icon-pending"><Clock /></el-icon>
          </div>
          <div class="step-body">
            <div class="step-name-row">
              <span class="step-name">{{ step.step_name }}</span>
              <span class="step-duration">{{ stepDuration(step) }}</span>
            </div>
            <div v-if="step.error_message" class="step-error">{{ step.error_message }}</div>
          </div>
        </div>

        <!-- 步骤为空 -->
        <div v-if="runSteps.length === 0" class="steps-empty">
          <el-text type="info" size="small">暂无步骤数据</el-text>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted, computed } from 'vue';
import { ElMessage } from 'element-plus';
import {
  Loading,
  CircleCheckFilled,
  CircleCloseFilled,
  Remove,
  Clock,
} from '@element-plus/icons-vue';
import { releaseApi } from '@/api/index';

const props = defineProps<{
  runId: number | null;
  projectId: number | null;
}>();

const loading = ref(false);
const retrying = ref(false);
const runDetail = ref<any>(null);
const runSteps = ref<any[]>([]);

let pollTimer: ReturnType<typeof setTimeout> | null = null;

const stopPoll = () => {
  if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
};

const fetchDetail = async () => {
  if (!props.runId) return;
  try {
    // 后端 getRelease 已返回 { ...run, steps }，无需再调 getReleaseSteps
    const detail = await releaseApi.getRelease(props.runId);
    runDetail.value = detail;
    runSteps.value = Array.isArray(detail?.steps) ? detail.steps : [];
    if (detail?.status === 'pending' || detail?.status === 'running') {
      pollTimer = setTimeout(fetchDetail, 3000);
    }
  } catch (err: any) {
    ElMessage.error(err?.message ?? '获取发布详情失败');
  }
};

const loadDetail = async () => {
  stopPoll();
  loading.value = true;
  await fetchDetail();
  loading.value = false;
};

// runId 变化时重新加载
watch(() => props.runId, (val) => {
  if (val) loadDetail();
  else { runDetail.value = null; runSteps.value = []; }
}, { immediate: true });

onUnmounted(stopPoll);

// ── 状态展示 ──────────────────────────────────────────────

const STATUS_MAP: Record<string, { label: string; type: string }> = {
  pending:  { label: '等待中', type: 'info' },
  running:  { label: '发布中', type: 'primary' },
  success:  { label: '发布成功', type: 'success' },
  failed:   { label: '发布失败', type: 'danger' },
  canceled: { label: '已取消', type: 'warning' },
};

const statusLabel = computed(() => STATUS_MAP[runDetail.value?.status]?.label ?? runDetail.value?.status ?? '-');
const statusTagType = computed(() => STATUS_MAP[runDetail.value?.status]?.type ?? 'info');

const formatTime = (ts: number | string): string => {
  const n = Number(ts);
  if (!n) return '-';
  return new Date(n).toLocaleString('zh-CN', { hour12: false });
};

const calcDuration = (start: number | null, end: number | null): string => {
  if (!start || !end) return '-';
  const ms = Number(end) - Number(start);
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
};

const stepDuration = (step: any): string => {
  if (!step.started_at) return '';
  const end = step.finished_at ?? Date.now();
  return calcDuration(step.started_at, end);
};

// ── 重新发布 ──────────────────────────────────────────────
// 后端已不再提供独立的 retry 接口，失败时直接重新走 release 接口触发新的 run；
// 这里统一按 'all' 发布，保持与第二步"发布服务"的行为一致。

const handleRerelease = async () => {
  if (!props.projectId) { ElMessage.warning('缺少项目 ID'); return; }
  retrying.value = true;
  try {
    const res = await releaseApi.releaseService(props.projectId, 'all');
    ElMessage.success('已触发新的发布任务');
    runDetail.value = null;
    runSteps.value = [];
    if (res?.id) emit('update:runId', res.id);
    else await loadDetail();
  } catch (err: any) {
    ElMessage.error(err?.message ?? '重新发布失败');
  } finally {
    retrying.value = false;
  }
};

const emit = defineEmits<{ (e: 'update:runId', id: number): void }>();
</script>

<style scoped lang="scss">
.step-release {
  padding: 8px 0;
}

.release-empty,
.release-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
  gap: 12px;
  color: var(--el-text-color-secondary);
}

.release-loading {
  font-size: 14px;
  flex-direction: row;
}

.release-detail {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

// ── 概览 ──────────────────────────────────────────────────
.release-overview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: var(--el-fill-color-light);
  border-radius: 8px;
  border: 1px solid var(--el-border-color-lighter);
}

.overview-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.run-id {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.overview-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.timing-text {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

// ── 步骤列表 ──────────────────────────────────────────────
.steps-timeline {
  display: flex;
  flex-direction: column;
  gap: 0;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  overflow: hidden;
}

.step-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  transition: background 0.15s;

  &:last-child { border-bottom: none; }

  &.is-running { background: var(--el-color-primary-light-9); }
  &.is-failed  { background: var(--el-color-danger-light-9); }
}

.step-icon {
  margin-top: 1px;
  font-size: 18px;
  flex-shrink: 0;
}

.icon-success { color: var(--el-color-success); }
.icon-failed  { color: var(--el-color-danger); }
.icon-running { color: var(--el-color-primary); }
.icon-skipped { color: var(--el-text-color-placeholder); }
.icon-pending { color: var(--el-text-color-placeholder); }

.step-body {
  flex: 1;
  min-width: 0;
}

.step-name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.step-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.step-duration {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
  white-space: nowrap;
  flex-shrink: 0;
}

.step-error {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-color-danger);
  line-height: 1.5;
  word-break: break-all;
}

.steps-empty {
  padding: 24px;
  text-align: center;
}

// ── 旋转动画 ──────────────────────────────────────────────
.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}
</style>
