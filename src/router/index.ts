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
        {
          path: '/fieldConfigDemo',
          name: 'fieldConfigDemo',
          component: () => import('@/views/fieldConfigDemo/index.vue'),
          meta: {
            title: '字段配置生成器',
            icon: 'el-icon-edit'
          }
        },
        {
          path: '/testArrayField',
          name: 'testArrayField',
          component: () => import('@/views/TestArrayField.vue'),
          meta: {
            title: '数组字段测试',
            icon: 'el-icon-document-add'
          }
        },
        {
          path: '/customFieldDemo',
          name: 'customFieldDemo',
          component: () => import('@/views/customFieldDemo/index.vue'),
          meta: {
            title: '自定义字段演示',
            icon: 'el-icon-document'
          }
        },
      ]
    },
  ],
})

export default router
