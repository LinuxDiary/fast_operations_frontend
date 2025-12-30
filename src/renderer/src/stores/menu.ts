import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export interface MenuItem {
  path: string;
  name?: string;
  component?: unknown;
  redirect?: string;
  meta: {
    title: string;
    icon?: string;
    roles?: string[];
  };
  children?: MenuItem[];
  hidden?: boolean;
}

interface PageMeta {
  title: string;
  icon?: string;
  roles?: string[];
}

export const useMenuStore = defineStore('menu', () => {
  const menus = ref<MenuItem[]>([
    {
      path: '/home',
      name: 'home',
      meta: {
        title: '首页',
        icon: 'menu-home',
      },
    },
    {
      path: '/serverManage',
      name: 'serverManage',
      meta: {
        title: '服务器管理',
        icon: 'server',
      },
    },
    {
      name: 'projectManage',
      path: '/projectManage',
      meta: {
        title: '项目管理',
        icon: 'project',
      },
      children: [
        {
          name: 'project',
          path: '/project',
          meta: {
            title: '项目管理',
            icon: 'project',
          },
        },
        // {
        //   path: '/template',
        //   name: 'template',
        //   meta: {
        //     title: '模板管理',
        //     icon: 'template',
        //   },
        // },

        {
          path: '/cloudBuild',
          name: 'cloudBuild',
          meta: {
            title: '云打包',
            icon: 'cloud-build',
          },
        },
      ],
    },
    {
      name: 'cloudHostManage',
      path: '/cloudHostManage',
      meta: {
        title: '云服务管理',
        icon: 'cloud-server',
      },
      children: [
        {
          path: '/cloudHost',
          name: 'cloudHost',
          meta: {
            title: '云主机管理',
            icon: 'cloud-serve',
          },
        },
        {
          path: '/cloudeHostTemplate',
          name: 'cloudeHostTemplate',
          meta: {
            title: '开机模板',
            icon: 'host-template',
          },
        },
        {
          path: '/security',
          name: 'security',
          meta: {
            title: '安全组管理',
            icon: 'security',
          },
        },
        {
          path: '/cloudDns',
          name: 'cloudDns',
          meta: {
            title: '域名解析',
            icon: 'dns',
          },
        },
        {
          path: '/cloudDnsTemplate',
          name: 'cloudDnsTemplate',
          meta: {
            title: 'WAF模板管理',
            icon: 'dns',
          },
        },
        {
          path: '/startTask',
          name: 'startTask',
          meta: {
            title: '开机任务管理',
            icon: 'start-task',
          },
        },
        {
          path: '/k8sManagement',
          name: 'k8sManagement',
          meta: {
            title: 'K8s管理',
            icon: 'start-task',
          },
        },
        // {
        //   path: '/awsStatement',
        //   name: 'awsStatement',
        //   meta: {
        //     title: 'aws账户账单',
        //     icon: 'order',
        //   },
        // },
      ],
    },
    {
      path: '/taskManage',
      name: 'taskManage',
      meta: {
        title: '脚本/任务管理',
        icon: 'script-task',
      },
      children: [
        {
          path: '/script',
          name: 'script',
          meta: {
            title: '脚本管理',
            icon: 'script',
          },
        },
        {
          path: '/cron-job-management',
          name: 'cronJobManagement',
          meta: {
            title: '定时任务管理',
            icon: 'cron',
          },
        },
        {
          path: '/task',
          name: 'task',
          meta: {
            title: '脚本任务管理',
            icon: 'task',
          },
        },
      ],
    },

    {
      path: '/cloudPlatform',
      name: 'cloudPlatform',
      meta: {
        title: '云平台管理',
        icon: 'cloudManage',
      },
      children: [
        {
          path: '/account',
          name: 'account',
          meta: {
            title: '云平台账号管理',
            icon: 'cloud-account',
          },
        },
        {
          path: '/key',
          name: 'key',
          meta: {
            title: 'aws密钥管理',
            icon: 'key',
          },
        },
        {
          path: '/internalNetworkManagement',
          name: 'internalNetworkManagement',
          meta: {
            title: '内网管理',
            icon: 'internal',
          },
        },
        {
          path: '/awsStatementAnalyze',
          name: 'awsStatementAnalyze',
          meta: {
            title: 'aws账单分析',
            icon: 'order',
          },
        },
      ],
    },
    {
      path: '/system',
      name: 'system',
      meta: {
        title: '系统管理',
        icon: 'system',
      },
      children: [
        {
          path: '/integration',
          name: 'integration',
          meta: {
            title: '集成服务管理',
            icon: 'integration',
          },
        },
        {
          path: '/workOrder',
          name: 'workOrder',
          meta: {
            title: '工单模块管理',
            icon: 'order',
          },
        },
        {
          path: '/userManagement',
          name: 'userManagement',
          meta: {
            title: '用户管理',
            icon: 'user',
          },
        },
        {
          path: '/adminManagement',
          name: 'adminManagement',
          meta: {
            title: '管理员管理',
            icon: 'admin',
          },
        },
        {
          path: '/resource',
          name: 'resource',
          meta: {
            title: '资源管理',
            icon: 'resource',
          },
        },
        // {
        //   path: '/version',
        //   name: 'version',
        //   meta: {
        //     title: '版本管理',
        //     icon: 'version',
        //   },
        // },
        // {
        //   path:'/domainAccount',
        //   name:'domainAccount',
        //   meta: {
        //     title: '域名账号管理',
        //     icon: 'template'
        //   }
        // },
        {
          path: '/roleManagement',
          name: 'roleManagement',
          meta: {
            title: '角色管理',
            icon: 'user',
          },
        },
        {
          path: '/permissionManagement',
          name: 'permissionManagement',
          meta: {
            title: '权限管理',
            icon: 'admin',
          },
        },
        {
          path: '/auditLog',
          name: 'auditLog',
          meta: {
            title: '审计日志',
            icon: 'log',
          },
        },
        {
          path: '/log',
          name: 'log',
          meta: {
            title: '日志管理',
            icon: 'log',
          },
        },
        {
          path: '/operation',
          name: 'operation',
          meta: {
            title: '运维服务',
            icon: 'log',
          },
        },
      ],
    },

    // {
    //   path: '/pushManagement',
    //   name: 'pushManagement',
    //   meta: {
    //     title: '推送服务配置',
    //     icon: 'push-server',
    //   },
    // },
    // {
    //   path: '/pushNotice',
    //   name: 'pushNotice',
    //   meta: {
    //     title: '推送通知配置',
    //     icon: 'push',
    //   },
    // },

    // {
    //   path: '/rustFs',
    //   name: 'rustFs',
    //   meta: {
    //     title: 'rustFs管理',
    //     icon: 'log',
    //   },
    // },
    // {
    //   path: '/manual',
    //   name: 'manual',
    //   meta: {
    //     title: '使用说明',
    //     icon: 'guid',
    //   },
    // },
  ]);
  const routes = ref<string[]>([]);

  return {
    menus,
    routes,
  };
});
