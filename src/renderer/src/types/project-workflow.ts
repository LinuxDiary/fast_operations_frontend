export const ProjectWorkflowNodeType = {
  START: 'start',
  TASK_GROUP: 'taskGroup',
  CONDITION: 'condition',
  END: 'end',
} as const;

export type ProjectWorkflowNodeType =
  (typeof ProjectWorkflowNodeType)[keyof typeof ProjectWorkflowNodeType];

export const ProjectWorkflowBranchKey = {
  DEFAULT: 'default',
  SUCCESS: 'success',
  FAILURE: 'failure',
  TRUE: 'true',
  FALSE: 'false',
} as const;

export type ProjectWorkflowBranchKey =
  (typeof ProjectWorkflowBranchKey)[keyof typeof ProjectWorkflowBranchKey];

export interface WorkflowScriptBinding {
  _uuid?: string;
  script_id?: number;
  name?: string;
  remark?: string;
  params?: Record<string, any>;
  hosts?: number[];
  cloud_hosts?: number[];
  script_entity?: any;
  script_name?: string;
  form_str?: string;
  script_type?: string;
  description?: string;
  tags?: string[];
  parameters?: Record<string, any>;
}

export interface WorkflowBaseNode {
  id: string;
  type: ProjectWorkflowNodeType;
  position: {
    x: number;
    y: number;
  };
}

export interface WorkflowStartNode extends WorkflowBaseNode {
  type: 'start';
  data: {
    name?: string;
  };
}

export interface WorkflowEndNode extends WorkflowBaseNode {
  type: 'end';
  data: {
    name?: string;
  };
}

export interface WorkflowTaskGroupNode extends WorkflowBaseNode {
  type: 'taskGroup';
  data: {
    name: string;
    description?: string;
    continueOnError?: boolean;
    scripts: WorkflowScriptBinding[];
  };
}

export interface WorkflowConditionNode extends WorkflowBaseNode {
  type: 'condition';
  data: {
    name: string;
    mode?: 'result' | 'expression';
    expression?: string;
  };
}

export type ProjectWorkflowNode =
  | WorkflowStartNode
  | WorkflowEndNode
  | WorkflowTaskGroupNode
  | WorkflowConditionNode;

export interface ProjectWorkflowEdge {
  id: string;
  source: string;
  target: string;
  branchKey?: ProjectWorkflowBranchKey;
  label?: string;
  priority?: number;
  conditionExpr?: string;
}

export interface ProjectWorkflowDefinition {
  version: number;
  entryNodeId?: string;
  layout?: Record<string, any>;
  nodes: ProjectWorkflowNode[];
  edges: ProjectWorkflowEdge[];
}

export interface WorkflowRuntimeStepSnapshot {
  nodeId: string;
  nodeName: string;
  nodeType: ProjectWorkflowNodeType;
  status: string;
  progress?: number;
  error?: string;
  branchKey?: string;
}

export interface WorkflowRuntimeSnapshot {
  runId: string;
  status: string;
  progress: number;
  projectId?: number;
  currentNodeId?: string;
  completedNodes: number;
  totalNodes: number;
  steps: WorkflowRuntimeStepSnapshot[];
  eventType?: string;
  updatedAt: string;
}

const createNodeId = (prefix: string): string =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export const createDefaultWorkflowDefinition = (): ProjectWorkflowDefinition => {
  const startId = createNodeId('start');
  const endId = createNodeId('end');
  return {
    version: 1,
    entryNodeId: startId,
    layout: {},
    nodes: [
      {
        id: startId,
        type: ProjectWorkflowNodeType.START,
        position: { x: 80, y: 180 },
        data: { name: '开始' },
      },
      {
        id: endId,
        type: ProjectWorkflowNodeType.END,
        position: { x: 720, y: 180 },
        data: { name: '结束' },
      },
    ],
    edges: [
      {
        id: createNodeId('edge'),
        source: startId,
        target: endId,
        branchKey: ProjectWorkflowBranchKey.DEFAULT,
        label: '',
        priority: 0,
      },
    ],
  };
};

export const createWorkflowNode = (
  type: ProjectWorkflowNodeType,
  x = 240,
  y = 180,
): ProjectWorkflowNode => {
  const id = createNodeId(type);
  if (type === ProjectWorkflowNodeType.START) {
    return {
      id,
      type,
      position: { x, y },
      data: { name: '开始' },
    };
  }
  if (type === ProjectWorkflowNodeType.END) {
    return {
      id,
      type,
      position: { x, y },
      data: { name: '结束' },
    };
  }
  if (type === ProjectWorkflowNodeType.CONDITION) {
    return {
      id,
      type,
      position: { x, y },
      data: {
        name: '条件判断',
        mode: 'result',
        expression: '',
      },
    };
  }
  return {
    id,
    type,
    position: { x, y },
    data: {
      name: '工作流节点',
      description: '',
      continueOnError: false,
      scripts: [],
    },
  };
};

export const getWorkflowNodeTitle = (node: ProjectWorkflowNode): string => {
  if (node.type === ProjectWorkflowNodeType.TASK_GROUP || node.type === ProjectWorkflowNodeType.CONDITION) {
    return node.data.name || node.type;
  }
  return node.data.name || node.type;
};

export const createWorkflowEdge = (
  source: string,
  target: string,
  branchKey: ProjectWorkflowBranchKey = ProjectWorkflowBranchKey.DEFAULT,
): ProjectWorkflowEdge => ({
  id: createNodeId('edge'),
  source,
  target,
  branchKey,
  label: branchKey === ProjectWorkflowBranchKey.DEFAULT ? '' : branchKey,
  priority: 0,
});
