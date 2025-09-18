/**
 * 页面映射配置
 * 统一管理系统中所有可用页面的配置信息
 */

// 页面信息接口
interface PageInfo {
  path: string;
  title: string;
  component: string;
}

// 可用页面列表
export const availablePages: PageInfo[] = [
  { path: '/serverManage', title: '服务器管理', component: 'server-manage' },
  { path: '/project', title: '项目管理', component: 'project-manage' },
  { path: '/template', title: '模板管理', component: 'template-manage' },
  { path: '/cloudBuild', title: '云打包', component: 'cloud-build' },
  { path: '/cloudHost', title: '云主机管理', component: 'cloud-host' },
  { path: '/cloudeHostTemplate', title: '开机模板', component: 'cloud-host-template' },
  { path: '/cloudSecurity', title: '安全组管理', component: 'security-manage' },
  { path: '/cloudDns', title: '域名解析', component: 'cloud-dns' },
  { path: '/startTask', title: '开机任务管理', component: 'start-task' },
  // { path: '/awsStatement', title: 'aws账户账单', component: 'cloud-awsStatement' },
  { path: '/scriptManage', title: '脚本管理', component: 'script-manage' },
  { path: '/cron-job-management', title: '定时任务管理', component: 'cron-job-management' },
  { path: '/task', title: '脚本任务管理', component: 'task-manage' },
  { path: '/userManagement', title: '用户管理', component: 'user-management' },
  { path: '/account', title: '云平台账户管理', component: 'account-manage' },
  { path: '/key', title: 'aws密钥管理', component: 'key-manage' },
  { path: '/internalNetworkManagement', title: '内网管理', component: 'internal-network-management' },
  { path: '/integration', title: '集成服务管理', component: 'integration-manage' },
  { path: '/workOrder', title: '工单管理', component: 'work-order' },
  { path: '/userManagement', title: '用户管理', component: 'user-management' },
  { path: '/admin', title: '管理员管理', component: 'admin-manage' },
  { path: '/resource', title: '资源管理', component: 'resource-manage' },
  { path: '/version', title: '版本管理', component: 'version-manage' },
  { path: '/log', title: '日志管理', component: 'log-manage' },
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
  '/serverManage': 'server-manage',
  '/project': 'project-manage',
  '/template': 'template-manage',
  '/cloudBuild': 'cloud-build',
  '/cloudHost': 'cloud-host',
  '/cloudeHostTemplate': 'cloud-host-template',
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
  '/integration': 'integration-manage',
  '/workOrder': 'work-order',
  '/userManagement': 'user-management',
  '/adminManagement': 'admin-management',
  '/resource': 'resource-manage',
  '/version': 'version-manage',
  '/log': 'log-manage',
};

// 动态组件导入映射
export const dynamicComponentMap = {
  'project-detail': () => import('@/views/project/detail.vue'),
  'script-create': () => import('@/views/scriptManagement/edit.vue'),
  'script-edit': () => import('@/views/scriptManagement/edit.vue'),
  // 菜单页面组件映射
  'server-manage': () => import('@/views/server/index.vue'),
  'project-manage': () => import('@/views/project/index.vue'),
  'template-manage': () => import('@/views/templateManagement/index.vue'),
  'cloud-build': () => import('@/views/cloud/build/index.vue'),
  'cloud-host': () => import('@/views/cloud/host/index.vue'),
  // 'cloud-awsStatement': () => import('@/views/awsStatement/index.vue'),
  'cloud-host-template': () => import('@/views/cloud/hostTemplate/index.vue'),
  'security-manage': () => import('@/views/securityGroupManagement/index.vue'),
  'cloud-dns': () => import('@/views/cloud/dns/index.vue'),
  'start-task': () => import('@/views/startTaskManagement/index.vue'),
  'aws-statement': () => import('@/views/awsStatement/index.vue'),
  'script-manage': () => import('@/views/scriptManagement/index.vue'),
  'cron-job-management': () => import('@/views/cronJobManagement/index.vue'),
  'task-manage': () => import('@/views/taskManagement/index.vue'),
  'account-manage': () => import('@/views/accountManagement/index.vue'),
  'key-manage': () => import('@/views/keyManagement/index.vue'),
  'internal-network-management': () => import('@/views/internalNetworkManagement/index.vue'),
  'integration-manage': () => import('@/views/integrationManagement/index.vue'),
  'work-order': () => import('@/views/workOrder/index.vue'),
  'user-management': () => import('@/views/userManagement/index.vue'),
  'admin-management': () => import('@/views/adminManagement/index.vue'),
  'resource-manage': () => import('@/views/resourceManagement/index.vue'),
  'version-manage': () => import('@/views/versionManagement/index.vue'),
  'log-manage': () => import('@/views/logList/index.vue'),
  'project-create': () => import('@/views/templateManagement/editTemplate.vue'),
  'cloud-host-create': () => import('@/views/cloud/host/edit.vue'),
  'log-drawer': () => import('@/components/logDrawer/index.vue'),
  'log-window': () => import('@/views/logWindow/index.vue'),
  'download-window': () => import('@/views/downloadWindow/index.vue'),
  // 可以添加更多组件映射
};

export type { PageInfo };
