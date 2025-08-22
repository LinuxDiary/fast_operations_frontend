import request from './request';
export type * from './type';
// 内网管理
export const internalNetwork = {
  // 获取vpc列表
  // getVpcList: (aws_account_id: string): Promise<any> => {
  //   return request.get(`/ec2instance/vpc/list/${aws_account_id}`);
  // },
  getVpcList: (aws_account_id: string): Promise<any> => {
    return request.post(`/aws-subnet/list-vpc/${aws_account_id}`);
  },
  // 创建vpc
  // createVpc: (aws_account_id: string, data: any): Promise<any> => {
  //   return request.post(`/ec2instance/vpc/create/${aws_account_id}`, data);
  // },
  createVpc: (aws_account_id: string, data: any): Promise<any> => {
    return request.post(`/aws-subnet/create-vpc/${aws_account_id}`, data);
  },
  // 获取子网列表
  // getSubnetList: (aws_account_id: string): Promise<any> => {
  //   return request.get(`/ec2instance/subnets/list/${aws_account_id}`);
  // },
  getSubnetList: (data?: any): Promise<any> => {
    return request.post(`/aws-subnet/list`, data);
  },
  // 创建子网
  // createSubnet: (aws_account_id: string, data: any): Promise<any> => {
  //   return request.post(`/ec2instance/subnets/create/${aws_account_id}`, data);
  // },
  createSubnet: (aws_account_id: string, data: any): Promise<any> => {
    return request.post(`/aws-subnet/create/${aws_account_id}`, data);
  },
  // 获取可用区列表
  getAvailableList: (aws_account_id: string): Promise<any> => {
    return request.get(`/ec2instance/availability_zone/list/${aws_account_id}`);
  },
  // 获取vpc子网列表
  getVpcSubList: (aws_account_id: string, vpc_id: any): Promise<any> => {
    return request.post(`/aws-subnet/subnet-of-vpc/${aws_account_id}/${vpc_id}`);
  },
  // 删除子网
  deleteSub: (id: any): Promise<any> => {
    return request.post(`/aws-subnet/${id}`);
  },
};

// 资源空间
export const resourceSpace = {
  // 获取资源空间列表
  getResourceList: (data: any): Promise<any> => {
    return request.post(`/resource-spaces/list`, data);
  },
  // 创建资源空间
  createResource: (data: any): Promise<any> => {
    return request.post(`/resource-spaces/create`, data);
  },
  // 获取资源空间详情
  getResourceSpaceDetail: (id: any): Promise<any> => {
    return request.post(`/resource-spaces/detail/${id}`);
  },
  // 更新资源空间
  updateResourceSpace: (id: any, data: any): Promise<any> => {
    return request.post(`/resource-spaces/update/${id}`, data);
  },
  // 删除资源空间
  deleteResourceSpace: (ids: any): Promise<any> => {
    return request.post(`/resource-spaces/delete`, ids);
  },
  // 获取资源访问链接
  getResoureLink: (id: any): Promise<any> => {
    return request.get(`/resource/${id}`);
  },
  // 文件上传
  // fileUpload: (file: any, path?: any): Promise<any> => {
  //   const formData = new FormData();
  //   formData.append('file', file);
  //   formData.append('path', path);
  //   return request.post(`/resource-spaces/upload`, formData, {
  //     headers: {
  //       'Content-Type': 'multipart/form-data',
  //     },
  //   });
  // },
  fileUpload: (formData: any): Promise<any> => {
    return request.post(`/resource-spaces/upload`, formData);
  },
  // 文件下载
  fileDownload: (id: any): Promise<any> => {
    return request.post(
      `/resource-spaces/download/${id}`,
      {},
      {
        responseType: 'blob',
        timeout: 60 * 1000 * 60,
        headers: {
          Accept: 'application/zip,application/x-pem-file,image/*',
          'Content-Type': 'application/json',
          'Content-Disposition': 'attachment',
        },
      }
    );
  },
};
