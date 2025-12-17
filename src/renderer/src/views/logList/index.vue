<template>
  <div v-loading="loading" element-loading-background="#fff">
    <iframe
      class="iframe-box"
      :src="url"
      ref="iframeRef"
      allow="camera; microphone; geolocation; storage-access; clipboard-read; clipboard-write; fullscreen; payment; usb; midi; encrypted-media; autoplay; picture-in-picture; display-capture; web-share; accelerometer; gyroscope; magnetometer; ambient-light-sensor; battery; bluetooth; nfc; speaker-selection; sync-xhr; xr-spatial-tracking"
      sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals allow-orientation-lock allow-pointer-lock allow-presentation allow-storage-access-by-user-activation allow-top-navigation allow-top-navigation-by-user-activation"
      loading="lazy"
      referrerpolicy="no-referrer-when-downgrade"
    />
  </div>
</template>
<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { routeInterceptor } from '@/utils/routeInterceptor';
import { useUserStore } from '@/stores/user';
import { useRoutesStore } from '@/stores/routes';
import { setCookieBeforeLoad, seedLocalStorageBeforeLoad, seedLocalStorageInEmbeddedFrame } from '@/utils/cookieBridge';

const url = ref('');
const loading = ref(true);
const iframeRef = ref<HTMLIFrameElement | null>(null);
const userStore = useUserStore();
const routesStore = useRoutesStore();

const applyOpenObserveAuth = async (targetUrl: string) => {
  const activeId = routesStore.activeRoute.value?.id ?? localStorage.getItem('activeRouteId') ?? 'default';
  const artifacts = userStore.getAuthArtifactsForRoute(activeId);
  if (!artifacts) return;
  console.log('[logList] applyOpenObserveAuth start', {
    targetUrl,
    activeId,
    hasToken: !!artifacts.openObserveAuthToken,
    hasUserInfo: !!artifacts.userInfo,
  });
  const items: { key: string; value: string }[] = [];
  if (artifacts.openObserveAuthToken) {
    await setCookieBeforeLoad(targetUrl, 'auth_tokens', artifacts.openObserveAuthToken);
    // items.push({ key: 'token', value: artifacts.openObserveAuthToken });
  }
  if (artifacts.userInfo) {
    const userInfoStr =
      typeof artifacts.userInfo === 'string' ? artifacts.userInfo : JSON.stringify(artifacts.userInfo);
    items.push({ key: 'userInfo', value: userInfoStr });
  }
  if (items.length > 0) {
    const res = await seedLocalStorageBeforeLoad(targetUrl, items);
    console.log('[logList] seedLocalStorage result', res);
    if (!res?.success) {
      console.log('[logList] seedLocalStorage failed, url or auth may be redirected', { targetUrl });
    }
  }
  console.log('[logList] applyOpenObserveAuth done');
};

onMounted(async () => {
  const target = routeInterceptor.getBaseURL().replace('/api', '') + import.meta.env.VITE_LOG_URL;
  url.value = '';
  try {
    const iframeEl = iframeRef.value;
    if (iframeEl) {
      const handleLoad = async () => {
        const activeId = routesStore.activeRoute.value?.id ?? localStorage.getItem('activeRouteId') ?? 'default';
        const artifacts = userStore.getAuthArtifactsForRoute(activeId);
        const items: ReadonlyArray<{ key: string; value: string }> = artifacts?.userInfo
          ? [
              {
                key: 'userInfo',
                value: typeof artifacts.userInfo === 'string' ? artifacts.userInfo : JSON.stringify(artifacts.userInfo),
              },
            ]
          : [];
        if (items.length > 0) {
          const res = await seedLocalStorageInEmbeddedFrame(target, items, 5000);
          console.log('[logList] seedLocalStorageInEmbeddedFrame result', res);
        }
      };
      iframeEl.addEventListener('load', handleLoad, { once: true });
    }
    await applyOpenObserveAuth(target);
  } finally {
    url.value = target;
    setTimeout(() => {
      url.value = '';
    }, 1000);

    setTimeout(() => {
      // setCooki÷eBeforeLoad(target, 'auth_tokens', artifacts?.openObserveAuthToken || '');
      url.value = target;
      loading.value = false;
    }, 2000);
    // url.value = target;
  }
});

watch(
  () => routesStore.activeRoute.value?.id,
  async () => {
    const target = routeInterceptor.getBaseURL().replace('/api', '') + import.meta.env.VITE_LOG_URL;
    url.value = '';
    try {
      const iframeEl = iframeRef.value;
      if (iframeEl) {
        const handleLoad = async () => {
          const activeId = routesStore.activeRoute.value?.id ?? localStorage.getItem('activeRouteId') ?? 'default';
          const artifacts = userStore.getAuthArtifactsForRoute(activeId);
          const items: ReadonlyArray<{ key: string; value: string }> = artifacts?.userInfo
            ? [
                {
                  key: 'userInfo',
                  value:
                    typeof artifacts.userInfo === 'string' ? artifacts.userInfo : JSON.stringify(artifacts.userInfo),
                },
              ]
            : [];
          if (items.length > 0) {
            const res = await seedLocalStorageInEmbeddedFrame(target, items, 5000);
            console.log('[logList] seedLocalStorageInEmbeddedFrame result', res);
          }
        };
        iframeEl.addEventListener('load', handleLoad, { once: true });
      }
      await applyOpenObserveAuth(target);
    } finally {
      setTimeout(() => {
        // setCooki÷eBeforeLoad(target, 'auth_tokens', artifacts?.openObserveAuthToken || '');
        url.value = target;
      }, 6000);
    }
  }
);
</script>
<style lang="scss" scoped>
.iframe-box {
  width: 100%;
  height: calc(100vh - 150px);
  border: 0;
}
.stdout-pre {
  white-space: pre-wrap;
  height: 200px;
  overflow: auto;
}
.page_client_config {
  .page_search {
    display: flex;
    // margin: 40px 0;

    .search_div {
      display: flex;
      margin-right: 20px;
      white-space: nowrap;

      > span {
        line-height: 32px;
        margin-right: 5px;
        font-size: 14px;
      }

      .el-select {
        width: 200px;
        vertical-align: middle;
      }

      .el-input {
        width: 200px;
      }
    }
  }

  .table_date {
    .create_btn {
      // text-align: right;
      display: flex;
      justify-content: space-between;
      margin-bottom: 20px;
    }
  }
}

.el-badge {
  margin: 0 20px 0 5px;

  .el-radio {
    margin-right: 0px;
  }
}
</style>
