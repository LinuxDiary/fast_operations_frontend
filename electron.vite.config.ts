import { resolve } from 'path';
import { defineConfig, externalizeDepsPlugin } from 'electron-vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  main: {
    // 外部化主进程依赖，但将 tar 与 adm-zip 保留在打包内，避免生产缺模块
    plugins: [externalizeDepsPlugin({ exclude: ['tar', 'adm-zip'] })],
    build: {
      watch: {
        // 监听主进程文件变化
        include: ['src/main/**/*'],
        exclude: ['node_modules/**', 'out/**']
      },
      rollupOptions: {
        // 启用监听模式
        watch: {
          include: 'src/main/**',
          exclude: 'node_modules/**'
        }
      }
    },
    // 开发模式下启用源码映射
    define: {
      __IS_DEV__: JSON.stringify(process.env.NODE_ENV === 'development')
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src'),
        '@': resolve('src/renderer/src'),
      },
    },
    plugins: [
      vue({
        template: {
          compilerOptions: {
            isCustomElement: tag => tag === 'webview',
          },
        },
      }),
    ],
    server: {
      port: 8089,
      // 忽略源码映射相关的警告
      hmr: {
        overlay: {
          warnings: false,
          errors: error => {
            // 过滤掉Monaco Editor的源码映射错误
            if (
              error.message?.includes('marked.umd.js.map') ||
              (error.message?.includes('ENOENT') && error.message?.includes('.map'))
            ) {
              return false;
            }
            return true;
          },
        },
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
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: false,
      // 启用/禁用 gzip 压缩大小报告
      reportCompressedSize: false,
      // 消除打包大小超过500kb警告
      chunkSizeWarningLimit: 4000,
      // 使用esbuild进行快速压缩
      minify: 'esbuild',
      rollupOptions: {
        output: {
          // 分包策略
          manualChunks: {
            // 将Vue相关库打包到一个chunk
            vue: ['vue', 'vue-router', 'pinia'],
            // Element Plus单独打包
            'element-plus': ['element-plus'],
            // Monaco Editor单独打包（体积很大）
            'monaco-editor': ['monaco-editor'],
            // 其他编辑器相关库
            editor: ['@guolao/vue-monaco-editor', 'md-editor-v3'],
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
          assetFileNames: assetInfo => {
            const info = assetInfo?.name?.split('.');
            if (!info) {
              return 'assets/[name]-[hash].[ext]';
            }
            let extType = info[info.length - 1];
            if (/\.(mp4|webm|ogg|mp3|wav|flac|aac)(\?.*)?$/i.test(assetInfo?.name || '')) {
              extType = 'media';
            } else if (/\.(png|jpe?g|gif|svg)(\?.*)?$/i.test(assetInfo?.name || '')) {
              extType = 'img';
            } else if (/\.(woff2?|eot|ttf|otf)(\?.*)?$/i.test(assetInfo?.name || '')) {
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
          // 忽略Monaco Editor的marked.umd.js.map缺失警告
          if (warning.message?.includes('marked.umd.js.map')) {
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
      // 忽略依赖扫描时的源码映射错误
      esbuildOptions: {
        logOverride: {
          'this-is-undefined-in-esm': 'silent',
        },
      },
    },
    // 静态资源处理
    assetsInclude: ['**/*.png', '**/*.jpg', '**/*.jpeg', '**/*.gif', '**/*.svg', '**/*.ico', '**/*.webp'],
  },
});
