<template>
  <el-dialog
    v-model="visible"
    :title="`一键构建 — ${projectName}`"
    width="760px"
    :close-on-click-modal="false"
    destroy-on-close
    @close="handleClose"
  >
    <!-- 构建参数表单 -->
    <el-form
      v-if="phase === 'form'"
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="90px"
    >
      <el-form-item label="镜像名称" prop="image_name">
        <el-input v-model="form.image_name" placeholder="如：myapp" clearable />
      </el-form-item>
      <el-form-item label="镜像标签" prop="image_tag">
        <el-input v-model="form.image_tag" placeholder="如：v1.0.0 或 latest" clearable />
      </el-form-item>
    </el-form>

    <!-- 构建进度面板 -->
    <div v-if="phase === 'running' || phase === 'done'" class="build-panel">
      <!-- 步骤列表 -->
      <div class="step-list">
        <div
          v-for="step in steps"
          :key="step.name"
          class="step-item"
          :class="step.status"
          @click="toggleStep(step.name)"
        >
          <div class="step-header">
            <span class="step-icon">
              <span v-if="step.status === 'running'" class="spin">⟳</span>
              <span v-else-if="step.status === 'success'">✓</span>
              <span v-else-if="step.status === 'failed'">✗</span>
              <span v-else>○</span>
            </span>
            <span class="step-name">{{ step.name }}</span>
            <span v-if="step.duration != null" class="step-duration">{{ formatDuration(step.duration) }}</span>
            <span class="step-toggle">{{ expandedSteps.has(step.name) ? '▲' : '▼' }}</span>
          </div>
          <!-- 该步骤的日志行 -->
          <div v-if="expandedSteps.has(step.name) && step.logs.length > 0" class="step-logs">
            <div
              v-for="(line, i) in step.logs"
              :key="i"
              class="log-line"
              :class="line.type"
            >{{ line.text }}</div>
          </div>
        </div>
      </div>

      <!-- 兜底：非步骤日志（如全局 log 或 error） -->
      <div v-if="globalLogs.length > 0" class="global-log-box">
        <div
          v-for="(line, i) in globalLogs"
          :key="i"
          class="log-line"
          :class="line.type"
        >{{ line.text }}</div>
      </div>

      <!-- 构建结果 -->
      <div v-if="phase === 'done'" class="build-result" :class="buildResult">
        <span v-if="buildResult === 'success'">✓ 构建成功{{ finalImage ? `  镜像：${finalImage}` : '' }}</span>
        <span v-else>✗ 构建失败</span>
        <el-button link size="small" style="margin-left: auto" @click="copyAllLogs">复制日志</el-button>
      </div>
    </div>

    <template #footer>
      <template v-if="phase === 'form'">
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" @click="startBuild">开始构建</el-button>
      </template>
      <template v-else-if="phase === 'running'">
        <el-tag type="warning" effect="light" style="margin-right: auto">构建中…</el-tag>
        <el-button type="danger" plain @click="cancelBuild">中止</el-button>
      </template>
      <template v-else>
        <el-button @click="resetToForm">重新配置</el-button>
        <el-button type="primary" @click="visible = false">关闭</el-button>
      </template>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import { routeInterceptor } from '@/utils/routeInterceptor';
import { useUserStore } from '@/stores/user';

type Phase = 'form' | 'running' | 'done';
type StepStatus = 'pending' | 'running' | 'success' | 'failed';

interface LogLine {
  text: string;
  type: 'info' | 'done' | 'error';
}

interface BuildStep {
  name: string;
  status: StepStatus;
  duration: number | null;
  logs: LogLine[];
}

const visible = ref(false);
const projectId = ref<number>(0);
const projectName = ref('');
const phase = ref<Phase>('form');
const buildResult = ref<'success' | 'failed'>('success');
const finalImage = ref('');
const steps = ref<BuildStep[]>([]);
const globalLogs = ref<LogLine[]>([]);
// 当前展开的步骤名集合
const expandedSteps = reactive<Set<string>>(new Set());

let abortController: AbortController | null = null;

// 项目 git 信息，构建时透传
const gitInfo = ref<{ repository?: string; branch?: string; authorization?: string }>({});

const formRef = ref();
const form = reactive({ image_name: '', image_tag: 'latest' });
const rules = {
  image_name: [{ required: true, message: '请填写镜像名称', trigger: 'blur' }],
  image_tag: [{ required: true, message: '请填写镜像标签', trigger: 'blur' }],
};

// 当前正在执行的步骤名
let currentStepName = '';

const getOrCreateStep = (name: string): BuildStep => {
  let s = steps.value.find(s => s.name === name);
  if (!s) {
    s = { name, status: 'pending', duration: null, logs: [] };
    steps.value.push(s);
  }
  return s;
};

const handleSseEvent = (data: any) => {
  const { type, step, status, message, data: raw, duration, success, image, error } = data;

  if (type === 'step') {
    const s = getOrCreateStep(step ?? '未知步骤');
    s.status = (status as StepStatus) ?? 'running';
    if (duration != null) s.duration = duration;

    if (status === 'running') {
      // 自动展开当前正在运行的步骤，折叠上一个
      if (currentStepName && currentStepName !== step) {
        expandedSteps.delete(currentStepName);
      }
      currentStepName = step ?? '';
      expandedSteps.add(currentStepName);
    }
    if (message) s.logs.push({ text: message, type: 'info' });
    return;
  }

  if (type === 'log') {
    const text = message ?? raw ?? '';
    if (!text) return;
    const line: LogLine = { text, type: 'info' };
    // 归属到当前步骤，没有步骤则放全局
    if (currentStepName) {
      const s = getOrCreateStep(currentStepName);
      s.logs.push(line);
    } else {
      globalLogs.value.push(line);
    }
    return;
  }

  if (type === 'done') {
    buildResult.value = success !== false ? 'success' : 'failed';
    finalImage.value = image ?? '';
    phase.value = 'done';
    return;
  }

  if (type === 'error') {
    const text = error ?? message ?? '未知错误';
    globalLogs.value.push({ text: `✗ ${text}`, type: 'error' });
    buildResult.value = 'failed';
    phase.value = 'done';
    return;
  }

  // 兜底：有文本内容的非结构化消息
  const text = message ?? raw ?? '';
  if (text) globalLogs.value.push({ text, type: 'info' });
};

const startBuild = async () => {
  await formRef.value?.validate();

  phase.value = 'running';
  steps.value = [];
  globalLogs.value = [];
  expandedSteps.clear();
  currentStepName = '';
  buildResult.value = 'success';
  finalImage.value = '';

  const store = useUserStore();
  const baseUrl = routeInterceptor.getBaseURL();

  const body: Record<string, any> = {
    image_name: form.image_name,
    image_tag: form.image_tag,
    stream: true,
  };
  if (gitInfo.value.repository) body.repository = gitInfo.value.repository;
  if (gitInfo.value.branch) body.branch = gitInfo.value.branch;
  if (gitInfo.value.authorization) body.authorization = gitInfo.value.authorization;

  abortController = new AbortController();

  try {
    const response = await fetch(`${baseUrl}/project/${projectId.value}/build`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: store.token },
      body: JSON.stringify(body),
      signal: abortController.signal,
    });

    if (!response.ok) {
      globalLogs.value.push({ text: `HTTP 错误: ${response.status} ${response.statusText}`, type: 'error' });
      buildResult.value = 'failed';
      phase.value = 'done';
      return;
    }

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\n\n');
      buffer = parts.pop() ?? '';

      for (const part of parts) {
        for (const line of part.split('\n')) {
          if (!line.startsWith('data: ')) continue;
          try {
            handleSseEvent(JSON.parse(line.slice(6)));
          } catch { /* 非 JSON 忽略 */ }
        }
      }

      // 自动滚动到最新步骤
      await nextTick();
    }

    if (phase.value !== 'done') phase.value = 'done';
  } catch (e: any) {
    if (e?.name === 'AbortError') {
      globalLogs.value.push({ text: '⚠ 构建已手动中止', type: 'error' });
    } else {
      globalLogs.value.push({ text: `连接失败: ${e?.message ?? e}`, type: 'error' });
    }
    buildResult.value = 'failed';
    phase.value = 'done';
  } finally {
    abortController = null;
  }
};

const cancelBuild = () => {
  abortController?.abort();
};

const toggleStep = (name: string) => {
  if (expandedSteps.has(name)) {
    expandedSteps.delete(name);
  } else {
    expandedSteps.add(name);
  }
};

const formatDuration = (ms: number) => {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
};

const copyAllLogs = () => {
  const lines: string[] = [];
  for (const s of steps.value) {
    lines.push(`[${s.name}] (${s.status})`);
    for (const l of s.logs) lines.push(`  ${l.text}`);
  }
  for (const l of globalLogs.value) lines.push(l.text);
  navigator.clipboard.writeText(lines.join('\n')).then(() => ElMessage.success('已复制'));
};

const resetToForm = () => {
  phase.value = 'form';
  steps.value = [];
  globalLogs.value = [];
  expandedSteps.clear();
};

const handleClose = () => {
  if (phase.value === 'running') cancelBuild();
};

const open = (row: any) => {
  projectId.value = row.id;
  projectName.value = row.name;
  gitInfo.value = {
    repository: row.git_repo?.repository,
    branch: row.git_repo?.branch,
    authorization: row.git_repo?.authorization,
  };
  form.image_name = row.name ? row.name.toLowerCase().replace(/\s+/g, '-') : '';
  form.image_tag = 'latest';
  steps.value = [];
  globalLogs.value = [];
  expandedSteps.clear();
  buildResult.value = 'success';
  finalImage.value = '';
  phase.value = 'form';
  visible.value = true;
};

defineExpose({ open });
</script>

<style scoped>
.build-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 480px;
  overflow-y: auto;
}

/* 步骤列表 */
.step-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.step-item {
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid #e4e7ed;
  background: #fafafa;
  transition: border-color 0.2s;
}
.step-item.running {
  border-color: #409eff;
  background: #ecf5ff;
}
.step-item.success {
  border-color: #67c23a;
  background: #f0f9eb;
}
.step-item.failed {
  border-color: #f56c6c;
  background: #fef0f0;
}

.step-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  cursor: pointer;
  user-select: none;
  font-size: 13px;
}

.step-icon {
  font-size: 14px;
  width: 16px;
  text-align: center;
  flex-shrink: 0;
}
.step-item.running .step-icon { color: #409eff; }
.step-item.success .step-icon { color: #67c23a; }
.step-item.failed .step-icon { color: #f56c6c; }

.step-name {
  flex: 1;
  font-weight: 500;
  color: #303133;
}

.step-duration {
  font-size: 11px;
  color: #909399;
  flex-shrink: 0;
}

.step-toggle {
  font-size: 10px;
  color: #c0c4cc;
  flex-shrink: 0;
}

/* 步骤内日志 */
.step-logs {
  background: #1e1e1e;
  padding: 8px 14px;
  max-height: 200px;
  overflow-y: auto;
  font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.65;
}

/* 全局日志兜底 */
.global-log-box {
  background: #1e1e1e;
  border-radius: 6px;
  padding: 10px 14px;
  max-height: 160px;
  overflow-y: auto;
  font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.65;
}

.log-line {
  white-space: pre-wrap;
  word-break: break-all;
  color: #d4d4d4;
}
.log-line.done { color: #4ec9b0; }
.log-line.error { color: #f48771; }

/* 构建结果横幅 */
.build-result {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
}
.build-result.success {
  background: #f0f9eb;
  color: #67c23a;
  border: 1px solid #b3e19d;
}
.build-result.failed {
  background: #fef0f0;
  color: #f56c6c;
  border: 1px solid #fab6b6;
}

/* 旋转动画 */
.spin {
  display: inline-block;
  animation: spin 1s linear infinite;
}
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>
