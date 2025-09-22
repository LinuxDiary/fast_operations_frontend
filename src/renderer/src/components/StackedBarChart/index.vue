<template>
  <div ref="chartRef" :style="{ width: width, height: height }"></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue';
import * as echarts from 'echarts';
import type { EChartsConfig } from '@/types/aws-statement';

interface Props {
  options: EChartsConfig;
  width?: string;
  height?: string;
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  width: '100%',
  height: '400px',
  loading: false,
});

const chartRef = ref<HTMLDivElement>();
let chartInstance: echarts.ECharts | null = null;

// 初始化图表
const initChart = () => {
  if (!chartRef.value) return;

  chartInstance = echarts.init(chartRef.value);
  updateChart();
};

// 更新图表
const updateChart = () => {
  if (!chartInstance) return;

  if (props.loading) {
    chartInstance.showLoading();
  } else {
    chartInstance.hideLoading();
    chartInstance.setOption(props.options, true);
  }
};

// 响应式调整图表大小
const resizeChart = () => {
  if (chartInstance) {
    chartInstance.resize();
  }
};

// 监听配置变化
watch(
  () => props.options,
  () => {
    updateChart();
  },
  { deep: true }
);

// 监听加载状态
watch(
  () => props.loading,
  () => {
    updateChart();
  }
);

// 监听窗口大小变化
const handleResize = () => {
  resizeChart();
};

onMounted(async () => {
  await nextTick();
  initChart();
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  if (chartInstance) {
    chartInstance.dispose();
    chartInstance = null;
  }
  window.removeEventListener('resize', handleResize);
});

// 暴露方法给父组件
defineExpose({
  resize: resizeChart,
  getInstance: () => chartInstance,
});
</script>

<style scoped>
/* 图表容器样式 */
</style>
