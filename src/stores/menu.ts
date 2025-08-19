import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface MenuItem {
  path: string
  name?: string
  component?: unknown
  redirect?: string
  meta: {
    title: string
    icon?: string
    roles?: string[]
  }
  children?: MenuItem[]
  hidden?: boolean
}

interface PageMeta {
  title: string
  icon?: string
  roles?: string[]
}

export const useMenuStore = defineStore(
  'menu',
  () => {
    const menus = ref<MenuItem[]>([
      {
        path: '/serverManage',
        name: 'serverManage',
        meta: {
          title: '服务器管理',
          icon: 'server'
        }
      },
      {
        path: '/project',
        name: 'project',
        meta: {
          title: '项目管理',
          icon: 'project'
        }
      },
      {
        path: '/clientConfigTemplate',
        name: 'clientConfigTemplate',
        meta: {
          title: '模板管理',
          icon: 'template'
        }
      },
      {
        path: '/cloudHost',
        name: 'cloudHost',
        meta: {
          title: '云主机',
          icon: 'cloud-serve'
        }
      },
      {
        path: '/cloudBuild',
        name: 'cloudBuild',
        meta: {
          title: '云打包',
          icon: 'cloud-build'
        }
      },
      {
        path: '/cloudDns',
        name: 'cloudDns',
        meta: {
          title: '域名解析',
          icon: 'dns'
        }
      },
       {
          path:'/account',
          name:'account',
          meta: {
            title: 'aws账号管理',
            icon: 'template'
          }
        },
        {
          path:'/key',
          name:'key',
          meta: {
            title: 'aws密钥管理',
            icon: 'template'
          }
        },
        {
          path:'/domainAccount',
          name:'domainAccount',
          meta: {
            title: '域名账号管理',
            icon: 'template'
          }
        },
         {
          path: '/internalNetworkManagement',
          name: 'internalNetworkManagement',
          meta: {
            title: '内网管理',
            icon: 'cloud-build',
          },
        },
        {
          path: '/pushManagement',
          name: 'pushManagement',
          meta: {
            title: '推送管理',
            icon: 'cloud-build',
          },
        },
        {
          path: '/userManagement',
          name: 'userManagement',
          meta: {
            title: '用户管理',
            icon: 'server',
          },
        },
        {
          path:'/resource',
          name:'resource',
          meta: {
            title: '资源管理',
            icon: 'template'
          }
        },
      {
        path: '/log',
        name: 'log',
        meta: {
          title: '日志管理',
          icon: 'log'
        }
      },
      {
        path: '/manual',
        name: 'manual',
        meta: {
          title: '使用说明',
          icon: 'manual'
        }
      },
    ])
    const routes = ref<string[]>([])

    return {
      menus,
      routes,
    }
  }
)
