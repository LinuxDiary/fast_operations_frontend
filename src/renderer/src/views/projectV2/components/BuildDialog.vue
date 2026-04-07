<template>
  <el-dialog
    v-model="visible"
    :title="`一键构建 — ${projectName}`"
    width="700px"
    :close-on-click-modal="false"
    destroy-on-close
    @close="handleClose"
  >
    <!-- 构建参数表单 -->
    <el-form
      v-if="!building && logs.length === 0"
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="90px"
    >
      <el-form-item label="镜像名称" prop="image_name">
        <el-input v-model="form.image_name" placeholder="如：myapp" clearable />
      </el-form-item>
      <el-form-item label="镜像标签" prop="image_tag">
        <el-input v-model="form.image_tag" placeholder="如：v1.0.0" clearable />
      </el-form-item>
    </el-form>

    <!-- 构建日志 -->
    <div v-if="building || logs.length > 0" class="log-container">
      <div class="log-header">
        <span class="log-title">构建日志</span>
        <el-tag v-if="building" type="warning" size="small" effect="light">构建中…</el-tag>
        <el-tag v-else-if="buildResult === 'done'" type="success" size="small" effect="light">构建完成</el-tag>
        <el-tag v-else-if="buildResult === 'error'" type="danger" size="small" effect="light">构建失败</el-tag>
        <el-button link size="small" style="margin-left: auto" @click="copyLogs">复制日志</el-button>
      </div>
      <div ref="logBoxRef" class="log-box">
        <div
          v-for="(line, i) in logs"
          :key="i"
          :class="['log-line', line.type]"
        >{{ line.text }}</div>
      </div>
    </div>

    <template #footer>
      <template v-if="!building && logs.length === 0">
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" @click="startBuild">开始构建</el-button>
      </template>
      <template v-else-if="building">
        <el-button type="danger" plain @click="cancelBuild">中止</el-button>
      </template>
      <template v-else>
        <el-button @click="resetForm">重新配置</el-button>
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

interface LogLine {
  text: string;
  type: 'info' | 'done' | 'error';
}

const visible = ref(false);
const projectId = ref<number>(0);
const projectName = ref('');
const building = ref(false);
const buildResult = ref<'done' | 'error' | ''>('');
const logs = ref<LogLine[]>([]);
const formRef = ref();
const logBoxRef = ref<HTMLElement>();

// fetch reader 用于中止
let abortController: AbortController | null = null;

// 项目 git 信息，构建时随请求透传
const gitInfo = ref<{ repository?: string; branch?: string; authorization?: string }>({});

const form = reactive({
  image_name: '',
  image_tag: '',
});

const rules = {
  image_name: [{ required: true, message: '请填写镜像名称', trigger: 'blur' }],
  image_tag: [{ required: true, message: '请填写镜像标签', trigger: 'blur' }],
};

const appendLog = (text: string, type: LogLine['type'] = 'info') => {
  logs.value.push({ text, type });
  nextTick(() => {
    if (logBoxRef.value) {
      logBoxRef.value.scrollTop = logBoxRef.value.scrollHeight;
    }
  });
};

const startBuild = async () => {
  await formRef.value?.validate();

  building.value = true;
  buildResult.value = '';
  logs.value = [];

  const store = useUserStore();
  const baseUrl = routeInterceptor.getBaseURL();

  const body: Record<string, any> = {
    image_name: form.image_name,
    image_tag: form.image_tag,
    stream: true,
  };

  // 优先使用项目已配置的 git 信息
  if (gitInfo.value.repository) body.repository = gitInfo.value.repository;
  if (gitInfo.value.branch) body.branch = gitInfo.value.branch;
  if (gitInfo.value.authorization) body.authorization = gitInfo.value.authorization;

  abortController = new AbortController();

  try {
    const response = await fetch(`${baseUrl}/project/${projectId.value}/build`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: store.token,
      },
      body: JSON.stringify(body),
      signal: abortController.signal,
    });

    if (!response.ok) {
      appendLog(`HTTP 错误: ${response.status} ${response.statusText}`, 'error');
      buildResult.value = 'error';
      return;
    }

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      // SSE 每条消息以 \n\n 结尾
      const parts = buffer.split('\n\n');
      buffer = parts.pop() ?? '';

      for (const part of parts) {
        for (const line of part.split('\n')) {
          if (!line.startsWith('data: ')) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === 'done') {
              appendLog('✓ 构建完成', 'done');
              if (data.message) appendLog(data.message, 'done');
              buildResult.value = 'done';
            } else if (data.type === 'error') {
              appendLog(`✗ ${data.message ?? '未知错误'}`, 'error');
              buildResult.value = 'error';
            } else if (data.message) {
              appendLog(data.message, 'info');
            }
          } catch {
            // 非 JSON 行忽略
          }
        }
      }
    }

    if (!buildResult.value) buildResult.value = 'done';
  } catch (e: any) {
    if (e?.name === 'AbortError') {
      appendLog('⚠ 构建已手动中止', 'error');
      buildResult.value = 'error';
    } else {
      appendLog(`连接失败: ${e?.message ?? e}`, 'error');
      buildResult.value = 'error';
    }
  } finally {
    building.value = false;
    abortController = null;
  }
};

const cancelBuild = () => {
  abortController?.abort();
};

const resetForm = () => {
  logs.value = [];
  buildResult.value = '';
};

const copyLogs = () => {
  const text = logs.value.map(l => l.text).join('\n');
  navigator.clipboard.writeText(text).then(() => ElMessage.success('已复制'));
};

const handleClose = () => {
  if (building.value) cancelBuild();
};

const open = (row: any) => {
  projectId.value = row.id;
  projectName.value = row.name;
  // 预置项目 git 信息，构建时自动透传
  gitInfo.value = {
    repository: row.git_repo?.repository,
    branch: row.git_repo?.branch,
    authorization: row.git_repo?.authorization,
  };
  // 用项目名做默认镜像名（转小写、空格换连字符）
  form.image_name = row.name ? row.name.toLowerCase().replace(/\s+/g, '-') : '';
  form.image_tag = 'latest';
  logs.value = [];
  buildResult.value = '';
  visible.value = true;
};

defineExpose({ open });
</script>

<style scoped>
.log-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.log-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 2px;
}
.log-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.log-box {
  background: #1e1e1e;
  border-radius: 6px;
  padding: 12px 14px;
  height: 380px;
  overflow-y: auto;
  font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace;
  font-size: 12.5px;
  line-height: 1.7;
}
.log-line {
  white-space: pre-wrap;
  word-break: break-all;
}
.log-line.info {
  color: #d4d4d4;
}
.log-line.done {
  color: #4ec9b0;
}
.log-line.error {
  color: #f48771;
}
</style>
