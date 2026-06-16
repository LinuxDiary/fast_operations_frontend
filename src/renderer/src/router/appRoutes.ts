import type { RouteRecordRaw } from 'vue-router';

import RouteView from '@/components/layout/RouteView.vue';

/**
 * 单一来源路由配置：
 * - 路由跳转：router/index.ts 直接使用这里的 routes
 * - 菜单生成：stores/menu.ts 从这里生成树（meta.title/icon/hideInMenu）
 * - 页面映射：utils/pageMapping.ts 从这里生成 componentMap / dynamicComponentMap / availablePages
 */
export type AppRouteMeta = {
  title?: string;
  icon?: string;
  description?: string;
  hideInMenu?: boolean;
  requiresAuth?: boolean;
  /** 供详情窗口/组件映射使用的 key（原 pageMapping.componentMap/dynamicComponentMap 的 key） */
  componentKey?: string;
};

export type AppRouteRecord = Omit<RouteRecordRaw, 'meta' | 'children'> & {
  meta?: AppRouteMeta;
  children?: AppRouteRecord[];
};

export const appRoutes: AppRouteRecord[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/login/index.vue'),
    meta: { title: '登录', hideInMenu: true },
  },
  {
    path: '/shell',
    name: 'shell',
    component: () => import('@/views/shell/index.vue'),
    meta: { title: 'SSH终端', hideInMenu: true, requiresAuth: false },
  },
  {
    path: '/initialization',
    name: 'initialization',
    component: () => import('@/components/InitializationWindow/index.vue'),
    meta: { title: '服务器初始化', hideInMenu: true, requiresAuth: false },
  },
  {
    path: '/detail',
    name: 'detail',
    component: () => import('@/views/detail/index.vue'),
    meta: { title: '详情窗口', hideInMenu: true, requiresAuth: false },
  },
  {
    path: '/',
    // ⚠️ 必须使用动态 import，避免与 pageMapping/layout 的循环依赖导致 TDZ 报错
    // appRoutes -> layout -> pageMapping -> appRoutes
    component: () => import('@/components/layout/index.vue'),
    redirect: '/home',
    children: [
      // 顶部一级：与 menu.ts 结构一致
      {
        path: '/home',
        name: 'home',
        component: () => import('@/views/home/index.vue'),
        meta: { title: '首页', icon: 'menu-home', componentKey: 'home', description: '系统首页和快捷访问' },
      },
      {
        path: '/serverManage',
        name: 'serverManage',
        component: () => import('@/views/server/index.vue'),
        meta: {
          title: '服务器管理',
          icon: 'server',
          componentKey: 'server-manage',
          description: '管理和监控服务器状态',
        },
      },

      // 项目管理组
      {
        path: '/projectManage',
        name: 'projectManage',
        component: RouteView,
        redirect: '/project',
        meta: { title: '项目管理', icon: 'project' },
        children: [
          {
            path: '/project',
            name: 'project',
            component: () => import('@/views/project/index.vue'),
            meta: { title: '项目管理', icon: 'project', componentKey: 'project-manage', description: '创建和管理项目' },
          },
          {
            path: '/projectV2',
            name: 'projectV2',
            component: () => import('@/views/projectV2/index.vue'),
            meta: {
              title: '项目管理v2',
              icon: 'project',
              componentKey: 'project-manage-v2',
              description: '带 Git 仓库的项目管理',
            },
          },
          {
            path: '/projectV3',
            name: 'projectV3',
            component: () => import('@/views/projectV3/index.vue'),
            meta: {
              title: '项目v3',
              icon: 'project',
              componentKey: 'project-v3',
              description: '基于流水线模板的项目管理和执行',
            },
          },
          {
            path: '/cloudBuild',
            name: 'cloudBuild',
            component: () => import('@/views/cloud/builderManager/index.vue'),
            meta: {
              title: '云打包',
              icon: 'cloud-build',
              componentKey: 'cloud-build',
              description: '云端构建和打包服务',
            },
          },
          {
            path: '/quickDeploy',
            name: 'quickDeploy',
            component: () => import('@/views/quickDeploy/index.vue'),
            meta: { title: '快速部署', icon: 'deploy', componentKey: 'quick-deploy', description: '一键快速部署项目' },
          },
          // 路由存在但不在菜单（原 menu.ts 注释项）
          {
            path: '/template',
            name: 'template',
            component: () => import('@/views/templateManagement/index.vue'),
            meta: {
              title: '模板管理',
              icon: 'template',
              hideInMenu: true,
              componentKey: 'template-manage',
              description: '管理项目模板和配置',
            },
          },
        ],
      },

      // 云服务管理组
      {
        path: '/cloudHostManage',
        name: 'cloudHostManage',
        component: RouteView,
        redirect: '/cloudHost',
        meta: { title: '云服务管理', icon: 'cloud-server' },
        children: [
          {
            path: '/cloudHost',
            name: 'cloudHost',
            component: () => import('@/views/cloud/host/index.vue'),
            meta: {
              title: '云主机管理',
              icon: 'cloud-serve',
              componentKey: 'cloud-host',
              description: '管理云主机实例和配置',
            },
          },
          {
            path: '/cloudeHostTemplate',
            name: 'cloudeHostTemplate',
            component: () => import('@/views/cloud/hostTemplate/index.vue'),
            meta: {
              title: '开机模板',
              icon: 'host-template',
              componentKey: 'cloud-host-template',
              description: '管理云主机开机模板',
            },
          },
          {
            path: '/security',
            name: 'security',
            component: () => import('@/views/securityGroupManagement/index.vue'),
            meta: {
              title: '安全组管理',
              icon: 'security',
              componentKey: 'security-manage',
              description: '配置和管理安全组规则',
            },
          },
          {
            path: '/cloudDns',
            name: 'cloudDns',
            component: () => import('@/views/cloud/dns/index.vue'),
            meta: { title: '域名解析', icon: 'dns', componentKey: 'cloud-dns', description: '管理域名解析配置' },
          },
          {
            path: '/cloudDnsTemplate',
            name: 'cloudDnsTemplate',
            component: () => import('@/views/cloud/dnsTemplate/index.vue'),
            meta: { title: 'WAF模板管理', icon: 'dns', componentKey: 'cloud-dns-template', description: '管理WAF模板' },
          },
          {
            path: '/startTask',
            name: 'startTask',
            component: () => import('@/views/startTaskManagement/index.vue'),
            meta: {
              title: '开机任务管理',
              icon: 'start-task',
              componentKey: 'start-task',
              description: '配置开机自动执行任务',
            },
          },
          {
            path: '/k8sManagement',
            name: 'k8sManagement',
            component: () => import('@/views/k8sManagement/index.vue'),
            meta: { title: 'K8s管理', icon: 'start-task', componentKey: 'k8s-management', description: '管理K8s集群' },
          },
          {
            path: '/cloudMonitor',
            name: 'cloudMonitor',
            component: () => import('@/views/cloud/monitor/index.vue'),
            meta: {
              title: '云主机监控',
              icon: 'monitor',
              componentKey: 'cloud-monitor',
              description: '实时监控云主机指标并管理告警规则',
            },
          },
          {
            path: '/cloudWorkers',
            name: 'cloudWorkers',
            component: () => import('@/views/cloud/workers/index.vue'),
            meta: {
              title: 'Workers & Pages',
              icon: 'cloud-serve',
              componentKey: 'cloud-workers',
              description: '管理 Cloudflare Workers 和 Pages',
            },
          },
          {
            path: '/amplify',
            name: 'amplify',
            component: () => import('@/views/cloud/amplify/index.vue'),
            meta: {
              title: 'AWS Amplify',
              icon: 'cloud-serve',
              componentKey: 'amplify',
              description: '管理 AWS Amplify 应用程序',
            },
          },
          {
            path: '/marketPublish',
            name: 'marketPublish',
            component: () => import('@/views/marketPublish/index.vue'),
            meta: {
              title: '商城发布',
              icon: 'cloud-serve',
              componentKey: 'market-publish',
              description: '管理应用商城发布',
            },
          },
        ],
      },

      // 脚本/任务管理组
      {
        path: '/taskManage',
        name: 'taskManage',
        component: RouteView,
        redirect: '/script',
        meta: { title: '脚本/任务管理', icon: 'script-task' },
        children: [
          {
            path: '/script',
            name: 'script',
            component: () => import('@/views/scriptManagement/index.vue'),
            meta: { title: '脚本管理', icon: 'script', componentKey: 'script-manage', description: '编写和执行脚本' },
          },
          {
            path: '/cron-job-management',
            name: 'cronJobManagement',
            component: () => import('@/views/cronJobManagement/index.vue'),
            meta: {
              title: '定时任务管理',
              icon: 'cron',
              componentKey: 'cron-job-management',
              description: '配置和管理定时任务',
            },
          },
          {
            path: '/task',
            name: 'task',
            component: () => import('@/views/taskManagement/index.vue'),
            meta: { title: '脚本任务管理', icon: 'task', componentKey: 'task-manage', description: '管理脚本执行任务' },
          },
        ],
      },

      // 云平台管理组
      {
        path: '/cloudPlatform',
        name: 'cloudPlatform',
        component: RouteView,
        redirect: '/account',
        meta: { title: '云平台管理', icon: 'cloudManage' },
        children: [
          {
            path: '/account',
            name: 'account',
            component: () => import('@/views/accountManagement/index.vue'),
            meta: {
              title: '云平台账号管理',
              icon: 'cloud-account',
              componentKey: 'account-manage',
              description: '管理云平台账户信息',
            },
          },
          {
            path: '/cloudStorage',
            name: 'cloudStorage',
            component: () => import('@/views/cloudStorage/index.vue'),
            meta: {
              title: '云存储管理',
              icon: 'storage',
              componentKey: 'cloud-storage',
              description: '管理 S3 云存储文件',
            },
          },
          {
            path: '/key',
            name: 'key',
            component: () => import('@/views/keyManagement/index.vue'),
            meta: { title: 'aws密钥管理', icon: 'key', componentKey: 'key-manage', description: '管理AWS访问密钥' },
          },
          {
            path: '/internalNetworkManagement',
            name: 'internalNetworkManagement',
            component: () => import('@/views/internalNetworkManagement/index.vue'),
            meta: {
              title: '内网管理',
              icon: 'internal',
              componentKey: 'internal-network-management',
              description: '管理内网配置和连接',
            },
          },
          {
            path: '/awsStatementAnalyze',
            name: 'awsStatementAnalyze',
            component: () => import('@/views/awsStatementAnalyze/index.vue'),
            meta: {
              title: 'aws账单分析',
              icon: 'order',
              componentKey: 'aws-statement-analyze',
              description: '分析AWS账户账单信息',
            },
          },
          {
            path: '/awsStatement',
            name: 'awsStatement',
            component: () => import('@/views/awsStatement/index.vue'),
            meta: {
              title: 'aws账户账单',
              icon: 'order',
              hideInMenu: true,
              componentKey: 'aws-statement',
              description: '查看AWS账户账单信息',
            },
          },
        ],
      },

      // 系统管理组
      {
        path: '/system',
        name: 'system',
        component: RouteView,
        redirect: '/integration',
        meta: { title: '系统管理', icon: 'system' },
        children: [
          {
            path: '/integration',
            name: 'integration',
            component: () => import('@/views/integrationManagement/index.vue'),
            meta: {
              title: '集成服务管理',
              icon: 'integration',
              componentKey: 'integration-manage',
              description: '管理第三方服务集成',
            },
          },
          {
            path: '/aiPromptDebug',
            name: 'aiPromptDebug',
            component: () => import('@/views/aiPromptDebug/index.vue'),
            meta: {
              title: '提示词调试',
              icon: 'admin',
              componentKey: 'ai-prompt-debug',
              description: '调试和热更新 AI 助手提示词',
            },
          },
          {
            path: '/workOrder',
            name: 'workOrder',
            component: () => import('@/views/workOrder/index.vue'),
            meta: {
              title: '工单模块管理',
              icon: 'order',
              componentKey: 'work-order',
              description: '处理和跟踪工单流程',
            },
          },
          {
            path: '/userManagement',
            name: 'userManagement',
            component: () => import('@/views/userManagement/index.vue'),
            meta: {
              title: '用户管理',
              icon: 'user',
              componentKey: 'user-management',
              description: '管理系统用户和权限',
            },
          },
          {
            path: '/adminManagement',
            name: 'adminManagement',
            component: () => import('@/views/adminManagement/index.vue'),
            meta: {
              title: '管理员管理',
              icon: 'admin',
              componentKey: 'admin-management',
              description: '管理系统管理员账户',
            },
          },
          {
            path: '/resource',
            name: 'resource',
            component: () => import('@/views/resourceManagement/index.vue'),
            meta: {
              title: '资源管理',
              icon: 'resource',
              componentKey: 'resource-manage',
              description: '管理系统资源和配额',
            },
          },
          {
            path: '/roleManagement',
            name: 'roleManagement',
            component: () => import('@/views/roleManagement/index.vue'),
            meta: { title: '角色管理', icon: 'user', componentKey: 'role-management', description: '管理系统用户角色' },
          },
          {
            path: '/permissionManagement',
            name: 'permissionManagement',
            component: () => import('@/views/permissionManagement/index.vue'),
            meta: {
              title: '权限管理',
              icon: 'admin',
              componentKey: 'permission-management',
              description: '管理系统用户权限',
            },
          },
          {
            path: '/auditLog',
            name: 'auditLog',
            component: () => import('@/views/auditLog/index.vue'),
            meta: { title: '审计日志', icon: 'log', componentKey: 'audit-log', description: '查看系统操作审计日志' },
          },
          {
            path: '/log',
            name: 'log',
            component: () => import('@/views/logList/index.vue'),
            meta: { title: '日志管理', icon: 'log', componentKey: 'log-manage', description: '查看和分析系统日志' },
          },
          {
            path: '/registryManagement',
            name: 'registryManagement',
            component: () => import('@/views/registryManagement/index.vue'),
            meta: {
              title: '镜像仓库',
              icon: 'log',
              componentKey: 'registry-management',
              description: '管理 Docker Registry 镜像仓库',
            },
          },
          {
            path: '/proxyBrowser',
            name: 'proxyBrowser',
            component: () => import('@/views/proxyBrowser/index.vue'),
            meta: {
              title: '代理浏览器',
              icon: 'cloud-serve',
              componentKey: 'proxy-browser',
              description: '通过后端正向代理访问网络',
            },
          },

          {
            path: '/manual',
            name: 'manual',
            component: () => import('@/views/manual/index.vue'),
            meta: {
              title: '使用说明',
              icon: 'guid',
              hideInMenu: true,
              componentKey: 'manual',
              description: '系统使用手册',
            },
          },
          {
            path: '/rustFs',
            name: 'rustFs',
            component: () => import('@/views/rustFs/index.vue'),
            meta: {
              title: 'rustFs管理',
              icon: 'log',
              hideInMenu: true,
              componentKey: 'rust-fs',
              description: '文件系统管理',
            },
          },
          {
            path: '/pushManagement',
            name: 'pushManagement',
            component: () => import('@/views/pushManagement/index.vue'),
            meta: { title: '推送服务配置', icon: 'push-server', hideInMenu: true, componentKey: 'push-management' },
          },
          {
            path: '/pushNotice',
            name: 'pushNotice',
            component: () => import('@/views/pushNotice/index.vue'),
            meta: { title: '推送通知配置', icon: 'push', hideInMenu: true, componentKey: 'push-notice' },
          },
          {
            path: '/version',
            name: 'version',
            component: () => import('@/views/versionManagement/index.vue'),
            meta: { title: '版本管理', icon: 'version', hideInMenu: true, componentKey: 'version-manage' },
          },
        ],
      },

      // 404
      {
        path: '/404',
        name: 'NotFound',
        component: () => import('@/views/404/index.vue'),
        meta: { title: '页面未找到', hideInMenu: true },
      },
    ],
  },
  // 404页面路由 - 必须放在最后
  { path: '/:pathMatch(.*)*', redirect: '/404', meta: { hideInMenu: true } },
];

/**
 * 仅按 layout（path:'/'）children 这棵树做 pages 权限裁剪
 * - pages 里存的是允许访问的 path 数组
 * - 仅隐藏没有权限的节点；父节点无权限但子节点有权限时，父节点保留（避免子节点丢失）
 * - 其它非 layout 路由（/login、/shell 等）不参与 pages 权限判断
 */
export function buildAuthorizedAppRoutes(pages: string[] | undefined | null): AppRouteRecord[] {
  const allowed = buildAllowedPageSet(pages);
  const list = appRoutes as AppRouteRecord[];

  const cloneWith = (r: AppRouteRecord, children?: AppRouteRecord[]): AppRouteRecord => {
    const next: AppRouteRecord = { ...r };
    if (children) next.children = children;
    else delete next.children;
    return next;
  };

  const filterNode = (r: AppRouteRecord): AppRouteRecord | null => {
    const kids = Array.isArray(r.children) ? (r.children.map(filterNode).filter(Boolean) as AppRouteRecord[]) : [];
    const keepSelf = allowed.has(String(r.path));
    if (keepSelf || kids.length) return cloneWith(r, kids.length ? kids : undefined);
    return null;
  };

  return list.map(r => {
    if (r.path !== '/') return r;
    const roots = Array.isArray(r.children) ? (r.children.map(filterNode).filter(Boolean) as AppRouteRecord[]) : [];
    return cloneWith(r, roots);
  });
}

export function buildAllowedPageSet(pages: string[] | undefined | null): Set<string> {
  const allowed = new Set((pages || []).map(p => String(p)));
  // 首页永远显示（菜单与默认入口），不受 pages 控制
  allowed.add('/home');
  // 项目 v3 是项目管理 v2 的流水线化入口；后端 pages 未更新前沿用 v2 菜单权限展示。
  if (allowed.has('/projectV2')) allowed.add('/projectV3');
  return allowed;
}

export function getLayoutRoutePaths(routes: AppRouteRecord[] = appRoutes): string[] {
  const layout = routes.find(r => r.path === '/');
  const roots = (layout?.children || []) as AppRouteRecord[];
  const out: string[] = [];
  const walk = (nodes: AppRouteRecord[]) => {
    for (const n of nodes) {
      if (n?.path) out.push(String(n.path));
      if (Array.isArray(n.children) && n.children.length) walk(n.children);
    }
  };
  walk(roots);
  return out;
}

/**
 * 详情窗口可加载的“非菜单组件”也注册到 routes 里（满足“映射能从 routes 找到”的要求）
 * 注意：这些路径不用于正常导航，仅作为组件注册表。
 */
export const detailComponentRoutes: AppRouteRecord[] = [
  {
    path: '/__detail/project-detail',
    name: 'detailProject',
    component: () => import('@/views/project/detail.vue'),
    meta: { hideInMenu: true, componentKey: 'project-detail' },
  },
  {
    path: '/__detail/script-create',
    name: 'detailScriptCreate',
    component: () => import('@/views/scriptManagement/edit.vue'),
    meta: { hideInMenu: true, componentKey: 'script-create' },
  },
  {
    path: '/__detail/script-edit',
    name: 'detailScriptEdit',
    component: () => import('@/views/scriptManagement/edit.vue'),
    meta: { hideInMenu: true, componentKey: 'script-edit' },
  },
  {
    path: '/__detail/project-create',
    name: 'detailProjectCreate',
    component: () => import('@/views/templateManagement/editTemplate.vue'),
    meta: { hideInMenu: true, componentKey: 'project-create' },
  },
  {
    path: '/__detail/project-v2-create',
    name: 'detailProjectV2Create',
    component: () => import('@/views/projectV2/components/EditWindow.vue'),
    meta: { hideInMenu: true, componentKey: 'project-v2-create' },
  },
  {
    path: '/__detail/quick-deploy-create',
    name: 'detailQuickDeployCreate',
    component: () => import('@/views/quickDeploy/DeployWindow.vue'),
    meta: { hideInMenu: true, componentKey: 'quick-deploy-create' },
  },
  {
    path: '/__detail/cloud-host-create',
    name: 'detailCloudHostCreate',
    component: () => import('@/views/cloud/host/edit.vue'),
    meta: { hideInMenu: true, componentKey: 'cloud-host-create' },
  },
  {
    path: '/__detail/log-drawer',
    name: 'detailLogDrawer',
    component: () => import('@/components/logDrawer/index.vue'),
    meta: { hideInMenu: true, componentKey: 'log-drawer' },
  },
  {
    path: '/__detail/log-window',
    name: 'detailLogWindow',
    component: () => import('@/views/logWindow/index.vue'),
    meta: { hideInMenu: true, componentKey: 'log-window' },
  },
  {
    path: '/__detail/download-window',
    name: 'detailDownloadWindow',
    component: () => import('@/views/downloadWindow/index.vue'),
    meta: { hideInMenu: true, componentKey: 'download-window' },
  },
  {
    path: '/__detail/project-logs',
    name: 'detailProjectLogs',
    component: () => import('@/views/project/components/projectLogList.vue'),
    meta: { hideInMenu: true, componentKey: 'project-logs' },
  },
];
