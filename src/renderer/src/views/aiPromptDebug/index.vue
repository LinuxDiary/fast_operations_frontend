<template>
  <div class="prompt-debug-page" :class="{ 'debug-open': debugOpen }">
    <aside class="prompt-list">
      <div class="prompt-list-head">
        <div>
          <h2>提示词调试</h2>
          <p>保存后立即影响后端 AI 助手；调试可临时使用未保存内容。</p>
        </div>
        <el-button :loading="loading" @click="loadPrompts">刷新</el-button>
      </div>

      <el-scrollbar class="prompt-scroll">
        <template v-for="group in promptGroups" :key="group.category">
          <div class="group-title">{{ group.category }}</div>
          <button
            v-for="prompt in group.items"
            :key="prompt.key"
            class="prompt-item"
            :class="{ active: prompt.key === activeKey }"
            type="button"
            @click="activeKey = prompt.key"
          >
            <span class="prompt-title">{{ prompt.title }}</span>
            <span class="prompt-meta">
              <el-tag size="small" :type="sourceTagType(prompt.source)">{{ sourceText(prompt.source) }}</el-tag>
              <el-tag v-if="isDirty(prompt)" size="small" type="warning">未保存</el-tag>
              <el-tag v-else-if="prompt.overridden" size="small" type="success">已覆盖</el-tag>
            </span>
          </button>
        </template>
      </el-scrollbar>
    </aside>

    <main class="prompt-editor" v-if="activePrompt">
      <header class="editor-head">
        <div>
          <div class="editor-title-row">
            <h2>{{ activePrompt.title }}</h2>
            <el-tag size="small">{{ activePrompt.key }}</el-tag>
          </div>
          <p>{{ activePrompt.description }}</p>
          <div v-if="activePrompt.variables?.length" class="variables">
            <span>变量</span>
            <code v-for="item in activePrompt.variables" :key="item">{{ `\{\{${item}\}\}` }}</code>
          </div>
        </div>
        <div class="editor-actions">
          <el-button @click="debugOpen = true">调试</el-button>
          <el-button @click="restoreDefault">恢复默认到编辑器</el-button>
          <el-button :disabled="!activePrompt.overridden" @click="resetPrompt">重置已保存</el-button>
          <el-button type="primary" :loading="saving" :disabled="!activeDirty" @click="savePrompt">保存</el-button>
        </div>
      </header>

      <div class="editor-body">
        <codeEdit :key="activePrompt.key" v-model="activeContent" code-height="100%" :options="editorOptions" />
      </div>
    </main>

    <el-empty v-else class="prompt-empty" description="暂无提示词" />

    <aside class="debug-drawer" :class="{ open: debugOpen }">
      <button v-if="!debugOpen" class="debug-rail" type="button" @click="debugOpen = true">
        <span>调试</span>
      </button>

      <template v-else>
        <header class="debug-head">
          <div>
            <h2>调试</h2>
            <p>{{ activePrompt?.key || '未选择提示词' }}</p>
          </div>
          <el-button text @click="debugOpen = false">收起</el-button>
        </header>

        <div class="debug-compose">
          <el-input v-model="debugMessage" type="textarea" :rows="4" placeholder="输入消息后发送" />
          <div class="debug-actions">
            <el-checkbox v-model="allowTools">允许工具计划</el-checkbox>
            <el-button type="primary" :loading="debugging" @click="debugPrompt">发送</el-button>
          </div>
        </div>

        <el-tabs v-model="debugTab" class="debug-tabs">
          <el-tab-pane label="请求" name="request">
            <pre>{{ formatJson(debugRequest || currentDebugPayload) }}</pre>
          </el-tab-pane>
          <el-tab-pane label="提示词" name="messages">
            <pre>{{ formatJson(debugResult?.rendered_messages || []) }}</pre>
          </el-tab-pane>
          <el-tab-pane label="返回" name="response">
            <pre>{{ formatJson(debugResult || {}) }}</pre>
          </el-tab-pane>
          <el-tab-pane label="过程" name="trace">
            <pre>{{ formatJson(debugTrace) }}</pre>
          </el-tab-pane>
        </el-tabs>
      </template>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { aiApi } from '@/api/ai';
import router from '@/router';
import codeEdit from '@/components/codeEdit/index.vue';
import type { AiAgent } from '@/types/ai';

const loading = ref(false);
const saving = ref(false);
const debugging = ref(false);
const prompts = ref<AiAgent.PromptItem[]>([]);
const drafts = reactive<Record<string, string>>({});
const activeKey = ref('');
const debugMessage = ref('介绍一下快速运维系统里项目管理能做什么');
const allowTools = ref(true);
const debugOpen = ref(false);
const debugTab = ref('messages');
const debugResult = ref<AiAgent.ChatResponse | null>(null);
const debugRequest = ref<DebugPayload | null>(null);

type DebugPayload = {
  message: string;
  allow_tools: boolean;
  context: AiAgent.PageContext;
  prompt_overrides: Record<string, string>;
};

const activePrompt = computed(() => prompts.value.find(item => item.key === activeKey.value) || null);
const activeDirty = computed(() => Boolean(activePrompt.value && isDirty(activePrompt.value)));
const editorOptions = computed(() => ({
  language: activePrompt.value?.language === 'json' ? 'json' : 'markdown',
  wordWrap: 'on',
  minimap: { enabled: false },
}));
const activeContent = computed({
  get: () => (activePrompt.value ? drafts[activePrompt.value.key] || '' : ''),
  set: (value: string) => {
    if (!activePrompt.value) return;
    drafts[activePrompt.value.key] = value;
  },
});
const promptGroups = computed(() => {
  const map = new Map<string, AiAgent.PromptItem[]>();
  for (const prompt of prompts.value) {
    const list = map.get(prompt.category) || [];
    list.push(prompt);
    map.set(prompt.category, list);
  }
  return Array.from(map.entries()).map(([category, items]) => ({ category, items }));
});
const currentDebugPayload = computed<DebugPayload>(() => buildDebugPayload());
const debugTrace = computed(() => ({
  message: debugResult.value?.message || '',
  plan: debugResult.value?.plan || null,
  blocks: debugResult.value?.blocks || [],
  tools: debugResult.value?.tools || [],
  frontend_tools: debugResult.value?.frontend_tools || [],
}));

const isDirty = (prompt: AiAgent.PromptItem) => drafts[prompt.key] !== prompt.content;
const sourceText = (source: AiAgent.PromptSource) =>
  source === 'generated' ? '生成' : source === 'runtime' ? '运行时' : '代码';
const sourceTagType = (source: AiAgent.PromptSource) =>
  source === 'generated' ? 'info' : source === 'runtime' ? 'success' : 'primary';

const loadPrompts = async () => {
  loading.value = true;
  try {
    const res = await aiApi.prompts();
    prompts.value = res || [];
    for (const prompt of prompts.value) drafts[prompt.key] = prompt.content;
    activeKey.value =
      activeKey.value && prompts.value.some(item => item.key === activeKey.value)
        ? activeKey.value
        : prompts.value[0]?.key || '';
  } finally {
    loading.value = false;
  }
};

const savePrompt = async () => {
  if (!activePrompt.value) return;
  saving.value = true;
  try {
    const updated = await aiApi.updatePrompt(activePrompt.value.key, { content: activeContent.value });
    const index = prompts.value.findIndex(item => item.key === updated.key);
    if (index !== -1) prompts.value[index] = updated;
    drafts[updated.key] = updated.content;
    ElMessage.success('保存成功，下一次 AI 调用将使用新提示词');
  } finally {
    saving.value = false;
  }
};

const resetPrompt = async () => {
  if (!activePrompt.value) return;
  await ElMessageBox.confirm(`确认重置「${activePrompt.value.title}」的已保存覆盖？`, '重置提示词');
  await aiApi.resetPrompt({ key: activePrompt.value.key });
  await loadPrompts();
  ElMessage.success('已重置');
};

const restoreDefault = () => {
  if (!activePrompt.value) return;
  drafts[activePrompt.value.key] = activePrompt.value.defaultContent;
};

const buildPromptOverrides = () => {
  const overrides: Record<string, string> = {};
  for (const prompt of prompts.value) {
    if (drafts[prompt.key] !== prompt.content) overrides[prompt.key] = drafts[prompt.key];
  }
  if (activePrompt.value) overrides[activePrompt.value.key] = activeContent.value;
  return overrides;
};

const buildDebugPayload = (): DebugPayload => ({
  message: debugMessage.value,
  allow_tools: allowTools.value,
  context: {
    route: router.currentRoute.value.fullPath,
    pageTitle: String(router.currentRoute.value.meta?.title || '提示词调试'),
  },
  prompt_overrides: buildPromptOverrides(),
});

const formatJson = (value: unknown) => JSON.stringify(value, null, 2);

const debugPrompt = async () => {
  if (!debugMessage.value.trim()) {
    ElMessage.warning('请输入调试消息');
    return;
  }
  debugOpen.value = true;
  debugging.value = true;
  try {
    const payload = buildDebugPayload();
    debugRequest.value = payload;
    debugResult.value = await aiApi.debugPrompt(payload);
    debugTab.value = 'messages';
  } finally {
    debugging.value = false;
  }
};

onMounted(loadPrompts);
</script>

<style scoped lang="scss">
.prompt-debug-page {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr) 48px;
  gap: 16px;
  height: calc(100vh - 92px);
  min-height: 0;
  overflow: hidden;
}

.prompt-debug-page.debug-open {
  grid-template-columns: 320px minmax(0, 1fr) minmax(360px, 420px);
}

.prompt-list,
.prompt-editor,
.debug-drawer {
  min-width: 0;
  border: 1px solid var(--el-border-color-light);
  border-radius: 6px;
  background: var(--el-bg-color);
}

.prompt-list {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.prompt-list-head,
.editor-head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 16px;
  border-bottom: 1px solid var(--el-border-color-light);
}

h2,
h3,
p {
  margin: 0;
}

.prompt-list-head p,
.editor-head p {
  margin-top: 6px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  line-height: 20px;
}

.prompt-scroll {
  flex: 1;
  min-height: 0;
  padding: 8px;
}

.group-title {
  padding: 10px 8px 6px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  font-weight: 600;
}

.prompt-item {
  width: 100%;
  min-height: 58px;
  padding: 10px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--el-text-color-primary);
  text-align: left;
  cursor: pointer;
}

.prompt-item.active {
  border-color: var(--el-color-primary-light-5);
  background: var(--el-color-primary-light-9);
}

.prompt-title,
.prompt-meta,
.variables {
  display: flex;
  align-items: center;
  gap: 8px;
}

.prompt-title {
  font-weight: 600;
}

.prompt-meta {
  margin-top: 8px;
}

.prompt-editor {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-height: 0;
  overflow: hidden;
}

.editor-title-row,
.editor-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.editor-actions {
  flex-shrink: 0;
}

.variables {
  margin-top: 8px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.variables code {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--el-fill-color-light);
}

.editor-body {
  min-height: 0;
}

.debug-drawer {
  display: flex;
  min-height: 0;
  overflow: hidden;
}

.debug-drawer.open {
  flex-direction: column;
}

.debug-rail {
  width: 100%;
  border: 0;
  background: var(--el-fill-color-lighter);
  color: var(--el-text-color-primary);
  cursor: pointer;
}

.debug-rail span {
  writing-mode: vertical-rl;
  letter-spacing: 0;
}

.debug-head,
.debug-compose {
  padding: 14px;
  border-bottom: 1px solid var(--el-border-color-light);
}

.debug-head,
.debug-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.debug-head p {
  margin-top: 4px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.debug-actions {
  margin-top: 10px;
}

.debug-tabs {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  padding: 0 14px 14px;
  overflow: hidden;
}

.debug-tabs :deep(.el-tabs__content) {
  flex: 1;
  min-height: 0;
}

.debug-tabs :deep(.el-tab-pane) {
  height: 100%;
}

.debug-tabs pre {
  height: 100%;
  min-height: 240px;
  margin: 0;
  padding: 10px;
  overflow: auto;
  border-radius: 4px;
  background: #1e1e1e;
  color: #d6d6d6;
  white-space: pre-wrap;
  word-break: break-word;
}

.prompt-empty {
  height: 100%;
}
</style>
