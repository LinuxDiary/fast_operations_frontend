// 获取状态类型
// const getStatusType = (status: string) => {
//   const typeMap: Record<string, string> = {
//     pending: 'warning',
//     processing: 'primary',
//     resolved: 'success',
//     closed: 'warning',
//   };
//   return typeMap[status] || 'info';
// };

// 获取状态文本
const getStatusText = (status: string) => {
  const textMap: Record<string, string> = {
    pending: '待处理',
    processing: '处理中',
    resolved: '已解决',
    closed: '已关闭',
  };
  return textMap[status] || '未知';
};
// 优先级状态
const getOrderType = (status: string) => {
  const typeMap: Record<string, string> = {
    low: 'info',
    medium: 'success',
    high: 'warning',
    urgent: 'danger',
  };
  return typeMap[status] || 'info';
};
// 获取状态文本
const getOrderText = (status: string) => {
  const textMap: Record<string, string> = {
    low: '低优先级',
    medium: '中优先级',
    high: '高优先级',
    urgent: '紧急',
  };
  return textMap[status] || '未知';
};
export { getStatusText, getOrderType, getOrderText };
