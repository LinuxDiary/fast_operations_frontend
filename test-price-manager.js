/**
 * 价格管理器测试脚本
 */

// 模拟浏览器环境
global.localStorage = {
  data: {},
  getItem(key) {
    return this.data[key] || null;
  },
  setItem(key, value) {
    this.data[key] = value;
  },
  removeItem(key) {
    delete this.data[key];
  }
};

// 模拟fetch
global.fetch = async (url) => {
  console.log('模拟远程请求:', url);
  // 模拟网络失败
  throw new Error('网络连接失败');
};

// 模拟动态导入
const mockPricingData = {
  "c5.large": {
    "onDemand": [
      {
        "price": "0.096",
        "location": "Asia Pacific (Singapore)",
        "currency": "USD",
        "platform": "Linux"
      },
      {
        "price": "0.192",
        "location": "Asia Pacific (Singapore)", 
        "currency": "USD",
        "platform": "Windows"
      }
    ]
  },
  "t3.micro": {
    "onDemand": [
      {
        "price": "0.0116",
        "location": "Asia Pacific (Singapore)",
        "currency": "USD", 
        "platform": "Linux"
      }
    ]
  }
};

// 简化的价格管理器类
class SimplePriceManager {
  constructor() {
    this.cacheKey = 'aws_ec2_pricing_cache';
    this.cacheExpireTime = 24 * 60 * 60 * 1000;
  }

  getCachedData() {
    try {
      const cached = localStorage.getItem(this.cacheKey);
      if (!cached) {
        return { success: false, data: null, source: 'none' };
      }

      const parsedCache = JSON.parse(cached);
      const now = Date.now();
      
      if (now - parsedCache.timestamp > this.cacheExpireTime) {
        localStorage.removeItem(this.cacheKey);
        return { success: false, data: null, source: 'expired' };
      }

      return { 
        success: true, 
        data: parsedCache.data, 
        source: parsedCache.source || 'cache' 
      };
    } catch (error) {
      console.error('获取缓存数据失败:', error);
      return { success: false, data: null, source: 'error' };
    }
  }

  setCachedData(data, source = 'unknown') {
    try {
      const cacheData = {
        data,
        source,
        timestamp: Date.now()
      };
      localStorage.setItem(this.cacheKey, JSON.stringify(cacheData));
      console.log('数据已缓存, 来源:', source);
    } catch (error) {
      console.error('缓存数据失败:', error);
    }
  }

  async getFallbackData() {
    try {
      console.log('使用本地备用数据');
      return {
        success: true,
        data: mockPricingData,
        source: 'fallback'
      };
    } catch (error) {
      console.error('获取备用数据失败:', error);
      return { success: false, data: null, source: 'error' };
    }
  }

  async fetchRemoteData() {
    try {
      console.log('尝试获取远程数据...');
      const response = await fetch('https://ap-southeast-1.console.aws.amazon.com/ec2/pricing/pricing-ap-southeast-1.json');
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('远程数据获取成功');
      return { success: true, data, source: 'remote' };
    } catch (error) {
      console.error('远程数据获取失败:', error.message);
      return { success: false, data: null, source: 'error' };
    }
  }

  async getPricingData() {
    // 1. 先尝试从缓存获取
    const cachedResult = this.getCachedData();
    if (cachedResult.success && cachedResult.data) {
      console.log('使用缓存数据, 来源:', cachedResult.source);
      return cachedResult;
    }

    // 2. 尝试从远程获取
    const remoteResult = await this.fetchRemoteData();
    if (remoteResult.success && remoteResult.data) {
      this.setCachedData(remoteResult.data, 'remote');
      return remoteResult;
    }

    // 3. 使用本地备用数据
    const fallbackResult = await this.getFallbackData();
    if (fallbackResult.success && fallbackResult.data) {
      this.setCachedData(fallbackResult.data, 'fallback');
      return fallbackResult;
    }

    return { success: false, data: null, source: 'error' };
  }

  async getInstancePrice(instanceType, platform) {
    try {
      const result = await this.getPricingData();
      
      if (!result.success || !result.data) {
        return '价格获取失败';
      }

      const instanceData = result.data[instanceType];
      if (!instanceData || !instanceData.onDemand) {
        return '实例类型不存在';
      }

      const priceItem = instanceData.onDemand.find(item => 
        item.platform === platform
      );

      if (!priceItem) {
        return '平台价格不存在';
      }

      return `$${priceItem.price}/小时`;
    } catch (error) {
      console.error('获取实例价格失败:', error);
      return '价格获取异常';
    }
  }
}

// 测试函数
async function testPriceManager() {
  console.log('=== 价格管理器测试开始 ===\n');
  
  const priceManager = new SimplePriceManager();
  
  // 测试1: 获取价格数据
  console.log('1. 测试获取价格数据:');
  const result = await priceManager.getPricingData();
  console.log('结果:', result.success ? '成功' : '失败');
  console.log('数据来源:', result.source);
  console.log('');

  // 测试2: 获取具体实例价格
  console.log('2. 测试获取具体实例价格:');
  const prices = [
    { instance: 'c5.large', platform: 'Linux' },
    { instance: 'c5.large', platform: 'Windows' },
    { instance: 't3.micro', platform: 'Linux' },
    { instance: 'invalid.type', platform: 'Linux' }
  ];

  for (const { instance, platform } of prices) {
    const price = await priceManager.getInstancePrice(instance, platform);
    console.log(`${instance} (${platform}): ${price}`);
  }
  console.log('');

  // 测试3: 缓存功能
  console.log('3. 测试缓存功能:');
  const cachedResult = priceManager.getCachedData();
  console.log('缓存状态:', cachedResult.success ? '有效' : '无效');
  console.log('缓存来源:', cachedResult.source);
  console.log('');

  console.log('=== 价格管理器测试完成 ===');
}

// 运行测试
testPriceManager().catch(console.error);