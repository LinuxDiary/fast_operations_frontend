<template>
  <div class="menu-container">
    <div class="logo">
      <img class="logo-img" src="@/assets/logo.png" alt="Logo" />
      <!-- <span>快速部署</span> -->
      <img class="logo-text" src="@/assets/home/menu-text.png" alt="" />
    </div>
    <el-menu
      ref="menuRef"
      :collapse-transition="false"
      :default-active="activeMenu"
      :default-openeds="defaultOpeneds"
      class="el-menu-vertical"
      style="border-right: none"
      background-color="transparent"
      text-color="#BFCBD9"
      active-text-color="#03BF8A"
      @mouseleave="handleMenuContainerLeave"
    >
      <template v-for="menu in menus" :key="menu.path">
        <sidebar-item
          :item="menu"
          :activeMenu="activeMenu"
          :hoveredMenuPath="hoveredMenuPath"
          @menu-hover="handleMenuHover"
        />
      </template>
    </el-menu>

    <!-- 移动指示器 -->
    <div ref="indicatorRef" class="menu-moving-indicator" :class="{ 'indicator-visible': indicatorVisible }"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, inject, watch, nextTick, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useMenuStore } from '@/stores/menu';
import SidebarItem from '@/components/menu/SidebarItem.vue';

const route = useRoute();
const menuStore = useMenuStore();
const activeMenu = ref('');
const menus = computed(() => menuStore.menus);
const menuRef = ref<HTMLElement>();
const indicatorRef = ref();
const indicatorVisible = ref(false);
const hoveredMenuPath = ref('');
const lastHoveredElement = ref<HTMLElement | null>(null);
const subMenuObserver = ref<MutationObserver | null>(null);

/**
 * 根据当前路由更新活跃菜单项
 */
const updateActiveMenu = () => {
  const currentPath = route.path;
  // 如果是 API 详情页面，设置为对应的菜单项
  if (currentPath.startsWith('/api/')) {
    activeMenu.value = currentPath;
  } else {
    activeMenu.value = currentPath;
  }
};

// 监听路由变化
watch(() => route.path, updateActiveMenu, { immediate: true });

/**
 * 获取所有有子菜单的路径，用于默认展开所有子菜单
 */
const defaultOpeneds = computed(() => {
  const openedPaths: string[] = [];

  // const collectOpenedPaths = (menuItems: any[]) => {
  //   menuItems.forEach(item => {
  //     if (item.children && item.children.length > 0) {
  //       openedPaths.push(item.path);
  //       collectOpenedPaths(item.children);
  //     }
  //   });
  // };

  // collectOpenedPaths(menus.value);
  return openedPaths;
});

/**
 * 更新指示器位置
 * @param element 目标菜单元素
 */
const updateIndicatorPosition = (element: HTMLElement) => {
  if (!indicatorRef.value) return;

  nextTick(() => {
    const menuContainer = indicatorRef.value?.parentElement;
    if (!menuContainer) return;

    // 检查元素是否仍然可见（可能因为子菜单收起而隐藏）
    const elementRect = element.getBoundingClientRect();
    if (elementRect.height === 0 || elementRect.width === 0) {
      // 元素不可见，隐藏指示器
      indicatorVisible.value = false;
      return;
    }

    const containerRect = menuContainer.getBoundingClientRect();

    // 计算指示器位置（相对于menu-container）
    const top = elementRect.top - containerRect.top + 9;
    const left = 20;

    // 设置指示器位置和显示
    indicatorRef.value.style.top = `${top}px`;
    indicatorRef.value.style.left = `${left}px`;
    indicatorVisible.value = true;
  });
};

/**
 * 处理菜单项悬浮事件
 * @param element 悬浮的菜单元素
 * @param menuPath 菜单项路径
 */
const handleMenuHover = (element: HTMLElement, menuPath: string) => {
  if (!indicatorRef.value || !menuRef.value) return;

  // 记录当前悬停的菜单项路径和元素
  hoveredMenuPath.value = menuPath;
  lastHoveredElement.value = element;

  // 更新指示器位置
  updateIndicatorPosition(element);

  // 设置子菜单状态监听器
  setupSubMenuObserver();
};

/**
 * 设置子菜单状态监听器
 */
const setupSubMenuObserver = () => {
  // 清除之前的观察器
  if (subMenuObserver.value) {
    subMenuObserver.value.disconnect();
  }

  if (!menuRef.value) return;

  // 创建新的观察器来监听DOM变化（子菜单展开/收起）
  subMenuObserver.value = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList' || mutation.type === 'attributes') {
        // 当DOM结构或属性发生变化时，重新计算指示器位置
        if (lastHoveredElement.value && hoveredMenuPath.value) {
          setTimeout(() => {
            updateIndicatorPosition(lastHoveredElement.value!);
          }, 100); // 延迟一点时间确保DOM更新完成
        }
      }
    });
  });

  // 开始观察菜单容器的变化
  subMenuObserver.value.observe(menuRef.value, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'style']
  });
};

/**
 * 处理菜单容器离开事件
 */
const handleMenuContainerLeave = () => {
  // 当鼠标完全离开菜单容器时隐藏指示器并清除悬停状态
  indicatorVisible.value = false;
  hoveredMenuPath.value = '';
  lastHoveredElement.value = null;
  
  // 清除观察器
  if (subMenuObserver.value) {
    subMenuObserver.value.disconnect();
    subMenuObserver.value = null;
  }
};

/**
 * 组件卸载时清理资源
 */
const cleanup = () => {
  if (subMenuObserver.value) {
    subMenuObserver.value.disconnect();
    subMenuObserver.value = null;
  }
};

// 组件卸载时清理
import { onUnmounted } from 'vue';
onUnmounted(() => {
  cleanup();
});
</script>

<style scoped lang="scss">
.menu-container {
  position: relative;
  overflow: hidden;
}

.logo {
  // padding: 20px 30px;
  display: flex;
  // justify-content: center;
  height: 58px;
  align-items: center;
  background-image: url('@/assets/home/menu-title.png');
  background-size: 100% 100%;

  .logo-img {
    width: 26px;
    margin-left: 20px;
    margin-right: 10px;
  }

  .logo-text {
    height: 21px;
  }

  span {
    font-family: 光良酒-干杯体, 光良酒-干杯体;
    font-weight: 400;
    font-size: 18px;
    color: #ffffff;
  }
}

.el-menu-vertical {
  :deep(.el-menu-item) {
    // background: #000!important;
    //   margin-left: 54px;
    margin-top: 10px;
    margin-bottom: 0px;
  }
}
.el-menu {
  // margin-top: 38px;
  height: calc(100vh - 58px);
  overflow: auto;

}

// 移动指示器样式
.menu-moving-indicator {
  position: absolute;
  width: 3px;
  height: 26px;
  background-color: #03bf8a;
  opacity: 0;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  z-index: 1000;
  pointer-events: none;

  &.indicator-visible {
    opacity: 1;
  }
}
</style>
