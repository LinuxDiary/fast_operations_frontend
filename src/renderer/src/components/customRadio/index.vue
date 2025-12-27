<template>
  <el-radio-group v-model="value">
    <el-radio v-for="item in options" :label="item.value" :key="item.value">
      {{ item.label }}
    </el-radio>
  </el-radio-group>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const options = ref([
  {
    label: '灵活',
    value: 'flexible',
  },
  {
    label: '完全',
    value: 'full',
  },
  {
    label: '严格',
    value: 'strict',
  },
  {
    label: '源拉取',
    value: 'origin_pull',
  },
  {
    label: '关闭',
    value: 'off',
  },
]);
const value = defineModel<string>('objValue',{
  type: String,
  default: '',
});
</script>
