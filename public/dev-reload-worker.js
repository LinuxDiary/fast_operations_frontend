// 生产环境热更新检测 Web Worker
let lastAssetHashes = new Map();
let isFirstCheck = true;

// 获取所有资源文件的hash值（包括JS、CSS、modulepreload）
function getAssetHashes() {
  return fetch('/')
    .then(response => response.text())
    .then(html => {
      const assetHashes = new Map();

      // 匹配script标签中的src属性
      const scriptRegex = /<script[^>]+src=["']([^"']+)["'][^>]*>/gi;
      let match;

      while ((match = scriptRegex.exec(html)) !== null) {
        const src = match[1];

        // 提取hash值（支持多种格式：main-abc123.js, index-BUktgP1M.js等）
        const hashMatch = src.match(/[-.]([a-zA-Z0-9_-]{8,})\.js$/);
        if (hashMatch) {
           const hash = hashMatch[1];
           assetHashes.set(src, hash);
         }
       }

       // 匹配link标签中的modulepreload
        const linkRegex = /<link[^>]+rel=["']modulepreload["'][^>]+href=["']([^"']+)["'][^>]*>/gi;
        while ((match = linkRegex.exec(html)) !== null) {
          const href = match[1];

          // 提取JS文件的hash值
          const hashMatch = href.match(/[-.]([a-zA-Z0-9_-]{8,})\.js$/);
          if (hashMatch) {
            const hash = hashMatch[1];
            assetHashes.set(href, hash);
          }
        }

        // 匹配CSS文件
        const cssRegex = /<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+)["'][^>]*>/gi;
        while ((match = cssRegex.exec(html)) !== null) {
          const href = match[1];

          // 提取CSS文件的hash值
          const hashMatch = href.match(/[-.]([a-zA-Z0-9_-]{8,})\.css$/);
          if (hashMatch) {
            const hash = hashMatch[1];
            assetHashes.set(href, hash);
          }
        }

       return assetHashes;
    })
    .catch(error => {
      console.warn('获取script hash失败:', error);
      return new Map();
    });
}

// 比较hash值变化
function checkForChanges() {
  getAssetHashes().then(currentHashes => {
    if (isFirstCheck) {
      lastAssetHashes = new Map(currentHashes);
      isFirstCheck = false;
      return;
    }

    // 检查是否有变化
    let hasChanges = false;

    // 检查新增或修改的资源文件
    for (const [src, hash] of currentHashes) {
      if (!lastAssetHashes.has(src) || lastAssetHashes.get(src) !== hash) {
        hasChanges = true;
        break;
      }
    }

    // 检查删除的资源文件
    if (!hasChanges) {
      for (const src of lastAssetHashes.keys()) {
        if (!currentHashes.has(src)) {
          hasChanges = true;
          break;
        }
      }
    }

    if (hasChanges) {
      // 通知主线程有变化
      self.postMessage({
        type: 'ASSETS_CHANGED',
        oldHashes: Array.from(lastAssetHashes.entries()),
        newHashes: Array.from(currentHashes.entries())
      });

      // 更新记录的hash值
      lastAssetHashes = new Map(currentHashes);
    }
  }).catch(error => {
    // 网络错误或其他异常，不触发更新提示
    console.warn('检查资源更新时发生错误:', error.message);
    
    // 通知主线程发生网络错误
    self.postMessage({
      type: 'NETWORK_ERROR',
      message: error.message
    });
  });
}

// 监听主线程消息
self.addEventListener('message', function(e) {
  const { type, interval = 20000 } = e.data;

  if (type === 'START_MONITORING') {
    // 立即检查一次
    checkForChanges();

    // 设置定时检查
    setInterval(checkForChanges, interval);

    self.postMessage({ type: 'MONITORING_STARTED' });
  }
});

// 错误处理
self.addEventListener('error', function(error) {
  self.postMessage({
    type: 'ERROR',
    message: error.message,
    filename: error.filename,
    lineno: error.lineno
  });
});
