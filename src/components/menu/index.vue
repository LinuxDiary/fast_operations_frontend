<template>
  <div class="logo">
    <img class="logo-img" src="@/assets/logo.png" alt="Logo" />
    <!-- <span>快速部署</span> -->
    <img class="logo-text" src="@/assets/home/menu-text.png" alt="">
  </div>
  <el-menu :collapse-transition="false" :default-active="activeMenu" :default-openeds="defaultOpeneds"
    class="el-menu-vertical" style="border-right: none" background-color="transparent" text-color="#BFCBD9"
    active-text-color="#03BF8A">
    <template v-for="menu in menus" :key="menu.path">
      <sidebar-item :item="menu" :activeMenu="activeMenu" />
    </template>
  </el-menu>
</template>

<script setup lang="ts">
import { ref, computed, inject, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useMenuStore } from '@/stores/menu'
import SidebarItem from '@/components/menu/SidebarItem.vue'

const route = useRoute()
const menuStore = useMenuStore()
const activeMenu = ref('')
const menus = computed(() => menuStore.menus)

/**
 * 根据当前路由更新活跃菜单项
 */
const updateActiveMenu = () => {
  const currentPath = route.path
  // 如果是 API 详情页面，设置为对应的菜单项
  if (currentPath.startsWith('/api/')) {
    activeMenu.value = currentPath
  } else {
    activeMenu.value = currentPath
  }
}

// 监听路由变化
watch(() => route.path, updateActiveMenu, { immediate: true })

/**
 * 获取所有有子菜单的路径，用于默认展开所有子菜单
 */
const defaultOpeneds = computed(() => {
  const openedPaths: string[] = []

  const collectOpenedPaths = (menuItems: any[]) => {
    menuItems.forEach(item => {
      if (item.children && item.children.length > 0) {
        openedPaths.push(item.path)
        collectOpenedPaths(item.children)
      }
    })
  }

  collectOpenedPaths(menus.value)
  return openedPaths
})
</script>

<style scoped lang="scss">
.logo {
  padding: 20px 30px;
  display: flex;
  align-items: center;
  background-image: url('@/assets/home/menu-title.png');
  background-size: 100% 100%;
  .logo-img {
    width: 26px;
    margin-right: 10px;
  }
  .logo-text{
    height: 21px;
  }

  span {
    font-family: 光良酒-干杯体, 光良酒-干杯体;
    font-weight: 400;
    font-size: 18px;
    color: #FFFFFF;
  }
}

// .el-menu-vertical{

//   .el-menu-item {
//     background: #000!important;
//       margin-left: 54px;}
// }
.el-menu {
  margin-top: 20px;
  // background: #000;
  // border-right: none !important;
  .el-menu-item {
    // margin-left: 54px;
    // padding-left: 16px !important;
    // margin-right: 10px;
    // border-radius: 8px;

    &.is-active {
      // background-color: #ffffff !important;
      // --el-menu-bg-color: #ffffff !important;
      // color: #409eff !important;
      // margin-left: 54px;
      // margin-right: 10px;
      // padding-left: 16px;
      // border-radius: 8px;
    }

    &:hover {
      // background-color: rgba($color: #fff, $alpha: 0.5) !important;
    }
  }

  .el-sub-menu {
    .el-sub-menu__title {
      &:hover {
        // background-color: rgba($color: #fff, $alpha: 0.5) !important;
      }
    }
  }
}</style>
