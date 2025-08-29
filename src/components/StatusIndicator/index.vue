<template>
  <div class="status-indicator" :class="statusClass">
    <span class="status-dot"></span>
    <span class="status-text">{{ statusText }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

type StatusType = 'pending' | 'running' | 'success' | 'failed' | 'disabled'

interface Props {
  status: StatusType
  customText?: string // 自定义状态文本
}

const props = withDefaults(defineProps<Props>(), {
  customText: ''
})

// 状态样式类
const statusClass = computed(() => {
  return `status-${props.status}`
})

// 状态文本映射
const statusTextMap: Record<StatusType, string> = {
  pending: '等待中',
  running: '运行中',
  success: '成功',
  failed: '失败',
  disabled: '禁用'
}

// 状态文本
const statusText = computed(() => {
  return props.customText || statusTextMap[props.status]
})
</script>

<style scoped lang="scss">
.status-indicator {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  
  .status-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  
  .status-text {
    line-height: 1;
  }
  
  // 等待中状态
  &.status-pending {
    .status-dot {
      background-color: #909399;
    }
    .status-text {
      color: #909399;
    }
  }
  
  // 运行中状态
  &.status-running {
    .status-dot {
      background-color: #409eff;
      animation: pulse 1.5s ease-in-out infinite;
    }
    .status-text {
      color: #409eff;
    }
  }
  
  // 成功状态
  &.status-success {
    .status-dot {
      background-color: #67c23a;
    }
    .status-text {
      color: #67c23a;
    }
  }
  
  // 失败状态
  &.status-failed {
    .status-dot {
      background-color: #f56c6c;
    }
    .status-text {
      color: #f56c6c;
    }
  }
  
  // 禁用状态
  &.status-disabled {
    .status-dot {
      background-color: #c0c4cc;
    }
    .status-text {
      color: #c0c4cc;
    }
  }
}

// 运行中状态的脉冲动画
@keyframes pulse {
  0% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.7;
    transform: scale(1.1);
  }
  100% {
    opacity: 1;
    transform: scale(1);
  }
}
</style>