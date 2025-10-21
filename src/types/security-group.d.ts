// 安全组管理相关类型定义

// 安全组规则接口
export interface SecurityGroupRule {
  fromPort: number;
  toPort: number;
  protocol: string;
  oldCidr: string;
  newCidr: string;
  description: string;
  userIdGroupPairs?: boolean;
  new?: boolean;
}

// VPC信息接口
export interface VpcInfo {
  id: string;
  cidr_block: string;
}

// AWS账户信息接口
export interface AwsAccount {
  id: string;
  name: string;
}

// 项目信息接口
export interface ProjectInfo {
  id: string;
  name: string;
}

// 安全组数据接口
export interface SecurityGroupData {
  id?: string;
  aws_account_id: string;
  vpc_id: string;
  name: string;
  description: string;
  rules: SecurityGroupRule[];
  type: number;
  project_id?: string[];
  userIdGroupPairs?: boolean;
  tags?: string[];
  group_id?: string;
}

// 安全组详情响应接口
export interface SecurityGroupDetailResponse {
  id: string;
  group: {
    GroupId: string;
    VpcId: string;
    IpPermissions: {
      FromPort?: number;
      ToPort?: number;
      IpProtocol: string;
      IpRanges?: {
        CidrIp: string;
        Description?: string;
      }[];
      UserIdGroupPairs?: unknown[];
    }[];
  };
  aws_account_id: string;
  name: string;
  description: string;
  type: number;
  project_id?: string[];
  tags?: string[];
}