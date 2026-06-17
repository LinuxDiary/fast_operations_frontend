export namespace AiAgent {
  export type RiskLevel = 'low' | 'medium' | 'high';
  export type Provider =
    | 'deepseek-anthropic'
    | 'openai-compatible'
    | 'anthropic-compatible'
    | 'gemini-compatible'
    | 'qwen-compatible'
    | 'gemma-compatible'
    | string;
  export type MessageRole = 'user' | 'assistant' | 'tool' | 'system';
  export type MessageStatus = 'thinking' | 'streaming' | 'done' | 'error';
  export type InteractionType = 'confirm' | 'choice' | 'input' | 'form' | 'tool_result';

  export interface PageContext {
    route?: string;
    pageTitle?: string;
    selectedRows?: any[];
    currentResource?: Record<string, any>;
    extra?: Record<string, any>;
  }

  export interface ToolDefinition {
    name: string;
    description: string;
    permission: string;
    riskLevel: RiskLevel;
    confirmRequired: boolean;
    inputSchema: Record<string, any>;
  }

  export interface FrontendToolDefinition {
    name: string;
    description: string;
    category: 'navigation' | 'window' | 'ai' | 'communication' | 'settings';
    riskLevel: RiskLevel;
    confirmRequired: boolean;
    inputSchema: Record<string, any>;
  }

  export interface FrontendToolCall {
    id?: string;
    name: string;
    input: Record<string, any>;
  }

  export interface Plan {
    tool_name: string;
    title: string;
    description: string;
    input: Record<string, any>;
    risk_level: RiskLevel;
    confirm_required: boolean;
    confirmation_text?: string;
    interaction?: {
      choices?: Record<string, InteractionOption[]>;
      allow_custom?: boolean;
    };
    task?: DeployTask;
  }

  export interface TaskStep {
    id: string;
    title: string;
    status: 'pending' | 'running' | 'success' | 'failed';
    tool_name?: string;
    summary?: string;
  }

  export interface DeployTask {
    id: string;
    type: 'deploy';
    goal: string;
    state:
      | 'planning'
      | 'collecting'
      | 'validating'
      | 'waiting_confirm'
      | 'executing'
      | 'observing'
      | 'completed'
      | 'failed'
      | 'diagnosing';
    context: Record<string, any>;
    steps: TaskStep[];
    max_retry: number;
    retry_count: number;
    waiting_confirm?: boolean;
    result_summary?: string;
    failure_reason?: string;
  }

  export interface InteractionOption {
    code?: string;
    label: string;
    value: string | number | boolean;
  }

  export interface InteractionField {
    key: string;
    label: string;
    type: 'text' | 'textarea' | 'password' | 'number';
    required?: boolean;
    placeholder?: string;
    defaultValue?: any;
  }

  export interface InteractionBlock {
    id: string;
    type: InteractionType;
    title: string;
    description?: string;
    payload?: {
      mode?: 'collect' | 'select' | 'confirm' | 'result';
      allow_custom?: boolean;
      allow_select_all?: boolean;
      target_field?: string;
      partial_input?: Record<string, any>;
      input?: Record<string, any>;
      next_action?: 'respond' | 'confirm' | 'execute';
      risk_level?: RiskLevel;
      tool_name?: string;
      plan_title?: string;
      plan_description?: string;
      [key: string]: any;
    };
    tool_name?: string;
    input?: Record<string, any>;
    options?: InteractionOption[];
    multiple?: boolean;
    fields?: InteractionField[];
  }

  export interface Message {
    id?: string;
    role: MessageRole;
    content: string;
    status?: MessageStatus;
    error?: string;
    plan?: Plan;
    blocks?: InteractionBlock[];
  }

  export interface ChatResponse {
    conversation_id: string;
    message: string;
    plan?: Plan;
    blocks?: InteractionBlock[];
    tools: ToolDefinition[];
    frontend_tools?: FrontendToolDefinition[];
    rendered_messages?: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
    debug?: AgentDebug;
  }

  export interface AgentDebugTrace {
    llm_requests: Array<Record<string, any>>;
    llm_responses: Array<Record<string, any>>;
    tool_calls: Array<Record<string, any>>;
    tool_results: Array<Record<string, any>>;
  }

  export interface AgentDebug {
    prompts: PromptItem[];
    all_prompts: string;
    request: Record<string, any>;
    response: Record<string, any>;
    trace: AgentDebugTrace;
  }

  export interface ModelOption {
    provider: Provider;
    model: string;
    label: string;
  }

  export interface ModelConfigItem {
    id: string;
    name: string;
    provider: Provider;
    model: string;
    base_url: string;
    api_key?: string;
    options?: Record<string, any>;
    source?: 'config' | 'runtime';
    enabled?: boolean;
    createdAt?: string;
    updatedAt?: string;
  }

  export interface ModelConfigState {
    active_config_id?: string;
    configs: ModelConfigItem[];
    active?: ModelConfigItem;
  }

  export type PromptSource = 'code' | 'generated' | 'runtime';
  export type PromptLanguage = 'markdown' | 'json' | 'text';

  export interface PromptItem {
    key: string;
    title: string;
    description: string;
    category: string;
    source: PromptSource;
    language: PromptLanguage;
    content: string;
    defaultContent: string;
    overridden: boolean;
    updatedAt?: string;
    variables?: string[];
  }

  export interface PromptImportResponse {
    success: boolean;
    imported: number;
    prompts: PromptItem[];
  }
}
