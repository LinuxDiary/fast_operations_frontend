<template>
  <div class="rust-box">
    <iframe
      class="iframe-box"
      :src="url"
      allow="camera; microphone; geolocation; storage-access; clipboard-read; clipboard-write; fullscreen; payment; usb; midi; encrypted-media; autoplay; picture-in-picture; display-capture; web-share; accelerometer; gyroscope; magnetometer; ambient-light-sensor; battery; bluetooth; nfc; speaker-selection; sync-xhr; xr-spatial-tracking"
      sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals allow-orientation-lock allow-pointer-lock allow-presentation allow-storage-access-by-user-activation allow-top-navigation allow-top-navigation-by-user-activation"
      loading="lazy"
      referrerpolicy="no-referrer-when-downgrade"
    />
  </div>
</template>
<script setup lang="ts">
const url = import.meta.env.VITE_API_BASE_URL + import.meta.env.VITE_RUSTFS_URL;
</script>
<style lang="scss" scoped>
.rust-box {
  width: 100%;
  height: calc(100vh - 150px);
  border: 0;
}
.iframe-box {
  width: 100%;
  // height: calc(100vh - 150px);
  height: 100%;
  border: 0;
}
</style>
