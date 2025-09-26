<template>
  <el-tooltip>
    <template #content>
      {{ formatTime(time) }}
    </template>
    <span>{{ formatEasyTime(time) }}</span>
  </el-tooltip>
</template>

<script setup lang="ts">
import { dayjs } from 'element-plus';
defineProps({
  time: {
    type: String,
    default: '',
  },
});
const formatTime = (time: string) => {
  if (time === '' || time == '0') {
    return '';
  }
  if (Number.isNaN(Number(time))) {
    return dayjs(time).format('YYYY-MM-DD HH:mm:ss');
  } else {
    return dayjs(Number(time)).format('YYYY-MM-DD HH:mm:ss');
  }
};
const formatEasyTime = (time: string) => {
  if (time === '' || time == '0') {
    return '';
  }
  if (Number.isNaN(Number(time))) {
    return dayjs(time).format('MM-DD');
  } else {
    return dayjs(Number(time)).format('MM-DD');
  }
};
</script>
