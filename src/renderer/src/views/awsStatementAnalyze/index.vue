<template>
  <div class="aws-statement-analyze">
    <!-- 页面标题 -->
    <div class="page-header">
      <h2>AWS账单分析</h2>
      <p>选择用户查看账单数据，支持多用户对比分析</p>
    </div>

    <!-- 控制面板 -->
    <el-card class="control-panel" shadow="never">
      <div class="control-row">
        <!-- 用户选择器 -->
        <div class="control-item">
          <label>选择用户：</label>
          <UserSelector v-model="selectedUsers" @change="handleUserChange" />
        </div>

        <!-- 分组方式 -->
        <!-- <div class="control-item">
          <label>分组方式：</label>
          <el-select v-model="groupBy" @change="handleGroupByChange">
            <el-option label="按服务" value="service" />
            <el-option label="按日期" value="date" />
            <el-option label="按区域" value="region" />
          </el-select>
        </div> -->

        <!-- 日期范围 -->
        <div class="control-item">
          <label>日期范围：</label>
          <el-date-picker
            style="height: 37px; margin-left: 20px"
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            @change="handleDateRangeChange"
          />
        </div>

        <!-- 显示选项 -->
        <!-- <div class="control-item">
          <el-checkbox v-model="showPercentage" @change="updateChart"> 显示占比 </el-checkbox>
        </div> -->
      </div>
    </el-card>

    <!-- 用户占比统计 -->
    <el-card v-if="selectedUsers.length > 0" class="ratio-panel" shadow="never">
      <template #header>
        <span>用户占比统计</span>
      </template>
      <div class="ratio-list">
        <div v-for="ratio in userRatios" :key="ratio.userId" class="ratio-item">
          <div class="ratio-info">
            <div class="ratio-color" :style="{ backgroundColor: ratio.color }"></div>
            <span class="ratio-name">{{ ratio.userName }}</span>
          </div>
          <div class="ratio-values">
            <span class="ratio-amount">{{ formatAmount(ratio.amount) }}</span>
            <span class="ratio-percentage">{{ formatPercentage(ratio.percentage) }}</span>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 图表区域 -->
    <el-card class="chart-panel" shadow="never">
      <template #header>
        <span>账单分析图表</span>
        <div class="chart-actions">
          <el-button size="small" @click="refreshData">
            <el-icon><Refresh /></el-icon>
            刷新数据
          </el-button>
        </div>
      </template>

      <div v-if="selectedUsers.length === 0" class="empty-state">
        <el-empty description="请选择用户查看账单数据" />
      </div>

      <StackedBarChart v-else ref="chartRef" :options="chartOptions" :loading="loading" height="500px" />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import {
  ElCard,
  ElSelect,
  ElOption,
  ElDatePicker,
  ElCheckbox,
  ElButton,
  ElIcon,
  ElEmpty,
  ElMessage,
} from 'element-plus';
import { Refresh } from '@element-plus/icons-vue';
import UserSelector from '@/components/UserSelector/index.vue';
import StackedBarChart from '@/components/StackedBarChart/index.vue';
import {
  calculateUserRatio,
  groupBillByService,
  groupBillByDate,
  generateEChartsConfig,
  formatAmount,
  formatPercentage,
} from '@/utils/billAnalysis';
import type { SimpleAwsUser, BillItem, UserRatio, EChartsConfig } from '@/types/aws-statement';

// 响应式数据
const selectedUsers = ref<SimpleAwsUser[]>([]);
const groupBy = ref<'service' | 'date' | 'region'>('service');
const dateRange = ref<[string, string]>(['2024-01-01', '2024-12-31']);
const showPercentage = ref(false);
const loading = ref(false);
const chartRef = ref();

// 模拟数据

// 生成最近6个月的模拟账单数据
const generateRecentBillData = (): BillItem[] => {
  const bills: BillItem[] = [];
  const services = ['EC2', 'S3', 'RDS', 'Lambda', 'CloudFront', 'VPC'];
  const regions = ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-southeast-1'];
  const users = [
    { id: 'user1', name: '张三' },
    { id: 'user2', name: '李四' },
    { id: 'user3', name: '王五' },
    { id: 'user4', name: '赵六' },
  ];

  // 获取最近6个月
  const now = new Date();
  for (let monthOffset = 5; monthOffset >= 0; monthOffset--) {
    const date = new Date(now.getFullYear(), now.getMonth() - monthOffset, 15);
    const dateStr = date.toISOString().split('T')[0];

    // 为每个用户和服务生成数据
    users.forEach(user => {
      services.forEach(service => {
        // 随机生成金额，不同服务有不同的基础价格范围
        let baseAmount = 50;
        switch (service) {
          case 'EC2':
            baseAmount = 100 + Math.random() * 200;
            break;
          case 'S3':
            baseAmount = 20 + Math.random() * 80;
            break;
          case 'RDS':
            baseAmount = 60 + Math.random() * 120;
            break;
          case 'Lambda':
            baseAmount = 5 + Math.random() * 25;
            break;
          case 'CloudFront':
            baseAmount = 10 + Math.random() * 40;
            break;
          case 'VPC':
            baseAmount = 15 + Math.random() * 35;
            break;
        }

        // 添加用户差异化（不同用户使用量不同）
        const userMultiplier = user.id === 'user1' ? 1.2 : user.id === 'user2' ? 1.5 : user.id === 'user3' ? 0.8 : 1.0;

        const amount = Math.round(baseAmount * userMultiplier * 100) / 100;

        bills.push({
          userId: user.id,
          userName: user.name,
          service,
          amount,
          currency: 'USD',
          date: dateStr,
          region: regions[Math.floor(Math.random() * regions.length)],
        });
      });
    });
  }

  return bills;
};

const billData = ref<BillItem[]>(generateRecentBillData());

// 计算用户占比
const userRatios = computed<UserRatio[]>(() => {
  if (selectedUsers.value.length === 0) return [];
  return calculateUserRatio(billData.value, selectedUsers.value);
});

// 生成图表配置
const chartOptions = computed<EChartsConfig>(() => {
  if (selectedUsers.value.length === 0) {
    return {
      title: { text: '', left: 'center' },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: { data: [], top: '10%' },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'category', data: [] },
      yAxis: { type: 'value', name: '金额 (USD)' },
      series: [],
    };
  }

  let chartData;
  if (groupBy.value === 'service') {
    chartData = groupBillByService(billData.value, selectedUsers.value);
  } else if (groupBy.value === 'date') {
    chartData = groupBillByDate(billData.value, selectedUsers.value);
  } else {
    // 按区域分组的逻辑类似按服务分组
    chartData = groupBillByService(billData.value, selectedUsers.value);
  }

  return generateEChartsConfig(chartData, selectedUsers.value, groupBy.value, showPercentage.value, billData.value);
});

// 事件处理
const handleUserChange = (users: AwsUser[]) => {
  selectedUsers.value = users;
  updateChart();
};

const handleGroupByChange = () => {
  updateChart();
};

const handleDateRangeChange = () => {
  // 这里可以根据日期范围过滤数据
  updateChart();
};

const updateChart = () => {
  // 图表会自动更新，因为使用了计算属性
};

const refreshData = async () => {
  loading.value = true;
  try {
    // 这里可以调用API刷新数据
    await new Promise(resolve => setTimeout(resolve, 1000));
    ElMessage.success('数据刷新成功');
  } catch (error) {
    ElMessage.error('数据刷新失败');
  } finally {
    loading.value = false;
  }
};

// 监听选中用户变化
watch(
  selectedUsers,
  newUsers => {
    if (newUsers.length > 0) {
      ElMessage.info(`已选择 ${newUsers.length} 个用户进行分析`);
    }
  },
  { deep: true }
);

onMounted(() => {
  // 组件初始化
});
</script>

<style scoped>
.aws-statement-analyze {
  padding: 20px;
  background-color: #f5f5f5;
  /* height: 100%; */
}

.page-header {
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0 0 8px 0;
  color: #303133;
  font-size: 24px;
  font-weight: 600;
}

.page-header p {
  margin: 0;
  color: #606266;
  font-size: 14px;
}

.control-panel {
  margin-bottom: 20px;
}

.control-row {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  align-items: flex-start;
}

.control-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 200px;
}

.control-item label {
  font-size: 14px;
  font-weight: 500;
  color: #606266;
}

.ratio-panel {
  margin-bottom: 20px;
}

.ratio-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 16px;
}

.ratio-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background-color: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
}

.ratio-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ratio-color {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.ratio-name {
  font-weight: 500;
  color: #303133;
}

.ratio-values {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.ratio-amount {
  font-weight: 600;
  color: #409eff;
  font-size: 16px;
}

.ratio-percentage {
  font-size: 12px;
  color: #909399;
}

.chart-panel {
  margin-bottom: 20px;
}

.chart-panel :deep(.el-card__header) {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chart-actions {
  display: flex;
  gap: 8px;
}

.empty-state {
  padding: 60px 0;
  text-align: center;
}

@media (max-width: 768px) {
  .control-row {
    flex-direction: column;
  }

  .control-item {
    min-width: 100%;
  }

  .ratio-list {
    grid-template-columns: 1fr;
  }
}
</style>
