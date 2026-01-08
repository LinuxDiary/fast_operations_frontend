import { createRouter, createWebHashHistory, RouteRecordRaw } from 'vue-router';
import { useUserStore } from '@/stores/user';
// 统一使用别名路径，避免同一文件被以不同 specifier 引入导致的重复模块实例/初始化顺序问题
import { appRoutes, detailComponentRoutes } from '@/router/appRoutes';

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [...(appRoutes as unknown as RouteRecordRaw[]), ...(detailComponentRoutes as unknown as RouteRecordRaw[])],
});

/**
 * 路由守卫 - 检测token，未登录则跳转到登录页
 */
router.beforeEach((to, _from, next) => {
  const userStore = useUserStore();
  const token = userStore.getToken();

  // 如果访问登录页或shell页面，直接放行
  if (to.path === '/login' || to.path === '/shell' || to.meta?.requiresAuth === false) {
    next();
    return;
  }

  // 检查token是否存在
  if (!token || token === '' || token === 'Bearer ') {
    // 没有token，跳转到登录页
    next('/login');
    return;
  }

  // 有token，正常访问
  next();
});

export default router;
