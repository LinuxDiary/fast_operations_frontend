<template>
  <el-switch v-model="value" active-text="on" inactive-text="off" active-value="on" inactive-value="off"></el-switch>
</template>

<script setup lang="ts">

const value = defineModel({
  type: Boolean,
  default: false,
});
</script>
