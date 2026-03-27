<template>
  <template v-if="!item.hidden">
    <el-sub-menu v-if="item.children && item.children.length > 0" :index="item.path">
      <template #title>
        <div class="menu-title-sub" @mouseenter="handleSubMenuMouseEnter" :class="{ 'parent-active': isParentActive }">
          <img style="width: 18px; height: 18px; margin-right: 10px" :src="getImageUrl(item)" alt="" />
          <div class="menu-item-content">
            <div class="menu-title" v-if="!collapse">{{ item.meta?.title }}</div>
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
      v-context-menu="{
        component: getComponentName(item.path),
        title: item.meta?.title,
        params: { path: item.path },
        showRefresh: true,
      }"
      :class="{ 'keep-hover-style': shouldKeepHoverStyle }"
    >
      <img style="width: 18px; height: 18px; margin-right: 10px" :src="getImageUrl(item)" alt="" />
      <template #title>
        <div class="menu-item-content">
          <div class="menu-title-row">
            <span class="menu-title">{{ item.meta?.title }}</span>
            <el-icon
              class="favorite-icon"
              :class="{
                'favorite-icon--visible': hoveredMenuPath === item.path || favoritesStore.isFavorite(item.path),
                'favorite-icon--active': favoritesStore.isFavorite(item.path),
              }"
              @click.stop="handleToggleFavorite"
              :title="favoritesStore.isFavorite(item.path) ? '取消收藏' : '收藏'"
            >
              <StarFilled v-if="favoritesStore.isFavorite(item.path)" />
              <Star v-else />
            </el-icon>
          </div>
          <div v-if="item.meta?.description" class="menu-description">{{ item.meta.description }}</div>
        </div>
      </template>
    </el-menu-item>
  </template>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { componentMap } from '@/utils/pageMapping';
import { Star, StarFilled } from '@element-plus/icons-vue';
import { useFavoritesStore } from '@/stores/favorites';

const router = useRouter();
const favoritesStore = useFavoritesStore();

/**
 * 计算是否应该保持hover样式
 */
const shouldKeepHoverStyle = computed(() => {
  return props.hoveredMenuPath === props.item.path;
});

/**
 * 计算父菜单项是否应该高亮（当其子项被选中时）
 */
const isParentActive = computed(() => {
  if (!props.item.children || props.item.children.length === 0) {
    return false;
  }
  
  // 检查是否有子项被选中
  const checkChildActive = (children: MenuItem[]): boolean => {
    return children.some(child => {
      if (child.path === props.activeMenu) {
        return true;
      }
      if (child.children && child.children.length > 0) {
        return checkChildActive(child.children);
      }
      return false;
    });
  };
  
  return checkChildActive(props.item.children);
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
  // 对于父菜单项，如果其子项被选中，也应该显示active状态的图标
  const isActive = props.activeMenu === item.path || (item.children && item.children.length > 0 && isParentActive.value);
  return new URL(
    `../../assets/menu/${item?.meta?.icon}${isActive ? '-active' : ''}.png`,
    import.meta.url
  ).href;
}

const props = defineProps<{
  item: MenuItem;
  basePath?: string;
  activeMenu: string;
  hoveredMenuPath: string;
  collapse?: boolean;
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
 * 切换当前菜单项的收藏状态
 */
const handleToggleFavorite = () => {
  favoritesStore.toggleFavorite({
    path: props.item.path,
    title: props.item.meta?.title || props.item.path,
    icon: props.item.meta?.icon,
    componentKey: componentMap[props.item.path],
  });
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
 * 根据路径获取组件名称
 * @param path 路径
 */
const getComponentName = (path: string): string => {
  return (
    componentMap[path] ||
    path
      .replace('/', '')
      .replace(/([A-Z])/g, '-$1')
      .toLowerCase()
  );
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

    .menu-title-sub.parent-active {
      .menu-title {
        color: #03BF8A !important;
      }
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

  :deep(.el-menu-item__content) {
    display: flex;
    align-items: center;
    width: 100%;
  }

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
    flex: 1;
    min-width: 0;

    .menu-title-row {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      max-width: 100%;
    }

    .menu-title {
      font-size: 16px;
      font-weight: 500;
      line-height: 1.2;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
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

/* 收藏图标 */
.favorite-icon {
  opacity: 0;
  font-size: 14px;
  color: #bfcbd9;
  transition: opacity 0.15s, color 0.15s;
  flex-shrink: 0;
  padding: 2px;
  border-radius: 4px;

  &--visible {
    opacity: 1;
  }

  &--active {
    color: #f5a623;
  }

  &:hover {
    color: #f5a623;
    background: rgba(255, 255, 255, 0.1);
  }
}
</style>
