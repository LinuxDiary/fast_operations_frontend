<template>
  <div 
    class="glow-border-wrapper"
    @mousemove="handleMouseMove"
    @mouseenter="setVisible(true)"
    @mouseleave="setVisible(false)"
    ref="wrapperRef"
  >
    <!-- 边框蒙版层 -->
    <div class="glow-mask">
      <!-- 圆形渐变背景跟随鼠标 -->
      <div 
        class="glow-circle"
        :style="{
          left: mouseX + 'px',
          top: mouseY + 'px',
          background: `radial-gradient(circle at center, ${props.glowColor} 0%, transparent 50%)`,
          opacity: visible ? 1 : 0
        }"
      ></div>
    </div>
    
    <!-- 插槽内容 -->
    <div class="glow-content">
      <slot></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

// 定义组件属性
interface Props {
  glowColor?: string // 高亮颜色
  glowRadius?: number // 高亮半径
  borderHeight?: number // 边框高度
}

const props = withDefaults(defineProps<Props>(), {
  glowColor: '#03bf8a', // 默认蓝色
  glowRadius: 100, // 默认半径
  borderHeight: 2 // 默认边框高度
})

// 响应式数据
const visible = ref(false)
const mouseX = ref(0)
const mouseY = ref(0)
const wrapperRef = ref<HTMLElement>()

/**
 * 处理鼠标移动事件
 * @param event 鼠标事件
 */
const handleMouseMove = (event: MouseEvent) => {
  if (!wrapperRef.value) return
  
  const rect = wrapperRef.value.getBoundingClientRect()
  mouseX.value = event.clientX - rect.left
  mouseY.value = event.clientY - rect.top
}

/**
 * 设置高亮可见性
 * @param isVisible 是否可见
 */
const setVisible = (isVisible: boolean) => {
  visible.value = isVisible
}
</script>

<style scoped>
.glow-border-wrapper {
  position: relative;
  border-radius: 12px;
  padding: v-bind('props.borderHeight + "px"');
  overflow: hidden;
  width: 100%;
}

.glow-mask {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  border-radius: 12px;
  /* 创建边框蒙版，只有边框部分可以透光 */
  mask: 
    linear-gradient(#fff 0 0) content-box, 
    linear-gradient(#fff 0 0);
  mask-composite: xor;
  -webkit-mask: 
    linear-gradient(#fff 0 0) content-box, 
    linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  padding: v-bind('props.borderHeight + "px"');
}

.glow-circle {
  position: absolute;
  width: v-bind('props.glowRadius * 2 + "px"');
  height: v-bind('props.glowRadius * 2 + "px"');
  border-radius: 50%;
  transform: translate(-50%, -50%);
  transition: opacity 0.3s ease;
  pointer-events: none;
}

.glow-content {
  position: relative;
  z-index: 1;
  border-radius: 10px;
  overflow: hidden;
}
</style>