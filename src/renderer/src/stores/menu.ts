import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import type { AppRouteRecord } from '@/router/appRoutes';
import { appRoutes, buildAuthorizedAppRoutes } from '@/router/appRoutes';
import { useUserStore } from '@/stores/user';

export interface MenuItem {
  path: string;
  name?: string;
  component?: unknown;
  redirect?: string;
  meta: {
    title: string;
    icon?: string;
    roles?: string[];
  };
  children?: MenuItem[];
  hidden?: boolean;
}

const buildMenusFromRoutes = (routes: AppRouteRecord[]): MenuItem[] => {
  const toMenu = (r: AppRouteRecord): MenuItem | null => {
    const meta = r.meta || {};
    const hide = !!meta.hideInMenu;

    const title = meta.title;
    const icon = meta.icon;
    const roles = (meta as any).roles as string[] | undefined;

    const children = Array.isArray(r.children)
      ? (r.children.map(c => toMenu(c)).filter(Boolean) as MenuItem[])
      : undefined;

    if (!title && (!children || children.length === 0)) return null;

    // hideInMenu：隐藏自身，但如果有 children 则把 children 向上透出
    if (hide) {
      if (children && children.length) {
        return {
          path: r.path,
          name: String(r.name || ''),
          meta: { title: title || '', icon, roles },
          children,
          hidden: true,
        };
      }
      return null;
    }

    return {
      path: r.path,
      name: r.name as string | undefined,
      component: (r as any).component,
      redirect: r.redirect as string | undefined,
      meta: {
        title: title || String(r.path),
        icon,
        roles,
      },
      ...(children && children.length ? { children } : {}),
    };
  };

  const layout = routes.find(r => r.path === '/');
  const roots = (layout?.children || []) as AppRouteRecord[];

  return roots
    .map(r => toMenu(r))
    .filter(Boolean)
    .flatMap(m => {
      if (m?.hidden && m.children?.length) return m.children;
      return m ? [m] : [];
    });
};

export const useMenuStore = defineStore('menu', () => {
  const userStore = useUserStore();

  // is_super=true：不做权限判断，直接展示全部菜单；否则按 pages 权限裁剪
  const menus = computed<MenuItem[]>(() => {
    if (userStore.is_super) return buildMenusFromRoutes(appRoutes);
    return buildMenusFromRoutes(buildAuthorizedAppRoutes(userStore.pages));
  });

  // 预留：可用路由 path 列表（未来权限/快捷入口时复用）
  const routes = ref<string[]>([]);

  return {
    menus,
    routes,
  };
});
