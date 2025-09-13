import type { Directive, DirectiveBinding } from 'vue';
import { createApp } from 'vue';
import ContextMenu from '@/components/contextMenu/index.vue';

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

// 存储右键菜单实例
const contextMenuInstances = new WeakMap();

/**
 * 创建右键菜单实例
 * @param el 绑定的元素
 * @param binding 指令绑定值
 */
function createContextMenuInstance(el: HTMLElement, binding: DirectiveBinding<ContextMenuBinding>) {
  // 如果已经存在实例，先销毁
  const existingInstance = contextMenuInstances.get(el);
  if (existingInstance) {
    existingInstance.unmount();
    contextMenuInstances.delete(el);
  }

  // 创建容器
  const container = document.createElement('div');
  document.body.appendChild(container);

  // 创建Vue应用实例
  const app = createApp(ContextMenu, {
    showCopy: binding.value?.showCopy ?? false,
    showRefresh: binding.value?.showRefresh ?? false,
    onOpenNewWindow: (data: any) => {
      if (binding.value?.onOpenNewWindow) {
        binding.value.onOpenNewWindow(data);
      } else {
        // 默认处理
        handleDefaultOpenNewWindow(binding.value, data);
      }
    },
    onCopy: (data: any) => {
      if (binding.value?.onCopy) {
        binding.value.onCopy(data);
      } else {
        // 默认复制
        handleDefaultCopy(data);
      }
    },
    onRefresh: () => {
      if (binding.value?.onRefresh) {
        binding.value.onRefresh();
      } else {
        // 默认刷新
        window.location.reload();
      }
    },
  });

  const instance = app.mount(container);

  // 存储实例信息
  contextMenuInstances.set(el, {
    app,
    instance,
    container,
    unmount: () => {
      app.unmount();
      document.body.removeChild(container);
    },
  });

  return instance;
}

/**
 * 默认的新窗口打开处理
 * @param bindingValue 指令绑定值
 * @param data 菜单数据
 */
async function handleDefaultOpenNewWindow(bindingValue: ContextMenuBinding, data: any) {
  try {
    const result = await window?.electronAPI?.openDetailWindow({
      windowId: `context-menu-${Date.now()}`,
      title: bindingValue?.title || '新窗口',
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
    const instance = createContextMenuInstance(el, binding);

    // 添加右键事件监听
    const handleContextMenu = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();

      // 显示右键菜单
      (instance as any).show(event, {
        element: el,
        binding: binding.value,
        ...binding.value,
      });
    };

    el.addEventListener('contextmenu', handleContextMenu);

    // 存储事件处理器，用于后续清理
    (el as any).__contextMenuHandler = handleContextMenu;
  },

  updated(el, binding) {
    // 更新实例
    createContextMenuInstance(el, binding);
  },

  unmounted(el) {
    // 清理事件监听器
    const handler = (el as any).__contextMenuHandler;
    if (handler) {
      el.removeEventListener('contextmenu', handler);
      delete (el as any).__contextMenuHandler;
    }

    // 清理右键菜单实例
    const instance = contextMenuInstances.get(el);
    if (instance) {
      instance.unmount();
      contextMenuInstances.delete(el);
    }
  },
};

export default vContextMenu;
