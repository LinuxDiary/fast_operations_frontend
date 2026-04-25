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
      label-width="110px"
    >
      <el-form-item label="镜像名称" prop="image_name">
        <el-input v-model="form.image_name" placeholder="如：myapp" clearable />
      </el-form-item>
      <el-form-item label="镜像标签" prop="image_tag">
        <el-input v-model="form.image_tag" placeholder="如：v1.0.0 或 latest" clearable />
      </el-form-item>

      <!-- GitLab 授权：始终可见，让用户能随时看到和刷新授权状态 -->
      <el-form-item label="GitLab 授权">
        <GitLabAuthPanel
          :gitlab-url="form.gitlabUrl"
          :visible="visible"
          :auto-discover="true"
          v-model="accessToken"
          v-model:client-id="form.clientId"
          @authorized="onGitlabAuthorized"
        />
      </el-form-item>

      <!-- 高级参数展开区：仅包含覆盖 Git 配置的字段 -->
      <div class="advanced-toggle" @click="showAdvanced = !showAdvanced">
        <el-icon style="transition: transform 0.2s" :style="showAdvanced ? 'transform:rotate(90deg)' : ''">
          <ArrowRight />
        </el-icon>
        <span>覆盖 Git 配置</span>
        <span v-if="advancedModified" class="advanced-badge">已修改</span>
      </div>

      <template v-if="showAdvanced">
        <el-form-item label="仓库地址" style="margin-top: 8px">
          <!-- 授权后可从下拉选择仓库 -->
          <el-select
            v-if="repoOptions.length > 0"
            v-model="form.repository"
            filterable
            allow-create
            default-first-option
            placeholder="搜索或输入仓库地址"
            style="width: 100%"
            :loading="repoLoading"
            @change="handleRepositoryChange(form.repository)"
          >
            <el-option
              v-for="repo in repoOptions"
              :key="repo.value"
              :label="repo.label"
              :value="repo.value"
            >
              <span style="font-size: 13px">{{ repo.label }}</span>
              <span style="font-size: 11px; color: #999; margin-left: 6px">{{ repo.value }}</span>
            </el-option>
          </el-select>
          <el-input
            v-else
            v-model="form.repository"
            placeholder="如：https://gitlab.example.com/group/repo"
            clearable
            @change="handleRepositoryChange"
          />
        </el-form-item>

        <el-form-item label="GitLab 地址">
          <el-input
            v-model="form.gitlabUrl"
            placeholder="如：https://gitlab.example.com（从仓库地址自动提取）"
            clearable
          />
        </el-form-item>

        <el-form-item label="构建分支">
          <el-select
            v-model="form.branch"
            placeholder="请先完成授权或手动输入"
            filterable
            allow-create
            default-first-option
            style="width: 100%"
          >
            <el-option v-for="b in branches" :key="b" :label="b" :value="b" />
          </el-select>
          <el-button
            v-if="accessToken"
            link
            type="primary"
            style="margin-left: 8px; white-space: nowrap"
            :loading="branchLoading"
            @click="fetchBranches"
          >
            刷新
          </el-button>
        </el-form-item>
      </template>
    </el-form>

    <!-- 构建进度面板 -->
    <div v-if="phase === 'running' || phase === 'done'" class="build-panel">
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
            <el-button  size="small" @click.stop="copyStepLogs(step)">复制</el-button>
            <span v-if="step.duration != null" class="step-duration">{{ formatDuration(step.duration) }}</span>
            <span class="step-toggle">{{ expandedSteps.has(step.name) ? '▲' : '▼' }}</span>
          </div>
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

      <div v-if="globalLogs.length > 0" class="global-log-box">
        <div
          v-for="(line, i) in globalLogs"
          :key="i"
          class="log-line"
          :class="line.type"
        >{{ line.text }}</div>
      </div>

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
        <el-tag type="warning" effect="light" style="margin-right: 10px">构建中…</el-tag>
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
import { ref, reactive, nextTick, computed, onMounted, onUnmounted } from 'vue';
import { ElMessage } from 'element-plus';
import { ArrowRight, Check } from '@element-plus/icons-vue';
import { routeInterceptor } from '@/utils/routeInterceptor';
import { useUserStore } from '@/stores/user';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';
import GitLabAuthPanel from '@/components/GitLabAuthPanel/index.vue';

// ─── 类型 ──────────────────────────────────────────────
type Phase = 'form' | 'running' | 'done';
type StepStatus = 'pending' | 'running' | 'success' | 'failed';

interface LogLine { text: string; type: 'info' | 'done' | 'error' }
interface BuildStep { name: string; status: StepStatus; duration: number | null; logs: LogLine[] }

// ─── 对话框 & 构建状态 ──────────────────────────────────
const visible = ref(false);
const projectId = ref<number>(0);
const projectName = ref('');
const phase = ref<Phase>('form');
const buildResult = ref<'success' | 'failed'>('success');
const finalImage = ref('');
const steps = ref<BuildStep[]>([]);
const globalLogs = ref<LogLine[]>([]);
const expandedSteps = reactive<Set<string>>(new Set());
let abortController: AbortController | null = null;
let currentStepName = '';

// ─── OAuth & Git 状态 ───────────────────────────────────
const accessToken = ref('');
const branchLoading = ref(false);
const repoLoading = ref(false);
const branches = ref<string[]>([]);
const repoOptions = ref<{ label: string; value: string }[]>([]);

// ─── 表单 ───────────────────────────────────────────────
const showAdvanced = ref(false);
const formRef = ref();
const form = reactive({
  image_name: '',
  image_tag: 'latest',
  // 高级参数
  repository: '',
  branch: '',
  gitlabUrl: '',
  clientId: '',
});
const rules = {
  image_name: [{ required: true, message: '请填写镜像名称', trigger: 'blur' }],
  image_tag:  [{ required: true, message: '请填写镜像标签',  trigger: 'blur' }],
};

// 项目原始配置，用于判断高级参数是否被修改过
const originGitInfo = ref({ repository: '', branch: '', authorization: '' });

const advancedModified = computed(() =>
  form.repository !== originGitInfo.value.repository ||
  form.branch     !== originGitInfo.value.branch ||
  accessToken.value !== originGitInfo.value.authorization
);
const copyStepLogs = (step: BuildStep) => {
  const lines: string[] = [];
  for (const l of step.logs) lines.push(l.text);
  navigator.clipboard.writeText(lines.join('\n')).then(() => ElMessage.success(`[${step.name}] 日志已复制`));
};
// 新建时自动使用最近有效授权（扫描 projectV2.gitlabToken.* 所有 key）
const TOKEN_STORAGE_KEY = 'projectV2.gitlabToken';
const autoLoadLastToken = () => {
  let best: any = null;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(`${TOKEN_STORAGE_KEY}.`)) continue;
    try {
      const parsed = JSON.parse(localStorage.getItem(key) ?? '{}') as { data?: any };
      const token = parsed?.data;
      if (!token?.access_token || !token.expires_at) continue;
      if (Date.now() >= token.expires_at - 5000) continue;
      if (!best || (token.created_at ?? 0) > (best.created_at ?? 0)) {
        best = { ...token, _base: token.base_url ?? key.slice(`${TOKEN_STORAGE_KEY}.`.length) };
      }
    } catch { /* 损坏数据跳过 */ }
  }
  if (!best) return;
  form.gitlabUrl = best._base;
  if (best.client_id) form.clientId = best.client_id;
  accessToken.value = best.access_token;
  fetchRepos();
};

// ─── 仓库地址变化 ───────────────────────────────────────
const handleRepositoryChange = (val: string) => {
  try {
    form.gitlabUrl = new URL((val || '').trim()).origin;
  } catch { /* 非法 URL 忽略 */ }
  if (accessToken.value) {
    form.branch = '';
    fetchBranches();
  }
};

// 授权成功后刷新仓库列表和分支
const onGitlabAuthorized = (token: string) => {
  accessToken.value = token;
  fetchRepos();
  fetchBranches();
};

// ─── 仓库列表 & 分支列表 ────────────────────────────────
const fetchRepos = async () => {
  const base = (form.gitlabUrl || '').trim().replace(/\/+$/, '');
  if (!base || !accessToken.value) return;
  repoLoading.value = true;
  try {
    const url = `${base}/api/v4/projects?membership=true&simple=true&order_by=last_activity_at&per_page=100`;
    const data = await gitlabGetJsonWithFallback<{ name_with_namespace: string; http_url_to_repo: string }[]>(
      url, accessToken.value, {},
    );
    repoOptions.value = data.map(p => ({ label: p.name_with_namespace, value: p.http_url_to_repo }));
  } catch {
    repoOptions.value = [];
  } finally {
    repoLoading.value = false;
  }
};

const fetchBranches = async () => {
  const base = (form.gitlabUrl || '').trim().replace(/\/+$/, '');
  const repo = (form.repository || '').trim();
  if (!base || !repo || !accessToken.value) return;

  let projectPath = '';
  try {
    projectPath = new URL(repo).pathname.replace(/^\//, '').replace(/\.git$/, '');
  } catch {
    ElMessage.warning('无法解析仓库地址');
    return;
  }

  branchLoading.value = true;
  try {
    const url = `${base}/api/v4/projects/${encodeURIComponent(projectPath)}/repository/branches`;
    const data = await gitlabGetJsonWithFallback<{ name: string }[]>(url, accessToken.value, { per_page: 100 });
    branches.value = data.map(b => b.name);
  } catch {
    // ElMessage.error('拉取分支列表失败，请检查仓库地址和授权');
  } finally {
    branchLoading.value = false;
  }
};

// ─── SSE 构建 ────────────────────────────────────────────
const getOrCreateStep = (name: string): BuildStep => {
  let s = steps.value.find(s => s.name === name);
  if (!s) { s = { name, status: 'pending', duration: null, logs: [] }; steps.value.push(s); }
  return s;
};

const handleSseEvent = (data: any) => {
  const { type, step, status, message, data: raw, duration, success, image, error } = data;

  if (type === 'step') {
    const s = getOrCreateStep(step ?? '未知步骤');
    s.status = (status as StepStatus) ?? 'running';
    if (duration != null) s.duration = duration;
    if (status === 'running') {
      if (currentStepName && currentStepName !== step) expandedSteps.delete(currentStepName);
      currentStepName = step ?? '';
      expandedSteps.add(currentStepName);
    }
    if (message) s.logs.push({ text: message, type: 'info' });
    return;
  }
  if (type === 'log') {
    const text = message ?? raw ?? '';
    if (!text) return;
    if (currentStepName) { getOrCreateStep(currentStepName).logs.push({ text, type: 'info' }); }
    else { globalLogs.value.push({ text, type: 'info' }); }
    return;
  }
  if (type === 'done') {
    buildResult.value = success !== false ? 'success' : 'failed';
    finalImage.value = image ?? '';
    phase.value = 'done';
    return;
  }
  if (type === 'error') {
    globalLogs.value.push({ text: `✗ ${error ?? message ?? '未知错误'}`, type: 'error' });
    buildResult.value = 'failed';
    phase.value = 'done';
    return;
  }
  const text = message ?? raw ?? '';
  if (text) globalLogs.value.push({ text, type: 'info' });
};

const startBuild = async () => {
  await formRef.value?.validate();

  if (!accessToken.value.trim()) {
    ElMessage.warning('请先完成 GitLab 授权');
    return;
  }

  phase.value = 'running';
  steps.value = [];
  globalLogs.value = [];
  expandedSteps.clear();
  currentStepName = '';
  buildResult.value = 'success';
  finalImage.value = '';

  const store  = useUserStore();
  const baseUrl = routeInterceptor.getBaseURL();
  const body: Record<string, any> = {
    image_name: form.image_name,
    image_tag:  form.image_tag,
    stream: true,
  };
  if (form.repository.trim())    body.repository    = form.repository.trim();
  if (form.branch.trim())        body.branch        = form.branch.trim();
  if (accessToken.value.trim())  body.authorization = accessToken.value.trim();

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

    const reader  = response.body!.getReader();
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
          try { handleSseEvent(JSON.parse(line.slice(6))); } catch { /* 非 JSON 忽略 */ }
        }
      }
      await nextTick();
    }
    phase.value = 'done';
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

// ─── 工具 ────────────────────────────────────────────────
const cancelBuild = () => abortController?.abort();

const toggleStep = (name: string) => {
  if (expandedSteps.has(name)) expandedSteps.delete(name);
  else expandedSteps.add(name);
};

const formatDuration = (ms: number) => ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;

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
  showAdvanced.value = false;
};

const handleClose = () => {
  if (phase.value === 'running') cancelBuild();
};

// ─── 打开对话框 ──────────────────────────────────────────
const open = (row: any) => {
  projectId.value   = row.id;
  projectName.value = row.name;

  const repo  = row.git_repo?.repository   ?? '';
  const branch = row.git_repo?.branch      ?? '';
  const auth  = row.git_repo?.authorization ?? '';
  originGitInfo.value = { repository: repo, branch, authorization: auth };

  form.repository = repo;
  form.branch     = branch;
  form.gitlabUrl  = '';
  form.clientId   = '';
  // 从仓库地址提取 GitLab 根地址
  if (repo) {
    try { form.gitlabUrl = new URL(repo).origin; } catch { /* ignore */ }
  }

  // 优先使用项目里保存的授权作为初始值，GitLabAuthPanel 的 auto-discover 会进一步尝试刷新
  accessToken.value  = auth;
  branches.value     = [];
  repoOptions.value  = [];

  form.image_name = row.name ? row.name.toLowerCase().replace(/\s+/g, '-') : '';
  form.image_tag  = 'latest';
  showAdvanced.value = false;
  steps.value    = [];
  globalLogs.value = [];
  expandedSteps.clear();
  buildResult.value = 'success';
  finalImage.value  = '';
  phase.value = 'form';
  visible.value = true;

  // 没有已保存的授权时，从 localStorage 找最近一次有效授权预填
  if (!accessToken.value) autoLoadLastToken();

  // 有 token + 仓库地址时，预拉分支列表，避免用户展开高级配置时才能看到
  if (accessToken.value && form.repository && form.gitlabUrl) {
    fetchBranches();
  }
};

defineExpose({ open });
</script>

<style scoped>
/* ── 构建进度面板 ── */
.build-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 480px;
  overflow-y: auto;
}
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
.step-item.running { border-color: #409eff; background: #ecf5ff; }
.step-item.success { border-color: #67c23a; background: #f0f9eb; }
.step-item.failed  { border-color: #f56c6c; background: #fef0f0; }

.step-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  cursor: pointer;
  user-select: none;
  font-size: 13px;
}
.step-icon { font-size: 14px; width: 16px; text-align: center; flex-shrink: 0; }
.step-item.running .step-icon { color: #409eff; }
.step-item.success .step-icon { color: #67c23a; }
.step-item.failed  .step-icon { color: #f56c6c; }
.step-name     { flex: 1; font-weight: 500; color: #303133; }
.step-duration { font-size: 11px; color: #909399; flex-shrink: 0; }
.step-toggle   { font-size: 10px; color: #c0c4cc; flex-shrink: 0; }

.step-logs {
  background: #1e1e1e;
  padding: 8px 14px;
  max-height: 200px;
  overflow-y: auto;
  font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.65;
}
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
.log-line { white-space: pre-wrap; word-break: break-all; color: #d4d4d4; }
.log-line.done  { color: #4ec9b0; }
.log-line.error { color: #f48771; }

.build-result {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
}
.build-result.success { background: #f0f9eb; color: #67c23a; border: 1px solid #b3e19d; }
.build-result.failed  { background: #fef0f0; color: #f56c6c; border: 1px solid #fab6b6; }

/* ── 高级参数 ── */
.advanced-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 4px 0;
  padding: 6px 0 6px 2px;
  cursor: pointer;
  user-select: none;
  font-size: 13px;
  color: #606266;
  border-top: 1px dashed #e4e7ed;
}
.advanced-toggle:hover { color: #409eff; }

.advanced-badge {
  font-size: 11px;
  color: #fff;
  background: #409eff;
  border-radius: 8px;
  padding: 0 6px;
  line-height: 18px;
}

.oauth-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

/* ── 旋转动画 ── */
.spin { display: inline-block; animation: spin 1s linear infinite; }
@keyframes spin {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}
</style>
