/**
 * 页面映射配置
 * 统一管理系统中所有可用页面的配置信息
 */

// 页面信息接口
interface PageInfo {
  path: string;
  title: string;
  component: string;
  icon: string;
  description: string;
}

// 可用页面列表
export const availablePages: PageInfo[] = [
  {
    path: '/serverManage',
    title: '服务器管理',
    component: 'server-manage',
    icon: 'server',
    description: '管理和监控服务器状态',
  },
  { path: '/project', title: '项目管理', component: 'project-manage', icon: 'project', description: '创建和管理项目' },
  // {
  //   path: '/template',
  //   title: '模板管理',
  //   component: 'template-manage',
  //   icon: 'template',
  //   description: '管理项目模板和配置',
  // },
  {
    path: '/cloudBuild',
    title: '云打包',
    component: 'cloud-build',
    icon: 'cloud-build',
    description: '云端构建和打包服务',
  },
  {
    path: '/cloudHost',
    title: '云主机管理',
    component: 'cloud-host',
    icon: 'cloud-serve',
    description: '管理云主机实例和配置',
  },
  {
    path: '/cloudeHostTemplate',
    title: '开机模板',
    component: 'cloud-host-template',
    icon: 'host-template',
    description: '管理云主机开机模板',
  },
  {
    path: '/security',
    title: '安全组管理',
    component: 'security-manage',
    icon: 'security',
    description: '配置和管理安全组规则',
  },
  { path: '/cloudDns', title: '域名解析', component: 'cloud-dns', icon: 'dns', description: '管理域名解析配置' },
  {
    path: '/startTask',
    title: '开机任务管理',
    component: 'start-task',
    icon: 'start-task',
    description: '配置开机自动执行任务',
  },
  // { path: '/awsStatement', title: 'aws账户账单', component: 'cloud-awsStatement', icon: 'order', description: '查看AWS账户账单信息' },
  {
    path: '/script',
    title: '脚本管理',
    component: 'script-manage',
    icon: 'script',
    description: '编写和执行脚本',
  },
  {
    path: '/cron-job-management',
    title: '定时任务管理',
    component: 'cron-job-management',
    icon: 'cron',
    description: '配置和管理定时任务',
  },
  { path: '/task', title: '脚本任务管理', component: 'task-manage', icon: 'task', description: '管理脚本执行任务' },
  {
    path: '/account',
    title: '云平台账户管理',
    component: 'account-manage',
    icon: 'cloud-account',
    description: '管理云平台账户信息',
  },
  { path: '/key', title: 'aws密钥管理', component: 'key-manage', icon: 'key', description: '管理AWS访问密钥' },
  {
    path: '/internalNetworkManagement',
    title: '内网管理',
    component: 'internal-network-management',
    icon: 'internal',
    description: '管理内网配置和连接',
  },
  {
    path: '/awsStatementAnalyze',
    title: 'aws账单分析',
    component: 'aws-statement-analyze',
    icon: 'order',
    description: '分析AWS账户账单信息',
  },
  {
    path: '/integration',
    title: '集成服务管理',
    component: 'integration-manage',
    icon: 'integration',
    description: '管理第三方服务集成',
  },
  { path: '/workOrder', title: '工单管理', component: 'work-order', icon: 'order', description: '处理和跟踪工单流程' },
  {
    path: '/userManagement',
    title: '用户管理',
    component: 'user-management',
    icon: 'user',
    description: '管理系统用户和权限',
  },
  {
    path: '/adminManagement',
    title: '管理员管理',
    component: 'admin-management',
    icon: 'admin',
    description: '管理系统管理员账户',
  },
  {
    path: '/resource',
    title: '资源管理',
    component: 'resource-manage',
    icon: 'resource',
    description: '管理系统资源和配额',
  },
  {
    path: '/roleManagement',
    title: '角色管理',
    component: 'role-management',
    icon: 'user',
    description: '管理系统用户角色',
  },
  {
    path: '/permissionManagement',
    title: '权限管理',
    component: 'permission-management',
    icon: 'admin',
    description: '管理系统用户权限',
  },
  {
    path: '/auditLog',
    title: '审计日志',
    component: 'audit-log',
    icon: 'log',
    description: '查看系统操作审计日志',
  },
  // {
  //   path: '/version',
  //   title: '版本管理',
  //   component: 'version-manage',
  //   icon: 'version',
  //   description: '管理系统版本和更新',
  // },
  { path: '/log', title: '日志管理', component: 'log-manage', icon: 'log', description: '查看和分析系统日志' },
];

// 根据路径获取页面信息
export const getPageByPath = (path: string): PageInfo | undefined => {
  return availablePages.find(page => page.path === path);
};

// 根据组件名获取页面信息
export const getPageByComponent = (component: string): PageInfo | undefined => {
  return availablePages.find(page => page.component === component);
};

// 获取所有页面路径
export const getAllPaths = (): string[] => {
  return availablePages.map(page => page.path);
};

// 获取所有页面标题
export const getAllTitles = (): string[] => {
  return availablePages.map(page => page.title);
};

// 路径到组件名的映射
export const componentMap: Record<string, string> = {
  '/home': 'home',
  '/serverManage': 'server-manage',
  '/project': 'project-manage',
  // '/template': 'template-manage',
  '/cloudBuild': 'cloud-build',
  '/cloudHost': 'cloud-host',
  '/cloudeHostTemplate': 'cloud-host-template',
  '/cloudSecurity': 'security-manage',
  '/security': 'security-manage',
  '/cloudDns': 'cloud-dns',
  '/startTask': 'start-task',
  '/awsStatement': 'aws-statement',
  '/script': 'script-manage',
  '/cron-job-management': 'cron-job-management',
  '/task': 'task-manage',
  '/account': 'account-manage',
  '/key': 'key-manage',
  '/internalNetworkManagement': 'internal-network-management',
  '/awsStatementAnalyze': 'aws-statement-analyze',
  '/integration': 'integration-manage',
  '/workOrder': 'work-order',
  '/userManagement': 'user-management',
  '/adminManagement': 'admin-management',
  '/resource': 'resource-manage',
  '/version': 'version-manage',
  '/log': 'log-manage',
  '/operation': 'operation-manage',
  '/roleManagement': 'role-management',
  '/permissionManagement': 'permission-management',
  '/auditLog': 'audit-log',
};

// 动态组件导入映射
export const dynamicComponentMap = {
  home: () => import('@/views/home/index.vue'),
  'project-detail': () => import('@/views/project/detail.vue'),
  'script-create': () => import('@/views/scriptManagement/edit.vue'),
  'script-edit': () => import('@/views/scriptManagement/edit.vue'),
  // 菜单页面组件映射
  'server-manage': () => import('@/views/server/index.vue'),
  'project-manage': () => import('@/views/project/index.vue'),
  // 'template-manage': () => import('@/views/templateManagement/index.vue'),
  'cloud-build': () => import('@/views/cloud/build/index.vue'),
  'cloud-host': () => import('@/views/cloud/host/index.vue'),
  // 'cloud-awsStatement': () => import('@/views/awsStatement/index.vue'),
  'cloud-host-template': () => import('@/views/cloud/hostTemplate/index.vue'),
  'security-manage': () => import('@/views/securityGroupManagement/index.vue'),
  'cloud-dns': () => import('@/views/cloud/dns/index.vue'),
  'cloud-dns-template': () => import('@/views/cloud/dnsTemplate/index.vue'),
  'start-task': () => import('@/views/startTaskManagement/index.vue'),
  'aws-statement': () => import('@/views/awsStatement/index.vue'),
  'script-manage': () => import('@/views/scriptManagement/index.vue'),
  'cron-job-management': () => import('@/views/cronJobManagement/index.vue'),
  'task-manage': () => import('@/views/taskManagement/index.vue'),
  'account-manage': () => import('@/views/accountManagement/index.vue'),
  'key-manage': () => import('@/views/keyManagement/index.vue'),
  'internal-network-management': () => import('@/views/internalNetworkManagement/index.vue'),
  'aws-statement-analyze': () => import('@/views/awsStatementAnalyze/index.vue'),
  'integration-manage': () => import('@/views/integrationManagement/index.vue'),
  'work-order': () => import('@/views/workOrder/index.vue'),
  'user-management': () => import('@/views/userManagement/index.vue'),
  'admin-management': () => import('@/views/adminManagement/index.vue'),
  'resource-manage': () => import('@/views/resourceManagement/index.vue'),
  // 'version-manage': () => import('@/views/versionManagement/index.vue'),
  'log-manage': () => import('@/views/logList/index.vue'),
  'project-create': () => import('@/views/templateManagement/editTemplate.vue'),
  'cloud-host-create': () => import('@/views/cloud/host/edit.vue'),
  'log-drawer': () => import('@/components/logDrawer/index.vue'),
  'log-window': () => import('@/views/logWindow/index.vue'),
  'download-window': () => import('@/views/downloadWindow/index.vue'),
  'operation-manage': () => import('@/views/operation/index.vue'),
  'project-logs': () => import('@/views/project/components/projectLogList.vue'),
  // 可以添加更多组件映射
  'role-management': () => import('@/views/roleManagement/index.vue'),
  'permission-management': () => import('@/views/permissionManagement/index.vue'),
  'audit-log': () => import('@/views/auditLog/index.vue'),
};

export type { PageInfo };
