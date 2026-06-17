import request from './request';
import type { AiAgent } from '@/types/ai';

export const aiApi = {
  chat(data: {
    message: string;
    conversation_id?: string;
    context?: AiAgent.PageContext;
    allow_tools?: boolean;
    provider?: string;
    model_config_id?: string;
    model?: string;
  }): Promise<AiAgent.ChatResponse> {
    return request.post('/ai/chat', data);
  },

  confirm(data: {
    tool_name: string;
    input?: Record<string, any>;
    conversation_id?: string;
    confirmed?: boolean;
  }): Promise<any> {
    return request.post('/ai/confirm', data);
  },

  respond(data: {
    block_id: string;
    conversation_id?: string;
    block?: AiAgent.InteractionBlock;
    value?: any;
  }): Promise<AiAgent.ChatResponse> {
    return request.post('/ai/respond', data);
  },

  tools(): Promise<AiAgent.ToolDefinition[]> {
    return request.get('/ai/tools');
  },

  modelConfigs(): Promise<AiAgent.ModelConfigState> {
    return request.get('/ai/model-configs');
  },

  saveModelConfig(data: Partial<AiAgent.ModelConfigItem>): Promise<AiAgent.ModelConfigState> {
    return request.post('/ai/model-configs', data);
  },

  setActiveModelConfig(id: string): Promise<AiAgent.ModelConfigState> {
    return request.post('/ai/model-configs/active', { id });
  },

  deleteModelConfig(id: string): Promise<AiAgent.ModelConfigState> {
    return request.post('/ai/model-configs/delete', { id });
  },

  prompts(): Promise<AiAgent.PromptItem[]> {
    return request.get('/ai/prompts');
  },

  updatePrompt(key: string, data: { content: string }): Promise<AiAgent.PromptItem> {
    return request.post(`/ai/prompts/${encodeURIComponent(key)}`, data);
  },

  resetPrompt(data: { key?: string }): Promise<{ success: boolean }> {
    return request.post('/ai/prompts/reset', data);
  },

  exportPrompts(): Promise<Blob> {
    return request.get('/ai/prompts/export', {
      responseType: 'blob',
      timeout: 60 * 1000,
      headers: {
        Accept: 'application/zip',
      },
    });
  },

  importPrompts(file: File): Promise<AiAgent.PromptImportResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return request.post('/ai/prompts/import', formData, {
      timeout: 60 * 1000,
    });
  },

  debugPrompt(data: {
    message: string;
    context?: AiAgent.PageContext;
    allow_tools?: boolean;
    provider?: string;
    model_config_id?: string;
    model?: string;
    prompt_overrides?: Record<string, string>;
  }): Promise<AiAgent.ChatResponse> {
    return request.post('/ai/prompts/debug', data);
  },
};
