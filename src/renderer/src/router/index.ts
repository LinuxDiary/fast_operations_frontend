import { createRouter, createWebHashHistory } from 'vue-router';
import Layout from '@/components/layout/index.vue';
import { useUserStore } from '@/stores/user';
const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/login/index.vue'),
      meta: {
        title: '登录',
        hideInMenu: true,
      },
    },
    {
      path: '/shell',
      name: 'shell',
      component: () => import('@/views/shell/index.vue'),
      meta: {
        title: 'SSH终端',
        hideInMenu: true,
        requiresAuth: false, // 独立窗口不需要认证检查
      },
    },
    {
      path: '/initialization',
      name: 'initialization',
      component: () => import('@/components/InitializationWindow/index.vue'),
      meta: {
        title: '服务器初始化',
        hideInMenu: true,
        requiresAuth: false, // 独立窗口不需要认证检查
      },
    },
    {
      path: '/detail',
      name: 'detail',
      component: () => import('@/views/detail/index.vue'),
      meta: {
        title: '详情窗口',
        hideInMenu: true,
        requiresAuth: false, // 独立窗口不需要认证检查
      },
    },
    {
      path: '/',
      component: Layout,
      redirect: '/home',
      children: [
        {
          path: '/home',
          name: 'home',
          component: () => import('@/views/home/index.vue'),
          meta: {
            title: '首页',
            icon: 'el-icon-house',
          },
        },
        {
          path: '/project',
          name: 'project',
          component: () => import('@/views/project/index.vue'),
        },
        {
          path: '/template',
          name: 'template',
          component: () => import('@/views/templateManagement/index.vue'),
        },
        {
          path: '/script',
          name: 'script',
          component: () => import('@/views/scriptManagement/index.vue'),
        },
        {
          path: '/task',
          name: 'task',
          component: () => import('@/views/taskManagement/index.vue'),
        },
        {
          path: '/log',
          name: 'log',
          component: () => import('@/views/logList/index.vue'),
        },
        {
          path: '/operation',
          name: 'operation',
          component: () => import('@/views/operation/index.vue'),
        },
        {
          path: '/rustFs',
          name: 'rustFs',
          component: () => import('@/views/rustFs/index.vue'),
        },
        {
          path: '/cloudHost',
          name: 'cloudHost',
          component: () => import('@/views/cloud/host/index.vue'),
        },
        {
          path: '/cloudBuild',
          name: 'cloudBuild',
          component: () => import('@/views/cloud/builderManager/index.vue'),
        },
        {
          path: '/cloudDns',
          name: 'cloudDns',
          component: () => import('@/views/cloud/dns/index.vue'),
          meta: {
            title: '域名解析',
            icon: 'el-icon-link',
          },
        },
        {
          path: '/serverManage',
          name: 'serverManage',
          component: () => import('@/views/server/index.vue'),
          meta: {
            title: '服务端管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/account',
          name: 'account',
          component: () => import('@/views/accountManagement/index.vue'),
          meta: {
            title: '账号管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/key',
          name: 'key',
          component: () => import('@/views/keyManagement/index.vue'),
          meta: {
            title: '密钥管理',
            icon: 'el-icon-setting',
          },
        },
        // {
        //   path: '/domainAccount',
        //   name: 'domainAccount',
        //   component: () => import('@/views/domainAccountManagement/index.vue'),
        //   meta: {
        //     title: '域名账号管理',
        //     icon: 'el-icon-setting',
        //   },
        // },
        {
          path: '/internalNetworkManagement',
          name: 'internalNetworkManagement',
          component: () => import('@/views/internalNetworkManagement/index.vue'),
          meta: {
            title: '内网管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/pushManagement',
          name: 'pushManagement',
          component: () => import('@/views/pushManagement/index.vue'),
          meta: {
            title: '推送服务配置',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/pushNotice',
          name: 'pushNotice',
          component: () => import('@/views/pushNotice/index.vue'),
          meta: {
            title: '推送通知配置',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/userManagement',
          name: 'userManagement',
          component: () => import('@/views/userManagement/index.vue'),
          meta: {
            title: '用户管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/adminManagement',
          name: 'adminManagement',
          component: () => import('@/views/adminManagement/index.vue'),
          meta: {
            title: '管理员管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/workOrder',
          name: 'workOrder',
          component: () => import('@/views/workOrder/index.vue'),
          meta: {
            title: '工单管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/resource',
          name: 'resource',
          component: () => import('@/views/resourceManagement/index.vue'),
          meta: {
            title: '资源管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/manual',
          name: 'manual',
          component: () => import('@/views/manual/index.vue'),
          meta: {
            title: '使用说明',
            icon: 'el-icon-document',
          },
        },
        {
          path: '/security',
          name: 'security',
          component: () => import('@/views/securityGroupManagement/index.vue'),
          meta: {
            title: '安全组管理',
            icon: 'el-icon-document',
          },
        },
        {
          path: '/cloudeHostTemplate',
          name: 'cloudeHostTemplate',
          component: () => import('@/views/cloud/hostTemplate/index.vue'),
          meta: {
            title: '主机模板',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/cron-job-management',
          name: 'cronJobManagement',
          component: () => import('@/views/cronJobManagement/index.vue'),
          meta: {
            title: '定时任务管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/integration',
          name: 'integration',
          component: () => import('@/views/integrationManagement/index.vue'),
          meta: {
            title: '集成服务管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/startTask',
          name: 'startTask',
          component: () => import('@/views/startTaskManagement/index.vue'),
          meta: {
            title: '开机任务管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/awsStatement',
          name: 'awsStatement',
          component: () => import('@/views/awsStatement/index.vue'),
          meta: {
            title: 'aws账户账单',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/awsStatementAnalyze',
          name: 'awsStatementAnalyze',
          component: () => import('@/views/awsStatementAnalyze/index.vue'),
          meta: {
            title: 'aws账单分析',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/roleManagement',
          name: 'roleManagement',
          component: () => import('@/views/roleManagement/index.vue'),
          meta: {
            title: '角色管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/permissionManagement',
          name: 'permissionManagement',
          component: () => import('@/views/permissionManagement/index.vue'),
          meta: {
            title: '权限管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/auditLog',
          name: 'auditLog',
          component: () => import('@/views/auditLog/index.vue'),
          meta: {
            title: '审计日志',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/version',
          name: 'version',
          component: () => import('@/views/versionManagement/index.vue'),
          meta: {
            title: '版本管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/cloudDnsTemplate',
          name: 'cloudDnsTemplate',
          component: () => import('@/views/cloud/dnsTemplate/index.vue'),
          meta: {
            title: 'WAF模板管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/k8sManagement',
          name: 'k8sManagement',
          component: () => import('@/views/k8sManagement/index.vue'),
          meta: {
            title: 'K8s管理',
            icon: 'el-icon-setting',
          },
        },
        {
          path: '/404',
          name: 'NotFound',
          component: () => import('@/views/404/index.vue'),
          meta: {
            title: '页面未找到',
          },
        },
      ],
    },
    // 404页面路由 - 必须放在最后
    {
      path: '/:pathMatch(.*)*',
      redirect: '/404',
    },
  ],
});

/**
 * 路由守卫 - 检测token，未登录则跳转到登录页
 */
router.beforeEach((to, from, next) => {
  const userStore = useUserStore();
  const token = userStore.getToken();

  // 如果访问登录页或shell页面，直接放行
  if (to.path === '/login' || to.path === '/shell' || to.meta?.requiresAuth === false) {
    next();
    return;
  }

  // 检查token是否存在
  if (!token || token === '' || token === 'Bearer ') {
    // 没有token，跳转到登录页
    next('/login');
    return;
  }

  // 有token，正常访问
  next();
});

export default router;
