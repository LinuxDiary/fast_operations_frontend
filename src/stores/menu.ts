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
          icon: 'Monitor'
        }
      },
      {
        path: '/project',
        name: 'project',
        meta: {
          title: '项目管理',
          icon: 'Menu'
        }
      },
      {
        path: '/config',
        name: 'config',
        meta: {
          title: '配置管理',
          icon: 'Edit'
        }
      },
      {
        path: '/clientConfigTemplate',
        name: 'clientConfigTemplate',
        meta: {
          title: '模板管理',
          icon: 'Setting'
        }
      },
      {
        path: '/log',
        name: 'log',
        meta: {
          title: '日志管理',
          icon: 'Setting'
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
