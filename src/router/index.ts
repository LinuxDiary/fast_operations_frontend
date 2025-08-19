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
      path: '/',
      component: Layout,
      redirect: '/serverManage',
      children: [
        {
          path: '/project',
          name: 'project',
          component: () => import('@/views/project/index.vue'),
        },
        {
          path: '/clientConfigTemplate',
          name: 'clientConfigTemplate',
          component: () => import('@/views/clientConfigTemplate/index.vue'),
        },
        {
          path: '/log',
          name: 'log',
          component: () => import('@/views/logList/index.vue'),
        },
        {
          path: '/cloudHost',
          name: 'cloudHost',
          component: () => import('@/views/cloud/host/index.vue'),
        },
        {
          path: '/cloudBuild',
          name: 'cloudBuild',
          component: () => import('@/views/cloud/build/index.vue'),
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
        {
          path: '/domainAccount',
          name: 'domainAccount',
          component: () => import('@/views/domainAccountManagement/index.vue'),
          meta: {
            title: '域名账号管理',
            icon: 'el-icon-setting',
          },
        },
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
            title: '推送管理',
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
      ],
    },
  ],
});

/**
 * 路由守卫 - 检测token，未登录则跳转到登录页
 */
router.beforeEach((to, from, next) => {
  const userStore = useUserStore();
  const token = userStore.getToken();

  // 如果访问登录页，直接放行
  if (to.path === '/login') {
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
