// 内网管理相关类型定义

// 标签接口
export interface Tag {
  Key: string;
  Value: string;
}

// VPC信息接口
export interface VpcItem {
  id: string;
  vpc_name?: string;
  cidr_block: string;
}

// 可用区信息接口
export interface AvailabilityZone {
  id: string;
  name: string;
}

// 子网推荐信息接口
export interface SubnetRecommendation {
  subnet: string;
}

// 子网数据接口
export interface SubnetData {
  name: string;
  vpcid: string;
  cidr_block: string;
  availability_zone: string;
  tags: Tag[];
  region: string;
}

// 创建VPC数据接口
export interface CreateVpcData {
  cidr_block: string;
}

// VPC创建响应接口
export interface CreateVpcResponse {
  Vpc: {
    VpcId: string;
    CidrBlock: string;
  };
}

// 子网查询参数接口
export interface SubnetQueryParams {
  aws_account_id: string;
  name?: string;
  tags?: string[];
  active?: boolean | string;
  page?: number;
  page_size?: number;
  region?: string;
  vpc_id?: string;
  keyword?: string;
}
