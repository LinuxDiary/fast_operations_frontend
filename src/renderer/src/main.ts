import { createApp, defineAsyncComponent } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import 'animate.css';
import './style/index.scss';
import './style/hotReload.scss';
import './style/electron.scss';
import App from './App.vue';
import VXETable from 'vxe-table';
import 'vxe-table/lib/style.css';
import VxeUIAll from 'vxe-pc-ui';
import 'vxe-pc-ui/lib/style.css';
import 'md-editor-v3/lib/style.css';
import router from './router';
import { createTerminal } from 'vue-web-terminal';
import { install as VueMonacoEditorPlugin, loader } from '@guolao/vue-monaco-editor';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker';
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
import { VxeUI } from 'vxe-table';
import type { DeepLinkPayload } from '@/types/deeplink';
import type { ExternalOption } from 'fast-form'
VxeUI.setConfig({
  zIndex: 3000,
});
self.MonacoEnvironment = {
  getWorker(_: any, label: string) {
    if (label === 'json') {
      return new jsonWorker();
    }
    if (label === 'css' || label === 'scss' || label === 'less') {
      return new cssWorker();
    }
    if (label === 'html' || label === 'handlebars' || label === 'razor') {
      return new htmlWorker();
    }
    if (label === 'typescript' || label === 'javascript') {
      return new tsWorker();
    }
    return new editorWorker();
  },
};
import TagSelector from '@/components/TagSelector/index.vue';
import { vContextMenu } from '@/directives/contextMenu';
// import FastFormPlugin from '@/components/fast-form';
// import type { FastFormCustomType } from '@/types/fast-form';
// import SelectAwsAccount from '@/components/selectAwsAccount/index.vue';
// import SelectCFAccount from '@/components/selectCFAccount/index.vue';
// import SelectHost from '@/components/selectHost/index.vue';
// import SelectCloudHost from '@/components/selectCloudHost/index.vue';
// import SelectCfDomain from '@/components/selectCfDomain/index.vue';
monaco.languages.typescript.typescriptDefaults.setEagerModelSync(true);

loader.config({ monaco });
const app = createApp(App);
app.component('TagSelector', TagSelector);

// 注册右键菜单指令
app.directive('context-menu', vContextMenu);
import piniaPluginPersistence from 'pinia-plugin-persistedstate';

app.use(VueMonacoEditorPlugin);
const pinia = createPinia();
pinia.use(piniaPluginPersistence);
app.use(createPinia());
import * as ElementPlusIconsVue from '@element-plus/icons-vue';
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component);
}
app.use(pinia);
app.use(router).use(ElementPlus).use(VXETable).use(VxeUIAll).use(createTerminal());
import { Register } from 'fast-form'
Register.setExternalOptions([
  { type: 'selectAwsAccount', label: 'AWS账户选择器', component:() => import('@/components/selectAwsAccount/index.vue'), default: '' },
  { type: 'selectCFAccount', label: 'Cloudflare账户选择器', component:() => import('@/components/selectCFAccount/index.vue'), default: '' },
  { type: 'selectHost', label: '服务器选择器', component:() => import('@/components/selectHost/index.vue'), default: [] },
  { type: 'selectCloudHost', label: '云服务器选择器', component:() => import('@/components/selectCloudHost/index.vue'), default: [] },
  { type: 'selectCfDomain', label: 'Cloudflare域名选择器', component:() => import('@/components/selectCfDomain/index.vue'), default: '' },
  { type: 'selectCloudBuilder', label: '云构建器选择器', component:() => import('@/components/selectCloudBuilder/index.vue'), default: '' },
  { type: 'onOrOff', label: '自定义开关选择器', component:() => import('@/components/switchOnOrOff/index.vue'), default: '' },
  { type: 'cloudflareSSLMode', label: 'Cloudflare SSL模式选择器', component:() => import('@/components/customRadio/index.vue'), default: '' },
  { type: 'selectScript', label: '脚本选择器', component:() => import('@/components/selectScript/index.vue'), default: '' },
  { type: 'selectHostTemplate', label: '开机模板选择器', component:() => import('@/components/selectHostTemplate/index.vue'), default: '' },
  { type: 'randomString', label: '随机字符串选择器', component:() => import('@/components/RandomStringInput/index.vue'), default: '' },
])
// const fastFormTypes: ReadonlyArray<ExternalOption> = [
//   { type: 'selectAwsAccount', label: 'AWS账户选择器', component:() => import('@/components/selectAwsAccount/index.vue') },
//   { type: 'selectCFAccount', label: 'Cloudflare账户选择器', component:() => import('@/components/selectCFAccount/index.vue') },
//   { type: 'selectHost', label: '服务器选择器', component:() => import('@/components/selectHost/index.vue') },
//   { type: 'selectCloudHost', label: '云服务器选择器', component:() => import('@/components/selectCloudHost/index.vue') },
//   { type: 'selectCfDomain', label: 'Cloudflare域名选择器', component:() => import('@/components/selectCfDomain/index.vue') },
//   {
//     type: 'selectCloudBuilder',
//     label: '云构建器选择器',
//     component: () => import('@/components/selectCloudBuilder/index.vue'),
//   },
//   {
//     type: 'onOrOff',
//     label: '自定义开关选择器',
//     component: () => import('@/components/switchOnOrOff/index.vue'),
//   },
//   {
//     type: 'cloudflareSSLMode',
//     label: 'Cloudflare SSL模式选择器',
//     component: () => import('@/components/customRadio/index.vue'),
//   },
//   {
//     type: 'selectScript',
//     label: '脚本选择器',
//     component: () => import('@/components/selectScript/index.vue'),
//   },
//   {
//     type: 'selectHostTemplate',
//     label: '开机模板选择器',
//     component: () => import('@/components/selectHostTemplate/index.vue'),
//   },
//   {
//     type:"randomString",
//     label: '随机字符串选择器',
//     component: () => import('@/components/RandomStringInput/index.vue'),
//   }
// ];
// app.provide('fastFormOptions', fastFormTypes);
// app.use(FastFormPlugin, { types: fastFormTypes });

// 初始化路由配置
import { useRoutesStore } from '@/stores/routes';
const routesStore = useRoutesStore();
routesStore.initRoutes();

// 添加全局快捷键监听
document.addEventListener('keydown', event => {
  // Ctrl+Q 快捷键
  if (event.ctrlKey && event.key === 'q') {
    event.preventDefault();
    console.log(`%c🚀 前端构建时间: ${__BUILD_TIME__}`, 'color: #409eff; font-size: 14px; font-weight: bold;');
    console.log(`%c📦 当前版本已更新`, 'color: #67c23a; font-size: 12px;');
  }
});

app.mount('#app');

// 检测运行环境
if (typeof window !== 'undefined') {
  // 添加全局环境标识
  console.log('__IS_ELECTRON__', window.__IS_ELECTRON__);
  window.__IS_ELECTRON__ = !!(window as any).electronAPI;
  console.log('__IS_ELECTRON__', window.__IS_ELECTRON__);
  // 在Electron环境中添加特殊处理
  if (window.__IS_ELECTRON__) {
    console.log('🖥️ 运行在Electron桌面环境');

    // 禁用右键菜单（可选）
    // document.addEventListener('contextmenu', (e) => e.preventDefault())

    // 添加Electron特有的样式类
    document.body.classList.add('electron-app');

    // 添加登录过期事件监听器
    if (window.electronAPI) {
      window.electronAPI.onNavigateToLogin(() => {
        console.log('收到主进程登录过期通知，跳转到登录页');
        router.push('/login');
      });

      // 全局 Deep Link 监听：唯一持久 IPC 监听器，不跳转路由，广播给各页面组件
      if (window.electronAPI.onDeepLink) {
        window.electronAPI.onDeepLink((payload: DeepLinkPayload) => {
          try {
            if (payload.path === 'oauth/gitlab') {
              // 存储供冷启动场景（组件尚未挂载时）的 onMounted 兜底读取
              window.__DEEPLINK_LAST__ = payload;
              // 广播给当前已挂载的所有监听组件，各组件自行处理 token 换取
              window.dispatchEvent(new CustomEvent('fastops:deeplink', { detail: payload }));
            }
          } catch (e) {
            console.warn('处理 deep-link 失败:', e);
          }
        });
      }
    }
  } else {
    console.log('🌐 运行在Web浏览器环境');
  }
}
