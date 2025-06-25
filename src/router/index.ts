import { createRouter, createWebHistory } from 'vue-router'
import Layout from '@/components/layout/index.vue'
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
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
          path: '/config',
          name: 'config',
          component: () => import('@/views/config/index.vue'),
        },
        {
          path: '/log',
          name: 'log',
          component: () => import('@/views/logList/index.vue'),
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
      ]
    },
  ],
})

export default router
