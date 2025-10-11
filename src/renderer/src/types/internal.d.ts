export namespace Param {
  interface SubnetListRequest {
    aws_account_id: string;
    page?: number;
    page_size?: number;
    active?: boolean;
    region?: string;
    name?: string;
    tags?: string[];
  }
  interface createVpcRequest {
    cidr_block: string;
  }
}
