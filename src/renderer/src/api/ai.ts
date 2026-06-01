import request from './request';
import type { AiAgent } from '@/types/ai';

export const aiApi = {
  chat(data: {
    message: string;
    conversation_id?: string;
    context?: AiAgent.PageContext;
    allow_tools?: boolean;
    provider?: string;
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
};
