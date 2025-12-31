<template>
  <el-dialog v-model="visible" title="原始数据" width="900px">
    <div class="raw-meta">{{ title }}</div>
    <el-input type="textarea" :rows="20" :model-value="text" readonly />
    <template #footer>
      <el-button @click="$emit('copy')">复制</el-button>
      <el-button type="primary" @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
const visible = defineModel<boolean>('visible', { required: true });

defineProps<{
  title: string;
  text: string;
}>();

defineEmits<{
  copy: [];
}>();
</script>

<style scoped>
.raw-meta {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}
</style>
