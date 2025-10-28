export type WafOperator = 'eq' | 'ne' | 'gt' | 'lt' | 'ge' | 'le' | 'contains' | 'wildcard';

export interface WafRuleDefOperator {
  operator: WafOperator;
  name: string;
}

export interface WafRuleDefCountry {
  code: string;
  name: string;
}

export type WafRuleValueType = 'number' | 'string' | 'select' | 'boolean';

export interface WafRuleDefItem {
  ruleKey: string;
  keyName: string;
  ruleValueType: WafRuleValueType;
  placeholder: string;
  placeholder_n?: string;
  example: string;
  groupName: string;
  operators?: WafRuleDefOperator[];
  countries?: WafRuleDefCountry[];
}

export type WafJoiner = 'and' | 'or';

export interface WafCondition {
  ruleKey: string;
  operator?: WafOperator;
  value?: string | number | boolean;
  headerOrCookieKey?: string;
  joiner?: WafJoiner;
  valueStr?: string;
  locked?: boolean;
  uid?: string;
}