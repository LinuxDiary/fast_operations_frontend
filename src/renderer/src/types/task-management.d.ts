// 任务管理相关类型声明文件

declare namespace TaskManagement {
  // 脚本项类型定义（用于任务编辑）
  interface ScriptItem {
    index_id: string;
    script_name?: string;
    name?: string;
    form_str?: string;
    description?: string;
    tags?: string[];
    script_id: string;
    parameters?: Record<string, unknown> | string;
    script_type?: string;
  }

  // 启动任务表单类型
  interface StartTaskForm extends Partial<API.TaskInfo> {
    scripts?: Array<{
      index: number;
      script_id: string;
      params: Record<string, unknown>;
    }>;
    config?: Record<string, unknown>;
  }

  // 任务表单类型
  interface TaskForm extends Partial<API.TaskInfo> {
    scripts?: Array<{
      index: number;
      script_id: string;
      params: Record<string, unknown>;
    }>;
  }

  // 查询参数类型
  interface QueryParams {
    page: number;
    pageSize: number;
    task_name?: string;
    description?: string;
    tags?: string[];
    script_id?: string;
    keyword?: string;
    status?: string;
    [key: string]: any;
  }

  // 服务器数据类型（用于任务管理）
  interface ServerData {
    ssh_user?: string;
    id?: string;
    [key: string]: any;
  }

  // 搜索表单类型
  interface SearchForm {
    task_name: string;
    description: string;
    tags: string[];
    script_id: string;
  }

  // 脚本执行配置类型
  interface ScriptExecutionConfig {
    scriptId: string;
    parameters: Record<string, unknown>;
    timeout?: number;
    retryCount?: number;
  }

  // 任务执行结果类型
  interface ExecutionResult {
    taskId: string;
    success: boolean;
    output?: string;
    error?: string;
    duration?: number;
    timestamp: string;
  }

  // 批量任务执行配置
  interface BatchTaskConfig {
    tasks: API.TaskInfo[];
    parallel?: boolean;
    continueOnError?: boolean;
    maxConcurrency?: number;
  }

  // 任务调度配置
  interface ScheduleConfig {
    taskId: string;
    cronExpression: string;
    enabled: boolean;
    timezone?: string;
    description?: string;
  }

  // 任务依赖关系
  interface Dependency {
    taskId: string;
    dependsOn: string[];
    condition?: 'success' | 'completion' | 'failure';
  }

  // 任务模板类型
  interface Template {
    id: string;
    name: string;
    description?: string;
    scripts: ScriptItem[];
    defaultConfig?: Record<string, unknown>;
    category?: string;
    tags?: string[];
  }

  // 任务历史记录
  interface History {
    id: string;
    taskId: string;
    executionTime: string;
    duration: number;
    status: 'success' | 'failed' | 'cancelled';
    output?: string;
    error?: string;
    triggeredBy?: string;
  }

  // 任务统计信息
  interface Statistics {
    totalTasks: number;
    runningTasks: number;
    completedTasks: number;
    failedTasks: number;
    successRate: number;
    averageDuration: number;
  }
}
