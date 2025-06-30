<template>
  <template v-if="!item.hidden">
    <el-sub-menu v-if="item.children && item.children.length > 0" :index="item.path">
      <template #title>
        <!-- <el-icon v-if="item.meta?.icon" size="20">
          <component :is="item.meta.icon" />
        </el-icon> -->
        <img style="width: 18px;height: 18px;margin-right: 5px;" :src="getImageUrl(item)" alt="">
        <span>{{ item.meta?.title }}</span>
      </template>
      <sidebar-item :activeMenu="activeMenu" v-for="child in item.children" :key="child.path" :item="child"
        :base-path="resolvePath(item.path)" />
    </el-sub-menu>

    <el-menu-item v-else :index="item.path" @click="handleLink(item)">
      <!-- <el-icon v-if="item.meta?.icon" size="20">
        <component :is="item.meta.icon" />
      </el-icon> -->
      <img style="width: 18px;height: 18px;margin-right: 5px;" :src="getImageUrl(item)" alt="">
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
import { computed } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

interface MenuItem {
  path: string
  children?: MenuItem[]
  hidden?: boolean
  meta?: {
    title?: string
    description?: string
    icon?: string
  }
}
function getImageUrl(item: any) {
  return new URL(`../../assets/menu/${item?.meta?.icon}${props.activeMenu == item.path ? '-active' : ''}.png`, import.meta.url).href
}
const props = defineProps<{
  item: MenuItem
  basePath?: string
  activeMenu:string
}>()

const resolvePath = (routePath: string) => {
  if (routePath.startsWith('http') || routePath.startsWith('https')) {
    return routePath
  }
  const base = props.basePath || ''
  if (!base) return routePath
  return base.endsWith('/') ? base + routePath : base + '/' + routePath
}

/**
 * 处理菜单项点击事件
 * @param item 菜单项
 */
const handleLink = (item: MenuItem) => {
  const { path } = item
  // if (path.startsWith("http") || path.startsWith("https")) {
  //   window.open(path, "_blank");
  // } else {
  // 使用 Vue Router 进行导航，保持 SPA 特性
  router.push(path)
  // }
}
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

.el-menu-item {
  font-size: 18px;
  // border-radius: 8px;
  // margin-top: 28px;
  // margin-bottom: 28px;

  .menu-item-content {
    display: flex;
    flex-direction: column;
    align-items: flex-start;

    .menu-title {
      font-size: 14px;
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

.el-sub-menu {
  font-size: 18px;

  .el-sub-menu__title {
    font-size: 18px;
  }

  .el-menu-item {
    font-size: 16px;
    // margin-top: 18px;
    // margin-bottom: 18px;
  }
}

:deep(.el-sub-menu__title) {
  // margin-top: 28px;
  // margin-bottom: 28px;
  font-size: 18px;
  border-radius: 8px;
}

.el-menu-item {
  &.is-active {
    background-color: rgba($color: #000000, $alpha: .3);
    // border-radius: 8px;
  }
}
</style>
