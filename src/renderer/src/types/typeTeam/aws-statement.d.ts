// AWS账单分析相关类型定义

// 后端返回的服务费用数据
export interface ServiceCost {
  service: string;
  cost: number;
}

// 后端返回的账单数据项
export interface StatementItem {
  totalCost: number;
  date: string;
  services: ServiceCost[];
  accountId: number;
  accountName: string;
}

// 后端返回的账单数据格式
export type StatementResponse = StatementItem[][];

// 用户信息
export interface AwsUser {
  id: number;
  name: string;
  type: string;
  email: string;
  tags: string[];
  extra_info: {
    region?: string;
    access_key_id?: string;
    cfid?: string;
  };
}

// 用于组件内部使用的简化用户信息
export interface SimpleAwsUser {
  id: string;
  name: string;
  accountId: string;
  email?: string;
}

// 账单数据项
export interface BillItem {
  userId: string;
  userName: string;
  service: string;
  amount: number;
  currency: string;
  date: string;
  region?: string;
  usageType?: string;
}

// 图表数据项
export interface ChartDataItem {
  name: string; // 服务名称或时间
  [key: string]: string | number; // 动态的用户数据
}

// 用户占比数据
export interface UserRatio {
  userId: string;
  userName: string;
  amount: number;
  percentage: number;
  color: string;
}

// 图表配置选项
export interface ChartOptions {
  selectedUsers: AwsUser[];
  dateRange: [string, string];
  groupBy: 'service' | 'date' | 'region';
  showPercentage: boolean;
}

// ECharts系列数据
export interface EChartsSeriesData {
  name: string;
  type: 'bar';
  stack: string;
  data: number[];
  itemStyle?: {
    color: string;
  };
}

// ECharts配置
export interface EChartsConfig {
  title: {
    text: string;
    left: string;
  };
  tooltip: {
    trigger: string;
    axisPointer: {
      type: string;
    };
    formatter?: (params: unknown) => string;
  };
  legend: {
    data: string[];
    top: string;
  };
  grid: {
    left: string;
    right: string;
    bottom: string;
    containLabel: boolean;
  };
  xAxis: {
    type: string;
    data: string[];
  };
  yAxis: {
    type: string;
    name: string;
  };
  series: EChartsSeriesData[];
}