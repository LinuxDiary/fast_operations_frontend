import { ref, nextTick } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import { useWindowManagerStore } from '@/stores/windowManager';

export interface ContextMenuOptions {
  showCopy?: boolean;
  showRefresh?: boolean;
  onOpenNewWindow?: (data: any) => void;
  onCopy?: (data: any) => void;
  onRefresh?: () => void;
}

export function useContextMenu(options: ContextMenuOptions = {}) {
  const contextMenuRef = ref<ComponentPublicInstance>();
  const contextMenuVisible = ref(false);
  const windowManagerStore = useWindowManagerStore();

  /**
   * 显示右键菜单
   * @param event 鼠标事件
   * @param data 菜单数据
   */
  const showContextMenu = (event: MouseEvent, data?: any) => {
    if (contextMenuRef.value) {
      (contextMenuRef.value as any).show(event, data);
    }
  };

  /**
   * 隐藏右键菜单
   */
  const hideContextMenu = () => {
    if (contextMenuRef.value) {
      (contextMenuRef.value as any).hide();
    }
  };

  /**
   * 处理在新窗口打开
   * @param data 菜单数据
   */
  const handleOpenNewWindow = async (data: any) => {
    if (options.onOpenNewWindow) {
      options.onOpenNewWindow(data);
    } else {
      // 默认处理逻辑
      try {
        const result = await windowManagerStore.openDetailWindow({
          windowId: `context-menu-${Date.now()}`,
          title: data?.title || '新窗口',
          component: data?.component || 'default',
          params: data?.params || {},
        });
        console.log('新窗口打开结果:', result);
      } catch (error) {
        console.error('打开新窗口失败:', error);
      }
    }
  };

  /**
   * 处理复制
   * @param data 菜单数据
   */
  const handleCopy = (data: any) => {
    if (options.onCopy) {
      options.onCopy(data);
    } else {
      // 默认复制逻辑
      if (data && typeof data === 'object') {
        navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      } else {
        navigator.clipboard.writeText(String(data || ''));
      }
    }
  };

  /**
   * 处理刷新
   */
  const handleRefresh = () => {
    if (options.onRefresh) {
      options.onRefresh();
    } else {
      // 默认刷新逻辑
      window.location.reload();
    }
  };

  /**
   * 更新菜单可见性
   * @param visible 是否可见
   */
  const updateVisible = (visible: boolean) => {
    contextMenuVisible.value = visible;
  };

  return {
    contextMenuRef,
    contextMenuVisible,
    showContextMenu,
    hideContextMenu,
    handleOpenNewWindow,
    handleCopy,
    handleRefresh,
    updateVisible,
    options: {
      showCopy: options.showCopy ?? false,
      showRefresh: options.showRefresh ?? false,
    },
  };
}
