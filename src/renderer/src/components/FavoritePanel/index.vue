<template>
  <div class="favorite-panel">
    <div class="panel-header">
      <span class="panel-title">收藏夹</span>
      <span class="panel-count">{{ favoriteMenus.length }} 项</span>
    </div>

    <div v-if="favoriteMenus.length === 0" class="panel-empty">
      <el-empty description="暂无收藏，鼠标悬停菜单项点击★收藏" :image-size="60" />
    </div>

    <ul v-else class="favorite-list" @dragover.prevent>
      <li
        v-for="(item, index) in favoriteMenus"
        :key="item.path"
        class="favorite-item"
        :class="{ 'drag-over': dragOverIndex === index, 'dragging': dragIndex === index }"
        draggable="true"
        @dragstart="onDragStart($event, index)"
        @dragover.prevent="onDragOver($event, index)"
        @drop="onDrop($event, index)"
        @dragend="onDragEnd"
      >
        <el-icon class="drag-handle">
          <Grid />
        </el-icon>
        <div class="item-icon" @click="openInNewWindow(item)">
          <img
            v-if="item.icon"
            :src="getIconUrl(item.icon)"
            class="menu-icon"
            alt=""
          />
          <el-icon v-else><Document /></el-icon>
        </div>
        <span class="item-title" @click="openInNewWindow(item)">{{ item.title }}</span>
        <el-button
          type="text"
          class="delete-btn"
          @click.stop="removeFavorite(item.path)"
          title="移除收藏"
        >
          <el-icon><Close /></el-icon>
        </el-button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Grid, Document, Close } from '@element-plus/icons-vue';
import { useFavoritesStore } from '@/stores/favorites';
import { useWindowManagerStore } from '@/stores/windowManager';
import { storeToRefs } from 'pinia';
import type { FavoriteItem } from '@/stores/favorites';

const favoritesStore = useFavoritesStore();
const windowManagerStore = useWindowManagerStore();
const { favoriteMenus } = storeToRefs(favoritesStore);
const { removeFavorite, reorder } = favoritesStore;

// 拖拽状态
const dragIndex = ref<number>(-1);
const dragOverIndex = ref<number>(-1);

const getIconUrl = (icon: string) => {
  try {
    return new URL(`../../assets/menu/${icon}.png`, import.meta.url).href;
  } catch {
    return '';
  }
};

const openInNewWindow = (item: FavoriteItem) => {
  if (!item.componentKey) return;
  windowManagerStore.openDetailWindow({
    windowId: item.componentKey,
    component: item.componentKey,
    title: item.title,
    params: {},
  });
};

const onDragStart = (_: DragEvent, index: number) => {
  dragIndex.value = index;
};

const onDragOver = (_: DragEvent, index: number) => {
  if (dragIndex.value === index) return;
  dragOverIndex.value = index;
};

const onDrop = (_: DragEvent, dropIndex: number) => {
  if (dragIndex.value < 0 || dragIndex.value === dropIndex) {
    onDragEnd();
    return;
  }
  const newList = [...favoriteMenus.value];
  const [moved] = newList.splice(dragIndex.value, 1);
  newList.splice(dropIndex, 0, moved);
  reorder(newList);
  onDragEnd();
};

const onDragEnd = () => {
  dragIndex.value = -1;
  dragOverIndex.value = -1;
};
</script>

<style scoped lang="scss">
.favorite-panel {
  min-width: 240px;
  max-width: 300px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0 10px;
  border-bottom: 1px solid #e4e7ed;
  margin-bottom: 8px;

  .panel-title {
    font-size: 14px;
    font-weight: 600;
    color: #303133;
  }

  .panel-count {
    font-size: 12px;
    color: #909399;
  }
}

.panel-empty {
  padding: 8px 0;
}

.favorite-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 360px;
  overflow-y: auto;
}

.favorite-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 4px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
  border: 1px solid transparent;

  &:hover {
    background: #f5f7fa;

    .delete-btn {
      opacity: 1;
    }
  }

  &.drag-over {
    border-color: var(--el-color-primary);
    background: #ecf5ff;
  }

  &.dragging {
    opacity: 0.4;
  }

  .drag-handle {
    color: #c0c4cc;
    cursor: grab;
    font-size: 14px;
    flex-shrink: 0;

    &:active {
      cursor: grabbing;
    }
  }

  .item-icon {
    flex-shrink: 0;
    display: flex;
    align-items: center;

    .menu-icon {
      width: 16px;
      height: 16px;
    }
  }

  .item-title {
    flex: 1;
    font-size: 13px;
    color: #303133;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    &:hover {
      color: var(--el-color-primary);
    }
  }

  .delete-btn {
    opacity: 0;
    transition: opacity 0.15s;
    padding: 0;
    color: #909399;
    flex-shrink: 0;

    &:hover {
      color: var(--el-color-danger);
    }
  }
}
</style>
