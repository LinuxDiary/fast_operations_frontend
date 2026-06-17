<template>
  <div class="prompt-debug-page" :class="{ 'debug-open': debugOpen }">
    <aside class="prompt-list">
      <div class="prompt-list-head">
        <div>
          <h2>提示词调试</h2>
          <p>保存后立即影响后端 AI 助手；调试会按完整 Agent 运行。</p>
        </div>
        <div class="prompt-list-actions">
          <input
            ref="importInputRef"
            class="prompt-import-input"
            type="file"
            accept=".zip,application/zip"
            @change="handleImportFile"
          />
          <el-tooltip content="导入全部提示词 zip" placement="bottom">
            <el-button :loading="importing" @click="triggerImport">
              <el-icon><Upload /></el-icon>
            </el-button>
          </el-tooltip>
          <el-tooltip content="导出全部提示词 zip" placement="bottom">
            <el-button :loading="exporting" @click="exportPrompts">
              <el-icon><Download /></el-icon>
            </el-button>
          </el-tooltip>
          <el-tooltip content="刷新提示词" placement="bottom">
            <el-button :loading="loading" @click="loadPrompts">
              <el-icon><Refresh /></el-icon>
            </el-button>
          </el-tooltip>
        </div>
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
          <el-button @click="debugOpen = true">调试 Agent</el-button>
          <el-button @click="restoreDefault">恢复默认到编辑器</el-button>
          <el-button :disabled="!activePrompt.overridden" @click="resetPrompt">重置已保存</el-button>
          <el-button type="primary" :loading="saving" :disabled="!activeDirty" @click="savePrompt">保存</el-button>
        </div>
      </header>

      <section class="model-config-panel">
        <div class="model-config-head">
          <div>
            <h3>模型配置</h3>
            <p>切换后立即影响调试和侧边栏 AI 对话；保存后后端会使用最新 baseurl、key 和模型。</p>
          </div>
          <div class="model-config-actions">
            <el-select
              v-model="activeModelConfigId"
              class="model-select"
              placeholder="选择模型配置"
              :loading="aiAssistantStore.modelConfigsLoading"
              @change="activateModelConfig"
            >
              <el-option v-for="item in modelConfigs" :key="item.id" :label="modelConfigLabel(item)" :value="item.id" />
            </el-select>
            <el-button @click="newModelConfig">
              <el-icon><Plus /></el-icon>
              新增
            </el-button>
          </div>
        </div>

        <el-form class="model-config-form" label-width="82px">
          <el-form-item label="名称">
            <el-input v-model="modelConfigDraft.name" placeholder="例如 Hotaru API" />
          </el-form-item>
          <el-form-item label="供应商">
            <el-select v-model="modelConfigDraft.provider" filterable allow-create default-first-option>
              <el-option v-for="item in providerOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="模型">
            <el-input v-model="modelConfigDraft.model" placeholder="例如 gpt-4o-mini / gemma-4-31b" />
          </el-form-item>
          <el-form-item label="Base URL">
            <el-input v-model="modelConfigDraft.base_url" placeholder="https://hotaruapi.com/v1" />
          </el-form-item>
          <el-form-item label="API Key">
            <el-input v-model="modelConfigDraft.api_key" type="password" show-password placeholder="sk-..." />
          </el-form-item>
          <el-form-item label="选项 JSON">
            <el-input
              v-model="modelConfigDraft.optionsText"
              type="textarea"
              :rows="3"
              placeholder='{"temperature":0.2}'
            />
          </el-form-item>
        </el-form>

        <div class="model-config-footer">
          <div class="model-config-status">
            当前：{{ activeModelConfig ? modelConfigLabel(activeModelConfig) : '未选择' }}
          </div>
          <div>
            <el-button
              :disabled="!modelConfigDraft.id || selectedModelConfig?.source === 'config'"
              :loading="modelConfigDeleting"
              @click="deleteModelConfig"
            >
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
            <el-button type="primary" :loading="modelConfigSaving" @click="saveModelConfig">保存并使用</el-button>
          </div>
        </div>
      </section>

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
            <h2>Agent 调试</h2>
            <p>使用全部提示词、工具定义、当前模型和当前上下文发起真实请求</p>
          </div>
          <el-button text @click="debugOpen = false">收起</el-button>
        </header>

        <div class="debug-compose">
          <div class="debug-model-line">
            {{ activeModelConfig ? modelConfigLabel(activeModelConfig) : '未选择模型配置' }}
          </div>
          <el-input v-model="debugMessage" type="textarea" :rows="4" placeholder="输入消息后发送" />
          <div class="debug-actions">
            <el-checkbox v-model="allowTools">允许工具计划</el-checkbox>
            <el-button type="primary" :loading="debugging" @click="debugPrompt">发送</el-button>
          </div>
        </div>

        <el-tabs v-model="debugTab" class="debug-tabs">
          <el-tab-pane label="全部提示词" name="prompts">
            <pre>{{ debugAllPrompts }}</pre>
          </el-tab-pane>
          <el-tab-pane label="渲染消息" name="messages">
            <pre>{{ formatJson(debugResult?.rendered_messages || []) }}</pre>
          </el-tab-pane>
          <el-tab-pane label="请求" name="request">
            <pre>{{ formatJson(debugLlmRequests) }}</pre>
          </el-tab-pane>
          <el-tab-pane label="返回" name="response">
            <pre>{{ formatJson(debugLlmResponses) }}</pre>
          </el-tab-pane>
          <el-tab-pane label="接口参数" name="payload">
            <pre>{{ formatJson(debugResult?.debug?.request || debugRequest || currentDebugPayload) }}</pre>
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
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Delete, Download, Plus, Refresh, Upload } from '@element-plus/icons-vue';
import { aiApi } from '@/api/ai';
import router from '@/router';
import codeEdit from '@/components/codeEdit/index.vue';
import { downloadBinaryFile } from '@/utils';
import { useAiAssistantStore } from '@/stores/aiAssistant';
import type { AiAgent } from '@/types/ai';

type ModelConfigDraft = Partial<AiAgent.ModelConfigItem> & { optionsText: string };

const aiAssistantStore = useAiAssistantStore();
const loading = ref(false);
const saving = ref(false);
const debugging = ref(false);
const exporting = ref(false);
const importing = ref(false);
const modelConfigSaving = ref(false);
const modelConfigDeleting = ref(false);
const prompts = ref<AiAgent.PromptItem[]>([]);
const drafts = reactive<Record<string, string>>({});
const importInputRef = ref<HTMLInputElement | null>(null);
const activeKey = ref('');
const activeModelConfigId = ref('');
const modelConfigDraft = reactive<ModelConfigDraft>({
  id: '',
  name: '',
  provider: 'openai-compatible',
  model: '',
  base_url: '',
  api_key: '',
  options: {},
  optionsText: '{}',
});
const debugMessage = ref('介绍一下快速运维系统里项目管理能做什么');
const allowTools = ref(true);
const debugOpen = ref(false);
const debugTab = ref('prompts');
const debugResult = ref<AiAgent.ChatResponse | null>(null);
const debugRequest = ref<DebugPayload | null>(null);

type DebugPayload = {
  message: string;
  allow_tools: boolean;
  context: AiAgent.PageContext;
  provider?: string;
  model_config_id?: string;
  model?: string;
  prompt_overrides: Record<string, string>;
};

const providerOptions = [
  'openai-compatible',
  'gemma-compatible',
  'anthropic-compatible',
  'anthropic',
  'deepseek-anthropic',
  'qwen-compatible',
  'gemini-compatible',
];
const modelConfigs = computed(() => aiAssistantStore.modelConfigState.configs || []);
const activeModelConfig = computed(() => aiAssistantStore.activeModelConfig);
const selectedModelConfig = computed(
  () => modelConfigs.value.find(item => item.id === activeModelConfigId.value) || activeModelConfig.value
);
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
  tool_calls: debugResult.value?.debug?.trace?.tool_calls || [],
  tool_results: debugResult.value?.debug?.trace?.tool_results || [],
}));
const debugAllPrompts = computed(() => {
  if (debugResult.value?.debug?.all_prompts) return debugResult.value.debug.all_prompts;
  return prompts.value
    .map(prompt =>
      [
        `## ${prompt.title} (${prompt.key})`,
        `分类：${prompt.category}；来源：${prompt.source}；语言：${prompt.language}`,
        prompt.description ? `说明：${prompt.description}` : '',
        '内容：',
        '```',
        Object.prototype.hasOwnProperty.call(drafts, prompt.key) ? drafts[prompt.key] : prompt.content,
        '```',
      ]
        .filter(Boolean)
        .join('\n')
    )
    .join('\n\n');
});
const debugLlmRequests = computed(() => {
  const trace = debugResult.value?.debug?.trace;
  return trace?.llm_requests?.length
    ? trace.llm_requests
    : debugResult.value?.debug?.request || debugRequest.value || {};
});
const debugLlmResponses = computed(() => {
  const trace = debugResult.value?.debug?.trace;
  return trace?.llm_responses?.length
    ? trace.llm_responses
    : debugResult.value?.debug?.response || debugResult.value || {};
});

const isDirty = (prompt: AiAgent.PromptItem) => drafts[prompt.key] !== prompt.content;
const sourceText = (source: AiAgent.PromptSource) =>
  source === 'generated' ? '生成' : source === 'runtime' ? '运行时' : '代码';
const sourceTagType = (source: AiAgent.PromptSource) =>
  source === 'generated' ? 'info' : source === 'runtime' ? 'success' : 'primary';

const modelConfigLabel = (item: AiAgent.ModelConfigItem) =>
  `${item.name || item.model} / ${item.model} (${item.provider})`;

const syncModelDraft = (config?: AiAgent.ModelConfigItem | null) => {
  const item = config || null;
  modelConfigDraft.id = item?.id || '';
  modelConfigDraft.name = item?.name || '';
  modelConfigDraft.provider = item?.provider || 'openai-compatible';
  modelConfigDraft.model = item?.model || '';
  modelConfigDraft.base_url = item?.base_url || '';
  modelConfigDraft.api_key = item?.api_key || '';
  modelConfigDraft.options = item?.options || {};
  modelConfigDraft.optionsText = JSON.stringify(item?.options || {}, null, 2);
};

const loadModelConfigs = async () => {
  const state = await aiAssistantStore.loadModelConfigs(true);
  activeModelConfigId.value = state.active_config_id || state.active?.id || state.configs?.[0]?.id || '';
  syncModelDraft(state.active || state.configs?.[0]);
};

const activateModelConfig = async (id: string) => {
  const target = modelConfigs.value.find(item => item.id === id);
  syncModelDraft(target);
  if (!id) return;
  await aiAssistantStore.setActiveModelConfig(id);
  ElMessage.success('已切换模型配置，下一次 AI 调用立即生效');
};

const newModelConfig = () => {
  activeModelConfigId.value = '';
  syncModelDraft({
    id: '',
    name: 'Hotaru API',
    provider: 'openai-compatible',
    model: 'gpt-4o-mini',
    base_url: 'https://hotaruapi.com/v1',
    api_key: '',
    options: {},
    source: 'runtime',
    enabled: true,
  });
};

const saveModelConfig = async () => {
  if (!modelConfigDraft.name?.trim() || !modelConfigDraft.model?.trim() || !modelConfigDraft.base_url?.trim()) {
    ElMessage.warning('请填写名称、模型和 Base URL');
    return;
  }
  let options: Record<string, any> = {};
  try {
    options = modelConfigDraft.optionsText?.trim() ? JSON.parse(modelConfigDraft.optionsText) : {};
  } catch {
    ElMessage.warning('选项 JSON 格式不正确');
    return;
  }
  modelConfigSaving.value = true;
  try {
    const state = await aiAssistantStore.saveModelConfig({
      id: modelConfigDraft.id || undefined,
      name: modelConfigDraft.name,
      provider: modelConfigDraft.provider,
      model: modelConfigDraft.model,
      base_url: modelConfigDraft.base_url,
      api_key: modelConfigDraft.api_key,
      options,
      enabled: true,
    });
    const saved =
      state.configs.find(
        item =>
          item.name === modelConfigDraft.name &&
          item.model === modelConfigDraft.model &&
          item.base_url === modelConfigDraft.base_url
      ) || state.active;
    if (saved) {
      activeModelConfigId.value = saved.id;
      await aiAssistantStore.setActiveModelConfig(saved.id);
      syncModelDraft(saved);
    }
    ElMessage.success('模型配置已保存并启用');
  } finally {
    modelConfigSaving.value = false;
  }
};

const deleteModelConfig = async () => {
  if (!modelConfigDraft.id || selectedModelConfig.value?.source === 'config') return;
  await ElMessageBox.confirm(`确认删除「${modelConfigDraft.name || modelConfigDraft.model}」？`, '删除模型配置');
  modelConfigDeleting.value = true;
  try {
    const state = await aiApi.deleteModelConfig(modelConfigDraft.id);
    aiAssistantStore.modelConfigState = state;
    activeModelConfigId.value = state.active_config_id || state.active?.id || state.configs?.[0]?.id || '';
    syncModelDraft(state.active || state.configs?.[0]);
    ElMessage.success('已删除模型配置');
  } finally {
    modelConfigDeleting.value = false;
  }
};

const syncDrafts = () => {
  const keys = new Set(prompts.value.map(prompt => prompt.key));
  for (const key of Object.keys(drafts)) {
    if (!keys.has(key)) delete drafts[key];
  }
  for (const prompt of prompts.value) drafts[prompt.key] = prompt.content;
};

const loadPrompts = async () => {
  loading.value = true;
  try {
    const res = await aiApi.prompts();
    prompts.value = res || [];
    syncDrafts();
    activeKey.value =
      activeKey.value && prompts.value.some(item => item.key === activeKey.value)
        ? activeKey.value
        : prompts.value[0]?.key || '';
  } finally {
    loading.value = false;
  }
};

const exportPrompts = async () => {
  exporting.value = true;
  try {
    const blob = await aiApi.exportPrompts();
    const filename = `fastops-ai-prompts-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.zip`;
    downloadBinaryFile(blob, filename, 'application/zip');
    ElMessage.success('已导出全部提示词');
  } finally {
    exporting.value = false;
  }
};

const triggerImport = () => {
  importInputRef.value?.click();
};

const handleImportFile = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  importing.value = true;
  try {
    const result = await aiApi.importPrompts(file);
    prompts.value = result.prompts || [];
    syncDrafts();
    activeKey.value = prompts.value.some(item => item.key === activeKey.value)
      ? activeKey.value
      : prompts.value[0]?.key || '';
    debugResult.value = null;
    ElMessage.success(`已导入 ${result.imported} 条提示词，页面已刷新`);
  } finally {
    importing.value = false;
    input.value = '';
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
  provider: activeModelConfig.value?.provider,
  model_config_id: activeModelConfig.value?.id,
  model: activeModelConfig.value?.model,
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
    debugTab.value = 'prompts';
  } finally {
    debugging.value = false;
  }
};

watch(selectedModelConfig, config => syncModelDraft(config), { immediate: false });

onMounted(() => {
  void loadPrompts();
  void loadModelConfigs();
});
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

.prompt-list-actions,
.editor-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.prompt-import-input {
  display: none;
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
  grid-template-rows: auto auto minmax(0, 1fr);
  min-height: 0;
  overflow: hidden;
}

.editor-title-row {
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

.model-config-panel {
  padding: 14px 16px;
  border-bottom: 1px solid var(--el-border-color-light);
  background: var(--el-fill-color-extra-light);
}

.model-config-head,
.model-config-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.model-config-head p {
  margin-top: 4px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 18px;
}

.model-config-actions,
.model-config-footer > div:last-child {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.model-select {
  width: 310px;
}

.model-config-form {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0 12px;
  margin-top: 12px;
}

.model-config-form :deep(.el-form-item) {
  margin-bottom: 10px;
}

.model-config-form :deep(.el-form-item:last-child) {
  grid-column: 1 / -1;
}

.model-config-status {
  color: var(--el-text-color-secondary);
  font-size: 12px;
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

.debug-model-line {
  margin-bottom: 8px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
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
