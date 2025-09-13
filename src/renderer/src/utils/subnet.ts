// IP地址相关类型定义
interface IpRange {
  start: number;
  end: number;
  prefix?: number;
}
interface SubnetRecommendation {
  subnet: string;
  usable: number;
}
/**
 * 将IP地址转换为数字
 * @param ip IP地址字符串
 * @returns 数字表示的IP地址
 */
const ipToNumber = (ip: string): number => {
  return ip.split('.').reduce((acc, octet) => acc * 256 + parseInt(octet, 10), 0);
};
/**
 * 将数字转换为IP地址
 * @param num 数字表示的IP地址
 * @returns IP地址字符串
 */
const numberToIp = (num: number): string => {
  return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255].join('.');
};
/**
 * 计算可用IP数量
 * @param prefix 子网掩码前缀
 * @returns 可用IP数量
 */
const calculateUsableIPs = (prefix: number): number => {
  return Math.pow(2, 32 - prefix) - 2;
};
/**
 * 计算子网范围
 * @param start 起始IP
 * @param prefix 子网掩码前缀
 * @returns 子网范围对象
 */
const calculateSubnetRange = (start: number, prefix: number): IpRange => {
  const size = Math.pow(2, 32 - prefix);
  return { start, end: start + size, prefix };
};
/**
 * 检查两个范围是否重叠
 * @param a 第一个范围
 * @param b 第二个范围
 * @returns 是否重叠
 */
const isOverlapping = (a: IpRange, b: IpRange): boolean => {
  return a.start < b.end && b.start < a.end;
};
/**
 * 从父网络中排除已有子网
 * @param parent 父网络范围
 * @param existing 已存在的子网范围数组
 * @returns 可用范围数组
 */
const excludeSubnets = (parent: IpRange, existing: IpRange[]): IpRange[] => {
  const availableRanges = [parent];

  for (const subnet of existing) {
    const newAvailable: IpRange[] = [];

    for (const range of availableRanges) {
      if (!isOverlapping(range, subnet)) {
        newAvailable.push(range);
        continue;
      }

      if (subnet.start > range.start) {
        newAvailable.push({ start: range.start, end: subnet.start });
      }
      if (subnet.end < range.end) {
        newAvailable.push({ start: subnet.end, end: range.end });
      }
    }

    availableRanges.length = 0;
    availableRanges.push(...newAvailable);
  }

  return availableRanges;
};
/**
 * 将范围切分为指定前缀的子网
 * @param range IP范围
 * @param targetPrefix 目标前缀
 * @returns 子网推荐数组
 */
const splitToPrefix = (range: IpRange, targetPrefix: number): SubnetRecommendation[] => {
  const results: SubnetRecommendation[] = [];
  const size = Math.pow(2, 32 - targetPrefix);

  for (let start = range.start; start + size <= range.end; start += size) {
    results.push({
      subnet: `${numberToIp(start)}/${targetPrefix}`,
      usable: calculateUsableIPs(targetPrefix),
    });
  }

  return results;
};
/**
 * 推荐可用子网
 * @param existingSubnets 已存在的子网数组
 * @param parentCidr 父网络CIDR
 * @param newPrefix 新子网前缀
 * @returns 推荐的子网数组
 */
export const recommendSubnets = (
  existingSubnets: string[] = [],
  parentCidr: string = '10.0.0.0/16',
  newPrefix: number = 24
): SubnetRecommendation[] => {
  const [parentIp, parentPrefixStr] = parentCidr.split('/');
  const parentPrefix = parseInt(parentPrefixStr, 10);
  const parent = calculateSubnetRange(ipToNumber(parentIp), parentPrefix);
  const existing = existingSubnets.map(subnet => {
    const [ip, prefixStr] = subnet.split('/');
    return calculateSubnetRange(ipToNumber(ip), parseInt(prefixStr, 10));
  });
  const availableRanges = excludeSubnets(parent, existing);
  return availableRanges.flatMap(range => splitToPrefix(range, newPrefix));
};
// 测试
// const existing = ["10.0.0.0/20", "10.0.1.0/24"];
// const res = recommendSubnets(existing, "10.0.0.0/16", 24);
// console.log(res.slice(0,5));
/**
 * 推荐子网前缀
 * @param parentCidr 父网络CIDR
 * @param requiredIPs 所需IP数量
 * @returns 推荐的前缀长度
 */
export const recommendPrefix = (parentCidr: string, requiredIPs: number): number => {
  if (requiredIPs <= 0) {
    throw new Error('期望IP数量必须大于0');
  }
  const [, parentPrefixStr] = parentCidr.split('/');
  const parentPrefix = parseInt(parentPrefixStr, 10);
  const bitsNeeded = Math.ceil(Math.log2(requiredIPs + 2));

  return Math.max(32 - bitsNeeded, parentPrefix);
};
// 示例
// const parentNet = "10.0.0.0/16";
// const requiredIPs = 500;

// const prefix = recommendPrefix(parentNet, requiredIPs);
// console.log(`父网: ${parentNet}, 期望可用 IP: ${requiredIPs}, 推荐子网掩码: /${prefix}`);
