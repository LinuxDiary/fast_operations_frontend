<template>
  <el-tooltip :content="fullPath" placement="top">
    <span class="file-name-display" ref="textRef">
      {{ displayName }}
    </span>
  </el-tooltip>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

interface Props {
  path: string; // 完整文件路径
  maxWidth?: string; // 最大宽度
  type?: 'directory' | 'file'; // 文件类型
}

const props = withDefaults(defineProps<Props>(), {
  maxWidth: '200px',
});

const textRef = ref<HTMLElement>();

// 从完整路径中提取短文件名
const displayName = computed(() => {
  if (!props.path) return '';

  let fileName = '';

  if (props.type === 'directory') {
    // 对于目录类型，如 /workspace/project/ 截取 project
    const pathParts = props.path.split('/').filter(part => part !== '');
    fileName = pathParts[pathParts.length - 1] || '';
  } else {
    // 对于文件类型，如 /workspace/aa.json 截取 aa.json
    fileName = props.path.split('/').pop() || '';
  }

  // 如果文件名包含UUID格式（36位字符 + 连字符），则去掉UUID前缀
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i;

  if (uuidPattern.test(fileName)) {
    // 去掉UUID前缀，保留原始文件名
    return fileName.replace(uuidPattern, '');
  }

  return fileName;
});

// 完整路径用于tooltip
const fullPath = computed(() => props.path);
</script>

<style scoped lang="scss">
.file-name-display {
  display: inline-block;
  max-width: v-bind(maxWidth);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
  color: #606266;
  margin-top: 2px;
  margin-left: 5px;

  &:hover {
    color: #409eff;
  }
}
</style>
