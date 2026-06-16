import { createRouter, createWebHashHistory, RouteRecordRaw } from 'vue-router';
import { useUserStore } from '@/stores/user';
// 统一使用别名路径，避免同一文件被以不同 specifier 引入导致的重复模块实例/初始化顺序问题
import { appRoutes, buildAllowedPageSet, detailComponentRoutes, getLayoutRoutePaths } from '@/router/appRoutes';

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    ...(appRoutes as unknown as RouteRecordRaw[]),
    ...(detailComponentRoutes as unknown as RouteRecordRaw[]),
    {
      path: '/ai-assistant-window',
      component: { template: '<div />' },
      meta: { requiresAuth: false },
    },
  ],
});

const protectedLayoutPaths = new Set(getLayoutRoutePaths());
// 公共路由白名单：不做 token/pages 权限判断，避免 404 等页面被权限守卫导致死循环
// 注意：/home 作为首页入口也不走 pages 权限判断
const publicPaths = new Set(['/login', '/shell', '/404', '/home', '/ai-assistant-window']);

/**
 * 路由守卫 - 检测token，未登录则跳转到登录页
 */
router.beforeEach(async (to, _from, next) => {
  const userStore = useUserStore();
  const token = userStore.getToken();

  // 白名单 or 显式不需要鉴权的路由：直接放行
  if (publicPaths.has(to.path) || to.meta?.requiresAuth === false) {
    next();
    return;
  }

  // 检查token是否存在
  if (!token || token === '' || token === 'Bearer ') {
    // 没有token，跳转到登录页
    next('/login');
    return;
  }

  // 确保 pages 已加载（用于菜单/路由权限）
  // - /home：不走“缓存判断”的 shortcut（始终尝试刷新一次 info），但 /home 本身不做 pages 权限判断
  // - 其他路由：有缓存不阻塞，后台刷新；无缓存才等待接口
  if (to.path === '/home') {
    userStore.ensureUserInfoLoaded();
  } else if (Array.isArray(userStore.pages) && userStore.pages.length > 0) {
    userStore.ensureUserInfoLoaded();
  } else {
    try {
      await userStore.ensureUserInfoLoaded();
    } catch {
      // ignore
    }
  }

  // info.is_super=true：不做路由 pages 权限判断，直接放行
  if (userStore.is_super) {
    next();
    return;
  }

  // 只对 layout children（appRoutes.ts:51-339）做 pages 权限判断
  if (protectedLayoutPaths.has(to.path)) {
    const allowed = buildAllowedPageSet(userStore.pages);
    if (!allowed.has(to.path)) {
      const fallback = Array.from(allowed).find(p => protectedLayoutPaths.has(String(p))) || '/404';
      // 避免重定向到同一路由造成死循环
      if (fallback === to.path) {
        next();
        return;
      }
      next(fallback);
      return;
    }
  }

  // 有token，正常访问
  next();
});

export default router;
