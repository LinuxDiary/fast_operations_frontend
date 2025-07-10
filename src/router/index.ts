import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import Layout from '@/components/layout/index.vue'
const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/login/index.vue'),
      meta: {
        title: '登录',
        hideInMenu: true
      }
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
            icon: 'el-icon-link'
          }
        },
        {
          path: '/serverManage',
          name: 'serverManage',
          component: () => import('@/views/server/index.vue'),
          meta: {
            title: '服务端管理',
            icon: 'el-icon-setting'
          }
        },
        {
          path: '/manual',
          name: 'manual',
          component: () => import('@/views/manual/index.vue'),
          meta: {
            title: '使用说明',
            icon: 'el-icon-document'
          }
        },
      ]
    },
  ],
})

export default router
