import type {
  BillItem,
  AwsUser,
  SimpleAwsUser,
  ChartDataItem,
  UserRatio,
  EChartsConfig,
  EChartsSeriesData,
  StatementResponse,
  StatementItem,
} from '@/types/aws-statement';

/**
 * 将后端返回的账单数据转换为图表所需的BillItem格式
 * @param statementData 后端返回的账单数据（二维数组格式）
 * @returns 转换后的BillItem数组
 */
export function transformStatementToBillItems(statementData: StatementItem[][]): BillItem[] {
  const billItems: BillItem[] = [];

  // 处理二维数组，遍历每个账户的数据
  statementData.forEach(accountDataArray => {
    // 遍历该账户的每个月份数据
    accountDataArray.forEach(monthData => {
      // 遍历该月份的每个服务
      monthData.services.forEach(service => {
        if (service.cost > 0) {
          // 只包含有费用的服务
          billItems.push({
            userId: monthData.accountId.toString(),
            userName: monthData.accountName,
            service: service.service,
            amount: service.cost,
            currency: 'USD',
            date: monthData.date,
            region: 'unknown', // 后端数据中没有region信息
          });
        }
      });
    });
  });

  return billItems;
}

/**
 * 计算用户账单占比
 * @param billData 账单数据
 * @param selectedUsers 选中的用户
 * @returns 用户占比数据
 */
export function calculateUserRatio(billData: BillItem[], selectedUsers: SimpleAwsUser[]): UserRatio[] {
  const userTotals = new Map<string, number>();
  let totalAmount = 0;

  // 计算每个用户的总金额
  billData.forEach(item => {
    if (selectedUsers.some(user => user.id === item.userId)) {
      const current = userTotals.get(item.userId) || 0;
      userTotals.set(item.userId, current + item.amount);
      totalAmount += item.amount;
    }
  });

  // 生成占比数据
  const userColors = [
    '#5470c6',
    '#91cc75',
    '#fac858',
    '#ee6666',
    '#73c0de',
    '#3ba272',
    '#fc8452',
    '#9a60b4',
    '#ea7ccc',
    '#ff9f7f',
  ];

  return selectedUsers.map((user, index) => {
    const amount = userTotals.get(user.id) || 0;
    const percentage = totalAmount > 0 ? (amount / totalAmount) * 100 : 0;

    return {
      userId: user.id,
      userName: user.name,
      amount,
      percentage,
      color: userColors[index % userColors.length],
    };
  });
}

/**
 * 按服务分组账单数据
 * @param billData 账单数据
 * @param selectedUsers 选中的用户
 * @returns 图表数据
 */
export function groupBillByService(billData: BillItem[], selectedUsers: AwsUser[]): ChartDataItem[] {
  const serviceMap = new Map<string, Map<string, number>>();

  // 按服务和用户分组
  billData.forEach(item => {
    if (selectedUsers.some(user => user.id === item.userId)) {
      if (!serviceMap.has(item.service)) {
        serviceMap.set(item.service, new Map());
      }

      const userMap = serviceMap.get(item.service)!;
      const current = userMap.get(item.userId) || 0;
      userMap.set(item.userId, current + item.amount);
    }
  });

  // 转换为图表数据格式
  const chartData: ChartDataItem[] = [];

  serviceMap.forEach((userMap, service) => {
    const dataItem: ChartDataItem = { name: service };

    selectedUsers.forEach(user => {
      dataItem[user.id] = userMap.get(user.id) || 0;
    });

    chartData.push(dataItem);
  });

  return chartData;
}

/**
 * 按月份分组账单数据（最近6个月）
 * @param billData 账单数据
 * @param selectedUsers 选中的用户
 * @returns 图表数据
 */
export function groupBillByDate(
  billData: BillItem[],
  selectedUsers: AwsUser[],
  startDate?: string,
  endDate?: string
): ChartDataItem[] {
  const userIds = selectedUsers.map(user => user.id);
  const filteredBills = billData.filter(bill => userIds.includes(bill.userId));

  // 根据日期范围生成月份列表，如果没有提供日期范围则使用最近6个月
  const recentMonths = startDate && endDate ? getMonthsFromDateRange(startDate, endDate) : getRecentMonths(6);

  // 按月份分组
  const groupedByMonth = filteredBills.reduce(
    (acc, bill) => {
      const month = bill.date.substring(0, 7); // 提取YYYY-MM格式
      if (recentMonths.includes(month)) {
        if (!acc[month]) {
          acc[month] = [];
        }
        acc[month].push(bill);
      }
      return acc;
    },
    {} as Record<string, BillItem[]>
  );

  // 确保所有月份都有数据（即使为0）
  const result: ChartDataItem[] = recentMonths.map(month => {
    const bills = groupedByMonth[month] || [];
    const dataItem: ChartDataItem = { name: formatMonthDisplay(month) };

    // 计算每个用户在该月的总金额
    const userAmounts = bills.reduce(
      (acc, bill) => {
        if (!acc[bill.userId]) {
          acc[bill.userId] = 0;
        }
        acc[bill.userId] += bill.amount;
        return acc;
      },
      {} as Record<string, number>
    );

    // 确保所有选中用户都有数据项（即使为0）
    selectedUsers.forEach(user => {
      dataItem[user.id] = userAmounts[user.id] || 0;
    });

    return dataItem;
  });

  return result;
}

/**
 * 生成ECharts配置 - 按时间展示，每个用户一个柱状图组，按服务堆叠
 * @param chartData 图表数据（按时间分组的数据）
 * @param selectedUsers 选中的用户
 * @param groupBy 分组方式
 * @param showPercentage 是否显示百分比
 * @param billData 原始账单数据，用于按服务过滤
 * @returns ECharts配置
 */
export function generateEChartsConfig(
  chartData: ChartDataItem[],
  selectedUsers: AwsUser[],
  groupBy: 'service' | 'date' | 'region',
  showPercentage: boolean = false,
  billData: BillItem[] = [],
  startDate?: string,
  endDate?: string
): EChartsConfig {
  const serviceColors = [
    '#5470c6',
    '#91cc75',
    '#fac858',
    '#ee6666',
    '#73c0de',
    '#3ba272',
    '#fc8452',
    '#9a60b4',
    '#ea7ccc',
    '#ff9f7f',
  ];

  // X轴数据 - 时间（月份）
  const xAxisData = chartData.map(item => item.name);

  // 获取所有服务类型（从账单数据中提取）
  const services = Array.from(new Set(billData.map(item => item.service)));

  // 计算每个用户在每个时间点的总金额
  const userTotalAmounts: { [userId: string]: number[] } = {};
  selectedUsers.forEach(user => {
    userTotalAmounts[user.id] = chartData.map(timeItem => {
      // 从原始账单数据中按时间和用户过滤
      const timeKey = timeItem.name;
      let totalAmount = 0;

      billData.forEach(bill => {
        if (bill.userId === user.id) {
          const billMonth = formatMonthDisplay(bill.date.substring(0, 7));
          if (billMonth === timeKey) {
            totalAmount += bill.amount;
          }
        }
      });

      return totalAmount;
    });
  });

  // 计算所有数据的最大堆叠高度，用于判断标签位置
  const maxStackHeights = chartData.map((timeItem, timeIndex) => {
    const userTotals = selectedUsers.map(user => {
      return userTotalAmounts[user.id][timeIndex] || 0;
    });
    return Math.max(...userTotals);
  });
  const globalMaxHeight = Math.max(...maxStackHeights);

  // 生成系列数据 - 每个服务+用户组合一个系列，按用户进行堆叠
  const series: EChartsSeriesData[] = [];

  selectedUsers.forEach((user, userIndex) => {
    let userSeriesCount = 0;
    services.forEach((service, serviceIndex) => {
      // 为每个时间点计算该用户该服务的金额
      const data = chartData.map(timeItem => {
        // 从原始账单数据中按时间、服务、用户过滤
        const timeKey = timeItem.name;
        let amount = 0;

        billData.forEach(bill => {
          if (bill.userId === user.id && bill.service === service) {
            // 根据时间匹配（这里假设timeItem.name是月份格式）
            const billMonth = formatMonthDisplay(bill.date.substring(0, 7));
            if (billMonth === timeKey) {
              amount += bill.amount;
            }
          }
        });

        return amount;
      });

      // 只有当该服务有数据时才添加系列
      if (data.some(value => value > 0)) {
        const isFirstSeriesForUser = userSeriesCount === 0;
        series.push({
          name: service,
          type: 'bar',
          stack: user.id, // 按用户ID进行堆叠
          barWidth: '20%', // 调细柱状图
          data,
          userData: user.name, // 存储用户信息用于tooltip
          itemStyle: {
            color: serviceColors[serviceIndex % serviceColors.length],
          },
          label: {
            show: true,
            // position: (params: any) => {
            //   // 根据柱子在图表中的相对高度判断标签位置
            //   // 计算当前值相对于最大高度的比例
            //   const heightRatio = params.value / globalMaxHeight;
            //   // 当高度比例小于20%时使用外部标签，否则使用内部标签
            //   return heightRatio < 0.2 ? 'top' : 'inside';
            // },
            formatter: (params: any) => {
              // 设置最小显示阈值，避免过小金额的标签显示
              const heightRatio = params.value / globalMaxHeight;
              if (heightRatio > 0.05) {
                // 高度比例大于5%才显示
                return `$${params.value.toFixed(0)}`;
              }
              return '';
            },
            fontSize: (params: any) => {
              // 根据高度比例调整字体大小
              const heightRatio = params.value / globalMaxHeight;
              return heightRatio > 0.3 ? 10 : 9;
            },
            color: (params: any) => {
              // 根据标签位置调整颜色
              const heightRatio = params.value / globalMaxHeight;
              return heightRatio < 0.2 ? '#666' : '#35404f';
            },
            fontWeight: 'bold',
            offset: [0, -2],
          },
        });

        // 为第一个系列添加用户名标签（在柱子顶部）
        if (isFirstSeriesForUser) {
          series[series.length - 1].markPoint = {
            data: chartData
              .map((timeItem, timeIndex) => {
                // 计算该用户在该时间点的所有服务总金额
                let totalAmountForUser = 0;
                services.forEach(service => {
                  billData.forEach(bill => {
                    if (bill.userId === user.id && bill.service === service) {
                      const billMonth = formatMonthDisplay(bill.date.substring(0, 7));
                      if (billMonth === timeItem.name) {
                        totalAmountForUser += bill.amount;
                      }
                    }
                  });
                });

                if (totalAmountForUser > 0) {
                  return {
                    name: user.name,
                    xAxis: timeIndex,
                    yAxis: totalAmountForUser,
                    value: user.name,
                    itemStyle: {
                      color: 'transparent',
                      borderColor: 'transparent',
                    },
                    label: {
                      show: true,
                      position: 'top',
                      formatter: user.name,
                      fontSize: 12,
                      color: '#333',
                      fontWeight: 'bold',
                      offset: [0, 30],
                    },
                  };
                }
                return null;
              })
              .filter(item => item !== null), // 过滤掉null值
          };
        }

        userSeriesCount++;
      }
    });
  });

  // 图表标题
  const titleMap = {
    service: 'AWS服务账单分析',
    date: 'AWS账单时间趋势',
    region: 'AWS区域账单分析',
  };

  // 图例数据 - 显示服务名称
  const legendData = services;

  return {
    title: {
      text: titleMap[groupBy],
      left: 'center',
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow',
      },
      formatter: (params: unknown) => {
        if (!Array.isArray(params)) return '';

        // 按用户分组显示（通过stack属性分组）
        const userGroups: { [key: string]: any[] } = {};
        params.forEach((param: any) => {
          // 通过seriesIndex找到对应的series配置
          const seriesConfig = series[param.seriesIndex];
          const userName = seriesConfig?.userData || 'Unknown';
          const userId = seriesConfig?.stack || 'unknown';

          if (!userGroups[userId]) {
            userGroups[userId] = {
              userName: userName,
              params: [],
            };
          }
          userGroups[userId].params.push(param);
        });

        let result = `${params[0].axisValue}<br/>`;
        Object.keys(userGroups).forEach(userId => {
          const userGroup = userGroups[userId];
          const userParams = userGroup.params;
          let userTotal = 0;
          const userItems = userParams.map((param: any) => {
            userTotal += param.value;
            const serviceName = param.seriesName;
            return `${param.marker}${serviceName}: $${param.value.toFixed(2)}`;
          });
          result += `<br/><strong>${userGroup.userName}</strong> (总计: $${userTotal.toFixed(2)})<br/>${userItems.join('<br/>')}<br/>`;
        });

        return result;
      },
    },
    legend: {
      data: legendData,
      bottom: '5%',
      orient: 'horizontal',
      itemGap: 20,
      selectedMode: 'multiple',
      formatter: (name: string) => name,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: xAxisData,
    },
    yAxis: {
      type: 'value',
      name: '金额 (USD)',
    },
    series,
  };
}

/**
 * 格式化金额显示
 * @param amount 金额
 * @param currency 货币单位
 * @returns 格式化后的金额字符串
 */
export function formatAmount(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * 格式化百分比显示
 * @param percentage 百分比
 * @returns 格式化后的百分比字符串
 */
export function formatPercentage(percentage: number): string {
  return `${percentage.toFixed(1)}%`;
}

/**
 * 获取最近N个月的月份列表（YYYY-MM格式）
 */
export function getRecentMonths(count: number): string[] {
  const months: string[] = [];
  const now = new Date();

  for (let i = count - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    months.push(month);
  }

  return months;
}

/**
 * 根据日期范围生成月份列表
 * @param startDate 开始日期 (YYYY-MM-DD)
 * @param endDate 结束日期 (YYYY-MM-DD)
 * @returns 月份列表 (YYYY-MM格式)
 */
export function getMonthsFromDateRange(startDate: string, endDate: string): string[] {
  const months: string[] = [];
  const start = new Date(startDate);
  const end = new Date(endDate);

  // 设置为每月的第一天
  const current = new Date(start.getFullYear(), start.getMonth(), 1);
  const endMonth = new Date(end.getFullYear(), end.getMonth(), 1);

  while (current <= endMonth) {
    const month = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}`;
    months.push(month);
    current.setMonth(current.getMonth() + 1);
  }

  return months;
}

/**
 * 格式化月份显示（YYYY-MM -> YYYY-M）
 */
export function formatMonthDisplay(month: string): string {
  const [year, monthNum] = month.split('-');
  return `${year}-${parseInt(monthNum, 10)}`;
}
