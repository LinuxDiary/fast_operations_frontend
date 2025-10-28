import type { WafRule } from '@/types/typeTeam/waf';

const ACTION_LABEL_MAP: Record<WafRule['action'], string> = {
  managed_challenge: '托管查询',
  block: '阻止',
  js_challenge: 'js质询',
  skip: '跳过',
  challenge: '交互性质询',
};

export const getActionLabel = (action: WafRule['action']): string => {
  return ACTION_LABEL_MAP[action] ?? String(action);
};