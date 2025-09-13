<template>
  <template v-if="!item.hidden">
    <el-sub-menu v-if="item.children && item.children.length > 0" :index="item.path">
      <template #title>
        <div class="menu-title-sub" @mouseenter="handleSubMenuMouseEnter">
          <img style="width: 18px; height: 18px; margin-right: 10px" :src="getImageUrl(item)" alt="" />
          <div class="menu-item-content">
            <div class="menu-title">{{ item.meta?.title }}</div>
          </div>
        </div>
      </template>
      <sidebar-item
        :activeMenu="activeMenu"
        v-for="child in item.children"
        :key="child.path"
        :item="child"
        :base-path="resolvePath(item.path)"
        :hoveredMenuPath="hoveredMenuPath"
        @menu-hover="handleMenuHover"
      />
    </el-sub-menu>

    <el-menu-item
      v-else
      :index="item.path"
      @click="handleLink(item)"
      @mouseenter="handleMouseEnter"
      @contextmenu="handleContextMenu"
      :class="{ 'keep-hover-style': shouldKeepHoverStyle }"
    >
      <img style="width: 18px; height: 18px; margin-right: 10px" :src="getImageUrl(item)" alt="" />
      <template #title>
        <div class="menu-item-content">
          <div class="menu-title">{{ item.meta?.title }}</div>
          <div v-if="item.meta?.description" class="menu-description">{{ item.meta.description }}</div>
        </div>
      </template>
    </el-menu-item>
  </template>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessageBox } from 'element-plus';

const router = useRouter();

/**
 * 计算是否应该保持hover样式
 */
const shouldKeepHoverStyle = computed(() => {
  return props.hoveredMenuPath === props.item.path;
});

interface MenuItem {
  path: string;
  children?: MenuItem[];
  hidden?: boolean;
  meta?: {
    title?: string;
    description?: string;
    icon?: string;
  };
}

/**
 * 获取菜单项图标URL
 * @param item 菜单项
 */
function getImageUrl(item: any) {
  return new URL(
    `../../assets/menu/${item?.meta?.icon}${props.activeMenu == item.path ? '-active' : ''}.png`,
    import.meta.url
  ).href;
}

const props = defineProps<{
  item: MenuItem;
  basePath?: string;
  activeMenu: string;
  hoveredMenuPath: string;
}>();

const emit = defineEmits<{
  'menu-hover': [element: HTMLElement, menuPath: string];
  'submenu-open': [index: string];
  'submenu-close': [];
}>();



const resolvePath = (routePath: string) => {
  if (routePath.startsWith('http') || routePath.startsWith('https')) {
    return routePath;
  }
  const base = props.basePath || '';
  if (!base) return routePath;
  return base.endsWith('/') ? base + routePath : base + '/' + routePath;
};

/**
 * 处理菜单项点击事件
 * @param item 菜单项
 */
const handleLink = (item: MenuItem) => {
  const { path } = item;
  router.push(path);
};

/**
 * 处理鼠标进入菜单项事件
 * @param event 鼠标事件
 */
const handleMouseEnter = (event: MouseEvent) => {
  const target = event.currentTarget as HTMLElement;
  if (!target) return;

  // 向父组件发送悬浮事件，包含菜单路径
  emit('menu-hover', target, props.item.path);
};

/**
 * 处理子组件的菜单悬停事件
 * @param element 目标元素
 * @param menuPath 菜单路径
 */
const handleMenuHover = (element: HTMLElement, menuPath: string) => {
  // 将子组件的悬停事件向上传递给父组件
  emit('menu-hover', element, menuPath);
};
const handleSubMenuMouseEnter = () => {
  emit('submenu-close');
};

/**
 * 处理右键菜单事件
 * @param event 右键事件
 */
const handleContextMenu = async (event: MouseEvent) => {
  event.preventDefault();
  event.stopPropagation();

  try {
    await ElMessageBox.confirm(
      `是否要在新窗口中打开 "${props.item.meta?.title}"？`,
      '在新窗口打开',
      {
        confirmButtonText: '在新窗口打开',
        cancelButtonText: '取消',
        type: 'info',
      }
    );

    // 用户确认后打开新窗口
    handleOpenInNewWindow(props.item);
  } catch {
    // 用户取消，不做任何操作
  }
};

/**
 * 在新窗口打开菜单项
 * @param item 菜单项
 */
const handleOpenInNewWindow = async (item: MenuItem) => {
  try {
    const result = await window?.electronAPI?.openDetailWindow({
      windowId: `menu-${item.name || item.path.replace('/', '')}-${Date.now()}`,
      title: `${item.meta?.title} - 新窗口`,
      component: getComponentName(item.path),
      params: {
        path: item.path,
      },
    });
    console.log('新窗口打开结果:', result);
  } catch (error) {
    console.error('打开新窗口失败:', error);
  }
};

/**
 * 根据路径获取组件名称
 * @param path 路径
 */
const getComponentName = (path: string): string => {
  const componentMap: Record<string, string> = {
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

  return componentMap[path] || path.replace('/', '').replace(/([A-Z])/g, '-$1').toLowerCase();
};
</script>

<style scoped lang="scss">
.el-menu-item,
.el-sub-menu {
  // margin: 16px;

  .el-icon {
    margin-right: 12px;
    font-size: 16px;
  }
}

.el-sub-menu {
  margin: 16px 0;
  .el-sub-menu__title {
    // font-size: 18px;
    // transition: all 0.1s ease;
    // &:hover {
    //   padding-left: 33px !important;
    //   background: linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.2) 100%);
    // }

    .menu-title {
      font-size: 16px;
      font-weight: 500;
      line-height: 1.2;
    }
  }
}

.el-menu-item {
  font-size: 18px;
  // border-radius: 8px;
  height: 44px !important;
  margin-top: 16px;
  margin-bottom: 16px;
  margin-right: 10px;
  transition: all 0.1s ease;
  position: relative;

  &:hover {
    background: linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.2) 100%);
    padding-left: 33px !important;
  }

  &.is-active {
    background: linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.2) 100%);
    // padding-left: 33px!important;
  }

  &.keep-hover-style {
    background: linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.2) 100%);
    padding-left: 33px !important;
  }

  .menu-item-content {
    display: flex;
    flex-direction: column;
    align-items: flex-start;

    .menu-title {
      font-size: 16px;
      font-weight: 500;
      line-height: 1.2;
    }

    .menu-description {
      font-size: 12px;
      // color: rgba(255, 255, 255, 0.7);
      margin-top: 2px;
      line-height: 1.2;
      font-weight: 400;
    }
  }
}

// .el-sub-menu {
//   font-size: 18px;

//   .el-sub-menu__title {
//     font-size: 18px;
//   }

//   .el-menu-item {
//     font-size: 16px;
//   }
// }

// :deep(.el-sub-menu__title) {
//   font-size: 18px;
//   border-radius: 8px;
// }
.menu-title-sub {
  display: flex;
  align-items: center;
  height: 100%;
  width: 100%;
}
.el-menu-item {
  &.is-active {
    background: linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.2) 100%);
  }
}

/* 菜单项悬停弹跳动画 */
.menu-item-hover {
  // transition: all 0.2s ease;
}
</style>
