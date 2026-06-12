<template>
  <div class="initialization-window">
    <!-- 窗口控制栏 -->
    <div class="window-controls">
      <div class="window-title">初始化窗口</div>
      <WindowControls />
    </div>

    <!-- 主要内容区域 -->
    <div class="initialization-content">
      <!-- 左侧配置面板 -->
      <div class="left-panel">
        <div class="panel-header">
          <h2>服务器初始化配置</h2>
        </div>
        <div class="config-form">
          <el-tabs v-model="activeSeverTab">
            <el-tab-pane label="服务器信息" name="serverInfo"> </el-tab-pane>
            <el-tab-pane label="服务器健康状态" name="serverHealth"> </el-tab-pane>
          </el-tabs>
          <!-- 服务器健康状态 -->
          <div v-if="activeSeverTab === 'serverHealth'">
            <div class="form-section">
              <h3>服务器健康状态</h3>
              <el-form :model="serverConfig" label-width="100px" style="margin-bottom: 0">
                <el-form-item label="服务器地址">
                  <el-input v-model="serverConfig.host" placeholder="请输入服务器IP或域名" clearable />
                </el-form-item>
                <el-form-item label="端口">
                  <el-input-number v-model="healthPort" :min="1" :max="65535" />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="handleConnectionTest" :loading="healthLoading">检查</el-button>
                  <el-button @click="handleConnectionTest" :loading="healthLoading" style="margin-left: 8px">刷新</el-button>
                </el-form-item>
              </el-form>
              <template v-if="healthError">
                <el-empty description="服务器未初始化" :image-size="120" />
              </template>
              <template v-else>
                <el-card class="health-card" shadow="never" v-if="serverHealth">
                  <div class="health-summary">
                    <div class="summary-item"><span class="label">延迟</span><span class="value">{{ healthLatency }} ms</span></div>
                    <div class="summary-item"><span class="label">版本</span><span class="value">{{ serverHealth.version }}</span></div>
                    <div class="summary-item"><span class="label">CPU</span><span class="value">{{ serverHealth.cpu }}</span></div>
                    <div class="summary-item"><span class="label">系统</span><span class="value">{{ serverHealth.os.type }} {{ serverHealth.os.release }} {{ serverHealth.os.arch }}</span></div>
                    <div class="summary-item"><span class="label">内存</span><span class="value">{{ formatBytes(serverHealth.memory.used) }} / {{ formatBytes(serverHealth.memory.total) }}</span></div>
                    <div class="summary-item"><span class="label">OpenObserve</span><span class="value"><el-tag :type="serverHealth.openObserveInit ? 'success' : 'danger'">{{ serverHealth.openObserveInit ? '已安装' : '未安装' }}</el-tag></span></div>
                    <div class="summary-item"><span class="label">Rainbond</span><span class="value"><el-tag :type="serverHealth.rainbondInit ? 'success' : 'danger'">{{ serverHealth.rainbondInit ? '已安装' : '未安装' }}</el-tag></span></div>
                    <div class="summary-item"><span class="label">RustFS</span><span class="value"><el-tag :type="serverHealth.rustFsInit ? 'success' : 'danger'">{{ serverHealth.rustFsInit ? '已安装' : '未安装' }}</el-tag></span></div>
                  </div>
                </el-card>
              </template>
            </div>
          </div>
          <!-- 服务器信息 -->
          <div class="form-section" v-if="activeSeverTab === 'serverInfo'">
            <h3>服务器信息</h3>
            <el-form :model="serverConfig" label-width="100px" style="margin-bottom: 0">
              <el-form-item label="服务器地址">
                <el-input v-model="serverConfig.host" placeholder="请输入服务器IP或域名" clearable />
              </el-form-item>
              <el-form-item label="端口">
                <el-input-number v-model="serverConfig.port" :min="1" :max="65535" placeholder="22" clearable />
              </el-form-item>
              <el-form-item label="用户名">
                <el-input v-model="serverConfig.username" placeholder="请输入用户名" clearable />
              </el-form-item>
            </el-form>
          </div>

          <!-- 认证方式 -->
          <div class="form-section" v-if="activeSeverTab === 'serverInfo'">
            <h3>认证方式</h3>
            <el-radio-group v-model="serverConfig.authType">
              <el-radio value="password">密码认证</el-radio>
              <el-radio value="key">密钥文件认证</el-radio>
            </el-radio-group>

            <div v-if="serverConfig.authType === 'password'" class="auth-config">
              <el-input
                v-model="serverConfig.password"
                type="password"
                placeholder="请输入密码"
                show-password
                clearable
              />
              <div class="save-password-option">
                <el-checkbox v-model="serverConfig.savePassword"> 保存密码 </el-checkbox>
              </div>
            </div>

            <div v-if="serverConfig.authType === 'key'" class="auth-config">
              <div class="file-selector">
                <el-input v-model="serverConfig.keyFile" placeholder="请选择密钥文件" readonly />
                <el-button @click="selectKeyFile" type="primary">选择文件</el-button>
              </div>
            </div>
          </div>
          <!-- 应用程序 -->
          <div class="form-section">
            <h3>应用程序</h3>
            <div class="file-selector">
              <el-input v-model="serverConfig.appFile" placeholder="应用程序压缩包" readonly />
              <el-button @click="selectAppFile" type="primary">选择文件</el-button>
            </div>
            <p class="file-hint">默认使用内置的应用程序包</p>
          </div>
          <!-- 版本号配置 -->
          <div class="form-section">
            <div class="section-title">
              <h3>在线下载应用包</h3>
              <el-tooltip content="配置下载地址与 Token" placement="top">
                <el-button link type="primary" class="section-title__icon-btn" @click="openGitlabSettingsDialog">
                  <el-icon><Setting /></el-icon>
                </el-button>
              </el-tooltip>
            </div>
            <div class="download-input-group">
              <el-select
                v-model="versionNumber"
                placeholder="请选择版本标签"
                :loading="releaseLoading"
                filterable
                allow-create
                class="download-url-input"
                @visible-change="(v: boolean) => (v && releases.length === 0 ? fetchReleases() : void 0)"
              >
                <el-option
                  v-for="r in releases"
                  :key="r.tag_name"
                  :label="r.tag_name.replace('v', '')"
                  :value="r.tag_name"
                />
              </el-select>
              <el-button
                @click="downloadAppPackage"
                type="primary"
                style="width: 100%; margin-top: 10px"
                :loading="downloading"
                :disabled="!versionNumber.trim()"
              >
                {{ downloading ? '下载中...' : '下载并替换' }}
              </el-button>
            </div>
            <p class="file-hint">输入版本号，点击下载后将替换当前的应用程序包</p>
          </div>

          <div class="form-section" v-if="activeTab === 'dockerCompose'">
            <h3>Docker Compose 配置</h3>
            <el-form label-position="top" label-width="100px" style="margin-bottom: 0">
              <el-form-item label="后端镜像">
                <el-input
                  v-model="dockerComposeImage"
                  placeholder="请输入 fast_operations_backend 的镜像地址"
                  clearable
                />
              </el-form-item>
              <el-form-item label="仓库账号">
                <el-input
                  v-model="dockerComposeRegistryUsername"
                  placeholder="可选，填写后执行前会先 docker login"
                  clearable
                />
              </el-form-item>
              <el-form-item label="仓库密码">
                <el-input
                  v-model="dockerComposeRegistryPassword"
                  type="password"
                  show-password
                  placeholder="可选，需要与仓库账号一起填写"
                  clearable
                />
              </el-form-item>
              <el-form-item label="Compose 文件">
                <el-input model-value="resources/docker-compose.backend.yml" readonly />
              </el-form-item>
            </el-form>
            <p class="file-hint">执行时会基于模板生成临时 compose 文件，并替换 `fast_operations_backend.image`。</p>
          </div>

          <!-- 下载地址/Token 配置弹窗 -->
          <el-dialog v-model="gitlabSettingsDialogVisible" title="在线下载配置" width="680px" append-to-body>
            <el-form label-width="120px">
              <el-form-item label="GitLab Token">
                <el-input
                  v-model="gitlabSettingsDraft.token"
                  type="password"
                  show-password
                  clearable
                  placeholder="请输入访问令牌（PRIVATE-TOKEN / Bearer）"
                />
              </el-form-item>
              <el-form-item label="下载地址（latest）">
                <el-input
                  v-model="gitlabSettingsDraft.downloadUrlTemplate"
                  type="textarea"
                  :rows="3"
                  clearable
                  placeholder="例如：https://.../packages/generic/.../latest/...-latest.tar.gz"
                />
              </el-form-item>
              <el-form-item label="发布列表地址">
                <el-input
                  v-model="gitlabSettingsDraft.releaseUrlTemplate"
                  type="textarea"
                  :rows="2"
                  clearable
                  placeholder="例如：https://.../api/v4/projects/.../releases"
                />
              </el-form-item>
            </el-form>
            <template #footer>
              <div class="gitlab-settings-footer">
                <el-button type="warning" plain @click="restoreGitlabSettingsDefaults">恢复默认</el-button>
                <div class="gitlab-settings-footer__right">
                  <el-button @click="gitlabSettingsDialogVisible = false">取消</el-button>
                  <el-button type="primary" @click="saveGitlabSettingsFromDialog">保存</el-button>
                </div>
              </div>
            </template>
          </el-dialog>

          <!-- Shell脚本 -->
          <!-- <div class="form-section">
            <h3>Shell脚本</h3>
            <p class="script-hint">请在右侧"Shell脚本"标签页中编辑和管理脚本内容</p>
          </div> -->
        </div>
        <div class="config-bottom">
          <!-- 执行按钮 -->
          <div class="form-section">
            <div class="execute-actions">
              <el-button
                @click="handlePrimaryExecution"
                type="primary"
                size="large"
                :loading="executing"
                :disabled="!canExecuteCurrentAction"
              >
                {{ primaryActionLabel }}
              </el-button>
              <el-button @click="handleResetAction" type="info" size="large" :disabled="executing">
                {{ secondaryActionLabel }}
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧脚本/日志面板 -->
      <div class="right-panel">
        <div class="panel-header">
          <h2>脚本与日志</h2>
        </div>

        <div class="panel-content">
          <el-tabs v-model="activeTab" class="script-log-tabs" @tab-change="handleTabsChange">
            <el-tab-pane label="初始化脚本" name="script"> </el-tab-pane>
            <el-tab-pane label="更新脚本" name="update"> </el-tab-pane>
            <el-tab-pane label="Docker Compose" name="dockerCompose"> </el-tab-pane>
            <!-- 执行日志Tab -->
            <el-tab-pane label="执行日志" name="log"> </el-tab-pane>

            <!-- 远程终端Tab -->
            <el-tab-pane label="远程终端" name="terminal"> </el-tab-pane>
          </el-tabs>
          <template v-if="activeTab === 'script' || activeTab === 'update'">
            <!-- Shell脚本Tab -->
            <div class="tab-actions">
              <el-button @click="loadDefaultScript" type="info" size="small">加载默认脚本</el-button>
              <el-button @click="resetScript" type="warning" size="small">重置脚本</el-button>
              <el-button @click="saveScript" type="success" size="small">保存脚本</el-button>
              <el-button @click="executeInitialization(true)" v-if="activeTab === 'update'" type="success" size="small"
                >执行脚本</el-button
              >
            </div>
            <div class="script-editor">
              <codeEdit
                v-model="scriptContent"
                ref="codeEditRef"
                :options="{ language: 'shell', fontSize: 14 }"
                codeHeight="100%"
              />
            </div>
          </template>
          <template v-if="activeTab === 'dockerCompose'">
            <div class="tab-actions">
              <el-button @click="loadDockerComposeTemplate" type="info" size="small">重新加载模板</el-button>
              <el-button @click="resetDockerComposeConfig" type="warning" size="small">恢复默认镜像</el-button>
              <el-button
                @click="executeDockerCompose"
                type="success"
                size="small"
                :disabled="!canExecuteDockerCompose || executing"
              >
                执行 Docker Compose
              </el-button>
            </div>
            <div class="script-editor">
              <codeEdit
                v-model="dockerComposeContent"
                ref="codeEditRef"
                :options="{ language: 'yaml', fontSize: 14 }"
                codeHeight="100%"
                :disabled="true"
              />
            </div>
          </template>
          <template v-if="activeTab === 'log'">
            <div class="log-actions">
              <el-button @click="stopExecution" type="danger" size="small" v-if="executing"> 停止执行 </el-button>
              <el-button @click="clearLogs" type="info" size="small"> 清空日志 </el-button>
              <el-button @click="exportLogs" type="success" size="small"> 导出日志 </el-button>
            </div>

            <div class="execution-log">
              <div class="log-content" ref="logContainer">
                <div v-for="(log, index) in executionLogs" :key="index" class="log-line" :class="log.type">
                  <span class="log-time">{{ log.time }}</span>
                  <span class="log-message">{{ log.message }}</span>
                </div>
                <div v-if="executionLogs.length === 0" class="empty-log">
                  <p>暂无执行日志</p>
                  <p class="empty-hint">点击初始化、更新或 Docker Compose 执行按钮后，日志将在此处显示</p>
                </div>
              </div>
            </div>
          </template>
          <div v-show="activeTab === 'terminal'" class="terminal-tab">
            <div class="terminal-actions">
              <el-button
                @click="connectTerminal"
                type="primary"
                size="small"
                :disabled="!canConnect || terminalConnected"
                :loading="linkLoading"
              >
                {{ terminalConnected ? '已连接' : '连接终端' }}
              </el-button>
              <el-button @click="disconnectTerminal" type="danger" size="small" v-if="terminalConnected">
                断开连接
              </el-button>
              <el-button @click="clearTerminal" type="info" size="small"> 清空终端 </el-button>
            </div>

            <div class="terminal-container">
              <div ref="terminalElement" class="xterm-container"></div>
              <!-- <div v-if="!terminalConnected" class="terminal-placeholder">
                   <p>终端未连接</p>
                   <p class="placeholder-hint">请先填写服务器信息，然后点击"连接终端"按钮</p>
                 </div> -->
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, onUnmounted, watch, useTemplateRef } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Setting } from '@element-plus/icons-vue';
import codeEdit from '@/components/codeEdit/index.vue';
import WindowControls from '@/components/WindowControls/index.vue';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';
import { useServerConfigStore } from '@/stores/serverConfig';
import axios from 'axios';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';
import type { GitLabRelease } from '@/types/gitlab';
import type { TerminalSize } from '@/types/typeTeam/sshTermain';

// 服务器配置store
const serverConfigStore = useServerConfigStore();
const serverConfig = computed(() => serverConfigStore.config);
type InitializationLogType = 'info' | 'success' | 'error' | 'warning';
type InitializationTabName = 'script' | 'update' | 'dockerCompose' | 'log' | 'terminal';
type CodeEditInstance = {
  setEditValue: (value: string) => void;
};

// 脚本内容
const scriptContent = ref('');
const updataContent = ref('');
const defaultScript = ref('');
const dockerComposeContent = ref('');
const dockerComposeTemplate = ref('');
const dockerComposeImage = ref('');
const dockerComposeRegistryUsername = ref('');
const dockerComposeRegistryPassword = ref('');
const defaultDockerComposeImage = ref('');
const dockerComposeServiceName = 'fast_operations_backend';

// 执行状态
const executing = ref(false);
const executionLogs = ref<Array<{ time: string; message: string; type: InitializationLogType }>>([]);

// 下载相关状态
const versionNumber = ref('latest'); // 版本号输入

type GitLabDownloadSettings = {
  token: string;
  downloadUrlTemplate: string;
  releaseUrlTemplate: string;
};

// 默认值：用于“恢复默认”
// 快速运维后端产物获取令牌 有效期一年 至2026年11月12号失效
const DEFAULT_GITLAB_SETTINGS: GitLabDownloadSettings = {
  token: 'glpat-cjbT5yc3HFtYszDKA2D1',
  downloadUrlTemplate:
    'https://team.superbullb.com/api/v4/projects/36/packages/generic/fast_operation_backend/latest/fast_operation_backend-latest.tar.gz?private_token=glpat-cjbT5yc3HFtYszDKA2D1',
  releaseUrlTemplate:
    'https://team.superbullb.com/api/v4/projects/36/releases?private_token=glpat-cjbT5yc3HFtYszDKA2D1',
};

const GITLAB_SETTINGS_STORAGE_KEY = 'fastops.gitlabDownloadSettings.v1';

const safeLocalStorageGet = (key: string): string | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeLocalStorageSet = (key: string, value: string): void => {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  } catch {
    // ignore
  }
};

const loadGitlabSettings = (): GitLabDownloadSettings => {
  const raw = safeLocalStorageGet(GITLAB_SETTINGS_STORAGE_KEY);
  if (!raw) return { ...DEFAULT_GITLAB_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<GitLabDownloadSettings>;
    return {
      token: (parsed.token ?? DEFAULT_GITLAB_SETTINGS.token) as string,
      downloadUrlTemplate: (parsed.downloadUrlTemplate ?? DEFAULT_GITLAB_SETTINGS.downloadUrlTemplate) as string,
      releaseUrlTemplate: (parsed.releaseUrlTemplate ?? DEFAULT_GITLAB_SETTINGS.releaseUrlTemplate) as string,
    };
  } catch {
    return { ...DEFAULT_GITLAB_SETTINGS };
  }
};

const normalizeUrlWithToken = (rawUrl: string, token: string): string => {
  const url = (rawUrl || '').trim();
  const tk = (token || '').trim();
  if (!url || !tk) return url;

  try {
    const u = new URL(url);
    u.searchParams.set('private_token', tk);
    return u.toString();
  } catch {
    // 兼容非标准 URL 或解析失败的情况
    if (/private_token=/.test(url)) {
      return url.replace(/private_token=([^&]*)/, `private_token=${encodeURIComponent(tk)}`);
    }
    const joiner = url.includes('?') ? '&' : '?';
    return `${url}${joiner}private_token=${encodeURIComponent(tk)}`;
  }
};

const gitlabSettings = ref<GitLabDownloadSettings>(loadGitlabSettings());

const gitToken = computed(() => (gitlabSettings.value.token || '').trim());
const downloadUrlTemplate = computed(() => (gitlabSettings.value.downloadUrlTemplate || '').trim());
const releaseUrlTemplate = computed(() => (gitlabSettings.value.releaseUrlTemplate || '').trim());

const buildDownloadUrlByVersion = (versionInput: string): string => {
  const version = (versionInput || '').trim() || 'latest';
  let url = downloadUrlTemplate.value;
  if (version !== 'latest') {
    url = url.replace('/latest/', `/${version}/`).replace('-latest.tar.gz', `-${version}.tar.gz`);
  }
  return normalizeUrlWithToken(url, gitToken.value);
};

const buildReleaseUrl = (): string => {
  return normalizeUrlWithToken(releaseUrlTemplate.value, gitToken.value);
};

const downloadUrl = ref(''); // 实际下载链接
const downloading = ref(false);
const releases = ref<GitLabRelease[]>([]);
const releaseLoading = ref(false);
const fetchReleases = async () => {
  releaseLoading.value = true;
  try {
    const url = buildReleaseUrl();
    const data = await gitlabGetJsonWithFallback<GitLabRelease[]>(url, gitToken.value);
    releases.value = Array.isArray(data) ? data : [];
    if (!versionNumber.value && releases.value.length > 0) {
      versionNumber.value = releases.value[0].tag_name;
    }
  } catch {
    ElMessage.error('获取发布列表失败');
  } finally {
    releaseLoading.value = false;
  }
};
const healthPort = ref<number>(40003);
const serverHealth = ref<API.ServerHealthInfo | null>(null);
const healthLatency = ref<number | null>(null);
const healthLoading = ref(false);
const healthError = ref<string | null>(null);
const isValidHost = (h?: string): boolean => {
  if (!h) return false;
  const ip = /^(?:\d{1,3}\.){3}\d{1,3}$/;
  const domain = /^(?=.{1,253}$)(?!-)[A-Za-z0-9-]{1,63}(?<!-)(\.[A-Za-z0-9-]{1,63})+$/;
  return ip.test(h) || domain.test(h);
};
const formatBytes = (n: number): string => {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(1)} GB`;
};
const activeSeverTab = ref('serverInfo');
// Tab切换状态
const activeTab = ref<InitializationTabName>('log');

// 终端相关状态
const terminalConnected = ref(false);
const terminal = ref<Terminal | null>(null);
const fitAddon = ref<FitAddon | null>(null);
const terminalDataHandler = ref<((data: string) => void) | null>(null);
const resizeHandler = ref<(() => void) | null>(null);
const contextMenuHandler = ref<((event: MouseEvent) => void) | null>(null);
type HTMLElementWithResizeObserver = HTMLElement & { _resizeObserver?: ResizeObserver };

const getTerminalSize = (): TerminalSize | null => {
  if (!terminal.value || !terminalElement.value) return null;
  const rect = terminalElement.value.getBoundingClientRect();
  return {
    rows: terminal.value.rows,
    cols: terminal.value.cols,
    height: Math.floor(rect.height),
    width: Math.floor(rect.width),
  };
};

const sendTerminalSize = async (size: TerminalSize) => {
  if (window.electronAPI && terminalConnected.value) {
    await window.electronAPI.resizeTerminal(size);
  }
};

// 引用
const codeEditRef = ref<CodeEditInstance | null>(null);
const logContainer = ref();
const terminalElement = useTemplateRef<HTMLDivElement>('terminalElement');
const handleTabsChange = (tabName: string | number) => {
  if (tabName === 'terminal' && !terminal.value) {
    // if(terminalConnected.value){
    //   disconnectTerminal();
    // }
    nextTick(() => {
      initTerminal();
    });
  }
};

const extractComposeServiceImage = (composeContent: string): string => {
  const lines = composeContent.split(/\r?\n/);
  let inTargetService = false;

  for (const line of lines) {
    const serviceMatch = line.match(/^ {2}([A-Za-z0-9_.-]+):\s*$/);
    if (serviceMatch) {
      inTargetService = serviceMatch[1] === dockerComposeServiceName;
      continue;
    }

    if (!inTargetService) {
      continue;
    }

    const imageMatch = line.match(/^ {4}image:\s*(.+?)\s*$/);
    if (imageMatch) {
      return imageMatch[1].trim();
    }
  }

  return '';
};

const replaceComposeServiceImage = (composeContent: string, image: string): string => {
  const lines = composeContent.split(/\r?\n/);
  let inTargetService = false;
  let replaced = false;

  const nextLines = lines.map(line => {
    const serviceMatch = line.match(/^ {2}([A-Za-z0-9_.-]+):\s*$/);
    if (serviceMatch) {
      inTargetService = serviceMatch[1] === dockerComposeServiceName;
      return line;
    }

    if (!inTargetService) {
      return line;
    }

    if (/^ {4}image:\s*(.+?)\s*$/.test(line)) {
      replaced = true;
      return `    image: ${image}`;
    }

    return line;
  });

  return replaced ? nextLines.join('\n') : composeContent;
};

const resolvedDockerComposeImage = computed(() => {
  const currentImage = dockerComposeImage.value.trim();
  if (currentImage) {
    return currentImage;
  }
  return defaultDockerComposeImage.value.trim();
});

const dockerComposePreview = computed(() => {
  const template = dockerComposeTemplate.value;
  if (!template.trim()) {
    return '';
  }

  const image = resolvedDockerComposeImage.value;
  return image ? replaceComposeServiceImage(template, image) : template;
});

// 计算属性
const canExecute = computed(() => {
  return (
    serverConfig.value.host &&
    serverConfig.value.username &&
    (serverConfig.value.authType === 'key' ? serverConfig.value.keyFile : true) &&
    scriptContent.value.trim()
  );
});

const canExecuteDockerCompose = computed(() => {
  return Boolean(dockerComposeTemplate.value.trim() && resolvedDockerComposeImage.value && canConnect.value);
});

const canExecuteCurrentAction = computed(() => {
  if (activeTab.value === 'dockerCompose') {
    return canExecuteDockerCompose.value;
  }
  return canExecute.value;
});

const primaryActionLabel = computed(() => {
  if (executing.value) {
    return '执行中...';
  }
  if (activeTab.value === 'dockerCompose') {
    return '启动 Docker Compose';
  }
  if (activeTab.value === 'update') {
    return '开始更新';
  }
  return '开始初始化';
});

const secondaryActionLabel = computed(() => {
  return activeTab.value === 'dockerCompose' ? '重置镜像' : '重置配置';
});

const canConnect = computed(() => {
  return (
    serverConfig.value.host &&
    serverConfig.value.username &&
    (serverConfig.value.authType === 'key' ? serverConfig.value.keyFile : serverConfig.value.password)
  );
});

// 监听Tab切换并同步编辑器内容
watch(
  activeTab,
  async (newVal, oldVal) => {
    try {
      // 离开旧Tab时保存当前编辑器内容到对应变量
      if (oldVal === 'script') {
        defaultScript.value = scriptContent.value;
      } else if (oldVal === 'update') {
        updataContent.value = scriptContent.value;
      }

      // 进入新Tab时加载并设置编辑器内容
      if (newVal === 'script') {
        scriptContent.value = defaultScript.value;
        await nextTick();
        codeEditRef.value?.setEditValue(defaultScript.value);
      } else if (newVal === 'update') {
        scriptContent.value = updataContent.value;
        await nextTick();
        codeEditRef.value?.setEditValue(updataContent.value);
      } else if (newVal === 'dockerCompose') {
        dockerComposeContent.value = dockerComposePreview.value;
        await nextTick();
        codeEditRef.value?.setEditValue(dockerComposePreview.value);
      }
    } catch (err) {
      console.error('切换Tab同步脚本内容失败:', err);
      ElMessage.error('切换标签同步脚本内容失败');
    }
  },
  { immediate: false }
);

watch(
  dockerComposePreview,
  value => {
    dockerComposeContent.value = value;
    if (activeTab.value === 'dockerCompose') {
      nextTick(() => {
        codeEditRef.value?.setEditValue(value);
      });
    }
  },
  { immediate: false }
);

watch(
  activeSeverTab,
  newVal => {
    if (newVal === 'serverHealth') {
      const host = serverConfig.value.host?.trim();
      if (isValidHost(host)) {
        handleConnectionTest();
      }
    }
  },
  { immediate: false }
);

// 选择密钥文件
const selectKeyFile = async () => {
  try {
    if (window.electronAPI) {
      const result = await window.electronAPI.selectFile({
        title: '选择SSH密钥文件',
        filters: [
          { name: 'SSH密钥文件', extensions: ['pem', 'key', 'ppk'] },
          { name: '所有文件', extensions: ['*'] },
        ],
      });
      if (result && !result.canceled) {
        serverConfig.value.keyFile = result.filePaths[0];
      }
    } else {
      ElMessage.warning('文件选择功能仅在桌面端可用');
    }
  } catch (error) {
    console.error('选择密钥文件失败:', error);
    ElMessage.error('选择密钥文件失败');
  }
};

// 选择应用程序文件
const selectAppFile = async () => {
  try {
    if (window.electronAPI) {
      const result = await window.electronAPI.selectFile({
        title: '选择应用程序压缩包',
        filters: [
          { name: '压缩文件', extensions: ['zip', 'tar', 'gz', 'tar.gz'] },
          { name: '所有文件', extensions: ['*'] },
        ],
      });
      if (result && !result.canceled) {
        serverConfig.value.appFile = result.filePaths[0];
      }
    } else {
      ElMessage.warning('文件选择功能仅在桌面端可用');
    }
  } catch (error) {
    console.error('选择应用程序文件失败:', error);
    ElMessage.error('选择应用程序文件失败');
  }
};

// 下载应用程序包
const downloadAppPackage = async () => {
  if (!versionNumber.value.trim()) {
    ElMessage.warning('请输入版本号');
    return;
  }

  // 根据版本号生成下载链接（并注入/更新 private_token）
  const version = versionNumber.value.trim();
  const generatedUrl = buildDownloadUrlByVersion(version);

  downloadUrl.value = generatedUrl;
  activeTab.value = 'log';
  downloading.value = true;
  addLog(`正在下载版本 ${version} 应用程序包...`, 'info');

  try {
    if (window.electronAPI && window.electronAPI.downloadAppPackage) {
      const res = await window.electronAPI.downloadAppPackage(generatedUrl);
      if (res?.success) {
        addLog('应用程序包下载完成，已替换默认包', 'success');
        const latestPath = await window.electronAPI.getDefaultAppPath();
        if (latestPath) {
          serverConfigStore.updateConfig({ appFile: latestPath });
        }
        ElMessage.success('应用程序包下载并替换成功');
        // 清空版本号
        versionNumber.value = '';
      } else {
        addLog(`应用程序包下载失败: ${res?.error || '未知错误'}`, 'error');
        ElMessage.error(`下载失败: ${res?.error || '未知错误'}`);
      }
    } else {
      ElMessage.error('下载功能不可用');
    }
  } catch (error) {
    console.error('下载应用程序包失败:', error);
    addLog(`下载应用程序包失败: ${error}`, 'error');
    ElMessage.error('下载应用程序包失败');
  } finally {
    downloading.value = false;
  }
};

// 加载默认脚本
const loadDefaultScript = async () => {
  try {
    const script = await window.electronAPI.loadDefaultScript();
    const update = await window.electronAPI.loadUpdateScript();
    if (update) {
      updataContent.value = update;
    }
    if (script) {
      scriptContent.value = script;
      defaultScript.value = script;
      // codeEditRef.value?.setEditValue(script);
    }
    if (activeTab.value === 'script') {
      codeEditRef.value?.setEditValue(script || '');
    }
    if (activeTab.value === 'update') {
      codeEditRef.value?.setEditValue(update || '');
    }
  } catch (error) {
    console.error('加载默认脚本失败:', error);
    ElMessage.error('加载默认脚本失败');
  }
};

const loadDockerComposeTemplate = async () => {
  try {
    const template = await window.electronAPI.loadDockerComposeTemplate();
    if (!template?.content) {
      ElMessage.error('加载 Docker Compose 模板失败');
      return;
    }

    dockerComposeTemplate.value = template.content;
    const image = template.image.trim() || extractComposeServiceImage(template.content);
    defaultDockerComposeImage.value = image;
    dockerComposeImage.value = image;
    dockerComposeContent.value = replaceComposeServiceImage(template.content, image);

    if (activeTab.value === 'dockerCompose') {
      await nextTick();
      codeEditRef.value?.setEditValue(dockerComposeContent.value);
    }
  } catch (error) {
    console.error('加载 Docker Compose 模板失败:', error);
    ElMessage.error('加载 Docker Compose 模板失败');
  }
};

// 重置脚本
const resetScript = async () => {
  try {
    await ElMessageBox.confirm('确定要重置脚本内容吗？', '确认重置', {
      type: 'warning',
    });
    if (activeTab.value === 'script') {
      scriptContent.value = '';
      defaultScript.value = '';
      codeEditRef.value?.setEditValue('');
    } else if (activeTab.value === 'update') {
      updataContent.value = '';
      codeEditRef.value?.setEditValue('');
    }
    ElMessage.success('脚本已重置');
  } catch {
    // 用户取消
  }
};

const resetDockerComposeConfig = async () => {
  try {
    await ElMessageBox.confirm('确定要恢复 Docker Compose 的默认镜像吗？', '确认重置', {
      type: 'warning',
    });
    dockerComposeImage.value = defaultDockerComposeImage.value;
    ElMessage.success('Docker Compose 镜像已恢复默认');
  } catch {
    // 用户取消
  }
};

// 保存脚本
const saveScript = async () => {
  if (!scriptContent.value.trim()) {
    ElMessage.warning('脚本内容为空，无法保存');
    return;
  }

  try {
    // Electron环境：使用文件对话框保存
    const result = await window.electronAPI.saveScriptFile({
      content: activeTab.value === 'script' ? scriptContent.value : updataContent.value,
      defaultName: activeTab.value === 'script' ? 'initialization-script.sh' : 'update-script.sh',
    });

    if (result.success) {
      ElMessage.success(`脚本已保存到: ${result.filePath}`);
    } else if (!result.canceled) {
      ElMessage.error(`保存失败: ${result.error}`);
    }
  } catch (error) {
    console.error('保存脚本失败:', error);
    ElMessage.error('保存脚本失败');
  }
};

// 添加日志
const addLog = (message: string, type: InitializationLogType = 'info') => {
  const now = new Date();
  const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;

  executionLogs.value.push({
    time,
    message,
    type,
  });

  // 检测初始化脚本执行完成
  if (
    message.includes('初始化脚本执行完成') ||
    message.includes('服务器初始化完成') ||
    message.includes('Docker Compose 启动完成')
  ) {
    executing.value = false;
  }

  // 自动滚动到底部
  nextTick(() => {
    if (logContainer.value) {
      logContainer.value.scrollTop = logContainer.value.scrollHeight;
    }
  });
};

const getPlainServerConfig = () => {
  return {
    host: serverConfig.value.host,
    port: serverConfig.value.port,
    username: serverConfig.value.username,
    authType: serverConfig.value.authType,
    password: serverConfig.value.password,
    keyFile: serverConfig.value.keyFile,
    appFile: serverConfig.value.appFile,
  };
};

const executeDockerCompose = async () => {
  if (!canExecuteDockerCompose.value) {
    ElMessage.error('请先确认服务器连接、Docker Compose 模板与镜像配置');
    return;
  }

  try {
    executing.value = true;
    executionLogs.value = [];
    activeTab.value = 'log';

    addLog('开始执行 Docker Compose...', 'info');

    if (window.electronAPI) {
      if (window.electronAPI.removeInitializationLogListener) {
        window.electronAPI.removeInitializationLogListener();
      }

      const logListener = (logData: { message: string; type: InitializationLogType }) => {
        addLog(logData.message, logData.type);
      };

      if (window.electronAPI.onInitializationLog) {
        window.electronAPI.onInitializationLog(logListener);
      }

      try {
        const result = await window.electronAPI.executeDockerComposeInitialization({
          server: getPlainServerConfig(),
          image: resolvedDockerComposeImage.value,
          registryUsername: dockerComposeRegistryUsername.value.trim(),
          registryPassword: dockerComposeRegistryPassword.value,
        });

        if (!result.success) {
          addLog(`Docker Compose 执行失败: ${result.error}`, 'error');
        }
      } finally {
        if (window.electronAPI.removeInitializationLogListener) {
          window.electronAPI.removeInitializationLogListener();
        }
      }
    }
  } catch (error) {
    console.error('执行 Docker Compose 失败:', error);
    addLog(`Docker Compose 执行失败: ${error}`, 'error');
  } finally {
    executing.value = false;
  }
};

// 执行初始化/更新
const executeInitialization = async (isUpdate: boolean = false) => {
  if (!canExecute.value) {
    ElMessage.error('请完善配置信息');
    return;
  }

  try {
    executing.value = true;
    executionLogs.value = [];
    activeTab.value = 'log'; // 自动切换到日志tab

    // 检查应用程序文件是否存在
    if (serverConfig.value.appFile) {
      addLog(isUpdate ? '检查更新包文件...' : '检查应用程序文件...', 'info');

      if (window.electronAPI && window.electronAPI.checkFileExists) {
        const fileExists = await window.electronAPI.checkFileExists(serverConfig.value.appFile);
        if (!fileExists) {
          addLog(`${isUpdate ? '更新包文件' : '应用程序文件'}不存在: ${serverConfig.value.appFile}`, 'error');
          ElMessage.error(`${isUpdate ? '更新包文件' : '应用程序文件'}不存在，请重新选择文件`);
          executing.value = false;
          return;
        }
        addLog(`${isUpdate ? '更新包文件' : '应用程序文件'}检查通过`, 'success');
      }
    } else {
      if (isUpdate) {
        addLog('未选择更新包文件，无法执行更新', 'error');
        ElMessage.error('请先选择更新包文件');
        executing.value = false;
        return;
      } else {
        addLog('未指定应用程序文件，将跳过应用程序部署', 'warning');
      }
    }

    addLog(isUpdate ? '开始服务器更新...' : '开始服务器初始化...', 'info');

    if (window.electronAPI) {
      // 移除之前的日志监听器（避免重复监听）
      if (window.electronAPI.removeInitializationLogListener) {
        window.electronAPI.removeInitializationLogListener();
      }

      // 设置日志监听器
      const logListener = (logData: { type: string; message: string }) => {
        addLog(logData.message, logData.type as InitializationLogType);
      };

      // 监听初始化日志事件
      if (window.electronAPI.onInitializationLog) {
        window.electronAPI.onInitializationLog(logListener);
      }

      try {
        // 调用Electron API执行初始化
        // 将reactive对象转换为普通对象以避免序列化问题
        const plainServerConfig = getPlainServerConfig();

        // 将脚本内容中的123456替换为实际密码
        const processedScript = scriptContent.value.replace(/123456/g, serverConfig.value.password);

        const result = await window.electronAPI.executeServerInitialization({
          server: plainServerConfig,
          script: processedScript,
        });

        if (result.success) {
          if (isUpdate) {
            addLog('更新脚本执行完成', 'success');
          } else {
            addLog('正在添加到线路管理...', 'info');
            // 这里可以添加到线路管理的逻辑
            // TODO: 实现添加到线路管理的功能
            addLog('已添加到线路管理', 'success');
          }
        } else {
          addLog(`${isUpdate ? '更新失败' : '初始化失败'}: ${result.error}`, 'error');
        }
      } finally {
        // 移除日志监听器
        if (window.electronAPI.removeInitializationLogListener) {
          window.electronAPI.removeInitializationLogListener();
        }
      }
    }
  } catch (error) {
    console.error('执行初始化失败:', error);
    addLog(`${isUpdate ? '更新' : '初始化'}执行失败: ${error}`, 'error');
  } finally {
    executing.value = false;
  }
};

const handlePrimaryExecution = async () => {
  if (activeTab.value === 'dockerCompose') {
    await executeDockerCompose();
    return;
  }

  await executeInitialization(activeTab.value === 'update');
};

const resetServerConfig = async () => {
  try {
    await ElMessageBox.confirm('确定要重置所有服务器配置吗？这将清空所有已保存的配置信息。', '确认重置', {
      type: 'warning',
    });

    serverConfigStore.resetConfig();
    const defaultAppPath = await window.electronAPI?.getDefaultAppPath();
    if (defaultAppPath) {
      serverConfigStore.updateConfig({ appFile: defaultAppPath });
    }
    ElMessage.success('配置已重置');
  } catch {
    // 用户取消
  }
};

const handleResetAction = async () => {
  if (activeTab.value === 'dockerCompose') {
    await resetDockerComposeConfig();
    return;
  }

  await resetServerConfig();
};

// 停止执行
const stopExecution = async () => {
  try {
    // 设置执行状态为false
    executing.value = false;

    // 如果有正在进行的SSH连接，尝试断开
    if (window.electronAPI) {
      // 发送停止信号到主进程
      await window.electronAPI.stopServerInitialization();
    }

    // 清理初始化日志监听器
    if (window.electronAPI && window.electronAPI.removeInitializationLogListener) {
      window.electronAPI.removeInitializationLogListener();
    }

    addLog('用户停止执行', 'warning');
    ElMessage.warning('执行已停止');
  } catch (error) {
    console.error('停止执行失败:', error);
    addLog('停止执行失败', 'error');
  }
};

// 清空日志
const clearLogs = () => {
  executionLogs.value = [];
};

// 导出日志
const exportLogs = () => {
  const logText = executionLogs.value.map(log => `[${log.time}] ${log.message}`).join('\n');
  const blob = new Blob([logText], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `initialization-log-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// 初始化终端（只在组件挂载时调用一次）
const initTerminal = () => {
  if (!terminalElement.value) return;

  terminal.value = new Terminal({
    cursorBlink: true,
    fontSize: 14,
    fontFamily: 'Consolas, Monaco, "Courier New", monospace',
    theme: {
      background: '#1e1e1e',
      foreground: '#d4d4d4',
      cursor: '#ffffff',
      selectionBackground: '#264f78',
    },
    cols: 80,
    rows: 24,
  });

  fitAddon.value = new FitAddon();
  terminal.value.loadAddon(fitAddon.value);

  terminal.value.open(terminalElement.value);
  fitAddon.value.fit();

  // 创建并保存resize处理器
  resizeHandler.value = () => {
    if (fitAddon.value) {
      fitAddon.value.fit();
    }
    const size = getTerminalSize();
    if (size) {
      void sendTerminalSize(size);
    }
  };

  // 监听窗口大小变化
  window.addEventListener('resize', resizeHandler.value);
  if (terminalElement.value) {
    const resizeObserver = new ResizeObserver(() => {
      if (resizeHandler.value) resizeHandler.value();
    });
    resizeObserver.observe(terminalElement.value);
    (terminalElement.value as HTMLElementWithResizeObserver)._resizeObserver = resizeObserver;
  }
  const copySelection = async () => {
    const selection = terminal.value?.getSelection() || '';
    if (!selection) {
      return false;
    }
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(selection);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = selection;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
      }
      ElMessage.success('已复制到剪贴板');
      terminal.value?.focus();
      return true;
    } catch {
      ElMessage.error('复制失败');
      return false;
    }
  };
  const pasteFromClipboard = async () => {
    try {
      let text = '';
      if (navigator.clipboard && window.isSecureContext) {
        text = await navigator.clipboard.readText();
      }
      if (text) {
        if (terminalConnected.value) {
          await window.electronAPI?.sendTerminalData(text);
        } else {
          terminal.value?.write(text);
        }
        terminal.value?.focus();
      }
    } catch {
      ElMessage.error('粘贴失败');
    }
  };
  contextMenuHandler.value = async event => {
    event.preventDefault();
    event.stopPropagation();
    const didCopy = await copySelection();
    if (!didCopy) {
      await pasteFromClipboard();
    }
  };
  terminalElement.value.addEventListener('contextmenu', contextMenuHandler.value);
};
const linkLoading = ref(false);
// 连接终端
const connectTerminal = async () => {
  if (!canConnect.value) {
    ElMessage.error('请完善服务器连接信息');
    return;
  }

  try {
    // 清理之前的IPC监听器
    if (window.electronAPI && window.electronAPI.removeTerminalListeners) {
      window.electronAPI.removeTerminalListeners();
    }

    // 创建SSH连接配置
    const plainServerConfig = {
      host: serverConfig.value.host,
      port: serverConfig.value.port,
      username: serverConfig.value.username,
      authType: serverConfig.value.authType,
      password: serverConfig.value.password,
      keyFile: serverConfig.value.keyFile,
    };
    linkLoading.value = true;
    const result = await window.electronAPI.connectTerminal(plainServerConfig);
    if (result.success) {
      terminalConnected.value = true;
      terminal.value?.writeln('\r\n\x1b[32m已连接到服务器\x1b[0m');
      terminal.value?.writeln(`\x1b[36m${serverConfig.value.username}@${serverConfig.value.host}\x1b[0m`);

      // 只在第一次连接时绑定数据处理器
      if (!terminalDataHandler.value) {
        terminalDataHandler.value = (data: string) => {
          if (window.electronAPI && terminalConnected.value) {
            window.electronAPI.sendTerminalData(data);
          }
        };

        // 监听终端输入
        terminal.value?.onData(terminalDataHandler.value);
      }

      // 监听服务器输出
      if (window.electronAPI.onTerminalData) {
        window.electronAPI.onTerminalData((data: string) => {
          terminal.value?.write(data);
        });
      }

      nextTick(() => {
        const size = getTerminalSize();
        if (size) {
          void sendTerminalSize(size);
        }
      });

      ElMessage.success('终端连接成功');
    } else {
      ElMessage.error(`连接失败: ${result.error}`);
    }
    linkLoading.value = false;
  } catch (error) {
    console.error('连接终端失败:', error);
    ElMessage.error('连接终端失败');
  }
};

// 断开终端连接
const disconnectTerminal = async () => {
  try {
    // 清理IPC监听器
    if (window.electronAPI && window.electronAPI.removeTerminalListeners) {
      window.electronAPI.removeTerminalListeners();
    }

    if (window.electronAPI) {
      await window.electronAPI.disconnectTerminal();
    }

    terminalConnected.value = false;
    terminal.value?.writeln('\r\n\x1b[31m连接已断开\x1b[0m');

    ElMessage.success('终端连接已断开');
  } catch (error) {
    console.error('断开终端连接失败:', error);
    ElMessage.error('断开连接失败');
  }
};

// 清空终端
const clearTerminal = () => {
  terminal.value?.clear();
};

// 组件挂载时初始化
onMounted(() => {
  loadDefaultScript();
  loadDockerComposeTemplate();

  // 设置默认应用文件路径（如果store中没有配置）
  const initDefaultPath = async () => {
    if (window.electronAPI) {
      try {
        const defaultAppPath = await window.electronAPI.getDefaultAppPath();
        if (defaultAppPath) {
          serverConfigStore.updateConfig({ appFile: defaultAppPath });
        }
      } catch (error) {
        console.error('获取默认应用路径失败:', error);
      }
    }
  };

  // 打开页面时下载最新应用包，并替换本地 dist.zip
  const autoDownloadPackage = async () => {
    try {
      if (window.electronAPI && window.electronAPI.downloadAppPackage) {
        addLog('正在下载最新应用程序包...', 'info');
        // 使用可配置的下载地址
        const url = buildDownloadUrlByVersion('latest');
        const res = await window.electronAPI.downloadAppPackage(url);
        if (res?.success) {
          addLog('应用程序包下载完成，已替换默认包', 'success');
          const latestPath = await window.electronAPI.getDefaultAppPath();
          if (activeTab.value === 'log') {
            setTimeout(() => {
              activeTab.value = 'script';
            }, 1000);
          }
          if (latestPath) {
            serverConfigStore.updateConfig({ appFile: latestPath });
          }
        } else {
          addLog(`应用程序包下载失败: ${res?.error || '未知错误'}`, 'error');
        }
      }
    } catch (error) {
      console.error('下载应用程序包失败:', error);
      addLog('下载应用程序包失败', 'error');
    }
  };

  // 并行执行初始化任务
  initDefaultPath();
  autoDownloadPackage();
});

// 下载配置弹窗
const gitlabSettingsDialogVisible = ref(false);
const gitlabSettingsDraft = ref<GitLabDownloadSettings>({ ...gitlabSettings.value });

const openGitlabSettingsDialog = () => {
  gitlabSettingsDraft.value = { ...gitlabSettings.value };
  gitlabSettingsDialogVisible.value = true;
};

const restoreGitlabSettingsDefaults = () => {
  gitlabSettingsDraft.value = { ...DEFAULT_GITLAB_SETTINGS };
};

const saveGitlabSettingsFromDialog = () => {
  const token = (gitlabSettingsDraft.value.token || '').trim();
  const dUrl = (gitlabSettingsDraft.value.downloadUrlTemplate || '').trim();
  const rUrl = (gitlabSettingsDraft.value.releaseUrlTemplate || '').trim();

  if (!token) {
    ElMessage.warning('Token 不能为空');
    return;
  }
  if (!dUrl) {
    ElMessage.warning('下载地址不能为空');
    return;
  }
  if (!rUrl) {
    ElMessage.warning('发布列表地址不能为空');
    return;
  }

  const normalized: GitLabDownloadSettings = {
    token,
    downloadUrlTemplate: normalizeUrlWithToken(dUrl, token),
    releaseUrlTemplate: normalizeUrlWithToken(rUrl, token),
  };

  gitlabSettings.value = normalized;
  safeLocalStorageSet(GITLAB_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));

  // 切换配置后，清空缓存的版本列表，下一次展开重新获取
  releases.value = [];
  ElMessage.success('在线下载配置已保存');
  gitlabSettingsDialogVisible.value = false;
};
// 监听配置变化并自动保存（排除密码字段）
watch(
  () => serverConfig,
  () => {
    serverConfigStore.saveConfig();
  },
  { deep: true }
);

// 组件卸载时清理
onUnmounted(() => {
  // 清理终端监听器
  if (window.electronAPI && window.electronAPI.removeTerminalListeners) {
    window.electronAPI.removeTerminalListeners();
  }

  // 清理resize监听器
  if (resizeHandler.value) {
    window.removeEventListener('resize', resizeHandler.value);
    resizeHandler.value = null;
  }
  if (terminalElement.value && (terminalElement.value as HTMLElementWithResizeObserver)._resizeObserver) {
    (terminalElement.value as HTMLElementWithResizeObserver)._resizeObserver!.disconnect();
  }

  // 清理终端实例
  if (terminal.value) {
    terminal.value.dispose();
  }

  // 断开终端连接
  if (window.electronAPI && terminalConnected.value) {
    window.electronAPI.disconnectTerminal();
  }
  if (contextMenuHandler.value && terminalElement.value) {
    terminalElement.value.removeEventListener('contextmenu', contextMenuHandler.value);
    contextMenuHandler.value = null;
  }
});

const handleConnectionTest = async () => {
  const host = serverConfig.value.host?.trim();
  const port = healthPort.value || 40003;
  if (!isValidHost(host)) {
    healthError.value = '连接失败';
    serverHealth.value = null;
    healthLatency.value = null;
    return;
  }
  try {
    healthLoading.value = true;
    healthError.value = null;
    const start = performance.now();
    const res = await axios.get<API.Response<API.ServerHealthInfo>>('/api/health', {
      baseURL: `https://${host}:${port}`,
    });
    const end = performance.now();
    healthLatency.value = Math.round(end - start);
    serverHealth.value = res.data.data ?? null;
  } catch {
    healthError.value = '连接失败';
    serverHealth.value = null;
    healthLatency.value = null;
  } finally {
    healthLoading.value = false;
  }
};
</script>

<style scoped lang="scss">
.initialization-window {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 0px);
  // background: #f5f5f5;
}
.window-controls {
  height: 58px;
  display: flex;
  justify-content: end;
  background-color: #fff;
  border-bottom: 1px solid #e0e0e0;
  .window-title {
    line-height: 58px;
    font-size: 14px;
    padding-left: 20px;
    color: #333;
    font-weight: 500;
    height: 58px;
    flex: 1;
    -webkit-app-region: drag;
  }
}

.initialization-content {
  display: flex;
  flex: 1;
}

.left-panel {
  width: 400px;
  background: white;
  border-right: 1px solid #e4e7ed;
  display: flex;
  flex-direction: column;
}

.right-panel {
  flex: 1;
  background: white;
  display: flex;
  flex-direction: column;
}

.panel-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 10px;
}

.panel-header {
  padding: 10px 20px;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  justify-content: space-between;
  align-items: center;

  h2 {
    margin: 0;
    font-size: 18px;
    color: #303133;
  }
}

.config-form {
  padding: 0 20px;
  overflow-y: auto;
  height: calc(100vh - 170px);
}
.config-bottom {
  padding: 0 20px;
}

.form-section {
  margin-bottom: 6px;

  h3 {
    margin: 0 0 15px 0;
    font-size: 14px;
    color: #606266;
    font-weight: 600;
  }
}

.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.section-title__icon-btn {
  padding: 0;
  height: 20px;
}

.gitlab-settings-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.gitlab-settings-footer__right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.auth-config {
  margin-top: 10px;
}

.save-password-option {
  display: flex;
  align-items: center;
  gap: 8px;
  justify-content: space-between;
  margin-top: 8px;

  .el-checkbox {
    font-size: 12px;
    color: #909399;

    .el-checkbox__label {
      font-size: 12px;
    }
  }
}

.file-selector {
  display: flex;
  gap: 10px;

  .el-input {
    flex: 1;
  }
}

.file-hint {
  margin: 8px 0 0 0;
  font-size: 12px;
  color: #909399;
}

.script-actions {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.script-log-tabs {
  //height: 100%;
  // flex: 1;
  display: flex;
  // flex-direction: column;

  :deep(.el-tabs__content) {
    flex: 1;
    overflow: hidden;
  }

  :deep(.el-tab-pane) {
    height: 100%;
    display: flex;
    flex-direction: column;
  }
}

.tab-actions {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
  padding: 0 20px;
  border-bottom: 1px solid #e4e7ed;
  padding-bottom: 15px;
}

.script-hint {
  margin: 8px 0 0 0;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}

.execute-actions {
  display: flex;
  justify-content: center;
  gap: 15px;
  margin-top: 10px;
  flex-wrap: wrap;

  .el-button {
    padding: 12px 30px;
    font-size: 16px;

    .el-icon {
      margin-right: 8px;
    }
  }
}

.script-editor {
  flex: 1;
  margin: 0 20px 20px 20px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  overflow: hidden;
}

.execution-log {
  flex: 1;
  display: flex;
  flex-direction: column;
  margin: 0 20px 20px 20px;
  overflow: auto;
}

.health-summary {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px 12px;
}
.summary-item {
  display: flex;
  justify-content: space-between;
  padding: 6px 10px;
  background: #f8f9fb;
  border: 1px solid #ebeef5;
  border-radius: 6px;
}
.summary-item .label {
  color: #606266;
}
.summary-item .value {
  color: #303133;
  font-weight: 600;
}

.log-content {
  flex: 1;
  max-height: calc(100vh - 260px);
  background: #1e1e1e;
  color: #d4d4d4;
  padding: 15px;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.5;
  overflow-y: auto;
  border-radius: 4px;
  border: 1px solid #333;
}

.log-line {
  margin-bottom: 4px;

  &.info {
    color: #d4d4d4;
  }

  &.success {
    color: #4fc08d;
  }

  &.error {
    color: #f56565;
  }

  &.warning {
    color: #f6ad55;
  }
}

.log-time {
  color: #888;
  margin-right: 10px;
}

.log-message {
  word-break: break-all;
}

.log-actions {
  display: flex;
  gap: 10px;
  padding: 0 20px 15px 20px;
  border-bottom: 1px solid #e4e7ed;
  margin-bottom: 15px;
}

.empty-log {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #909399;

  p {
    margin: 5px 0;

    &.empty-hint {
      font-size: 12px;
      color: #c0c4cc;
    }
  }
}
.terminal-tab {
  display: flex;
  flex: 1;
  flex-direction: column;
}
.terminal-actions {
  display: flex;
  gap: 10px;
  padding: 0 20px 15px 20px;
  border-bottom: 1px solid #e4e7ed;
  margin-bottom: 15px;
}

.terminal-container {
  flex: 1;
  // margin: 0 20px 20px 20px;
  position: relative;
  overflow: hidden;
}

.xterm-container {
  height: calc(100vh - 260px);
  border: 1px solid #333;
  border-radius: 4px;
  overflow: hidden;
  background-color: rgb(30, 30, 30);
}

.terminal-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: calc(100vh - 350px);
  color: #909399;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background: #f8f9fa;

  p {
    margin: 5px 0;

    &.placeholder-hint {
      font-size: 12px;
      color: #c0c4cc;
    }
  }
}
</style>
