<template>
  <template v-if="!item.hidden">
    <el-sub-menu v-if="item.children && item.children.length > 0" :index="item.path" class="menu-item-hover">
      <template #title>
        <!-- <el-icon v-if="item.meta?.icon" size="20">
          <component :is="item.meta.icon" />
        </el-icon> -->
        <img style="width: 18px;height: 18px;margin-right: 10px;" :src="getImageUrl(item)" alt="">
        <span>{{ item.meta?.title }}</span>
      </template>
      <sidebar-item :activeMenu="activeMenu" v-for="child in item.children" :key="child.path" :item="child"
        :base-path="resolvePath(item.path)" />
    </el-sub-menu>

    <el-menu-item v-else :index="item.path" @click="handleLink(item)" class="menu-item-hover">
      <!-- <el-icon v-if="item.meta?.icon" size="20">
        <component :is="item.meta.icon" />
      </el-icon> -->
      <img style="width: 18px;height: 18px;margin-right: 10px;" :src="getImageUrl(item)" alt="">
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
  activeMenu: string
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
  router.push(path)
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
  height: 44px!important;
  margin-top: 28px;
  margin-bottom: 28px;
  margin-right: 10px;
  &:hover {
    background: linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.2) 100%);
  }

  &.is-active {
    background: linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.2) 100%);
    &::after {
      content: '';
      position: absolute;
      top: 9px;
      right:6px;
      width: 3px;
        height: 26px;
      background-color: #03BF8A;
    }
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
    background: linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.2) 100%);
  }
}

/* 菜单项悬停弹跳动画 */
.menu-item-hover {
  transition: all 0.3s ease;
  
  &:hover {
    animation: bounce 0.6s ease-in-out;
  }
}

/* 自定义弹跳动画关键帧 */
@keyframes bounce {
  0%, 20%, 53%, 80%, 100% {
    transform: translate3d(0, 0, 0);
  }
  40%, 43% {
    transform: translate3d(0, -8px, 0);
  }
  70% {
    transform: translate3d(0, -4px, 0);
  }
  90% {
    transform: translate3d(0, -2px, 0);
  }
}
</style>
