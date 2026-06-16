/**
 * AWS地区映射工具
 * 将AWS地区代码映射为中文地区名称
 */

import type { UI } from '@/types/ui';

export const AWS_REGION_MAP: Record<string, string> = {
  'ap-east-1': '亚太地区 (香港)',
  'ap-northeast-1': '亚太地区 (东京)',
  'ap-northeast-3': '亚太地区 (大阪)',
  'ap-south-1': '亚太地区 (孟买)',
  'ap-southeast-2': '亚太地区 (悉尼)',
  'ap-southeast-1': '亚太地区 (新加坡)',
  'ap-northeast-2': '亚太地区 (首尔)',
  'ca-central-1': '加拿大 (中部)',
  'sa-east-1': '南美洲 (圣保罗)',
  'eu-west-2': '欧洲 (伦敦)',
  'eu-west-3': '欧洲 (巴黎)',
  'eu-north-1': '欧洲 (斯德哥尔摩)',
  'eu-central-1': '欧洲 (法兰克福)',
  'eu-west-1': '欧洲 (爱尔兰)',
  'us-east-2': '美国 (俄亥俄州)',
  'us-west-2': '美国 (俄勒冈州)',
  'us-west-1': '美国 (加利福尼亚北部)',
  'us-east-1': '美国 (弗吉尼亚北部)',
  'me-south-1': '中东 (巴林)',
  'me-central-1': '中东 (阿联酋)',
  'ap-east-2': '亚太地区 (台北)',
  'ap-southeast-4': '亚太地区 (墨尔本)',
  'ap-south-2': '亚太地区 (德拉巴)',
  'ap-southeast-6': '亚太地区 (新西兰)',
  'ap-southeast-7': '亚太地区 (泰国)',
  'ap-southeast-3': '亚太地区 (雅加达)',
  'ap-southeast-5': '亚太地区 (马来西亚)',
  'il-central-1': '以色列 (特拉维夫)',
  'ca-west-1': '加拿大 (卡尔加里)',
  'mx-central-1': '墨西哥 (集中)',
  'eu-south-1': '欧洲 (米兰)',
  'eu-central-2': '欧洲 (苏黎世)',
  'eu-south-2': '欧洲 (西班牙)',
  'af-south-1': '非洲 (开普敦)',
};

/**
 * 根据AWS地区代码获取中文地区名称
 * @param regionCode AWS地区代码
 * @returns 中文地区名称，如果未找到则返回原代码
 */
export function getRegionDisplayName(regionCode: string): string {
  return AWS_REGION_MAP[regionCode] || regionCode;
}

/**
 * 将AWS地区代码字符串数组转换为选项格式
 * @param regionCodes AWS地区代码字符串数组
 * @returns 包含label和value的选项数组
 */
export function convertRegionsToOptions(regionCodes: string[]): UI.Option[] {
  return regionCodes.map(regionCode => ({
    label: getRegionDisplayName(regionCode),
    value: regionCode,
  }));
}

const RECENT_REGIONS_KEY = 'recent_aws_regions';

export function getRecentRegions(limit = 10): string[] {
  try {
    const raw = localStorage.getItem(RECENT_REGIONS_KEY);
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    return list.slice(0, limit);
  } catch {
    return [];
  }
}

export function addRecentRegion(code: string): void {
  try {
    const raw = localStorage.getItem(RECENT_REGIONS_KEY);
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    const filtered = list.filter(item => item !== code);
    filtered.unshift(code);
    const limited = filtered.slice(0, 10);
    localStorage.setItem(RECENT_REGIONS_KEY, JSON.stringify(limited));
  } catch {
    // Ignore storage failures, recent regions are only a UI convenience.
  }
}

export function reorderOptionsByRecent(options: UI.Option[], limit = 10): UI.Option[] {
  const recent = getRecentRegions(limit);
  const map = new Map<string, UI.Option>();
  for (const opt of options) {
    map.set(String(opt.value), opt);
  }
  const head: UI.Option[] = [];
  for (const code of recent) {
    const opt = map.get(String(code));
    if (opt) head.push(opt);
  }
  const tail: UI.Option[] = [];
  const used = new Set(head.map(o => String(o.value)));
  for (const opt of options) {
    const key = String(opt.value);
    if (!used.has(key)) tail.push(opt);
  }
  return [...head, ...tail];
}
