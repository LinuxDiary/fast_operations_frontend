<template>
  <selectAwsAccount v-model:objValue="value" accountType="cloudflare" placeholder="请选择Cloudflare账户" />
</template>
<script setup lang="ts">
import selectAwsAccount from '@/components/selectAwsAccount/index.vue';
const value = defineModel<string>('objValue',{
  default: '',
});
</script>
