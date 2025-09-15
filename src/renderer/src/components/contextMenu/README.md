# 右键菜单组件使用说明

## 概述

右键菜单组件提供了一个通用的右键菜单功能，支持在新窗口打开、复制、刷新等操作。

## 组件文件

- `components/contextMenu/index.vue` - 右键菜单组件
- `composables/useContextMenu.ts` - 右键菜单组合式函数
- `directives/contextMenu.ts` - 右键菜单指令

## 使用方式

### 1. 使用指令（推荐）

最简单的使用方式是通过 `v-context-menu` 指令：

```vue
<template>
  <!-- 基础用法 -->
  <div v-context-menu="{ component: 'server-manage', title: '服务器管理' }">
    右键点击这里
  </div>

  <!-- 完整配置 -->
  <div
    v-context-menu="{
      component: 'project-manage',
      title: '项目管理',
      params: { id: 123 },
      showCopy: true,
      showRefresh: true,
      onOpenNewWindow: handleOpenNewWindow,
      onCopy: handleCopy,
      onRefresh: handleRefresh
    }"
  >
    右键点击这里（完整功能）
  </div>
</template>

<script setup lang="ts">
const handleOpenNewWindow = (data: any) => {
  console.log('自定义新窗口打开逻辑', data);
};

const handleCopy = (data: any) => {
  console.log('自定义复制逻辑', data);
};

const handleRefresh = () => {
  console.log('自定义刷新逻辑');
};
</script>
```

### 2. 使用组合式函数

```vue
<template>
  <div @contextmenu="showContextMenu($event, menuData)">
    右键点击这里
  </div>

  <ContextMenu
    ref="contextMenuRef"
    :show-copy="options.showCopy"
    :show-refresh="options.showRefresh"
    @open-new-window="handleOpenNewWindow"
    @copy="handleCopy"
    @refresh="handleRefresh"
  />
</template>

<script setup lang="ts">
import { useContextMenu } from '@/composables/useContextMenu';
import ContextMenu from '@/components/contextMenu/index.vue';

const menuData = {
  component: 'server-manage',
  title: '服务器管理',
  params: { id: 123 }
};

const {
  contextMenuRef,
  showContextMenu,
  handleOpenNewWindow,
  handleCopy,
  handleRefresh,
  options
} = useContextMenu({
  showCopy: true,
  showRefresh: true,
  onOpenNewWindow: (data) => {
    console.log('打开新窗口', data);
  },
  onCopy: (data) => {
    console.log('复制数据', data);
  },
  onRefresh: () => {
    console.log('刷新页面');
  }
});
</script>
```

### 3. 直接使用组件

```vue
<template>
  <div @contextmenu="handleContextMenu">
    右键点击这里
  </div>

  <ContextMenu
    ref="contextMenuRef"
    :show-copy="true"
    :show-refresh="true"
    @open-new-window="handleOpenNewWindow"
    @copy="handleCopy"
    @refresh="handleRefresh"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import ContextMenu from '@/components/contextMenu/index.vue';

const contextMenuRef = ref();

const handleContextMenu = (event: MouseEvent) => {
  const menuData = {
    component: 'server-manage',
    title: '服务器管理',
    params: { id: 123 }
  };

  contextMenuRef.value?.show(event, menuData);
};

const handleOpenNewWindow = (data: any) => {
  console.log('打开新窗口', data);
};

const handleCopy = (data: any) => {
  console.log('复制数据', data);
};

const handleRefresh = () => {
  console.log('刷新页面');
};
</script>
```

## 配置选项

### 指令配置

```typescript
interface ContextMenuBinding {
  component?: string;     // 组件名称，用于新窗口打开
  title?: string;        // 窗口标题
  params?: any;          // 传递给新窗口的参数
  showCopy?: boolean;    // 是否显示复制选项
  showRefresh?: boolean; // 是否显示刷新选项
  onOpenNewWindow?: (data: any) => void; // 自定义新窗口打开处理
  onCopy?: (data: any) => void;          // 自定义复制处理
  onRefresh?: () => void;                // 自定义刷新处理
}
```

### 组合式函数配置

```typescript
interface ContextMenuOptions {
  showCopy?: boolean;
  showRefresh?: boolean;
  onOpenNewWindow?: (data: any) => void;
  onCopy?: (data: any) => void;
  onRefresh?: () => void;
}
```

## 支持的组件映射

在 `detail/index.vue` 中已配置的组件映射：

- `server-manage` - 服务器管理
- `project-manage` - 项目管理
- `template-manage` - 模板管理
- `cloud-build` - 云打包
- `cloud-host` - 云主机管理
- `script-manage` - 脚本管理
- `task-manage` - 任务管理
- `user-management` - 用户管理
- `resource-manage` - 资源管理
- 等等...

## 注意事项

1. 右键菜单会自动处理边界检测，确保不会超出屏幕范围
2. 点击菜单外部或按ESC键会自动隐藏菜单
3. 指令会自动处理组件的挂载和卸载
4. 默认的新窗口打开功能需要 `window.electronAPI.openDetailWindow` 支持
5. 复制功能使用浏览器的 `navigator.clipboard` API

## 样式定制

右键菜单的样式可以通过修改 `components/contextMenu/index.vue` 中的CSS来定制：

```scss
.context-menu {
  // 自定义菜单容器样式
}

.context-menu-item {
  // 自定义菜单项样式
}
```
