import type { CfRulesActionParameters } from '@/types/indexApi';

export interface WafRule {
  action: 'managed_challenge' | 'block' | 'js_challenge' | 'skip' | 'challenge';
  expression: string;
  description: string;
  enabled: boolean;
  action_parameters?: CfRulesActionParameters;
}

export interface CfRulesetListItem {
  id: string;
  name: string;
  description: string;
  kind?: string;
  phase?: string;
  version?: string | number;
  last_updated?: string;
  source?: string;
  rules?: WafRule[];
}

export interface WafRuleSetForm {
  id?: string;
  ruleId?: string;
  rulesetId?: string;
  // name: string;
  description?: string;
  rule: WafRule | null;
}
