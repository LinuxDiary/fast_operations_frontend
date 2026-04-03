<template>
  <el-dialog
    v-model="visible"
    :title="`一键部署 — ${projectName}`"
    width="700px"
    :close-on-click-modal="false"
    destroy-on-close
    @close="handleClose"
  >
    <!-- 部署参数表单 -->
    <el-form
      v-if="!deploying && logs.length === 0"
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="90px"
    >
      <el-form-item label="部署目录" prop="deploy_path">
        <el-input v-model="form.deploy_path" placeholder="如：/opt/myapp" clearable />
      </el-form-item>
    </el-form>

    <!-- 部署日志输出 -->
    <div v-if="deploying || logs.length > 0" class="log-container">
      <div class="log-header">
        <span class="log-title">部署日志</span>
        <el-tag v-if="deploying" type="warning" size="small" effect="light">部署中…</el-tag>
        <el-tag v-else-if="deployResult === 'done'" type="success" size="small" effect="light">部署完成</el-tag>
        <el-tag v-else-if="deployResult === 'error'" type="danger" size="small" effect="light">部署失败</el-tag>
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
      <template v-if="!deploying && logs.length === 0">
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" @click="startDeploy">开始部署</el-button>
      </template>
      <template v-else-if="deploying">
        <el-button type="danger" plain @click="cancelDeploy">中止</el-button>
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
const deploying = ref(false);
const deployResult = ref<'done' | 'error' | ''>('');
const logs = ref<LogLine[]>([]);
const formRef = ref();
const logBoxRef = ref<HTMLElement>();

// fetch reader 用于中止
let abortController: AbortController | null = null;

const form = reactive({
  deploy_path: '',
});

const rules = {
  deploy_path: [{ required: true, message: '请填写部署目录', trigger: 'blur' }],
};

const appendLog = (text: string, type: LogLine['type'] = 'info') => {
  logs.value.push({ text, type });
  nextTick(() => {
    if (logBoxRef.value) {
      logBoxRef.value.scrollTop = logBoxRef.value.scrollHeight;
    }
  });
};

const startDeploy = async () => {
  await formRef.value?.validate();

  deploying.value = true;
  deployResult.value = '';
  logs.value = [];

  const store = useUserStore();
  const baseUrl = routeInterceptor.getBaseURL();
  const body: Record<string, any> = { deploy_path: form.deploy_path };

  abortController = new AbortController();

  try {
    const response = await fetch(`${baseUrl}/project/${projectId.value}/deploy`, {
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
      deployResult.value = 'error';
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
              appendLog('✓ 部署成功完成', 'done');
              if (data.message) appendLog(data.message, 'done');
              deployResult.value = 'done';
            } else if (data.type === 'error') {
              appendLog(`✗ ${data.message ?? '未知错误'}`, 'error');
              deployResult.value = 'error';
            } else if (data.message) {
              appendLog(data.message, 'info');
            }
          } catch {
            // 非 JSON 行忽略
          }
        }
      }
    }

    if (!deployResult.value) deployResult.value = 'done';
  } catch (e: any) {
    if (e?.name === 'AbortError') {
      appendLog('⚠ 部署已手动中止', 'error');
      deployResult.value = 'error';
    } else {
      appendLog(`连接失败: ${e?.message ?? e}`, 'error');
      deployResult.value = 'error';
    }
  } finally {
    deploying.value = false;
    abortController = null;
  }
};

const cancelDeploy = () => {
  abortController?.abort();
};

const resetForm = () => {
  logs.value = [];
  deployResult.value = '';
};

const copyLogs = () => {
  const text = logs.value.map(l => l.text).join('\n');
  navigator.clipboard.writeText(text).then(() => ElMessage.success('已复制'));
};

const handleClose = () => {
  if (deploying.value) cancelDeploy();
};

const open = (row: any) => {
  projectId.value = row.id;
  projectName.value = row.name;
  form.deploy_path = '';
  logs.value = [];
  deployResult.value = '';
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
