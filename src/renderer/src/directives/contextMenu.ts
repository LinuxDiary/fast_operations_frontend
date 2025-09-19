import type { Directive, DirectiveBinding } from 'vue';
import { createApp } from 'vue';
import ContextMenu from '@/components/contextMenu/index.vue';
import { useWindowManagerStore } from '@/stores/windowManager';

interface ContextMenuBinding {
  component?: string;
  title?: string;
  params?: any;
  showCopy?: boolean;
  showRefresh?: boolean;
  onOpenNewWindow?: (data: any) => void;
  onCopy?: (data: any) => void;
  onRefresh?: () => void;
}

// 全局单例右键菜单实例
let globalContextMenuInstance: any = null;
let globalContextMenuContainer: HTMLElement | null = null;
let globalContextMenuApp: any = null;

// 存储元素绑定信息
const elementBindings = new WeakMap<HTMLElement, ContextMenuBinding>();

/**
 * 获取或创建全局右键菜单实例
 */
function getGlobalContextMenuInstance() {
  if (!globalContextMenuInstance) {
    // 创建容器
    globalContextMenuContainer = document.createElement('div');
    document.body.appendChild(globalContextMenuContainer);

    // 创建Vue应用实例
    globalContextMenuApp = createApp(ContextMenu, {
      showCopy: false,
      showRefresh: false,
      onOpenNewWindow: handleGlobalOpenNewWindow,
      onCopy: handleGlobalCopy,
      onRefresh: handleGlobalRefresh,
    });

    globalContextMenuInstance = globalContextMenuApp.mount(globalContextMenuContainer);
  }

  return globalContextMenuInstance;
}

/**
 * 更新全局菜单实例的显示选项
 */
function updateGlobalMenuOptions(binding: ContextMenuBinding) {
  if (globalContextMenuInstance && globalContextMenuApp) {
    // 重新创建实例以更新props
    globalContextMenuApp.unmount();

    globalContextMenuApp = createApp(ContextMenu, {
      showCopy: binding.showCopy ?? false,
      showRefresh: binding.showRefresh ?? false,
      onOpenNewWindow: handleGlobalOpenNewWindow,
      onCopy: handleGlobalCopy,
      onRefresh: handleGlobalRefresh,
    });

    globalContextMenuInstance = globalContextMenuApp.mount(globalContextMenuContainer!);
  }
}

/**
 * 销毁全局右键菜单实例
 */
function destroyGlobalContextMenuInstance() {
  if (globalContextMenuInstance && globalContextMenuApp && globalContextMenuContainer) {
    globalContextMenuApp.unmount();
    document.body.removeChild(globalContextMenuContainer);
    globalContextMenuInstance = null;
    globalContextMenuApp = null;
    globalContextMenuContainer = null;
  }
}

// 当前激活的绑定信息
let currentBinding: ContextMenuBinding | null = null;

/**
 * 全局新窗口打开处理
 */
function handleGlobalOpenNewWindow(data: any) {
  if (currentBinding?.onOpenNewWindow) {
    currentBinding.onOpenNewWindow(data);
  } else {
    handleDefaultOpenNewWindow(currentBinding, data);
  }
}

/**
 * 全局复制处理
 */
function handleGlobalCopy(data: any) {
  if (currentBinding?.onCopy) {
    currentBinding.onCopy(data);
  } else {
    handleDefaultCopy(data);
  }
}

/**
 * 全局刷新处理
 */
function handleGlobalRefresh() {
  if (currentBinding?.onRefresh) {
    currentBinding.onRefresh();
  } else {
    window.location.reload();
  }
}

/**
 * 默认的新窗口打开处理
 * @param bindingValue 指令绑定值
 * @param data 菜单数据
 */
async function handleDefaultOpenNewWindow(bindingValue: ContextMenuBinding, data: any) {
  try {
    const windowManagerStore = useWindowManagerStore();
    const windowTitle = bindingValue?.title?.includes('新窗口') ? bindingValue.title : `${bindingValue.title} - 新窗口`;
    const result = await windowManagerStore.openDetailWindow({
      windowId: `context-menu-${Date.now()}`,
      // title: bindingValue?.title || '新窗口',
      title: windowTitle,
      component: bindingValue?.component || 'default',
      params: bindingValue?.params || {},
    });
    console.log('新窗口打开结果:', result);
  } catch (error) {
    console.error('打开新窗口失败:', error);
  }
}

/**
 * 默认的复制处理
 * @param data 要复制的数据
 */
function handleDefaultCopy(data: any) {
  try {
    let textToCopy = '';
    if (data && typeof data === 'object') {
      textToCopy = JSON.stringify(data, null, 2);
    } else {
      textToCopy = String(data || '');
    }
    navigator.clipboard.writeText(textToCopy);
    console.log('已复制到剪贴板');
  } catch (error) {
    console.error('复制失败:', error);
  }
}

/**
 * 右键菜单指令
 */
export const vContextMenu: Directive<HTMLElement, ContextMenuBinding> = {
  mounted(el, binding) {
    // 存储绑定信息
    elementBindings.set(el, binding.value);

    // 添加右键事件监听
    const handleContextMenu = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();

      // 获取当前元素的绑定信息
      const elementBinding = elementBindings.get(el);
      if (!elementBinding) return;

      // 设置当前激活的绑定信息
      currentBinding = elementBinding;

      // 更新全局菜单选项
      updateGlobalMenuOptions(elementBinding);

      // 获取全局实例
      const instance = getGlobalContextMenuInstance();

      // 显示右键菜单
      instance.show(event, {
        element: el,
        binding: elementBinding,
        ...elementBinding,
      });
    };

    el.addEventListener('contextmenu', handleContextMenu);

    // 存储事件处理器，用于后续清理
    (el as any).__contextMenuHandler = handleContextMenu;
  },

  updated(el, binding) {
    // 更新绑定信息
    elementBindings.set(el, binding.value);
  },

  unmounted(el) {
    // 清理事件监听器
    const handler = (el as any).__contextMenuHandler;
    if (handler) {
      el.removeEventListener('contextmenu', handler);
      delete (el as any).__contextMenuHandler;
    }

    // 清理绑定信息
    elementBindings.delete(el);

    // 如果没有元素绑定了，可以考虑销毁全局实例（可选）
    // 这里暂时保留全局实例，避免频繁创建销毁
  },
};

// 页面卸载时清理全局实例
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    destroyGlobalContextMenuInstance();
  });
}

export default vContextMenu;
