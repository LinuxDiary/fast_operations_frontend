/**
 * AWS EC2 价格数据管理工具
 */

import type { 
  PricingData, 
  PriceCacheConfig, 
  PriceResult, 
  CachedPriceData,
  PriceItem 
} from '@/types/pricing';

// 默认配置
const DEFAULT_CONFIG: PriceCacheConfig = {
  cacheExpireTime: 24 * 60 * 60 * 1000, // 24小时
  remoteUrl: 'https://ap-southeast-1.console.aws.amazon.com/ec2/pricing/pricing-ap-southeast-1.json',
  fallbackPath: '@/price/pricing-ap-southeast-2.json',
  cacheKey: 'aws_ec2_pricing_cache'
};

class PriceManager {
  private config: PriceCacheConfig;
  private fallbackData: PricingData | null = null;

  constructor(config?: Partial<PriceCacheConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * 获取价格数据
   */
  async getPricingData(): Promise<PriceResult> {
    try {
      // 1. 先尝试从缓存获取
      const cachedResult = this.getCachedData();
      if (cachedResult.success && cachedResult.data) {
        return cachedResult;
      }

      // 2. 尝试从远程获取
      const remoteResult = await this.fetchRemoteData();
      if (remoteResult.success && remoteResult.data) {
        // 缓存远程数据
        this.setCachedData(remoteResult.data, 'remote');
        return remoteResult;
      }

      // 3. 使用本地备用数据
      const fallbackResult = await this.getFallbackData();
      if (fallbackResult.success && fallbackResult.data) {
        // 缓存备用数据
        this.setCachedData(fallbackResult.data, 'fallback');
        return fallbackResult;
      }

      return {
        success: false,
        data: null,
        source: 'fallback',
        error: '无法获取价格数据'
      };
    } catch (error) {
      console.error('获取价格数据失败:', error);
      return {
        success: false,
        data: null,
        source: 'fallback',
        error: error instanceof Error ? error.message : '未知错误'
      };
    }
  }

  /**
   * 获取实例价格
   */
  async getInstancePrice(instanceType: string, platform: string): Promise<string> {
    try {
      const result = await this.getPricingData();
      if (!result.success || !result.data) {
        return '-';
      }

      const instanceData = result.data[instanceType];
      if (!instanceData || !instanceData.onDemand) {
        return '-';
      }

      const priceItem = instanceData.onDemand.find(
        (item: PriceItem) => item.platform === platform
      );

      if (!priceItem) {
        return '-';
      }

      return `${Number(priceItem.price).toFixed(4)}${priceItem.currency}`;
    } catch (error) {
      console.error('获取实例价格失败:', error);
      return '-';
    }
  }

  /**
   * 从缓存获取数据
   */
  private getCachedData(): PriceResult {
    try {
      const cached = localStorage.getItem(this.config.cacheKey);
      if (!cached) {
        return {
          success: false,
          data: null,
          source: 'cache',
          error: '缓存为空'
        };
      }

      const cachedData: CachedPriceData = JSON.parse(cached);
      const now = Date.now();

      // 检查缓存是否过期
      if (now - cachedData.timestamp > this.config.cacheExpireTime) {
        localStorage.removeItem(this.config.cacheKey);
        return {
          success: false,
          data: null,
          source: 'cache',
          error: '缓存已过期'
        };
      }

      return {
        success: true,
        data: cachedData.data,
        source: 'cache'
      };
    } catch (error) {
      console.error('读取缓存失败:', error);
      localStorage.removeItem(this.config.cacheKey);
      return {
        success: false,
        data: null,
        source: 'cache',
        error: '缓存数据损坏'
      };
    }
  }

  /**
   * 设置缓存数据
   */
  private setCachedData(data: PricingData, source: 'remote' | 'fallback'): void {
    try {
      const cachedData: CachedPriceData = {
        data,
        timestamp: Date.now(),
        source
      };
      localStorage.setItem(this.config.cacheKey, JSON.stringify(cachedData));
    } catch (error) {
      console.error('设置缓存失败:', error);
    }
  }

  /**
   * 从远程获取数据
   */
  private async fetchRemoteData(): Promise<PriceResult> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10秒超时

      const response = await fetch(this.config.remoteUrl, {
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
          'Cache-Control': 'no-cache'
        }
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data: PricingData = await response.json();
      
      return {
        success: true,
        data,
        source: 'remote'
      };
    } catch (error) {
      console.error('远程获取价格数据失败:', error);
      return {
        success: false,
        data: null,
        source: 'remote',
        error: error instanceof Error ? error.message : '网络请求失败'
      };
    }
  }

  /**
   * 获取本地备用数据
   */
  private async getFallbackData(): Promise<PriceResult> {
    try {
      if (this.fallbackData) {
        return {
          success: true,
          data: this.fallbackData,
          source: 'fallback'
        };
      }

      // 动态导入本地JSON文件
      const fallbackModule = await import('@/price/pricing-ap-southeast-2.json');
      this.fallbackData = fallbackModule.default || fallbackModule;

      return {
        success: true,
        data: this.fallbackData,
        source: 'fallback'
      };
    } catch (error) {
      console.error('获取本地备用数据失败:', error);
      return {
        success: false,
        data: null,
        source: 'fallback',
        error: '本地备用数据不可用'
      };
    }
  }

  /**
   * 清除缓存
   */
  clearCache(): void {
    localStorage.removeItem(this.config.cacheKey);
  }

  /**
   * 强制刷新数据
   */
  async refreshData(): Promise<PriceResult> {
    this.clearCache();
    return await this.getPricingData();
  }

  /**
   * 获取缓存信息
   */
  getCacheInfo(): { exists: boolean; timestamp?: number; source?: string; expired?: boolean } {
    try {
      const cached = localStorage.getItem(this.config.cacheKey);
      if (!cached) {
        return { exists: false };
      }

      const cachedData: CachedPriceData = JSON.parse(cached);
      const now = Date.now();
      const expired = now - cachedData.timestamp > this.config.cacheExpireTime;

      return {
        exists: true,
        timestamp: cachedData.timestamp,
        source: cachedData.source,
        expired
      };
    } catch (error) {
      return { exists: false };
    }
  }
}

// 创建单例实例
const priceManager = new PriceManager();

export default priceManager;
export { PriceManager };