<template>
  <span v-if="!displayText">-</span>
  <el-tooltip v-else :content="text" placement="top" effect="light">
    <el-tag :type="type" :size="size" class="remark-tag">{{ truncated }}</el-tag>
  </el-tooltip>
</template>

<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  text?: string;
  previewLength?: number;
  type?: 'primary' | 'success' | 'info' | 'warning' | 'danger';
  size?: 'small' | 'default' | 'large';
}
const props = withDefaults(defineProps<Props>(), {
  previewLength: 3,
  type: 'primary',
  size: 'small',
});

const displayText = computed(() => String(props.text ?? '').trim());
const truncated = computed(() => {
  const t = displayText.value;
  if (!t) return '';
  if (t.length <= props.previewLength) return t;
  return `${t.slice(0, props.previewLength)}...`;
});
</script>

<style scoped lang="scss">
.remark-tag {
  cursor: default;
}
</style>
