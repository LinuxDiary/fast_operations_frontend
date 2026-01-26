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
  transformStatementToBillItems,
} from '@/utils/billAnalysis';
import { Statement } from '@/api/internal';
import type { SimpleAwsUser, BillItem, UserRatio, EChartsConfig, StatementItem } from '@/types/typeTeam/aws-statement';

// 计算默认日期范围（最近6个月）
const getDefaultDateRange = (): [string, string] => {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - 6);

  const formatDate = (date: Date) => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  return [formatDate(startDate), formatDate(endDate)];
};

// 响应式数据
const selectedUsers = ref<SimpleAwsUser[]>([]);
const groupBy = ref<'service' | 'date' | 'region'>('date');
const dateRange = ref<[string, string]>(getDefaultDateRange());
const showPercentage = ref(false);
const loading = ref(false);
const chartRef = ref();

// 模拟数据

const billData = ref<BillItem[]>([]);

// 获取账单数据
const fetchBillData = async () => {
  try {
    loading.value = true;

    // 如果没有选择用户，则不请求数据
    if (selectedUsers.value.length === 0) {
      billData.value = [];
      return;
    }

    // 使用用户选择的日期范围，如果没有选择则使用默认范围
    let startDateStr: string;
    let endDateStr: string;

    if (dateRange.value && dateRange.value.length === 2) {
      startDateStr = dateRange.value[0];
      endDateStr = dateRange.value[1];
    } else {
      // 默认最近6个月
      const endDate = new Date();
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 6);

      const formatDate = (date: Date) => {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      };

      startDateStr = formatDate(startDate);
      endDateStr = formatDate(endDate);
    }

    // 根据选择的用户获取账户ID列表
    const accountIds = selectedUsers.value.map(user => parseInt(user.id));
    // console.log(accountIds, '5555');
    // const accountIds = 6;

    const result = await Statement.getStatementList({
      accountId: accountIds,
      startDate: startDateStr,
      endDate: endDateStr,
    });

    // 转换数据格式
    billData.value = transformStatementToBillItems(result.data || result);
    console.log('账单数据:', billData.value);
  } catch (error) {
    console.error('获取账单数据失败:', error);
    ElMessage.error('获取账单数据失败');
  } finally {
    loading.value = false;
  }
};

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

  // 获取当前选择的日期范围
  const startDate = dateRange.value?.[0];
  const endDate = dateRange.value?.[1];

  let chartData;
  if (groupBy.value === 'service') {
    chartData = groupBillByService(billData.value, selectedUsers.value);
  } else if (groupBy.value === 'date') {
    chartData = groupBillByDate(billData.value, selectedUsers.value, startDate, endDate);
  } else {
    // 按区域分组的逻辑类似按服务分组
    chartData = groupBillByService(billData.value, selectedUsers.value);
  }

  return generateEChartsConfig(
    chartData,
    selectedUsers.value,
    groupBy.value,
    showPercentage.value,
    billData.value,
    startDate,
    endDate
  );
});

// 事件处理
const handleUserChange = (users: SimpleAwsUser[]) => {
  selectedUsers.value = users;
  // 当用户选择变化时重新获取数据
  fetchBillData();
};

// const handleGroupByChange = () => {
//   updateChart();
// };

const handleDateRangeChange = () => {
  // 根据日期范围重新获取数据
  fetchBillData();
};

// const updateChart = () => {
//   // 图表会自动更新，因为使用了计算属性
// };

const refreshData = () => {
  fetchBillData();
  ElMessage.success('正在刷新数据...');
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
  // 组件初始化，等待用户选择后再获取数据
  console.log('AWS账单分析页面已加载');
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
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.page-header h2 {
  margin: 0;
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
