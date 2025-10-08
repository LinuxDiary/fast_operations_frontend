/**
 * AWS EC2 价格数据相关类型定义
 */

/**
 * 价格项目
 */
interface PriceItem {
  /** 价格 */
  price: string;
  /** 地区 */
  location: string;
  /** 货币 */
  currency: string;
  /** 平台类型 */
  platform: string;
}

/**
 * 实例类型价格信息
 */
interface InstanceTypePrice {
  /** 按需价格列表 */
  onDemand: PriceItem[];
}

/**
 * 价格数据结构
 */
interface PricingData {
  [instanceType: string]: InstanceTypePrice;
}

/**
 * 价格缓存配置
 */
interface PriceCacheConfig {
  /** 缓存过期时间（毫秒） */
  cacheExpireTime: number;
  /** 远程价格数据URL */
  remoteUrl: string;
  /** 本地备用价格文件路径 */
  fallbackPath: string;
  /** 缓存键名 */
  cacheKey: string;
}

/**
 * 价格获取结果
 */
interface PriceResult {
  /** 是否成功 */
  success: boolean;
  /** 价格数据 */
  data: PricingData | null;
  /** 数据来源 */
  source: 'remote' | 'cache' | 'fallback';
  /** 错误信息 */
  error?: string;
}

/**
 * 缓存数据结构
 */
interface CachedPriceData {
  /** 价格数据 */
  data: PricingData;
  /** 缓存时间戳 */
  timestamp: number;
  /** 数据来源 */
  source: 'remote' | 'fallback';
}

export {
  PriceItem,
  InstanceTypePrice,
  PricingData,
  PriceCacheConfig,
  PriceResult,
  CachedPriceData
};