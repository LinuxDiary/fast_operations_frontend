import { defineStore } from 'pinia';
import { aiApi } from '@/api/ai';
import router from '@/router';
import { routeInterceptor } from '@/utils/routeInterceptor';
import { useUserStore } from '@/stores/user';
import { useWindowManagerStore } from '@/stores/windowManager';
import { windowCommunication } from '@/utils/windowCommunication';
import { FRONTEND_AI_TOOLS, getFrontendAiTool } from '@/ai-tools/frontendTools';
import type { AiAgent } from '@/types/ai';

let executeAbortController: AbortController | null = null;

interface AiConversationState {
  id: string;
  title: string;
  provider: AiAgent.Provider;
  model: string;
  messages: AiAgent.Message[];
  createdAt: number;
  updatedAt: number;
}

const STORAGE_KEY = 'fastops.aiAssistant';
const CONTEXT_STORAGE_KEY = 'fastops.aiAssistant.context';
const DEFAULT_MODEL: AiAgent.ModelOption = {
  provider: 'gemma-compatible',
  model: 'gemma-4-31b',
  label: 'Gemma 4 31B',
};

const TOOL_REFRESH_MAP: Record<string, Array<{ operation: string; components: string[] }>> = {
  create_project: [
    { operation: 'project-save', components: ['project-manage', 'project-create'] },
    { operation: 'project-v2-save', components: ['project-v2-manage'] },
  ],
  update_project_basic_info: [
    { operation: 'project-save', components: ['project-manage', 'project-create'] },
    { operation: 'project-v2-save', components: ['project-v2-manage'] },
  ],
  delete_project: [
    { operation: 'project-save', components: ['project-manage', 'project-create'] },
    { operation: 'project-v2-save', components: ['project-v2-manage'] },
  ],
  delete_projects: [
    { operation: 'project-save', components: ['project-manage', 'project-create'] },
    { operation: 'project-v2-save', components: ['project-v2-manage'] },
  ],
  create_script: [{ operation: 'script-save', components: ['script-manage', 'project-create'] }],
  update_script_basic_info: [{ operation: 'script-save', components: ['script-manage', 'project-create'] }],
  delete_script: [{ operation: 'script-save', components: ['script-manage', 'project-create'] }],
  delete_scripts: [{ operation: 'script-save', components: ['script-manage', 'project-create'] }],
  update_template_basic_info: [{ operation: 'template-save', components: ['template-manage'] }],
  delete_template: [{ operation: 'template-save', components: ['template-manage'] }],
  delete_templates: [{ operation: 'template-save', components: ['template-manage'] }],
  create_host: [{ operation: 'host-save', components: ['server-manage'] }],
  update_host_basic_info: [{ operation: 'host-save', components: ['server-manage'] }],
  delete_host: [{ operation: 'host-save', components: ['server-manage'] }],
  delete_hosts: [{ operation: 'host-save', components: ['server-manage'] }],
  create_release_service: [
    { operation: 'project-save', components: ['project-manage', 'project-create'] },
    { operation: 'project-v2-save', components: ['project-v2-manage'] },
  ],
  deploy_project: [
    { operation: 'project-save', components: ['project-manage', 'project-create'] },
    { operation: 'project-v2-save', components: ['project-v2-manage'] },
  ],
  trigger_project_build: [
    { operation: 'project-save', components: ['project-manage', 'project-create'] },
    { operation: 'project-v2-save', components: ['project-v2-manage'] },
  ],
  delete_registry_tag: [{ operation: 'registry-refresh', components: ['registry-management'] }],
  push_registry_image: [{ operation: 'registry-refresh', components: ['registry-management'] }],
};

const guideMessage = (): AiAgent.Message => ({
  id: `msg-${Date.now()}-guide`,
  role: 'system',
  content:
    '你好，我是快速运维 AI 助手。你可以让我查询项目、主机、镜像和安全组，也可以让我生成构建、部署、镜像推送等操作计划。涉及变更和高风险操作时，我会先给出确认按钮，不会直接执行。',
});

const sanitizeAiContent = (content = '') => {
  if (/<\|?tool_call\|?>|<tool_call\|>|call:[a-zA-Z_]+\s*\{/.test(content)) {
    return '正在通过系统工具查询，请稍候。';
  }
  return content;
};

const createConversation = (): AiConversationState => {
  const now = Date.now();
  return {
    id: `conv-${now}-${Math.random().toString(36).slice(2, 8)}`,
    title: '新的会话',
    provider: DEFAULT_MODEL.provider,
    model: DEFAULT_MODEL.model,
    messages: [guideMessage()],
    createdAt: now,
    updatedAt: now,
  };
};

const loadState = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
};

const loadContext = () => {
  try {
    return JSON.parse(localStorage.getItem(CONTEXT_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
};

const saveContext = (context: AiAgent.PageContext) => {
  localStorage.setItem(CONTEXT_STORAGE_KEY, JSON.stringify(context || {}));
};

const isAiAssistantWindow = () => router.currentRoute.value.path === '/ai-assistant-window';

const friendlyNetworkError = (error: any, baseUrl: string) => {
  const message = error?.message || String(error);
  if (/fetch failed|failed to fetch|networkerror|load failed/i.test(message)) {
    return `请求失败：无法连接后端 ${baseUrl}，请检查当前线路、后端服务和 /api/ai/chat-stream 是否可访问。`;
  }
  return message ? `请求失败：${message}` : '请求失败';
};

const savedState = loadState();
const initialConversation = createConversation();
const frontendToolDefinitions = FRONTEND_AI_TOOLS.map(
  ({ execute: _execute, ...tool }) => tool
) as AiAgent.FrontendToolDefinition[];

export const useAiAssistantStore = defineStore('aiAssistant', {
  state: () => ({
    visible: false,
    loading: false,
    executing: false,
    panelWidth: 420,
    fabPosition: savedState.fabPosition || { x: 24, y: 24 },
    debugMode: savedState.debugMode || false,
    activeConversationId: savedState.activeConversationId || initialConversation.id,
    conversations: (savedState.conversations?.length
      ? savedState.conversations
      : [initialConversation]) as AiConversationState[],
    input: '',
    context: loadContext() as AiAgent.PageContext,
    tools: [] as AiAgent.ToolDefinition[],
    frontendTools: frontendToolDefinitions,
    modelConfigState: {
      configs: [],
      active_config_id: '',
    } as AiAgent.ModelConfigState,
    modelConfigsLoading: false,
  }),

  getters: {
    activeConversation(state): AiConversationState {
      return state.conversations.find(item => item.id === state.activeConversationId) || state.conversations[0];
    },

    currentMessages(): AiAgent.Message[] {
      return this.activeConversation?.messages || [];
    },

    activeModelConfig(state): AiAgent.ModelConfigItem | null {
      return (
        state.modelConfigState.active ||
        state.modelConfigState.configs.find(item => item.id === state.modelConfigState.active_config_id) ||
        null
      );
    },
  },

  actions: {
    async open(context?: AiAgent.PageContext) {
      if (context) {
        this.context = context;
        saveContext(context);
      }
      if (!isAiAssistantWindow() && window.electronAPI?.openAiAssistantWindow) {
        const result = await window.electronAPI.openAiAssistantWindow();
        if (result?.success) return;
      }
      this.visible = true;
      if (!this.conversations.length) this.newConversation();
      void this.loadModelConfigs();
      this.persist();
    },

    showInCurrentWindow(context?: AiAgent.PageContext) {
      this.visible = true;
      this.context = context || loadContext();
      if (!this.conversations.length) this.newConversation();
      void this.loadModelConfigs();
      this.persist();
    },

    async close() {
      if (isAiAssistantWindow() && window.electronAPI?.closeAiAssistantWindow) {
        await window.electronAPI.closeAiAssistantWindow();
        return;
      }
      this.visible = false;
      this.persist();
    },

    setContext(context: AiAgent.PageContext) {
      this.context = context;
    },

    setFabPosition(position: { x: number; y: number }) {
      this.fabPosition = position;
      this.persist();
    },

    setDebugMode(enabled: boolean) {
      this.debugMode = enabled;
      this.persist();
    },

    newConversation() {
      const conversation = createConversation();
      const active = this.activeModelConfig;
      if (active) {
        conversation.provider = active.provider;
        conversation.model = active.model;
      }
      this.conversations.unshift(conversation);
      this.activeConversationId = conversation.id;
      this.persist();
    },

    switchConversation(id: string) {
      this.activeConversationId = id;
      this.persist();
    },

    deleteConversation(id: string) {
      const index = this.conversations.findIndex(item => item.id === id);
      if (index === -1) return;
      const wasActive = this.activeConversationId === id;
      this.conversations.splice(index, 1);
      if (!this.conversations.length) {
        const conversation = createConversation();
        this.conversations.push(conversation);
        this.activeConversationId = conversation.id;
      } else if (wasActive) {
        this.activeConversationId = this.conversations[Math.min(index, this.conversations.length - 1)].id;
      }
      this.persist();
    },

    getCurrentContext(): AiAgent.PageContext {
      return {
        route: router.currentRoute.value.fullPath,
        pageTitle: String(router.currentRoute.value.meta?.title || ''),
        ...this.context,
      };
    },

    async loadModelConfigs(force = false) {
      if (this.modelConfigsLoading && !force) return this.modelConfigState;
      this.modelConfigsLoading = true;
      try {
        this.modelConfigState = await aiApi.modelConfigs();
        return this.modelConfigState;
      } catch (error) {
        console.warn('[AI Assistant] load model configs failed', error);
        return this.modelConfigState;
      } finally {
        this.modelConfigsLoading = false;
      }
    },

    async setActiveModelConfig(id: string) {
      this.modelConfigState = await aiApi.setActiveModelConfig(id);
      const active = this.activeModelConfig;
      const conversation = this.activeConversation;
      if (active && conversation) {
        conversation.provider = active.provider;
        conversation.model = active.model;
      }
      this.persist();
      return this.modelConfigState;
    },

    async saveModelConfig(config: Partial<AiAgent.ModelConfigItem>) {
      this.modelConfigState = await aiApi.saveModelConfig(config);
      return this.modelConfigState;
    },

    async send(message: string) {
      const content = message.trim();
      if (!content || this.loading) return;
      const conversation = this.activeConversation;
      if (!conversation) return;
      await this.loadModelConfigs(true);
      const activeModel = this.activeModelConfig;
      if (activeModel) {
        conversation.provider = activeModel.provider;
        conversation.model = activeModel.model;
      }
      conversation.messages.push({ id: `msg-${Date.now()}-user`, role: 'user', content });
      const assistantMessage: AiAgent.Message = {
        id: `msg-${Date.now()}-assistant`,
        role: 'assistant',
        content: '思考中...',
        status: 'thinking',
      };
      conversation.messages.push(assistantMessage);
      const assistantIndex = conversation.messages.length - 1;
      const updateAssistantMessage = (patch: Partial<AiAgent.Message>) => {
        Object.assign(conversation.messages[assistantIndex], patch);
      };
      this.input = '';
      this.loading = true;
      const baseUrl = routeInterceptor.getBaseURL();
      try {
        const store = useUserStore();
        const response = await fetch(`${baseUrl}/ai/chat-stream`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: store.token,
          },
          body: JSON.stringify({
            message: content,
            conversation_id: conversation.id,
            context: this.getCurrentContext(),
            provider: activeModel?.provider,
            model_config_id: activeModel?.id,
            model: activeModel?.model,
            frontend_tools: this.frontendTools,
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP 错误：${response.status} ${response.statusText}`);
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error('AI 响应流不可用');

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split('\n\n');
          buffer = parts.pop() || '';

          for (const part of parts) {
            for (const line of part.split('\n')) {
              if (!line.startsWith('data: ')) continue;
              const data = JSON.parse(line.slice(6));
              if (data.type === 'status') {
                updateAssistantMessage({ status: data.status || 'thinking' });
                continue;
              }
              if (data.type === 'delta') {
                const currentMessage = conversation.messages[assistantIndex];
                const deltaContent = sanitizeAiContent(data.content || '');
                updateAssistantMessage({
                  status: 'streaming',
                  content: `${currentMessage.status === 'thinking' ? '' : currentMessage.content}${deltaContent}`,
                });
                continue;
              }
              if (data.type === 'tool_call') {
                conversation.messages.push({
                  id: `msg-${Date.now()}-tool-call`,
                  role: 'tool',
                  content: `正在调用系统工具：${data.tool_call?.name || '未知工具'}`,
                });
                continue;
              }
              if (data.type === 'tool_result') {
                conversation.messages.push({
                  id: `msg-${Date.now()}-tool-result`,
                  role: 'tool',
                  content: `系统工具已返回：${data.tool_call?.name || '未知工具'}`,
                  blocks: [
                    {
                      id: `tool-result-${Date.now()}`,
                      type: 'tool_result',
                      title: '工具结果',
                      tool_name: data.tool_call?.name,
                      input: data.tool_call?.input,
                      payload: {
                        mode: 'result',
                        result: data.result,
                      },
                    },
                  ],
                });
                continue;
              }
              if (data.type === 'frontend_tool_call') {
                const result = await this.executeFrontendTool(data.tool_call?.name, data.tool_call?.input || {});
                conversation.messages.push({
                  id: `msg-${Date.now()}-frontend-tool`,
                  role: 'tool',
                  content: `前端工具已执行：${data.tool_call?.name || '未知工具'}\n${JSON.stringify(result, null, 2)}`,
                });
                continue;
              }
              if (data.type === 'done') {
                updateAssistantMessage({
                  status: 'done',
                  content: sanitizeAiContent(data.message || conversation.messages[assistantIndex].content),
                  plan: data.plan,
                  blocks: data.blocks,
                });
                this.notifyToolMutation(
                  data.plan?.tool_name,
                  data.blocks?.find((block: AiAgent.InteractionBlock) => block.type === 'tool_result')?.payload?.result,
                  data.plan?.input
                );
                this.tools = data.tools || [];
                continue;
              }
              if (data.type === 'error') {
                throw new Error(data.message || 'AI 响应失败');
              }
            }
          }
        }

        if (conversation.messages[assistantIndex].status !== 'done') updateAssistantMessage({ status: 'done' });
        conversation.title =
          conversation.title === '新的会话' ? content.slice(0, 18) || conversation.title : conversation.title;
        conversation.updatedAt = Date.now();
        this.persist();
      } catch (error: any) {
        updateAssistantMessage({
          status: 'error',
          error: error?.message || String(error),
          content: friendlyNetworkError(error, baseUrl),
        });
        conversation.updatedAt = Date.now();
        this.persist();
      } finally {
        this.loading = false;
      }
    },

    async executeFrontendTool(toolName?: string, input: Record<string, any> = {}) {
      if (!toolName) return { success: false, message: '缺少前端工具名称' };
      const tool = getFrontendAiTool(toolName);
      if (!tool) return { success: false, message: `未找到前端工具：${toolName}` };
      try {
        return await tool.execute(input, {
          openAiPanel: () => this.open(),
          closeAiPanel: () => this.close(),
          newAiConversation: () => this.newConversation(),
          switchAiConversation: (id: string) => this.switchConversation(id),
          deleteAiConversation: (id: string) => this.deleteConversation(id),
          setAiDebugMode: (enabled: boolean) => this.setDebugMode(enabled),
          cancelAiExecution: () => this.cancelExecution(),
        });
      } catch (error: any) {
        return { success: false, message: error?.message || String(error) };
      }
    },

    async executePlan(plan: AiAgent.Plan) {
      if (this.executing) return false;
      const conversation = this.activeConversation;
      if (!conversation) return false;
      this.executing = true;
      executeAbortController = new AbortController();
      conversation.messages.push({
        id: `msg-${Date.now()}-tool-start`,
        role: 'tool',
        content: `开始执行：${plan.title}`,
      });
      try {
        const store = useUserStore();
        const response = await fetch(`${routeInterceptor.getBaseURL()}/ai/confirm-stream`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: store.token,
          },
          body: JSON.stringify({
            tool_name: plan.tool_name,
            input: plan.input,
            conversation_id: conversation.id,
            confirmed: true,
          }),
          signal: executeAbortController.signal,
        });
        return await this.readExecutionStream(response);
      } catch (error: any) {
        const text = error?.name === 'AbortError' ? 'AI 工具执行已中止' : `执行失败：${error?.message || error}`;
        conversation.messages.push({ id: `msg-${Date.now()}-tool-error`, role: 'assistant', content: text });
        return false;
      } finally {
        this.executing = false;
        executeAbortController = null;
        this.persist();
      }
    },

    executeBlock(block: AiAgent.InteractionBlock, input?: Record<string, any>) {
      const toolName = block.tool_name || block.payload?.tool_name;
      if (!toolName) return;
      const plan: AiAgent.Plan = {
        tool_name: toolName,
        title: block.title,
        description: block.description || '',
        input: input || block.input || block.payload?.input || {},
        risk_level: block.payload?.risk_level || 'medium',
        confirm_required: true,
        confirmation_text: block.description,
        task: block.payload?.task,
      };
      return this.executePlan(plan);
    },

    async respondBlock(block: AiAgent.InteractionBlock, value?: any) {
      const conversation = this.activeConversation;
      if (!conversation || this.loading) return false;
      this.loading = true;
      try {
        conversation.messages.push({
          id: `msg-${Date.now()}-user-block`,
          role: 'user',
          content: this.blockValueText(block, value),
        });
        const res = await aiApi.respond({
          block_id: block.id,
          conversation_id: conversation.id,
          block,
          value,
        });
        const toolResult = res.blocks?.find(block => block.type === 'tool_result')?.payload?.result;
        const keepEditable = Boolean(res.blocks?.some(item => item.id === block.id) && !toolResult);
        block.payload = {
          ...block.payload,
          submitted: !keepEditable,
          submitted_value: keepEditable ? undefined : value,
          executed: Boolean(toolResult),
          result_message: this.interactionResultText(res.message, toolResult),
        };
        conversation.updatedAt = Date.now();
        conversation.messages.push({
          id: `msg-${Date.now()}-assistant`,
          role: 'assistant',
          content: res.message,
          plan: res.plan,
          blocks: res.blocks,
        });
        this.notifyToolMutation(res.plan?.tool_name, toolResult, res.plan?.input);
        this.persist();
        return true;
      } catch (error: any) {
        const message = `提交失败：${error?.message || error}`;
        block.payload = {
          ...block.payload,
          result_message: message,
        };
        conversation.messages.push({
          id: `msg-${Date.now()}-respond-error`,
          role: 'assistant',
          content: message,
        });
        this.persist();
        return false;
      } finally {
        this.loading = false;
      }
    },

    blockValueText(block: AiAgent.InteractionBlock, value?: any) {
      if (block.type === 'form' && value && typeof value === 'object') {
        return Object.entries(value)
          .map(([key, item]) => `${key}: ${item ?? ''}`)
          .join('\n');
      }
      if (block.type === 'choice' && value && typeof value === 'object') {
        const selected = value.custom || value.value;
        if (Array.isArray(selected)) {
          return selected
            .map(item => {
              const option = block.options?.find(option => option.value === item);
              return option ? `${option.code ? `${option.code}. ` : ''}${option.label}` : String(item);
            })
            .join('\n');
        }
        const option = block.options?.find(item => item.value === selected);
        return option ? `${option.code ? `${option.code}. ` : ''}${option.label}` : String(selected || '');
      }
      return String(value ?? '');
    },

    cancelExecution() {
      executeAbortController?.abort();
    },

    async readExecutionStream(response: Response) {
      if (!response.ok) {
        this.activeConversation?.messages.push({
          id: `msg-${Date.now()}-http-error`,
          role: 'assistant',
          content: `HTTP 错误：${response.status} ${response.statusText}`,
        });
        return false;
      }
      const reader = response.body?.getReader();
      if (!reader) return false;
      const decoder = new TextDecoder();
      let buffer = '';
      let success = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';
        for (const part of parts) {
          for (const line of part.split('\n')) {
            if (!line.startsWith('data: ')) continue;
            const data = JSON.parse(line.slice(6));
            if (data.type === 'done' && data.result?.tool_name) {
              this.notifyToolMutation(data.result.tool_name, data.result.result, data.result.input);
              this.activeConversation?.messages.push({
                id: `msg-${Date.now()}-execute-done`,
                role: 'assistant',
                content: this.executionResultText(data.result),
                blocks: data.blocks,
              });
              success = true;
              continue;
            }
            if (data.type === 'error') {
              this.activeConversation?.messages.push({
                id: `msg-${Date.now()}-execute-error`,
                role: 'assistant',
                content: `执行失败：${data.message || '未知错误'}`,
              });
              success = false;
              continue;
            }
            this.activeConversation?.messages.push({
              id: `msg-${Date.now()}-stream`,
              role: 'tool',
              content: data.result ? JSON.stringify(data.result, null, 2) : data.message || '',
              blocks: data.blocks,
            });
          }
        }
      }
      return success;
    },

    executionResultText(result: any) {
      const toolName = result?.tool_name || '工具';
      const output = result?.result;
      if (output?.success === false) return `执行失败：${output.message || toolName}`;
      if (output?.diagnosis?.reason) {
        return `已执行：${toolName}\n诊断：${output.diagnosis.reason}\n建议：${output.diagnosis.suggestion}`;
      }
      const idText = output?.id ? `，ID：${output.id}` : '';
      return `已执行：${toolName}${idText}`;
    },

    interactionResultText(message?: string, result?: any) {
      if (result?.success === false) return `执行失败：${result.message || message || '操作失败'}`;
      return message || '操作已完成。';
    },

    notifyToolMutation(toolName?: string, result?: any, input?: Record<string, any>) {
      if (!toolName) return;
      const refreshItems = TOOL_REFRESH_MAP[toolName];
      if (!refreshItems?.length) return;
      const windowManagerStore = useWindowManagerStore();
      const baseData = {
        source: 'ai',
        toolName,
        result,
        input,
      };

      for (const item of refreshItems) {
        const targets = new Set<string>(['main']);
        for (const component of item.components) {
          for (const record of windowManagerStore.getHistoryByComponent(component)) {
            if (record.windowId) targets.add(record.windowId);
          }
        }
        for (const target of targets) {
          windowCommunication.sendOperationComplete(target, item.operation, true, baseData);
        }
      }
    },

    persist() {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          fabPosition: this.fabPosition,
          debugMode: this.debugMode,
          activeConversationId: this.activeConversationId,
          conversations: this.conversations,
        })
      );
    },
  },
});
