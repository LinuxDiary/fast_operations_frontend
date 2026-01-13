<template>
  <el-dialog
    v-model="visible"
    title="设置"
    width="600px"
    :close-on-click-modal="false"
    :close-on-press-escape="true"
    class="settings-dialog"
  >
    <el-tabs v-model="activeTab" class="settings-tabs">
      <el-tab-pane label="系统" name="system">
        <div class="system-settings">
          <h3>应用更新</h3>

          <div class="update-section" v-if="! isMac">
            <div class="update-info">
              <p><strong>当前版本：</strong>{{ currentVersion }}</p>
              <p v-if="updateInfo.hasUpdate"><strong>最新版本：</strong>{{ updateInfo.latestVersion }}</p>
              <p v-if="updateInfo.hasUpdate" class="update-description">{{ updateInfo.description }}</p>
            </div>

            <div class="update-actions">
              <el-checkbox v-model="autoUpdateEnabled" @change="handleAutoUpdateChange">
                自动更新（发现新版本将自动下载，关闭应用时自动安装）
              </el-checkbox>

              <el-button @click="checkForUpdates" :loading="checkingUpdate" type="primary"> 检查更新 </el-button>

              <el-button
                v-if="updateInfo.hasUpdate"
                @click="downloadUpdate"
                :loading="downloadingUpdate"
                type="success"
              >
                下载更新
              </el-button>

              <el-button v-if="showRestartButton" @click="restartApp" type="warning"> 立即更新 </el-button>
            </div>

            <div v-if="updateStatus" class="update-status" :class="updateStatus.type">
              <el-icon>
                <InfoFilled />
              </el-icon>
              {{ updateStatus.message }}
            </div>

            <div v-if="downloadProgress > 0" class="download-progress">
              <p>下载进度：</p>
              <el-progress :percentage="downloadProgress" :status="downloadProgress === 100 ? 'success' : undefined" />
            </div>
          </div>
        </div>
      </el-tab-pane>
      <el-tab-pane label="网络" name="network">
        <div class="network-settings">
          <h3>代理设置</h3>

          <el-form :model="proxyForm" label-width="120px" class="proxy-form">
            <el-form-item label="启用代理">
              <el-switch v-model="proxyForm.enabled" @change="handleProxyToggle" />
            </el-form-item>

            <el-form-item label="代理类型">
              <el-select v-model="proxyForm.type" style="width: 200px">
                <el-option label="HTTP" value="http" />
                <el-option label="HTTPS" value="https" />
                <el-option label="SOCKS5" value="socks5" />
              </el-select>
            </el-form-item>

            <el-form-item label="代理地址">
              <el-input v-model="proxyForm.host" placeholder="例如：127.0.0.1" style="width: 200px" />
            </el-form-item>

            <el-form-item label="端口">
              <el-input-number v-model="proxyForm.port" :min="1" :max="65535" placeholder="8080" style="width: 200px" />
            </el-form-item>

            <el-form-item label="用户名">
              <el-input v-model="proxyForm.username" placeholder="可选" style="width: 200px" />
            </el-form-item>

            <el-form-item label="密码">
              <el-input
                v-model="proxyForm.password"
                type="password"
                placeholder="可选"
                show-password
                style="width: 200px"
              />
            </el-form-item>

            <el-form-item label="绕过代理">
              <el-input
                v-model="proxyForm.bypass"
                type="textarea"
                :rows="3"
                placeholder="不使用代理的地址，每行一个，例如：&#10;localhost&#10;127.0.0.1&#10;*.local"
                style="width: 400px"
              />
            </el-form-item>
          </el-form>

          <div class="proxy-actions">
            <el-button @click="testProxy" :loading="testing">测试连接</el-button>
            <el-button @click="resetProxySettings">重置</el-button>
            <el-button type="primary" @click="saveProxySettings" :loading="saving"> 保存设置 </el-button>
          </div>

          <div v-if="testResult" class="test-result" :class="testResult.success ? 'success' : 'error'">
            <el-icon>
              <InfoFilled />
            </el-icon>
            {{ testResult.message }}
          </div>
        </div>
      </el-tab-pane>

      <el-tab-pane label="初始化" name="initialization">
        <div class="initialization-settings">
          <h3>服务器初始化</h3>
          <p>通过桌面端连接服务器，上传应用程序并执行初始化脚本</p>

          <div class="initialization-actions">
            <el-button @click="openInitializationWindow" type="primary" size="large">
              <el-icon>
                <Setting />
              </el-icon>
              打开初始化窗口
            </el-button>
          </div>
        </div>
      </el-tab-pane>
      <!--  -->
    </el-tabs>
  </el-dialog>

  <!-- VSCode 风格：右下角安装中提示（点击“立即更新”后出现） -->
  <div v-if="installingToast.visible" class="update-install-toast">
    <div class="card">
      <div class="row">
        <el-icon class="spin"><Loading /></el-icon>
        <div class="title">{{ installingToast.title }}</div>
      </div>
      <div class="desc">{{ installingToast.message }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { InfoFilled, Setting, Loading } from '@element-plus/icons-vue';
import { useProxyStore } from '@/stores/proxy';
import { resourceSpace } from '@/api/internal';
import { version } from '@/api/index';
import { routeInterceptor } from '@/utils/routeInterceptor';
import { useUserStore } from '@/stores/user';

// 组件属性
const visible = defineModel('visible', {
  type: Boolean,
  default: false,
});

// 当前激活的标签页
const activeTab = ref('system');

// 使用代理store
const proxyStore = useProxyStore();

// 代理表单数据（从store映射）
const proxyForm = reactive({
  enabled: false,
  type: 'http' as 'http' | 'https' | 'socks5',
  host: '',
  port: 8080,
  username: '',
  password: '',
  bypass: 'localhost\n127.0.0.1\n*.local',
});

// 状态管理
const testing = ref(false);
const saving = ref(false);
const testResult = ref<{ success: boolean; message: string } | null>(null);

// 系统更新相关状态
const currentVersion = ref('1.0.0'); // 从package.json获取
const checkingUpdate = ref(false);
const downloadingUpdate = ref(false);
const downloadProgress = ref(0);
const updateInfo = reactive({
  hasUpdate: false,
  latestVersion: '',
  description: '',
  downloadUrl: '',
});
const updateStatus = ref<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
const showRestartButton = ref(false);
const isMac = window.electronAPI ? window.electronAPI.platform === 'darwin' : false;
const autoUpdateEnabled = ref(false);
const installingToast = ref<{ visible: boolean; title: string; message: string }>({
  visible: false,
  title: '安装更新中',
  message: '正在安装更新...',
});

// 代理开关切换
const handleProxyToggle = (enabled: boolean) => {
  if (enabled) {
    proxyStore.enableProxy();
  } else {
    proxyStore.disableProxy();
  }
};

// 测试代理连接
const testProxy = async () => {
  if (!proxyForm.host || !proxyForm.port) {
    ElMessage.warning('请先配置代理地址和端口');
    return;
  }

  testing.value = true;
  testResult.value = null;

  try {
    // 检测是否在Electron环境
    if ((window as any).electronAPI && (window as any).electronAPI.testProxy) {
      const result = await (window as any).electronAPI.testProxy(proxyStore.getTestConfig());

      if (result.success) {
        testResult.value = {
          success: true,
          message: result.message || `代理连接测试成功 (状态码: ${result.statusCode})`,
        };
      } else {
        // 根据错误类型提供具体建议
        let suggestion = '';
        if (result.error.includes('TLS') || result.error.includes('secure')) {
          suggestion = '\n\n建议：\n1) 检查代理服务器是否支持HTTPS\n2) 尝试使用HTTP协议\n3) 联系代理服务提供商';
        } else if (result.error.includes('超时') || result.error.includes('timeout')) {
          suggestion = '\n\n建议：\n1) 检查网络连接\n2) 验证代理地址和端口\n3) 尝试其他代理服务器';
        } else if (result.error.includes('无法连接') || result.error.includes('ECONNREFUSED')) {
          suggestion = '\n\n建议：\n1) 确认代理服务器正在运行\n2) 检查端口号是否正确\n3) 验证防火墙设置';
        } else if (result.error.includes('无法解析') || result.error.includes('ENOTFOUND')) {
          suggestion = '\n\n建议：\n1) 检查代理服务器地址拼写\n2) 验证DNS设置\n3) 尝试使用IP地址代替域名';
        }

        testResult.value = {
          success: false,
          message: `${result.error}${suggestion}`,
        };
      }
    } else {
      // 浏览器环境下的简单测试
      testResult.value = {
        success: false,
        message: '代理测试功能仅在桌面端可用',
      };
    }
  } catch (error) {
    testResult.value = {
      success: false,
      message: `测试失败: ${error}`,
    };
  } finally {
    testing.value = false;
  }
};

// 保存代理设置
const saveProxySettings = async () => {
  saving.value = true;

  try {
    // 验证配置
    const validation = proxyStore.validateProxyConfig();
    if (!validation.valid) {
      ElMessage.warning(validation.message);
      return;
    }

    // 获取之前的配置用于比较
    const previousConfig = { ...proxyStore.proxyConfig };

    // 更新store中的配置
    const configChanged = proxyStore.updateProxyConfig({
      enabled: proxyForm.enabled,
      type: proxyForm.type,
      host: proxyForm.host.trim(),
      port: proxyForm.port,
      username: proxyForm.username.trim() || undefined,
      password: proxyForm.password || undefined,
      bypass: proxyForm.bypass.split('\n').filter(line => line.trim()),
    });

    // 如果在Electron环境，通知主进程
    if ((window as any).electronAPI && (window as any).electronAPI.setProxy) {
      await (window as any).electronAPI.setProxy(proxyStore.getElectronConfig());
    }

    ElMessage.success('代理设置已保存');

    // 如果配置发生变化且开启了代理，则刷新页面
    if (configChanged && proxyStore.isProxyEnabled) {
      ElMessage.info('代理配置已更新，页面将在2秒后刷新');
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    }
  } catch (error) {
    ElMessage.error(`保存失败: ${error}`);
  } finally {
    saving.value = false;
  }
};

// 重置代理设置
const resetProxySettings = () => {
  proxyStore.resetProxyConfig();
  syncFormWithStore();
  testResult.value = null;
};

// 同步表单数据与store
const syncFormWithStore = () => {
  const config = proxyStore.proxyConfig;
  proxyForm.enabled = config.enabled;
  proxyForm.type = config.type;
  proxyForm.host = config.host;
  proxyForm.port = config.port;
  proxyForm.username = config.username || '';
  proxyForm.password = config.password || '';
  proxyForm.bypass = config.bypass.join('\n');
};

// 同步store数据与表单
const syncStoreWithForm = () => {
  proxyStore.updateProxyConfig({
    enabled: proxyForm.enabled,
    type: proxyForm.type,
    host: proxyForm.host.trim(),
    port: proxyForm.port,
    username: proxyForm.username.trim() || undefined,
    password: proxyForm.password || undefined,
    bypass: proxyForm.bypass.split('\n').filter(line => line.trim()),
  });
};

// 监听表单变化，实时同步到store（除了enabled字段，它由开关单独处理）
watch(
  () => [proxyForm.type, proxyForm.host, proxyForm.port, proxyForm.username, proxyForm.password, proxyForm.bypass],
  () => {
    // 防抖处理，避免频繁更新
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      syncStoreWithForm();
    }, 500);
  },
  { deep: true }
);

let syncTimer: number;

// 检查更新
const checkForUpdates = async () => {
  checkingUpdate.value = true;
  updateStatus.value = {
    type: 'info',
    message: '正在检查更新...',
  };

  try {
    // 只发送检查更新命令，不等待返回结果
    await (window as any).electronAPI.checkUpdateStatus();
  } catch (error) {
    console.error('检查更新失败:', error);
    updateStatus.value = {
      type: 'error',
      message: `检查更新失败: ${error}`,
    };
  } finally {
    checkingUpdate.value = false;
  }
};

// 下载更新并集成 AutoUpdater
const downloadUpdate = async () => {
  downloadingUpdate.value = true;
  downloadProgress.value = 0;

  try {
    // 检测是否在Electron环境
    if ((window as any).electronAPI) {
      updateStatus.value = {
        type: 'info',
        message: '正在下载更新文件...',
      };
      const res = await (window as any).electronAPI.downloadUpdate?.();
      if (res && res.success === false) {
        throw new Error(res.error || '下载失败');
      }
      console.log('已触发下载更新');
    }
  } catch (error) {
    console.error('下载更新失败:', error);
    updateStatus.value = {
      type: 'error',
      message: `下载失败: ${error instanceof Error ? error.message : '未知错误'}`,
    };
    ElMessage.error('下载更新失败');
    downloadingUpdate.value = false;
  }
};

// 切换自动更新（持久化到主进程）
const handleAutoUpdateChange = async () => {
  try {
    if ((window as any).electronAPI?.setAutoUpdateEnabled) {
      const res = await (window as any).electronAPI.setAutoUpdateEnabled(autoUpdateEnabled.value);
      if (res?.success === false) {
        throw new Error(res.error || '设置失败');
      }
      autoUpdateEnabled.value = !!res?.enabled;
      ElMessage.success(autoUpdateEnabled.value ? '已开启自动更新' : '已关闭自动更新');
    }
  } catch (e) {
    ElMessage.error(`设置自动更新失败: ${(e as Error).message}`);
  }
};

// 立即重启应用
const restartApp = async () => {
  try {
    installingToast.value = { visible: true, title: '安装更新中', message: '正在安装更新...' };
    // “立即更新”：更新完成后要自动打开应用
    window.electronAPI.toInstall({ forceRunAfterInstall: true });
  } catch (error) {
    ElMessage.error(`启动重启失败: ${error}`);
    console.error('启动重启失败:', error);
  }
};

// 获取当前版本
const getCurrentVersion = async () => {
  try {
    const packageJson = await import('../../../../../package.json');
    currentVersion.value = packageJson.version;
  } catch (error) {
    console.error('获取版本信息失败:', error);
    currentVersion.value = '1.0.0';
  }
};

// 打开初始化窗口
const openInitializationWindow = async () => {
  try {
    if (window.electronAPI) {
      await window.electronAPI.openInitializationWindow();
      ElMessage.success('初始化窗口已打开');
    } else {
      ElMessage.warning('初始化功能仅在桌面端可用');
    }
  } catch (error) {
    console.error('打开初始化窗口失败:', error);
    ElMessage.error('打开初始化窗口失败');
  }
};

// 检查更新状态
const checkUpdateStatus = async () => {
  console.log('checkUpdateStatus');
  if ((window as any).electronAPI && (window as any).electronAPI.getUpdateStatus) {
    console.log('checkUpdateStatus22');
    try {
      const status = await (window as any).electronAPI.getUpdateStatus();
      if (status && status.justUpdated) {
        // 显示更新完成提示
        ElMessage({
          message: `应用已成功更新到版本 ${status.version || '最新版本'}！`,
          type: 'success',
          duration: 5000,
          showClose: true,
        });

        // 清理更新状态
        if ((window as any).electronAPI.clearUpdateStatus) {
          await (window as any).electronAPI.clearUpdateStatus();
        }
      }
    } catch (error) {
      console.error('检查更新状态失败:', error);
    }
  }
};

// 组件挂载时初始化
onMounted(async () => {
  // 加载store配置
  proxyStore.loadProxyConfig();
  // 同步到表单
  syncFormWithStore();
  // 获取当前版本
  await getCurrentVersion();
  // 读取自动更新开关（来自主进程）
  try {
    if ((window as any).electronAPI?.getAutoUpdateEnabled) {
      const res = await (window as any).electronAPI.getAutoUpdateEnabled();
      if (res?.success) {
        autoUpdateEnabled.value = !!res.enabled;
      }
    }
  } catch (e) {
    console.warn('读取自动更新开关失败:', e);
  }

  // 监听更新事件
  (window as any).electronAPI.onUpdateAvailable((event: any, info: any) => {
    console.log('发现新版本:', info);
    updateInfo.hasUpdate = true;
    updateInfo.latestVersion = info.version;
    updateInfo.description = info.releaseNotes || '发现新版本';
    updateStatus.value = {
      type: 'success',
      message: autoUpdateEnabled.value
        ? `发现新版本 ${info.version}，已开启自动更新，正在下载...`
        : `发现新版本 ${info.version}，请点击“下载更新”`,
    };
    // 开启自动更新时，主进程会自动下载，这里仅更新按钮状态展示
    downloadingUpdate.value = !!autoUpdateEnabled.value;
  });

  (window as any).electronAPI.onUpdateNotAvailable(() => {
    console.log('已是最新版本');
    updateStatus.value = {
      type: 'info',
      message: '当前已是最新版本',
    };
    checkingUpdate.value = false;
  });
  // 监听下载进度事件
  if ((window as any).electronAPI.onDownloadProgress) {
    (window as any).electronAPI.onDownloadProgress((event: any, progressObj: any) => {
      downloadProgress.value = Math.round(progressObj.percent);
      updateStatus.value = {
        type: 'info',
        message: `正在下载更新... ${Math.round(progressObj.percent)}%`,
      };
    });
  }

  // 监听下载完成事件
  if ((window as any).electronAPI.onUpdateDownloaded) {
    (window as any).electronAPI.onUpdateDownloaded(() => {
      console.log('autoUpdater下载完成！');
      downloadProgress.value = 100;
      updateStatus.value = {
        type: 'success',
        message: autoUpdateEnabled.value
          ? '更新文件已下载完成！点击“立即更新”可马上安装；或关闭应用时将自动安装更新。'
          : '更新文件已下载完成！点击“立即更新”安装（关闭应用不会自动更新）。',
      };
      showRestartButton.value = true;
      downloadingUpdate.value = false;
    });
  }

  // 监听主进程发来的“安装中”提示（用于保证 UI 先显示再退出）
  if ((window as any).electronAPI.onUpdateInstalling) {
    (window as any).electronAPI.onUpdateInstalling((_event: any, data: any) => {
      installingToast.value = {
        visible: true,
        title: '安装更新中',
        message: String(data?.message || '正在安装更新...'),
      };
    });
  }

  // 监听下载错误事件
  if ((window as any).electronAPI.onUpdateError) {
    (window as any).electronAPI.onUpdateError((event: any, error: any) => {
      console.error('autoUpdater下载失败:', error);
      updateStatus.value = {
        type: 'error',
        message: `下载失败: ${error.message || error}`,
      };
      downloadingUpdate.value = false;
    });
  }
  // if (!import.meta.env.DEV) {
  //   // 检查更新状态
  //   await checkForUpdates()
  //   if (updateInfo.hasUpdate) {
  //     downloadUpdate()
  //   }
  // }
});
</script>

<style scoped lang="scss">
.settings-dialog {
  .settings-tabs {
    min-height: 400px;
  }

  .network-settings {
    padding: 20px 0;

    h3 {
      margin: 0 0 20px 0;
      color: #303133;
      font-size: 16px;
      font-weight: 600;
    }

    .proxy-form {
      margin-bottom: 30px;

      .el-form-item {
        margin-bottom: 20px;
      }
    }

    .proxy-actions {
      display: flex;
      // justify-content: end;
      gap: 12px;
      margin-bottom: 20px;
    }

    .test-result {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 16px;
      border-radius: 6px;
      font-size: 14px;

      &.success {
        background-color: #f0f9ff;
        color: #067f23;
        border: 1px solid #b3e5fc;
      }

      &.error {
        background-color: #fef2f2;
        color: #dc2626;
        border: 1px solid #fecaca;
      }
    }
  }

  .system-settings {
    padding: 20px 0;

    h3 {
      margin: 0 0 20px 0;
      color: #303133;
      font-size: 16px;
      font-weight: 600;
    }

    .update-section {
      .update-info {
        margin-bottom: 20px;

        p {
          margin: 8px 0;
          font-size: 14px;
          color: #606266;

          strong {
            color: #303133;
          }
        }

        .update-description {
          color: #909399;
          font-style: italic;
        }
      }

      .update-actions {
        display: flex;
        gap: 12px;
        margin-bottom: 20px;
      }

      .update-status {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 16px;
        border-radius: 6px;
        font-size: 14px;
        margin-bottom: 20px;

        &.success {
          background-color: #f0f9ff;
          color: #067f23;
          border: 1px solid #b3e5fc;
        }

        &.error {
          background-color: #fef2f2;
          color: #dc2626;
          border: 1px solid #fecaca;
        }

        &.info {
          background-color: #f0f9ff;
          color: #0369a1;
          border: 1px solid #bae6fd;
        }
      }

      .download-progress {
        margin-top: 20px;

        p {
          margin: 0 0 10px 0;
          font-size: 14px;
          color: #606266;
        }
      }
    }
  }

  .initialization-settings {
    padding: 20px 0;

    h3 {
      margin: 0 0 20px 0;
      color: #303133;
      font-size: 16px;
      font-weight: 600;
    }

    p {
      margin: 0 0 30px 0;
      color: #606266;
      font-size: 14px;
      line-height: 1.6;
    }

    .initialization-actions {
      display: flex;
      justify-content: center;

      .el-button {
        padding: 12px 24px;
        font-size: 16px;

        .el-icon {
          margin-right: 8px;
        }
      }
    }
  }
}

.update-install-toast {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 9999;

  .card {
    width: 260px;
    background: rgba(255, 255, 255, 0.98);
    border: 1px solid #ebeef5;
    border-radius: 10px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
    padding: 12px;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .title {
    font-weight: 700;
    color: #303133;
  }

  .desc {
    margin-top: 6px;
    font-size: 12px;
    color: #606266;
    line-height: 18px;
  }

  .spin {
    color: #409eff;
    animation: spin 1s linear infinite;
  }
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
</style>
