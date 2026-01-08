/**
 * 页面映射配置（从 routes 单一来源派生）
 * - availablePages：用于首页快捷入口选择
 * - componentMap：路径 -> componentKey，用于窗口/菜单的组件名推导
 * - dynamicComponentMap：componentKey -> 动态 import，用于详情窗口加载
 */

import type { RouteRecordRaw } from 'vue-router';
import { appRoutes, detailComponentRoutes } from '@/router/appRoutes';

// 页面信息接口
interface PageInfo {
  path: string;
  title: string;
  component: string;
  icon: string;
  description: string;
}

type AnyRoute = RouteRecordRaw & {
  meta?: {
    title?: string;
    icon?: string;
    description?: string;
    hideInMenu?: boolean;
    componentKey?: string;
  };
  children?: AnyRoute[];
};

const allRoutes = [...(appRoutes as unknown as AnyRoute[]), ...(detailComponentRoutes as unknown as AnyRoute[])];

const walkRoutes = (routes: AnyRoute[], cb: (r: AnyRoute) => void) => {
  for (const r of routes) {
    cb(r);
    if (Array.isArray(r.children) && r.children.length) {
      walkRoutes(r.children, cb);
    }
  }
};

/**
 * 可用页面列表（用于首页快捷入口；只收集有 path + componentKey 的可导航页面）
 * 注意：hideInMenu 的页面默认不出现在可选列表里
 */
export const availablePages: PageInfo[] = (() => {
  const pages: PageInfo[] = [];
  walkRoutes(allRoutes, r => {
    const meta = (r.meta || {}) as AnyRoute['meta'];
    const path = String((r as any).path || '');
    const key = String(meta?.componentKey || '').trim();

    if (!path || !key) return;
    if (meta?.hideInMenu) return;

    pages.push({
      path,
      title: String(meta?.title || path),
      component: key,
      icon: String(meta?.icon || ''),
      description: String(meta?.description || ''),
    });
  });
  return pages;
})();

// 根据路径获取页面信息
export const getPageByPath = (path: string): PageInfo | undefined => {
  return availablePages.find(page => page.path === path);
};

// 根据组件名获取页面信息
export const getPageByComponent = (component: string): PageInfo | undefined => {
  return availablePages.find(page => page.component === component);
};

// 获取所有页面路径
export const getAllPaths = (): string[] => {
  return availablePages.map(page => page.path);
};

// 获取所有页面标题
export const getAllTitles = (): string[] => {
  return availablePages.map(page => page.title);
};

// 路径到组件名的映射（从 routes 派生）
export const componentMap: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  walkRoutes(allRoutes, r => {
    const meta = (r.meta || {}) as AnyRoute['meta'];
    const path = String((r as any).path || '');
    const key = String(meta?.componentKey || '').trim();
    if (!path || !key) return;
    map[path] = key;
  });
  return map;
})();

// 动态组件导入映射（从 routes 派生）
export const dynamicComponentMap: Record<string, () => Promise<any>> = (() => {
  const map: Record<string, () => Promise<any>> = {};
  walkRoutes(allRoutes, r => {
    const meta = (r.meta || {}) as AnyRoute['meta'];
    const key = String(meta?.componentKey || '').trim();
    if (!key) return;

    const comp: any = (r as any).component;
    // 只收集“可动态 import”的组件（函数形式）
    if (typeof comp === 'function') {
      map[key] = comp;
    }
  });
  return map;
})();

export type { PageInfo };
