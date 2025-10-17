<template>
  <iframe
    class="iframe-box"
    :src="url"
    allow="camera; microphone; geolocation; storage-access; clipboard-read; clipboard-write; fullscreen; payment; usb; midi; encrypted-media; autoplay; picture-in-picture; display-capture; web-share; accelerometer; gyroscope; magnetometer; ambient-light-sensor; battery; bluetooth; nfc; speaker-selection; sync-xhr; xr-spatial-tracking"
    sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals allow-orientation-lock allow-pointer-lock allow-presentation allow-storage-access-by-user-activation allow-top-navigation allow-top-navigation-by-user-activation"
    loading="lazy"
    referrerpolicy="no-referrer-when-downgrade"
  />
</template>
<script setup lang="ts">
import { routeInterceptor } from '@/utils/routeInterceptor';

const url = routeInterceptor.getBaseURL().replace('/api', '') + import.meta.env.VITE_RAINBOND_URL;
console.log('url', url);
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
