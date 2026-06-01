/* eslint-disable no-unused-vars */
import router from '@/router';
import { componentMap, getPageByComponent, getPageByPath } from '@/utils/pageMapping';
import { useRoutesStore } from '@/stores/routes';
import { useWindowManagerStore } from '@/stores/windowManager';
import { windowCommunication } from '@/utils/windowCommunication';
import type { AiAgent } from '@/types/ai';

export type FrontendToolInput = Record<string, unknown>;
type StringHandler = (...args: [string]) => void;
type BooleanHandler = (...args: [boolean]) => void;
type FrontendAiToolExecutor = (
  ...args: [FrontendToolInput, FrontendAiToolContext]
) => Promise<FrontendToolInput> | FrontendToolInput;

export interface FrontendAiToolContext {
  openAiPanel(): void;
  closeAiPanel(): void;
  newAiConversation(): void;
  switchAiConversation: StringHandler;
  deleteAiConversation: StringHandler;
  setAiDebugMode: BooleanHandler;
  cancelAiExecution(): void;
}

export interface FrontendAiToolDefinition {
  name: string;
  description: string;
  category: 'navigation' | 'window' | 'ai' | 'communication' | 'settings';
  riskLevel: AiAgent.RiskLevel;
  confirmRequired: boolean;
  inputSchema: Record<string, unknown>;
  execute: FrontendAiToolExecutor;
}

const objectSchema = (properties: Record<string, unknown>, required: string[] = []) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
});

const asObject = (value: unknown): FrontendToolInput => {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as FrontendToolInput) : {};
};

const pagePathByComponent = (component?: string) => {
  if (!component) return undefined;
  const page = getPageByComponent(component);
  if (page) return page.path;
  return Object.entries(componentMap).find(([, key]) => key === component)?.[0];
};

const navigateTo = async (input: FrontendToolInput) => {
  const path = input.path || pagePathByComponent(String(input.component || input.componentKey || ''));
  if (!path) return { success: false, message: '未找到可跳转的页面' };
  await router.push(String(path));
  const page = getPageByPath(String(path));
  return { success: true, path, title: page?.title };
};

const openDetailWindow = async (input: FrontendToolInput) => {
  const windowManager = useWindowManagerStore();
  const component = String(input.component || input.componentKey || '');
  if (!component) return { success: false, message: '缺少详情窗口组件 component' };
  const result = await windowManager.openDetailWindow({
    windowId: String(input.windowId || `${component}-${input.id || Date.now()}`),
    component,
    title: String(input.title || component),
    params: asObject(input.params),
  });
  return { ...result, component };
};

const fixedNavigateTool = (name: string, description: string, path: string): FrontendAiToolDefinition => ({
  name,
  description,
  category: 'navigation',
  riskLevel: 'low',
  confirmRequired: false,
  inputSchema: objectSchema({}),
  execute: () => navigateTo({ path }),
});

const fixedWindowTool = (
  name: string,
  description: string,
  component: string,
  title: string
): FrontendAiToolDefinition => ({
  name,
  description,
  category: 'window',
  riskLevel: 'low',
  confirmRequired: false,
  inputSchema: objectSchema({
    id: { type: 'number', description: '业务对象 ID，可选' },
    params: { type: 'object', description: '传给窗口组件的参数' },
  }),
  execute: input =>
    openDetailWindow({
      component,
      title,
      windowId: String(input.windowId || `${component}-${input.id || 'create'}`),
      params: {
        ...asObject(input.params),
        ...(input.id ? { id: input.id } : {}),
      },
    }),
});

export const FRONTEND_AI_TOOLS: FrontendAiToolDefinition[] = [
  {
    name: 'frontend_navigate_page',
    description: '在主窗口跳转到指定页面，支持 path 或 componentKey。',
    category: 'navigation',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema({
      path: { type: 'string', description: '页面路径，如 /project' },
      componentKey: { type: 'string', description: '页面组件 key，如 project-manage' },
    }),
    execute: navigateTo,
  },
  fixedNavigateTool('frontend_open_home', '打开首页。', '/home'),
  fixedNavigateTool('frontend_open_project_manage', '打开项目管理页面。', '/project'),
  fixedNavigateTool('frontend_open_project_v2_manage', '打开项目管理 v2 页面。', '/projectV2'),
  fixedNavigateTool('frontend_open_cloud_build', '打开云打包页面，也叫云端构建和打包服务。', '/cloudBuild'),
  fixedNavigateTool('frontend_open_quick_deploy', '打开快速部署页面。', '/quickDeploy'),
  fixedNavigateTool('frontend_open_cloud_host', '打开云主机管理页面，不是云打包页面。', '/cloudHost'),
  fixedNavigateTool('frontend_open_security_group', '打开安全组管理页面。', '/security'),
  fixedNavigateTool('frontend_open_registry_management', '打开镜像仓库页面。', '/registryManagement'),
  fixedNavigateTool('frontend_open_script_manage', '打开脚本管理页面。', '/script'),
  fixedNavigateTool('frontend_open_task_manage', '打开脚本任务管理页面。', '/task'),
  fixedNavigateTool('frontend_open_audit_log', '打开审计日志页面。', '/auditLog'),
  fixedNavigateTool('frontend_open_log_manage', '打开日志管理页面。', '/log'),
  {
    name: 'frontend_open_detail_window',
    description: '打开指定 componentKey 的详情窗口。',
    category: 'window',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema(
      {
        component: { type: 'string', description: '详情窗口组件 key' },
        windowId: { type: 'string', description: '窗口 ID，可用于复用窗口' },
        title: { type: 'string', description: '窗口标题' },
        params: { type: 'object', description: '窗口参数' },
      },
      ['component']
    ),
    execute: openDetailWindow,
  },
  fixedWindowTool('frontend_open_project_create_window', '只打开项目创建窗口，不创建项目数据；用户要求创建项目时应调用后端 create_project。', 'project-create', '创建项目'),
  fixedWindowTool('frontend_open_project_v2_create_window', '只打开项目 v2 创建窗口，不创建项目数据；用户要求创建项目时应调用后端 create_project。', 'project-v2-create', '创建项目'),
  fixedWindowTool(
    'frontend_open_script_create_window',
    '只打开脚本创建窗口，不创建脚本数据；用户要求新建脚本时应调用后端 create_script。',
    'script-create',
    '创建脚本'
  ),
  fixedWindowTool('frontend_open_script_edit_window', '打开脚本编辑窗口。', 'script-edit', '编辑脚本'),
  fixedWindowTool('frontend_open_cloud_host_create_window', '只打开云主机创建窗口，不创建服务器或云主机数据；用户要求创建服务器/主机时应调用后端 create_host。', 'cloud-host-create', '创建云主机'),
  fixedWindowTool(
    'frontend_open_quick_deploy_create_window',
    '只打开快速部署创建窗口，不创建服务或部署数据；用户要求创建服务时应优先调用后端 create_release_service。',
    'quick-deploy-create',
    '快速部署'
  ),
  fixedWindowTool('frontend_open_log_window', '打开日志窗口。', 'log-window', '日志窗口'),
  fixedWindowTool('frontend_open_download_window', '打开下载窗口。', 'download-window', '下载窗口'),
  {
    name: 'frontend_reopen_recent_window',
    description: '重新打开最近使用过的详情窗口。',
    category: 'window',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema({ index: { type: 'number', description: '最近窗口序号，从 0 开始' } }),
    execute: async input => {
      const windowManager = useWindowManagerStore();
      const record = windowManager.getRecentWindows()[Number(input.index || 0)];
      if (!record) return { success: false, message: '没有找到最近窗口记录' };
      const result = await windowManager.reopenWindow(record);
      return { ...result };
    },
  },
  {
    name: 'frontend_open_ai_panel',
    description: '打开 AI 助手面板。',
    category: 'ai',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema({}),
    execute: (_input, context) => {
      context.openAiPanel();
      return { success: true };
    },
  },
  {
    name: 'frontend_close_ai_panel',
    description: '关闭 AI 助手面板。',
    category: 'ai',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema({}),
    execute: (_input, context) => {
      context.closeAiPanel();
      return { success: true };
    },
  },
  {
    name: 'frontend_new_ai_conversation',
    description: '新建 AI 会话。',
    category: 'ai',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema({}),
    execute: (_input, context) => {
      context.newAiConversation();
      return { success: true };
    },
  },
  {
    name: 'frontend_switch_ai_conversation',
    description: '切换 AI 会话。',
    category: 'ai',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema({ id: { type: 'string', description: '会话 ID' } }, ['id']),
    execute: (input, context) => {
      context.switchAiConversation(String(input.id));
      return { success: true };
    },
  },
  {
    name: 'frontend_delete_ai_conversation',
    description: '删除 AI 会话。',
    category: 'ai',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema({ id: { type: 'string', description: '会话 ID' } }, ['id']),
    execute: (input, context) => {
      context.deleteAiConversation(String(input.id));
      return { success: true };
    },
  },
  {
    name: 'frontend_set_ai_debug_mode',
    description: '开启或关闭 AI 调试模式。',
    category: 'ai',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema({ enabled: { type: 'boolean', description: '是否开启调试模式' } }, ['enabled']),
    execute: (input, context) => {
      context.setAiDebugMode(Boolean(input.enabled));
      return { success: true, enabled: Boolean(input.enabled) };
    },
  },
  {
    name: 'frontend_cancel_ai_execution',
    description: '中止当前 AI 工具执行。',
    category: 'ai',
    riskLevel: 'medium',
    confirmRequired: true,
    inputSchema: objectSchema({}),
    execute: (_input, context) => {
      context.cancelAiExecution();
      return { success: true };
    },
  },
  {
    name: 'frontend_refresh_component',
    description: '通知指定窗口或主窗口刷新指定列表。',
    category: 'communication',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema(
      {
        targetWindowId: { type: 'string', description: '目标窗口 ID，默认 main' },
        operation: { type: 'string', description: '刷新操作名称' },
        data: { type: 'object', description: '附加数据' },
      },
      ['operation']
    ),
    execute: input => {
      windowCommunication.sendOperationComplete(
        String(input.targetWindowId || 'main'),
        String(input.operation),
        true,
        input.data
      );
      return { success: true };
    },
  },
  {
    name: 'frontend_send_operation_complete',
    description: '广播操作完成事件给指定窗口。',
    category: 'communication',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema(
      {
        targetWindowId: { type: 'string' },
        operation: { type: 'string' },
        success: { type: 'boolean' },
        data: { type: 'object' },
      },
      ['targetWindowId', 'operation']
    ),
    execute: input => {
      windowCommunication.sendOperationComplete(
        String(input.targetWindowId),
        String(input.operation),
        input.success !== false,
        input.data
      );
      return { success: true };
    },
  },
  {
    name: 'frontend_focus_or_open_component_window',
    description: '优先复用指定 windowId 打开组件窗口。',
    category: 'window',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema(
      {
        component: { type: 'string' },
        windowId: { type: 'string' },
        title: { type: 'string' },
        params: { type: 'object' },
      },
      ['component', 'windowId']
    ),
    execute: openDetailWindow,
  },
  {
    name: 'frontend_list_routes',
    description: '列出当前前端 API 线路。',
    category: 'settings',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema({}),
    execute: () => {
      const routesStore = useRoutesStore();
      routesStore.initRoutes();
      return { success: true, routes: routesStore.routes };
    },
  },
  {
    name: 'frontend_switch_route',
    description: '切换前端 API 线路，可能影响后续请求。',
    category: 'settings',
    riskLevel: 'medium',
    confirmRequired: true,
    inputSchema: objectSchema({ routeId: { type: 'string', description: '线路 ID' } }, ['routeId']),
    execute: input => {
      const routesStore = useRoutesStore();
      routesStore.initRoutes();
      const route = routesStore.switchRoute(String(input.routeId));
      return route ? { success: true, route } : { success: false, message: '未找到线路' };
    },
  },
  {
    name: 'frontend_open_settings',
    description: '打开设置入口。',
    category: 'settings',
    riskLevel: 'low',
    confirmRequired: false,
    inputSchema: objectSchema({ tab: { type: 'string', description: '设置页签，可选' } }),
    execute: input => {
      const settingsTrigger = document.querySelector<HTMLElement>('[title="设置"]');
      if (!settingsTrigger) return { success: false, message: '未找到设置入口' };
      settingsTrigger.click();
      return { success: true, tab: input.tab };
    },
  },
];

export const getFrontendAiTool = (name: string) => FRONTEND_AI_TOOLS.find(tool => tool.name === name);
