import type { WafRule } from '@/types/typeTeam/waf';
import type { WafCondition, WafRuleDefItem, WafOperator, WafJoiner } from '@/types/typeTeam/waf-expression';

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

const quote = (v: string | number): string => (typeof v === 'number' ? String(v) : `"${String(v)}"`);

const isHeaderOrCookie = (ruleKey: string): boolean =>
  ruleKey === 'http.request.headers' || ruleKey === 'http.request.cookies';

const buildSingleCondition = (c: WafCondition, defMap: Map<string, WafRuleDefItem>): string => {
  const def = defMap.get(c.ruleKey);
  if (!def) return '';

  // boolean: use `ssl` or `not ssl`
  if (def.ruleValueType === 'boolean') {
    const v = Boolean(c.value);
    return v ? def.ruleKey : `not ${def.ruleKey}`;
  }

  const op = (c.operator as WafOperator) || 'eq';
  const val = c.value ?? '';

  if (isHeaderOrCookie(def.ruleKey)) {
    const key = c.headerOrCookieKey ?? '';
    const anyBase = `any(${def.ruleKey}[${quote(key)}][*]`;
    const vStr = op === 'wildcard' ? `r${quote(String(val))}` : quote(val as string | number);
    const expr = `${anyBase} ${op} ${vStr})`;
    return expr;
  }

  // select/number/string use direct syntax
  if (op === 'wildcard') {
    if (def.keyName === 'IP 源地址') {
      return `${def.ruleKey} wildcard ${String(val)}`;
    }
    const noRawPrefix = def.keyName === '主机名' || def.keyName === 'IP 源地址';
    const vStr = noRawPrefix ? quote(String(val)) : `r${quote(String(val))}`;
    return `${def.ruleKey} wildcard ${vStr}`;
  }
  const formattedVal =
    def.ruleValueType === 'number' || def.keyName === 'IP 源地址' ? String(val) : quote(val as string | number);
  return `${def.ruleKey} ${op} ${formattedVal}`;
};

export const buildWafExpression = (conditions: WafCondition[], defs: WafRuleDefItem[]): string => {
  const defMap = new Map<string, WafRuleDefItem>();
  defs.forEach(d => defMap.set(d.ruleKey, d));
  const groups: string[] = [];
  let currentParts: string[] = [];

  for (let i = 0; i < conditions.length; i++) {
    const part = buildSingleCondition(conditions[i], defMap);
    if (!part) continue;
    currentParts.push(part);

    const hasNext = i < conditions.length - 1;
    const joiner = String(conditions[i].joiner || 'and').toLowerCase();
    if (!hasNext || joiner === 'or') {
      if (currentParts.length > 0) {
        groups.push(`(${currentParts.join(' and ')})`);
      }
      currentParts = [];
    }
  }

  return groups.join(' or ');
};

// ---------------- Parsing utilities ----------------
const stripQuotes = (s: string): string => {
  const t = s.trim();
  if (t.startsWith('r"') && t.endsWith('"')) return t.slice(2, -1);
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) return t.slice(1, -1);
  return t;
};

const splitTopLevel = (s: string, sep: ' or ' | ' and '): string[] => {
  const out: string[] = [];
  let buf = '';
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (depth === 0 && s.slice(i, i + sep.length) === sep) {
      out.push(buf);
      buf = '';
      i += sep.length - 1;
      continue;
    }
    buf += ch;
  }
  if (buf) out.push(buf);
  return out.map(p => p.trim()).filter(Boolean);
};

const parseBooleanCondition = (inner: string, defs: Map<string, WafRuleDefItem>): WafCondition | null => {
  const t = inner.trim();
  if (t !== 'ssl' && t !== 'not ssl') return null;
  const def = defs.get('ssl') || Array.from(defs.values()).find(d => d.ruleValueType === 'boolean');
  if (!def) return null;
  return { ruleKey: def.ruleKey, operator: undefined, value: t === 'ssl', joiner: 'and', locked: false };
};

const parseHeaderCookieCondition = (
  inner: string
): { ruleKey: string; key: string; op: WafOperator; valRaw: string } | null => {
  const m = inner.match(
    /^any\((http\.request\.(headers|cookies))\[\"([^\"]*)\"\]\[\*\] (eq|ne|contains|wildcard|gt|lt|ge|le) (.+)\)$/
  );
  if (!m) return null;
  return { ruleKey: m[1], key: m[3], op: m[4] as WafOperator, valRaw: m[5] };
};

export const parseWafExpression = (expr: string, defs: WafRuleDefItem[]): WafCondition[] => {
  const trimmed = (expr || '').trim();
  const defMap = new Map<string, WafRuleDefItem>();
  defs.forEach(d => defMap.set(d.ruleKey, d));
  if (!trimmed) return [];

  const groups = splitTopLevel(trimmed, ' or ');
  const result: WafCondition[] = [];

  groups.forEach((group, gi) => {
    let inner = group.trim();
    if (inner.startsWith('(') && inner.endsWith(')')) inner = inner.slice(1, -1);
    const items = splitTopLevel(inner, ' and ');
    items.forEach((raw, idx) => {
      const t = raw.trim();
      let cond: WafCondition | null = null;
      // boolean
      cond = parseBooleanCondition(t, defMap);
      if (!cond) {
        // header/cookie any(...)
        const hc = parseHeaderCookieCondition(t);
        if (hc) {
          const def = defMap.get(hc.ruleKey);
          if (def) {
            const valStr = stripQuotes(hc.valRaw);
            cond = {
              ruleKey: def.ruleKey,
              operator: hc.op,
              value: valStr,
              valueStr: valStr,
              headerOrCookieKey: hc.key,
              joiner: 'and',
              locked: false,
            };
          }
        } else {
          // normal <ruleKey> <op> <value>
          const m = t.match(/^(\S+)\s+(eq|ne|contains|wildcard|gt|lt|ge|le)\s+(.+)$/);
          if (m) {
            const rk = m[1];
            const op = m[2] as WafOperator;
            const valRaw = m[3];
            const def = defMap.get(rk);
            if (def) {
              if (def.ruleValueType === 'number') {
                const n = Number(stripQuotes(valRaw));
                cond = {
                  ruleKey: rk,
                  operator: op,
                  value: Number.isFinite(n) ? n : undefined,
                  joiner: 'and',
                  locked: false,
                };
              } else if (def.ruleValueType === 'boolean') {
                cond = { ruleKey: rk, operator: undefined, value: rk === 'ssl', joiner: 'and', locked: false };
              } else {
                const valStr = stripQuotes(valRaw);
                cond = { ruleKey: rk, operator: op, value: valStr, valueStr: valStr, joiner: 'and', locked: false };
              }
            }
          }
        }
      }
      if (cond) {
        const isLastInGroup = idx === items.length - 1;
        const isLastGroup = gi === groups.length - 1;
        cond.joiner = isLastInGroup && !isLastGroup ? ('or' as WafJoiner) : ('and' as WafJoiner);
        result.push(cond);
      }
    });
  });

  return result;
};
