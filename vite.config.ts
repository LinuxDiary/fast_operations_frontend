import { fileURLToPath, URL } from 'node:url';

import { defineConfig, loadEnv, preview } from 'vite';
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isProduction = mode === 'production';
  const buildTime = new Date().toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  return {
    base: process.env.IS_ELECTRON ? './' : '/',
    plugins: [vue(), vueJsx()],
    define: {
      __BUILD_TIME__: JSON.stringify(buildTime),
      __IS_ELECTRON__: JSON.stringify(!!process.env.IS_ELECTRON),
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          // 定义全局的scss变量
          additionalData: `@use "@/style/base.scss" as *;`,
        },
      },
    },
    server: {
      host: '0.0.0.0', // 允许通过 IP 地址访问
      port: 8089, // Web端口
      open: !process.env.IS_ELECTRON, // 在Electron环境下不自动打开浏览器
      // 修复MIME类型问题
      middlewareMode: false,
      fs: {
        strict: false,
      },
      proxy: {
        '/api': {
          target: env.VITE_API_BASE_URL,
          changeOrigin: true,
          secure: false,
        },
      },
    },
    preview: {
      proxy: {
        '/api': {
          target: env.VITE_API_BASE_URL,
          changeOrigin: true,
          secure: false,
        },
      },
    },
    // 构建优化配置
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: !isProduction,
      // 启用/禁用 gzip 压缩大小报告
      reportCompressedSize: false,
      // 消除打包大小超过500kb警告
      chunkSizeWarningLimit: 4000,
      // 使用esbuild进行快速压缩
      minify: isProduction ? 'esbuild' : false,
      rollupOptions: {
        output: {
          // 分包策略
          manualChunks: {
            // 将Vue相关库打包到一个chunk
            vue: ['vue', 'vue-router', 'pinia'],
            // Element Plus单独打包
            'element-plus': ['element-plus'],
            // 编辑器相关库
            editor: ['@guolao/vue-monaco-editor', 'monaco-editor', 'md-editor-v3'],
            // 工具库
            utils: ['axios', 'crypto-js', 'lottie-web'],
            // 终端相关
            terminal: ['vue-web-terminal', 'xterm', 'xterm-addon-fit', 'xterm-addon-web-links'],
            // 拖拽相关
            draggable: ['vue-draggable-next', 'vue-draggable-plus', 'vue-smooth-dnd'],
          },
          // 用于从入口点创建的块的打包输出格式
          entryFileNames: 'assets/js/[name]-[hash].js',
          // 用于命名代码拆分时创建的共享块的输出命名
          chunkFileNames: 'assets/js/[name]-[hash].js',
          // 用于输出静态资源的命名
          assetFileNames: (assetInfo) => {
            const info = assetInfo.name.split('.');
            let extType = info[info.length - 1];
            if (/\.(mp4|webm|ogg|mp3|wav|flac|aac)(\?.*)?$/i.test(assetInfo.name)) {
              extType = 'media';
            } else if (/\.(png|jpe?g|gif|svg)(\?.*)?$/i.test(assetInfo.name)) {
              extType = 'img';
            } else if (/\.(woff2?|eot|ttf|otf)(\?.*)?$/i.test(assetInfo.name)) {
              extType = 'fonts';
            }
            return `assets/${extType}/[name]-[hash].[ext]`;
          },
        },
        onwarn(warning, warn) {
          // 忽略lottie-web的eval警告
          if (warning.code === 'EVAL' && warning.id?.includes('lottie-web')) {
            return;
          }
          // 忽略Monaco Editor的source map警告
          if (warning.code === 'SOURCEMAP_ERROR' && warning.id?.includes('monaco-editor')) {
            return;
          }
          warn(warning);
        },
      },
    },
    // 依赖优化
    optimizeDeps: {
      include: [
        'vue',
        'vue-router',
        'pinia',
        'element-plus',
        'axios',
        'crypto-js',
        'lottie-web',
        'socket.io-client',
        'xterm',
        'xterm-addon-fit',
        'xterm-addon-web-links',
      ],
      exclude: [
        // 排除大型依赖，避免预构建
        'monaco-editor',
        '@guolao/vue-monaco-editor',
        'vue-web-terminal',
      ],
    },
    // 开发服务器缓存
    cacheDir: 'node_modules/.vite',
    // 静态资源处理
    assetsInclude: ['**/*.png', '**/*.jpg', '**/*.jpeg', '**/*.gif', '**/*.svg', '**/*.ico', '**/*.webp'],
  };
});
