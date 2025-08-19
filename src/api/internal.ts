import request from './request';
export type * from './type';
// 内网管理
export const internalNetwork = {
  // 获取子网列表
  getSubnetList: (aws_account_id: string): Promise<any> => {
    return request.get(`/ec2instance/subnets/list/${aws_account_id}`);
  },
  // 创建子网
  createSubnet: (aws_account_id: string, data: any): Promise<any> => {
    return request.post(`/ec2instance/subnets/create${aws_account_id}`, data);
  },
};
