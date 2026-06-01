import type {
  BuildFormModel,
  BuildLogLine,
  BuildLogType,
  BuildPhase,
  BuildRequestBody,
  BuildRuntimeState,
  BuildSseEvent,
  BuildStep,
  BuildStreamOptions,
  StoredGitlabToken,
} from '@/types/project-v2-build';

export const PROJECT_V2_GITLAB_TOKEN_KEY = 'projectV2.gitlabToken';

const createBuildLogLine = (text: string, type: BuildLogType = 'info'): BuildLogLine => ({
  text,
  type,
});

const createBuildStep = (name: string): BuildStep => ({
  name,
  status: 'pending',
  duration: null,
  logs: [],
});

export const createBuildRuntimeState = (
  phase: BuildPhase = 'form',
): BuildRuntimeState => ({
  steps: [],
  globalLogs: [],
  expandedSteps: new Set<string>(),
  currentStepName: '',
  buildResult: 'success',
  finalImage: '',
  phase,
});

export const resetBuildRuntimeState = (
  state: BuildRuntimeState,
  phase: BuildPhase = 'form',
): void => {
  state.steps = [];
  state.globalLogs = [];
  state.expandedSteps.clear();
  state.currentStepName = '';
  state.buildResult = 'success';
  state.finalImage = '';
  state.phase = phase;
};

export const getOrCreateBuildStep = (
  state: BuildRuntimeState,
  name: string,
): BuildStep => {
  const existingStep = state.steps.find((step) => step.name === name);
  if (existingStep) {
    return existingStep;
  }

  const nextStep = createBuildStep(name);
  state.steps.push(nextStep);
  return nextStep;
};

export const applyBuildEventToRuntimeState = (
  state: BuildRuntimeState,
  event: BuildSseEvent,
): void => {
  const { type, step, status, message, data, duration, success, image, error } = event;

  if (type === 'step') {
    const stepName = step ?? '未知步骤';
    const targetStep = getOrCreateBuildStep(state, stepName);
    targetStep.status = status ?? 'running';
    if (duration != null) {
      targetStep.duration = duration;
    }

    if (status === 'running') {
      if (state.currentStepName && state.currentStepName !== stepName) {
        state.expandedSteps.delete(state.currentStepName);
      }
      state.currentStepName = stepName;
      state.expandedSteps.add(stepName);
    }

    if (message) {
      targetStep.logs.push(createBuildLogLine(message));
    }
    return;
  }

  if (type === 'log') {
    const text = message ?? data ?? '';
    if (!text) {
      return;
    }

    if (state.currentStepName) {
      getOrCreateBuildStep(state, state.currentStepName).logs.push(createBuildLogLine(text));
    } else {
      state.globalLogs.push(createBuildLogLine(text));
    }
    return;
  }

  if (type === 'done') {
    state.buildResult = success === false ? 'failed' : 'success';
    state.finalImage = image ?? '';
    state.phase = 'done';
    return;
  }

  if (type === 'error') {
    state.globalLogs.push(createBuildLogLine(`✗ ${error ?? message ?? '未知错误'}`, 'error'));
    state.buildResult = 'failed';
    state.phase = 'done';
    return;
  }

  const text = message ?? data ?? '';
  if (text) {
    state.globalLogs.push(createBuildLogLine(text));
  }
};

export const markBuildCancelled = (state: BuildRuntimeState): void => {
  state.globalLogs.push(createBuildLogLine('⚠ 构建已手动中止', 'error'));
  state.buildResult = 'failed';
  state.phase = 'done';
};

export const markBuildConnectionError = (
  state: BuildRuntimeState,
  error: unknown,
): void => {
  const message = error instanceof Error ? error.message : String(error);
  state.globalLogs.push(createBuildLogLine(`连接失败: ${message}`, 'error'));
  state.buildResult = 'failed';
  state.phase = 'done';
};

export const formatBuildDuration = (ms: number): string =>
  ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;

export const buildProjectImageName = (projectName: string): string =>
  projectName.toLowerCase().replace(/\s+/g, '-');

export const extractGitlabOrigin = (repository: string): string => {
  try {
    return new URL(repository.trim()).origin;
  } catch {
    return '';
  }
};

export const loadLatestGitlabToken = (
  storageKey: string = PROJECT_V2_GITLAB_TOKEN_KEY,
): (StoredGitlabToken & { _base: string }) | null => {
  let best: (StoredGitlabToken & { _base: string }) | null = null;

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(`${storageKey}.`)) {
      continue;
    }

    try {
      const parsed = JSON.parse(localStorage.getItem(key) ?? '{}') as { data?: StoredGitlabToken };
      const token = parsed.data;
      if (!token?.access_token || !token.expires_at) {
        continue;
      }
      if (Date.now() >= token.expires_at - 5000) {
        continue;
      }

      if (!best || (token.created_at ?? 0) > (best.created_at ?? 0)) {
        best = {
          ...token,
          _base: token.base_url ?? key.slice(`${storageKey}.`.length),
        };
      }
    } catch {
      // 忽略损坏的缓存
    }
  }

  return best;
};

export const createBuildRequestBody = (
  form: Pick<BuildFormModel, 'image_name' | 'image_tag' | 'repository' | 'branch'>,
  accessToken: string,
): BuildRequestBody => {
  const body: BuildRequestBody = {
    image_name: form.image_name.trim(),
    image_tag: form.image_tag.trim(),
    stream: true,
  };

  if (form.repository.trim()) {
    body.repository = form.repository.trim();
  }
  if (form.branch.trim()) {
    body.branch = form.branch.trim();
  }
  if (accessToken.trim()) {
    body.authorization = accessToken.trim();
  }

  return body;
};

export const streamProjectBuild = async ({
  projectId,
  baseUrl,
  token,
  body,
  signal,
  onEvent,
}: BuildStreamOptions): Promise<void> => {
  const response = await fetch(`${baseUrl}/project/${projectId}/build`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token,
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP 错误: ${response.status} ${response.statusText}`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('响应流不可用');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split('\n\n');
    buffer = chunks.pop() ?? '';

    for (const chunk of chunks) {
      const lines = chunk.split('\n');
      for (const line of lines) {
        if (!line.startsWith('data: ')) {
          continue;
        }

        try {
          onEvent(JSON.parse(line.slice(6)) as BuildSseEvent);
        } catch {
          // 忽略非 JSON 格式的 SSE 片段
        }
      }
    }
  }
};
