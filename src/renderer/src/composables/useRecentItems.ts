import { ref } from 'vue';

interface RecentItem {
  id: string;
  title: string;
  description: string;
  path: string;
  type: string;
  component?: string;
  lastVisited: number;
}

// 全局最近使用记录
const recentItems = ref<RecentItem[]>([]);

// 页面类型映射
const pageTypeMap: Record<string, { type: string; description: string }> = {
  '/home': { type: 'home', description: '系统首页和快捷访问' },
  '/serverManage': { type: 'server', description: '管理和监控服务器状态' },
  '/project': { type: 'project', description: '管理项目和部署配置' },
  // '/template': { type: 'document', description: '管理项目模板和配置' },
  '/cloudHost': { type: 'cloud', description: '管理云服务器实例' },
  '/cloudSecurity': { type: 'setting', description: '管理安全组和防火墙规则' },
  '/cloudDns': { type: 'connection', description: '管理域名解析配置' },
  '/cloudBuild': { type: 'tools', description: '管理构建服务器' },
  '/script': { type: 'files', description: '管理自动化脚本' },
  '/scriptManage': { type: 'files', description: '管理自动化脚本' },
  '/task': { type: 'monitor', description: '管理定时任务和作业' },
  '/taskManage': { type: 'monitor', description: '管理定时任务和作业' },
  '/cloudDnsTemplate': { type: 'dns', description: '管理WAF模板' },
  '/k8sManagement': { type: 'k8s', description: '管理K8s集群' },
  '/userManagement': { type: 'user', description: '管理系统用户和权限' },
  '/adminManagement': { type: 'user', description: '管理系统管理员' },
  '/admin': { type: 'user', description: '管理系统管理员' },
  '/resource': { type: 'analysis', description: '管理系统资源配置' },
  '/version': { type: 'setting', description: '管理系统版本信息' },
  '/log': { type: 'files', description: '查看系统日志记录' },
  '/awsStatement': { type: 'analysis', description: 'AWS账单和费用分析' },
  '/security': { type: 'setting', description: '管理安全组和防火墙规则' },
  '/account': { type: 'user', description: '管理云平台账户' },
  '/key': { type: 'setting', description: '管理SSH密钥' },
  '/internalNetworkManagement': { type: 'connection', description: '管理内网配置' },
  '/integration': { type: 'tools', description: '管理系统集成' },
  '/workOrder': { type: 'monitor', description: '管理工单系统' },
  '/cloudeHostTemplate': { type: 'document', description: '管理云主机模板' },
  '/cron-job-management': { type: 'monitor', description: '管理定时任务' },
  '/startTask': { type: 'tools', description: '启动任务管理' },
  '/manual': { type: 'document', description: '系统使用手册' },
  '/rustFs': { type: 'files', description: '文件系统管理' },
  '/roleManagement': { type: 'user', description: '管理系统角色' },
  '/permissionManagement': { type: 'user', description: '管理系统权限' },
  '/auditLog': { type: 'monitor', description: '查看系统操作审计日志' },
};

// 组件名称映射
const componentMap: Record<string, string> = {
  '/home': 'home',
  '/serverManage': 'server-manage',
  '/project': 'project-manage',
  // '/template': 'template-manage',
  '/cloudHost': 'cloud-host',
  '/cloudSecurity': 'security-manage',
  '/cloudDns': 'cloud-dns',
  '/cloudBuild': 'cloud-build',
  '/script': 'script-manage',
  '/scriptManage': 'script-manage',
  '/task': 'task-manage',
  '/taskManage': 'task-manage',
  '/cloudDnsTemplate': 'cloud-dns-template',
  '/k8sManagement': 'k8s-management',
  '/userManagement': 'user-management',
  '/adminManagement': 'admin-management',
  '/admin': 'admin-manage',
  '/resource': 'resource-manage',
  '/version': 'version-manage',
  '/log': 'log-manage',
  '/awsStatement': 'aws-statement',
  '/security': 'security-manage',
  '/account': 'account-manage',
  '/key': 'key-manage',
  '/internalNetworkManagement': 'internal-network-management',
  '/integration': 'integration-manage',
  '/workOrder': 'work-order',
  '/cloudeHostTemplate': 'cloud-host-template',
  '/cron-job-management': 'cron-job-management',
  '/startTask': 'start-task',
  '/manual': 'manual',
  '/rustFs': 'rust-fs',
};

export function useRecentItems() {
  // 加载最近使用记录
  const loadRecentItems = () => {
    const saved = localStorage.getItem('recentItems');
    if (saved) {
      try {
        recentItems.value = JSON.parse(saved);
      } catch (error) {
        console.error('加载最近使用记录失败:', error);
        recentItems.value = [];
      }
    }
  };

  // 保存最近使用记录
  const saveRecentItems = () => {
    localStorage.setItem('recentItems', JSON.stringify(recentItems.value));
  };

  // 添加到最近使用
  const addToRecentItems = (title: string, path: string, component?: string) => {
    const pageInfo = pageTypeMap[path];
    if (!pageInfo) {
      console.warn('未找到页面信息:', path);
      return;
    }

    const existingIndex = recentItems.value.findIndex(item => item.path === path);

    const newItem: RecentItem = {
      id: Date.now().toString(),
      title,
      description: pageInfo.description,
      path,
      type: pageInfo.type,
      component: component || componentMap[path],
      lastVisited: Date.now(),
    };

    if (existingIndex !== -1) {
      // 更新现有项目的时间
      recentItems.value.splice(existingIndex, 1);
    }

    // 添加到开头
    recentItems.value.unshift(newItem);

    // 限制最多保存15个
    if (recentItems.value.length > 15) {
      recentItems.value = recentItems.value.slice(0, 15);
    }

    // 保存到本地存储
    saveRecentItems();
  };

  // 根据路径自动添加到最近使用
  const addCurrentPageToRecent = (path: string, title?: string) => {
    // 跳过首页，避免重复记录
    if (path === '/home' || path === '/') {
      return;
    }

    // 如果没有提供标题，尝试从页面信息中获取
    if (!title) {
      // 可以从路由meta或其他地方获取标题
      title = getPageTitle(path);
    }

    if (title) {
      addToRecentItems(title, path);
    }
  };

  // 获取页面标题
  const getPageTitle = (path: string): string => {
    const titleMap: Record<string, string> = {
      '/serverManage': '服务器管理',
      '/project': '项目管理',
      // '/template': '模板管理',
      '/cloudHost': '云主机管理',
      '/cloudSecurity': '安全组管理',
      '/cloudDns': '域名解析',
      '/cloudBuild': '构建服务器',
      '/script': '脚本管理',
      '/scriptManage': '脚本管理',
      '/task': '任务管理',
      '/taskManage': '任务管理',
      '/cloudDnsTemplate': 'WAF模板管理',
      '/k8sManagement': 'K8s管理',
      '/userManagement': '用户管理',
      '/adminManagement': '管理员管理',
      '/admin': '管理员管理',
      '/resource': '资源管理',
      '/version': '版本管理',
      '/log': '日志管理',
      '/awsStatement': 'AWS账单',
      '/security': '安全组管理',
      '/account': '账户管理',
      '/key': '密钥管理',
      '/internalNetworkManagement': '内网管理',
      '/integration': '集成管理',
      '/workOrder': '工单管理',
      '/cloudeHostTemplate': '云主机模板',
      '/cron-job-management': '定时任务管理',
      '/startTask': '启动任务',
      '/manual': '使用手册',
      '/rustFs': '文件系统',
    };
    return titleMap[path] || '未知页面';
  };

  // 清空最近使用记录
  const clearRecentItems = () => {
    recentItems.value = [];
    localStorage.removeItem('recentItems');
  };

  // 删除指定的最近使用记录
  const removeRecentItem = (id: string) => {
    recentItems.value = recentItems.value.filter(item => item.id !== id);
    saveRecentItems();
  };

  // 初始化时加载数据
  if (recentItems.value.length === 0) {
    loadRecentItems();
  }

  return {
    recentItems,
    addToRecentItems,
    addCurrentPageToRecent,
    clearRecentItems,
    removeRecentItem,
    loadRecentItems,
    saveRecentItems,
  };
}

// 导出全局实例
export const globalRecentItems = useRecentItems();
