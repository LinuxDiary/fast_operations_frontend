<template>
  <iframe
    class="iframe-box"
    :src="url"
    ref="iframeRef"
    allow="camera; microphone; geolocation; storage-access; clipboard-read; clipboard-write; fullscreen; payment; usb; midi; encrypted-media; autoplay; picture-in-picture; display-capture; web-share; accelerometer; gyroscope; magnetometer; ambient-light-sensor; battery; bluetooth; nfc; speaker-selection; sync-xhr; xr-spatial-tracking"
    sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals allow-orientation-lock allow-pointer-lock allow-presentation allow-storage-access-by-user-activation allow-top-navigation allow-top-navigation-by-user-activation"
    loading="lazy"
    referrerpolicy="no-referrer-when-downgrade"
  />
</template>
<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { routeInterceptor } from '@/utils/routeInterceptor';
import { useUserStore } from '@/stores/user';
import { useRoutesStore } from '@/stores/routes';
import { setCookieBeforeLoad } from '@/utils/cookieBridge';

const url = ref('');

const iframeRef = ref<HTMLIFrameElement | null>(null);
const userStore = useUserStore();
const routesStore = useRoutesStore();

const applyRainbondAuth = async (targetUrl: string) => {
  const activeId = routesStore.activeRoute.value?.id ?? localStorage.getItem('activeRouteId') ?? 'default';
  const artifacts = userStore.getAuthArtifactsForRoute(activeId);
  if (!artifacts) return;
  if (artifacts.rainbondToken) {
    await setCookieBeforeLoad(targetUrl, 'token', artifacts.rainbondToken);
  }
};
onMounted(async () => {
  const target = routeInterceptor.getBaseURL().replace('/api', '') + import.meta.env.VITE_RAINBOND_URL;
  url.value = '';
  await applyRainbondAuth(target);
  url.value = target;
});

watch(
  () => routesStore.activeRoute.value?.id,
  async () => {
    const target = routeInterceptor.getBaseURL().replace('/api', '') + import.meta.env.VITE_RAINBOND_URL;
    url.value = '';
    await applyRainbondAuth(target);
    url.value = target;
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
