import { defineConfig } from 'vite';

export default defineConfig({
  // 全局配置，处理Monaco Editor的源码映射问题
  esbuild: {
    logOverride: {
      'this-is-undefined-in-esm': 'silent',
    },
  },
  // 忽略源码映射相关的警告
  build: {
    rollupOptions: {
      onwarn(warning, warn) {
        // 忽略Monaco Editor相关的源码映射警告
        if (
          warning.code === 'SOURCEMAP_ERROR' ||
          warning.message?.includes('.map') ||
          warning.message?.includes('marked.umd.js.map')
        ) {
          return;
        }
        warn(warning);
      },
    },
  },
  // 服务器配置
  server: {
    // 忽略文件系统错误
    fs: {
      strict: false,
    },
  },
});
