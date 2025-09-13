// 业务逻辑相关类型声明文件

declare namespace Business {
  // 批量命令数据类型
  interface BatchCommandData {
    servers: API.ServerInfo[];
    command: string;
    timeout?: number;
    parallel?: boolean;
    continueOnError?: boolean;
  }

  // 命令执行结果类型
  interface CommandExecutionResult {
    serverId: string;
    serverName?: string;
    success: boolean;
    output?: string;
    error?: string;
    duration?: number;
    timestamp: string;
    exitCode?: number;
  }

  // 终端会话类型
  interface TerminalSession {
    id: string;
    serverId: string;
    serverName?: string;
    status: 'connecting' | 'connected' | 'disconnected' | 'error';
    createdAt: string;
    lastActivity?: string;
    pid?: number;
    cols?: number;
    rows?: number;
  }

  // Shell标签页类型
  interface ShellTab {
    id: number;
    name: string;
    host: string;
    port: string;
    serverData?: API.ServerInfo;
  }

  // 文件传输任务类型
  interface FileTransferTask {
    id: string;
    type: 'upload' | 'download';
    localPath: string;
    remotePath: string;
    serverId: string;
    serverName?: string;
    status: 'pending' | 'transferring' | 'completed' | 'failed' | 'cancelled';
    progress: number;
    size: number;
    transferredSize: number;
    speed?: number;
    startTime?: string;
    endTime?: string;
    error?: string;
  }

  // 监控数据类型
  interface MonitoringData {
    serverId: string;
    timestamp: string;
    cpu: {
      usage: number;
      cores: number;
      loadAverage?: number[];
    };
    memory: {
      total: number;
      used: number;
      free: number;
      usage: number;
    };
    disk: {
      total: number;
      used: number;
      free: number;
      usage: number;
    }[];
    network: {
      interface: string;
      bytesIn: number;
      bytesOut: number;
      packetsIn: number;
      packetsOut: number;
    }[];
    processes?: {
      pid: number;
      name: string;
      cpu: number;
      memory: number;
    }[];
  }

  // 日志条目类型
  interface LogEntry {
    id: string;
    timestamp: string;
    level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL';
    source: string;
    message: string;
    details?: Record<string, any>;
    serverId?: string;
    userId?: string;
    sessionId?: string;
    requestId?: string;
  }

  // 审计日志类型
  interface AuditLog {
    id: string;
    timestamp: string;
    userId: string;
    username?: string;
    action: string;
    resource: string;
    resourceId?: string;
    details?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
    success: boolean;
    error?: string;
  }

  // 权限类型
  interface Permission {
    id: string;
    name: string;
    description?: string;
    resource: string;
    action: string;
    conditions?: Record<string, any>;
  }

  // 角色类型
  interface Role {
    id: string;
    name: string;
    description?: string;
    permissions: Permission[];
    isSystem?: boolean;
    createdAt?: string;
    updatedAt?: string;
  }

  // 用户会话类型
  interface UserSession {
    id: string;
    userId: string;
    username?: string;
    token: string;
    refreshToken?: string;
    expiresAt: string;
    createdAt: string;
    lastActivity?: string;
    ipAddress?: string;
    userAgent?: string;
    isActive: boolean;
  }

  // 系统配置类型
  interface SystemConfig {
    key: string;
    value: any;
    type: 'string' | 'number' | 'boolean' | 'json' | 'array';
    description?: string;
    category?: string;
    isPublic?: boolean;
    isEditable?: boolean;
    defaultValue?: any;
    validation?: {
      required?: boolean;
      min?: number;
      max?: number;
      pattern?: string;
      enum?: any[];
    };
  }

  // 通知类型
  interface Notification {
    id: string;
    title: string;
    content: string;
    type: 'info' | 'success' | 'warning' | 'error';
    priority: 'low' | 'normal' | 'high' | 'urgent';
    recipients: string[];
    channels: ('email' | 'sms' | 'push' | 'webhook')[];
    status: 'pending' | 'sent' | 'failed' | 'cancelled';
    scheduledAt?: string;
    sentAt?: string;
    createdBy: string;
    createdAt: string;
    metadata?: Record<string, any>;
  }

  // 备份任务类型
  interface BackupTask {
    id: string;
    name: string;
    type: 'database' | 'files' | 'system';
    source: string;
    destination: string;
    schedule?: string; // cron expression
    retention: {
      count?: number;
      days?: number;
    };
    compression?: boolean;
    encryption?: boolean;
    status: 'active' | 'inactive' | 'running' | 'completed' | 'failed';
    lastRun?: string;
    nextRun?: string;
    createdAt: string;
    updatedAt?: string;
  }

  // 恢复任务类型
  interface RestoreTask {
    id: string;
    backupId: string;
    destination: string;
    status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
    progress: number;
    startTime?: string;
    endTime?: string;
    error?: string;
    createdBy: string;
    createdAt: string;
  }

  // 集成配置类型
  interface IntegrationConfig {
    id: string;
    name: string;
    type: string;
    enabled: boolean;
    config: Record<string, any>;
    credentials?: Record<string, any>;
    webhookUrl?: string;
    events?: string[];
    filters?: Record<string, any>;
    createdAt: string;
    updatedAt?: string;
    lastSync?: string;
    status?: 'active' | 'inactive' | 'error';
    error?: string;
  }

  // 工作流定义类型
  interface WorkflowDefinition {
    id: string;
    name: string;
    description?: string;
    version: string;
    enabled: boolean;
    trigger: {
      type: 'manual' | 'schedule' | 'event' | 'webhook';
      config: Record<string, any>;
    };
    steps: WorkflowStep[];
    variables?: Record<string, any>;
    timeout?: number;
    retryPolicy?: {
      maxRetries: number;
      backoffMultiplier: number;
      initialDelay: number;
      maxDelay: number;
    };
    createdAt: string;
    updatedAt?: string;
    createdBy: string;
  }

  // 工作流步骤类型
  interface WorkflowStep {
    id: string;
    name: string;
    type: 'script' | 'api' | 'condition' | 'loop' | 'parallel' | 'wait';
    config: Record<string, any>;
    dependencies?: string[];
    timeout?: number;
    retryPolicy?: {
      maxRetries: number;
      backoffMultiplier: number;
    };
    onSuccess?: string;
    onFailure?: string;
    condition?: string;
  }

  // 工作流执行实例类型
  interface WorkflowExecution {
    id: string;
    workflowId: string;
    workflowVersion: string;
    status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled' | 'timeout';
    input?: Record<string, any>;
    output?: Record<string, any>;
    variables?: Record<string, any>;
    steps: WorkflowStepExecution[];
    startTime: string;
    endTime?: string;
    duration?: number;
    triggeredBy: string;
    error?: string;
  }

  // 工作流步骤执行类型
  interface WorkflowStepExecution {
    stepId: string;
    status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped' | 'cancelled';
    input?: Record<string, any>;
    output?: Record<string, any>;
    startTime?: string;
    endTime?: string;
    duration?: number;
    retryCount: number;
    error?: string;
    logs?: string[];
  }
}
