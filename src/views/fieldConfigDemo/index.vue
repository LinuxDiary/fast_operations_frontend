<template>
  <div class="field-config-demo">
    <FieldConfigBuilder />
  </div>
</template>

<script setup lang="ts">
import FieldConfigBuilder from '@/components/FieldConfigBuilder/index.vue'
</script>

<style lang="scss" scoped>
.field-config-demo {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.demo-header {
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  text-align: center;

  h1 {
    margin: 0 0 10px 0;
    font-size: 28px;
    font-weight: 600;
  }

  p {
    margin: 0;
    font-size: 16px;
    opacity: 0.9;
  }
}
</style>