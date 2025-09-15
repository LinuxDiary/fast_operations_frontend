<template>
  <div
    ref="contextMenuRef"
    v-show="visible"
    class="context-menu"
    :style="{ left: position.x + 'px', top: position.y + 'px' }"
    @click.stop
  >
    <div class="context-menu-item" @click="handleOpenInNewWindow">
      <el-icon><Plus /></el-icon>
      <span>在新窗口打开</span>
    </div>
    <div class="context-menu-item" @click="handleCopy" v-if="showCopy">
      <el-icon><DocumentCopy /></el-icon>
      <span>复制</span>
    </div>
    <div class="context-menu-item" @click="handleRefresh" v-if="showRefresh">
      <el-icon><Refresh /></el-icon>
      <span>刷新</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue';
import { Plus, DocumentCopy, Refresh } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

interface ContextMenuProps {
  visible?: boolean;
  showCopy?: boolean;
  showRefresh?: boolean;
  menuData?: any;
}

interface Position {
  x: number;
  y: number;
}

const props = withDefaults(defineProps<ContextMenuProps>(), {
  visible: false,
  showCopy: false,
  showRefresh: false,
});

const emit = defineEmits<{
  'update:visible': [visible: boolean];
  'open-new-window': [data: any];
  'copy': [data: any];
  'refresh': [];
}>();

const contextMenuRef = ref<HTMLElement>();
const visible = ref(false);
const position = reactive<Position>({ x: 0, y: 0 });
const menuData = ref<any>(null);

/**
 * 显示右键菜单
 * @param event 鼠标事件
 * @param data 菜单数据
 */
const show = (event: MouseEvent, data?: any) => {
  event.preventDefault();
  event.stopPropagation();

  menuData.value = data;
  position.x = event.clientX;
  position.y = event.clientY;

  // 确保菜单不会超出屏幕边界
  const menuWidth = 160;
  const menuHeight = 120;

  if (position.x + menuWidth > window.innerWidth) {
    position.x = window.innerWidth - menuWidth - 10;
  }

  if (position.y + menuHeight > window.innerHeight) {
    position.y = window.innerHeight - menuHeight - 10;
  }

  visible.value = true;
  emit('update:visible', true);
};

/**
 * 隐藏右键菜单
 */
const hide = () => {
  visible.value = false;
  emit('update:visible', false);
  menuData.value = null;
};

/**
 * 处理在新窗口打开
 */
const handleOpenInNewWindow = () => {
  emit('open-new-window', menuData.value);
  hide();
};

/**
 * 处理复制
 */
const handleCopy = () => {
  emit('copy', menuData.value);
  hide();
};

/**
 * 处理刷新
 */
const handleRefresh = () => {
  emit('refresh');
  hide();
};

/**
 * 点击其他地方隐藏菜单
 */
const handleClickOutside = (event: MouseEvent) => {
  if (contextMenuRef.value && !contextMenuRef.value.contains(event.target as Node)) {
    hide();
  }
};

/**
 * 按ESC键隐藏菜单
 */
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    hide();
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
  document.addEventListener('contextmenu', handleClickOutside);
  document.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
  document.removeEventListener('contextmenu', handleClickOutside);
  document.removeEventListener('keydown', handleKeydown);
});

// 暴露方法给父组件
defineExpose({
  show,
  hide,
});
</script>

<style scoped lang="scss">
.context-menu {
  position: fixed;
  z-index: 9999;
  background: white;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  padding: 4px 0;
  min-width: 160px;

  .context-menu-item {
    display: flex;
    align-items: center;
    padding: 8px 16px;
    cursor: pointer;
    font-size: 14px;
    color: #606266;
    transition: all 0.2s;

    &:hover {
      background-color: #f5f7fa;
      color: #409eff;
    }

    .el-icon {
      margin-right: 8px;
      font-size: 16px;
    }

    span {
      flex: 1;
    }
  }
}
</style>
