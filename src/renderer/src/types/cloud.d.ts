// 云服务相关类型声明文件

declare namespace Cloud {
  // 安全组项类型
  interface SecurityGroupItem {
    id: string;
    name: string;
    description?: string;
    vpcId?: string;
    rules?: SecurityGroupRule[];
    [key: string]: any;
  }

  // 安全组规则类型
  interface SecurityGroupRule {
    id?: string;
    protocol: string;
    fromPort?: number;
    toPort?: number;
    source?: string;
    description?: string;
    direction: 'inbound' | 'outbound';
  }

  // 子网项类型
  interface SubnetItem {
    id: string;
    name?: string;
    cidrBlock: string;
    vpcId: string;
    availabilityZone: string;
    state?: string;
    availableIpAddressCount?: number;
    [key: string]: any;
  }

  // 实例类型信息
  interface InstanceTypeInfo {
    name: string;
    vcpu: number;
    memory: number; // GB
    storage?: string;
    network?: string;
    price?: {
      onDemand?: number;
      spot?: number;
      reserved?: number;
    };
    category?: string;
    generation?: string;
    [key: string]: any;
  }

  // 系统镜像信息
  interface SystemImageInfo {
    id: string;
    name: string;
    description?: string;
    architecture: string;
    platform: string;
    version?: string;
    rootDeviceType?: string;
    virtualizationType?: string;
    [key: string]: any;
  }

  // 密钥对信息
  interface KeyPairInfo {
    id: string;
    name: string;
    fingerprint?: string;
    publicKey?: string;
    createdAt?: string;
    [key: string]: any;
  }

  // 云主机实例信息
  interface Instance {
    id: string;
    name?: string;
    instanceType: string;
    imageId: string;
    state: 'pending' | 'running' | 'stopping' | 'stopped' | 'terminating' | 'terminated';
    publicIpAddress?: string;
    privateIpAddress?: string;
    subnetId?: string;
    vpcId?: string;
    securityGroups?: SecurityGroupItem[];
    keyPairName?: string;
    launchTime?: string;
    tags?: Tag[];
    monitoring?: boolean;
    [key: string]: any;
  }

  // 云标签类型
  interface Tag {
    key: string;
    value: string;
  }

  // VPC 信息类型
  interface VpcInfo {
    id: string;
    name?: string;
    cidrBlock: string;
    state?: string;
    isDefault?: boolean;
    region?: string;
    [key: string]: any;
  }

  // 可用区信息
  interface AvailabilityZone {
    zoneName: string;
    zoneId?: string;
    state?: string;
    region?: string;
    messages?: string[];
  }

  // 云服务配额信息
  interface Quota {
    serviceName: string;
    quotaName: string;
    currentUsage: number;
    maxLimit: number;
    unit?: string;
    region?: string;
  }

  // 云监控指标
  interface Metric {
    metricName: string;
    namespace: string;
    dimensions: Record<string, string>;
    timestamp: string;
    value: number;
    unit: string;
  }

  // 云日志条目
  interface LogEntry {
    timestamp: string;
    level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
    message: string;
    source?: string;
    instanceId?: string;
    requestId?: string;
    [key: string]: any;
  }

  // 云备份配置
  interface BackupConfig {
    id: string;
    name: string;
    resourceType: 'instance' | 'volume' | 'database';
    resourceIds: string[];
    schedule: string; // cron expression
    retention: {
      days: number;
      count: number;
    };
    enabled: boolean;
    [key: string]: any;
  }

  // 云成本分析
  interface CostAnalysis {
    period: {
      start: string;
      end: string;
    };
    totalCost: number;
    currency: string;
    breakdown: {
      service: string;
      cost: number;
      percentage: number;
    }[];
    trends?: {
      date: string;
      cost: number;
    }[];
  }

  // 云资源标签策略
  interface TaggingPolicy {
    id: string;
    name: string;
    description?: string;
    requiredTags: string[];
    allowedValues?: Record<string, string[]>;
    resourceTypes: string[];
    enforced: boolean;
  }

  // 云网络ACL规则
  interface NetworkAclRule {
    ruleNumber: number;
    protocol: string;
    action: 'allow' | 'deny';
    cidrBlock: string;
    fromPort?: number;
    toPort?: number;
    icmpType?: number;
    icmpCode?: number;
  }

  // 云负载均衡器配置
  interface LoadBalancerConfig {
    id: string;
    name: string;
    type: 'application' | 'network' | 'gateway';
    scheme: 'internet-facing' | 'internal';
    listeners: LoadBalancerListener[];
    targetGroups: TargetGroup[];
    securityGroups?: string[];
    subnets: string[];
    [key: string]: any;
  }

  // 负载均衡器监听器
  interface LoadBalancerListener {
    port: number;
    protocol: string;
    sslPolicy?: string;
    certificateArn?: string;
    defaultActions: ListenerAction[];
  }

  // 监听器动作
  interface ListenerAction {
    type: 'forward' | 'redirect' | 'fixed-response';
    targetGroupArn?: string;
    redirectConfig?: {
      protocol?: string;
      port?: string;
      host?: string;
      path?: string;
      query?: string;
      statusCode: string;
    };
    fixedResponseConfig?: {
      statusCode: string;
      contentType?: string;
      messageBody?: string;
    };
  }

  // 目标组配置
  interface TargetGroup {
    id: string;
    name: string;
    protocol: string;
    port: number;
    vpcId: string;
    targetType: 'instance' | 'ip' | 'lambda';
    healthCheck: {
      enabled: boolean;
      path?: string;
      protocol?: string;
      port?: number;
      intervalSeconds?: number;
      timeoutSeconds?: number;
      healthyThresholdCount?: number;
      unhealthyThresholdCount?: number;
    };
    targets: {
      id: string;
      port?: number;
      availabilityZone?: string;
    }[];
  }
}
