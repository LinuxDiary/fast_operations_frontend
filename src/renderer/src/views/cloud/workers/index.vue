<template>
  <div class="workers-page">
    <!-- 顶部标题 -->
    <div class="page-header">
      <div class="page-title">
        <span class="cf-icon">⬡</span>
        <div>
          <h2>Workers 和 Pages</h2>
          <p class="subtitle">构建和部署无服务器功能、站点和全栈应用程序。</p>
        </div>
      </div>
    </div>

    <!-- 工具栏 -->
    <div class="toolbar">
      <div class="toolbar-left">
        <SelectAccount
          v-model="selectedAccountId"
          :accountType="'cloudflare'"
          type="id"
          placeholder="请选择 Cloudflare 账号"
          style="width: 260px"
          @change="handleAccountChange"
        />
        <el-input
          v-model="keyword"
          placeholder="搜索应用程序"
          clearable
          style="width: 220px"
          @input="filterList"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
      </div>
      <div class="toolbar-right">
        <el-button
          :loading="listLoading"
          @click="loadWorkers"
          :disabled="!selectedAccountId"
        >
          <el-icon><Refresh /></el-icon>
        </el-button>
        <el-button type="primary" @click="openDeployDialog()" :disabled="!selectedAccountId">
          创建应用程序
        </el-button>
      </div>
    </div>

    <!-- 空账号提示 -->
    <div v-if="!selectedAccountId" class="empty-hint">
      <el-empty description="请先选择 Cloudflare 账号" :image-size="80" />
    </div>

    <!-- Worker 列表 -->
    <div v-else v-loading="listLoading" class="worker-list">
      <div v-if="!listLoading && filteredList.length === 0" class="empty-hint">
        <el-empty description="暂无 Worker 应用" :image-size="100" />
      </div>

      <div
        v-for="item in filteredList"
        :key="item.id"
        class="worker-card"
      >
        <div class="worker-card-main">
          <div class="worker-icon">
            <span class="cf-icon small">⬡</span>
          </div>
          <div class="worker-info">
            <div class="worker-name">{{ item.id }}</div>
            <div class="worker-url">
              <a :href="getWorkerUrl(item.id)" target="_blank" class="url-link">
                {{ getWorkerUrl(item.id) }}
              </a>
            </div>
          </div>
          <div class="worker-meta">
            <span class="meta-time">{{ formatTime(item.modified_on) }}</span>
          </div>
          <div class="worker-actions">
            <el-button size="small" text @click="openDetailDialog(item)">查看详情</el-button>
            <el-button size="small" text type="primary" @click="openDeployDialog(item)">更新脚本</el-button>
            <el-button size="small" text type="danger" @click="handleDelete(item)">删除</el-button>
          </div>
        </div>

        <!-- 底部指标栏 -->
        <div class="worker-footer">
          <span class="footer-deploy" @click="openDetailDialog(item)">查看详情 ↗</span>
          <div class="footer-metrics">
            <span v-if="item.tag" class="metric-item">
              <el-icon><Key /></el-icon> 版本 {{ item.tag.slice(0, 8) }}
            </span>
            <span class="metric-item">
              <el-icon><Connection /></el-icon>
              {{ item.handlers?.join(', ') || '-' }}
            </span>
            <span class="metric-item">
              <el-icon><Calendar /></el-icon>
              兼容 {{ item.compatibility_date || '-' }}
            </span>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="filteredList.length > 0" class="list-footer">
        显示 1-{{ filteredList.length }}/{{ filteredList.length }}
      </div>
    </div>

    <!-- 详情对话框 -->
    <el-dialog
      v-model="detailVisible"
      :title="`Worker 详情 - ${detailData?.worker_id || ''}`"
      width="800px"
      :close-on-click-modal="false"
    >
      <div v-if="detailLoading" class="dialog-loading">
        <el-skeleton :rows="6" animated />
      </div>
      <div v-else-if="detailData" class="worker-detail">
        <el-descriptions :column="2" border size="small" class="detail-desc">
          <el-descriptions-item label="Worker ID">{{ detailData.worker_id }}</el-descriptions-item>
          <el-descriptions-item label="访问地址">
            <a :href="detailData.url" target="_blank" class="url-link">{{ detailData.url }}</a>
          </el-descriptions-item>
          <el-descriptions-item v-if="detailData.metrics" label="请求数">
            {{ detailData.metrics.request_count ?? '-' }}
          </el-descriptions-item>
          <el-descriptions-item v-if="detailData.metrics" label="平均响应时间">
            {{ detailData.metrics.request_duration_ms != null ? detailData.metrics.request_duration_ms.toFixed(2) + ' ms' : '-' }}
          </el-descriptions-item>
          <el-descriptions-item v-if="detailData.metrics" label="错误数">
            {{ detailData.metrics.error_count ?? '-' }}
          </el-descriptions-item>
          <el-descriptions-item v-if="detailData.metrics" label="CPU 时间">
            {{ detailData.metrics.cpu_time_ms != null ? detailData.metrics.cpu_time_ms.toFixed(2) + ' ms' : '-' }}
          </el-descriptions-item>
        </el-descriptions>

        <div class="script-section">
          <div class="script-title">脚本内容</div>
          <el-input
            type="textarea"
            v-model="detailData.content"
            readonly
            :rows="14"
            class="script-editor"
          />
        </div>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 部署对话框 -->
    <el-dialog
      v-model="deployVisible"
      :title="deployDialogTitle"
      width="760px"
      :close-on-click-modal="false"
    >
      <el-form :model="deployForm" label-width="110px" size="default">
        <!-- 类型选择 -->
        <el-form-item label="类型">
          <el-radio-group v-model="deployForm.deployType" @change="handleDeployTypeChange">
            <el-radio-button value="worker">Worker</el-radio-button>
            <el-radio-button value="pages">Pages 部署</el-radio-button>
            <el-radio-button value="resource">资源部署</el-radio-button>
          </el-radio-group>
        </el-form-item>

        <!-- 名称（资源部署模式不需要填名称） -->
        <el-form-item v-if="deployForm.deployType !== 'resource'" :label="deployForm.deployType === 'pages' ? 'Pages 项目名' : 'Worker 名称'" required>
          <el-input
            v-model="deployForm.worker_id"
            :placeholder="deployForm.deployType === 'pages' ? '例如: my-site' : '例如: my-worker'"
            :disabled="deployForm.isUpdate"
          />
        </el-form-item>

        <!-- 强制更新 -->
        <el-form-item label="强制更新" v-if="deployForm.isUpdate">
          <el-switch v-model="deployForm.force_update" />
          <span class="form-hint">已存在同名时强制覆盖</span>
        </el-form-item>

        <!-- Worker 脚本内容 -->
        <template v-if="deployForm.deployType === 'worker'">
          <el-form-item label="脚本内容" required>
            <el-input
              type="textarea"
              v-model="deployForm.content"
              :rows="16"
              placeholder="// 请输入 Worker 脚本内容&#10;addEventListener('fetch', event => {&#10;  event.respondWith(handleRequest(event.request))&#10;})&#10;&#10;async function handleRequest(request) {&#10;  return new Response('Hello World!')&#10;}"
              class="script-editor"
            />
          </el-form-item>
        </template>

        <!-- Pages 配置 -->
        <template v-if="deployForm.deployType === 'pages'">
          <!-- 仓库地址：填写后自动提取 GitLab 实例、加载 Client ID 历史和缓存 Token -->
          <el-form-item label="GitLab 仓库" required>
            <el-input
              v-model="deployForm.gitlab_repo"
              placeholder="例如: https://gitlab.com/user/repo.git"
              @change="handleRepoChange"
              @blur="handleRepoBlur"
            />
          </el-form-item>

          <!-- Client ID：从仓库地址自动识别 GitLab 实例，历史记录下拉 -->
          <el-form-item label="Client ID" required>
            <el-select
              v-model="deployForm.gitlab_client_id"
              filterable
              allow-create
              default-first-option
              placeholder="GitLab OAuth Application Client ID"
              style="width: 100%"
            >
              <el-option v-for="id in cachedClientIds" :key="id" :label="id" :value="id" />
            </el-select>
          </el-form-item>

          <!-- 授权状态 -->
          <el-form-item label="授权状态">
            <div class="oauth-row">
              <el-tag v-if="pagesAccessToken" type="success">
                <el-icon><Check /></el-icon> 已授权
              </el-tag>
              <el-button
                :type="pagesAccessToken ? 'default' : 'primary'"
                :loading="oauthLoading"
                @click="handleAuthorize"
              >{{ pagesAccessToken ? '重新授权' : '授权 GitLab' }}</el-button>
              <el-button v-if="pagesAccessToken" plain @click="handleClearToken">清除授权</el-button>
            </div>
          </el-form-item>

          <!-- 分支：授权后从 GitLab API 自动拉取 -->
          <el-form-item label="分支">
            <div class="branch-row">
              <el-select
                v-model="deployForm.gitlab_branch"
                filterable
                allow-create
                default-first-option
                placeholder="请先完成授权"
                style="flex: 1"
                :loading="branchLoading"
              >
                <el-option v-for="b in gitlabBranches" :key="b" :label="b" :value="b" />
              </el-select>
              <el-button
                :loading="branchLoading"
                :disabled="!pagesAccessToken || !deployForm.gitlab_repo"
                size="small"
                @click="fetchBranches"
              >
                <el-icon><Refresh /></el-icon>
              </el-button>
            </div>
          </el-form-item>

          <!-- 高级设置折叠 -->
          <el-form-item label="">
            <div class="advanced-toggle" @click="advancedExpanded = !advancedExpanded">
              <span>高级设置</span>
              <el-icon :class="['toggle-arrow', { expanded: advancedExpanded }]"><ArrowDown /></el-icon>
            </div>
          </el-form-item>

          <template v-if="advancedExpanded">
            <el-form-item label="资产目录">
              <el-input v-model="deployForm.gitlab_assets_path" placeholder="/" />
              <div class="form-hint">GitLab 仓库中静态资源所在目录路径</div>
            </el-form-item>
            <el-form-item label="HTML 处理">
              <el-select v-model="deployForm.html_handling" style="width: 100%">
                <el-option value="auto-trailing-slash" label="auto-trailing-slash" />
                <el-option value="force-trailing-slash" label="force-trailing-slash" />
                <el-option value="drop-trailing-slash" label="drop-trailing-slash" />
                <el-option value="none" label="none" />
              </el-select>
            </el-form-item>
            <el-form-item label="未找到处理">
              <el-select v-model="deployForm.not_found_handling" style="width: 100%">
                <el-option value="none" label="none" />
                <el-option value="404-page" label="404-page" />
                <el-option value="single-page-application" label="single-page-application" />
              </el-select>
            </el-form-item>
          </template>
        </template>
        <!-- 资源部署 -->
        <template v-if="deployForm.deployType === 'resource'">
          <!-- 选择资源 -->
          <el-form-item label="资源" required>
            <div class="resource-select-row">
              <el-input
                :value="deployForm.resource_name || deployForm.resource_id"
                placeholder="请选择资源"
                readonly
                style="flex: 1"
              />
              <el-button @click="resourceDrawerVisible = true">选择资源</el-button>
            </div>
          </el-form-item>

          <!-- AWS 账号 -->
          <el-form-item label="AWS 账号" required>
            <selectAwsAccount
              v-model:objValue="deployForm.aws_account_id"
              placeholder="请选择 AWS 账号"
              accountType="aws"
              style="width: 100%"
              @change="handleDistributeAccountChange"
            />
          </el-form-item>

          <!-- AWS 区域 -->
          <el-form-item label="AWS 区域" required>
            <el-select
              v-model="deployForm.aws_region"
              placeholder="请选择区域"
              style="width: 100%"
              :loading="distributeRegionLoading"
              filterable
            >
              <el-option
                v-for="r in distributeRegionList"
                :key="r.value"
                :label="r.label"
                :value="r.value"
              />
            </el-select>
          </el-form-item>

          <!-- 访问口令（可选） -->
          <el-form-item label="访问口令">
            <el-input
              v-model="deployForm.distribute_password"
              placeholder="6位字母数字（可选）"
              maxlength="6"
              show-word-limit
            />
            <div class="form-hint">留空则无口令限制</div>
          </el-form-item>

          <!-- 有效期 -->
          <el-form-item label="有效期（秒）">
            <el-input-number
              v-model="deployForm.distribute_expiration"
              :min="60"
              :step="3600"
              style="width: 100%"
            />
          </el-form-item>

          <!-- 阅后即焚 -->
          <el-form-item label="阅后即焚">
            <el-switch v-model="deployForm.distribute_burn_on_read" />
            <span class="form-hint" style="margin-left: 8px">访问一次后即失效</span>
          </el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="deployVisible = false">取消</el-button>
        <el-button type="primary" :loading="deployLoading" @click="handleDeploy">
          {{ deployForm.isUpdate ? '更新' : '部署' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 资源选择抽屉 -->
    <el-drawer
      v-model="resourceDrawerVisible"
      title="选择资源"
      direction="rtl"
      size="600px"
      :close-on-click-modal="false"
    >
      <div class="resource-drawer-body">
        <!-- 搜索 -->
        <div class="resource-search-bar">
          <el-input
            v-model="resourceKeyword"
            placeholder="搜索资源名称..."
            clearable
            @input="loadResourceList"
          >
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
        </div>

        <!-- 资源列表 -->
        <el-table
          :data="resourceList"
          v-loading="resourceListLoading"
          size="small"
          border
          highlight-current-row
          @row-click="handleSelectResource"
          style="width: 100%"
        >
          <el-table-column prop="rs_name" label="资源名称" min-width="160" />
          <el-table-column prop="rs_type" label="类型" width="90">
            <template #default="{ row }">
              <el-tag size="small">{{ row.rs_type }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="rs_path" label="路径" min-width="180" show-overflow-tooltip />
          <el-table-column label="大小" width="90">
            <template #default="{ row }">
              {{ row.rs_size ? formatFileSize(row.rs_size) : '-' }}
            </template>
          </el-table-column>
        </el-table>

        <!-- 分页 -->
        <div class="resource-pagination">
          <el-pagination
            v-model:current-page="resourcePage"
            :page-size="resourcePageSize"
            :total="resourceTotal"
            layout="prev, pager, next"
            small
            @current-change="loadResourceList"
          />
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted, onUnmounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, Refresh, Key, Connection, Calendar, ArrowDown, Check } from '@element-plus/icons-vue';
import { cfWorker, resourceSpaces, ec2instance } from '@/api/index';
import SelectAccount from '@/components/selectAccount/index.vue';
import selectAwsAccount from '@/components/selectAwsAccount/index.vue';
import { convertRegionsToOptions } from '@renderer/utils/aws-regions';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';
import { loadRememberedForm, saveRememberedForm } from '@/utils/persist';
import { toFormUrlEncoded } from '@/utils/form';
import request from '@/api/request';
import type { OAuthTokenResponse, OAuthStoredToken } from '@/types/oauth';
import type { DeepLinkPayload } from '@/types/deeplink';

// ====== 账号选择 ======
const selectedAccountId = ref<number | string>('');
const handleAccountChange = () => {
  workerList.value = [];
  if (selectedAccountId.value) loadWorkers();
};

// ====== Worker 列表 ======
const listLoading = ref(false);
const workerList = ref<any[]>([]);
const keyword = ref('');

const filteredList = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  if (!kw) return workerList.value;
  return workerList.value.filter(w => (w.id || '').toLowerCase().includes(kw));
});

const loadWorkers = async () => {
  if (!selectedAccountId.value) return;
  listLoading.value = true;
  try {
    const res = await cfWorker.list(Number(selectedAccountId.value));
    workerList.value = res || [];
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败');
  } finally {
    listLoading.value = false;
  }
};

const filterList = () => { /* computed 自动响应 */ };

const getWorkerUrl = (id: string) => `https://${id}.workers.dev`;

const formatTime = (ts: string) => {
  if (!ts) return '-';
  try {
    return new Date(ts).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return ts;
  }
};

// ====== 详情对话框 ======
const detailVisible = ref(false);
const detailLoading = ref(false);
const detailData = ref<any>(null);

const openDetailDialog = async (item: any) => {
  detailData.value = null;
  detailVisible.value = true;
  detailLoading.value = true;
  try {
    const res = await cfWorker.detail(Number(selectedAccountId.value), item.id);
    detailData.value = res;
  } catch (e: any) {
    ElMessage.error(e?.message || '获取详情失败');
    detailVisible.value = false;
  } finally {
    detailLoading.value = false;
  }
};

// ====== 部署对话框 ======
const deployVisible = ref(false);
const deployLoading = ref(false);
const advancedExpanded = ref(false);
const deployForm = reactive({
  deployType: 'worker' as 'worker' | 'pages' | 'resource',
  worker_id: '',
  content: '',
  force_update: true,
  isUpdate: false,
  // Pages 专属字段
  gitlab_repo: '',
  gitlab_branch: 'main',
  gitlab_client_id: '',
  gitlab_assets_path: '/',
  html_handling: 'auto-trailing-slash',
  not_found_handling: 'none',
  // 资源部署专属字段
  resource_id: '',
  resource_name: '',
  aws_account_id: '' as number | string,
  aws_region: '',
  distribute_password: '',
  distribute_expiration: 3600,
  distribute_burn_on_read: false,
});

const deployDialogTitle = computed(() => {
  if (deployForm.deployType === 'resource') return '资源部署';
  if (deployForm.isUpdate) {
    return deployForm.deployType === 'pages' ? '更新 Pages 部署' : '更新 Worker 脚本';
  }
  return deployForm.deployType === 'pages' ? '创建 Pages 部署' : '创建 Worker';
});

const handleDeployTypeChange = () => {
  advancedExpanded.value = false;
};

const openDeployDialog = (item?: any) => {
  if (item) {
    deployForm.worker_id = item.id;
    deployForm.content = '';
    deployForm.force_update = true;
    deployForm.isUpdate = true;
  } else {
    deployForm.worker_id = '';
    deployForm.content = '';
    deployForm.force_update = false;
    deployForm.isUpdate = false;
    deployForm.deployType = 'worker';
  }
  deployForm.gitlab_repo = '';
  deployForm.gitlab_branch = 'main';
  deployForm.gitlab_client_id = '';
  deployForm.gitlab_assets_path = '/';
  deployForm.html_handling = 'auto-trailing-slash';
  deployForm.not_found_handling = 'none';
  deployForm.resource_id = '';
  deployForm.resource_name = '';
  deployForm.aws_account_id = '';
  deployForm.aws_region = '';
  deployForm.distribute_password = '';
  deployForm.distribute_expiration = 3600;
  deployForm.distribute_burn_on_read = false;
  pagesAccessToken.value = '';
  cachedClientIds.value = [];
  gitlabBranches.value = [];
  distributeRegionList.value = [];
  advancedExpanded.value = false;
  deployVisible.value = true;
};

const handleDeploy = async () => {
  if (deployForm.deployType === 'resource') {
    if (!deployForm.resource_id) { ElMessage.warning('请选择资源'); return; }
    if (!deployForm.aws_account_id) { ElMessage.warning('请选择 AWS 账号'); return; }
    if (!deployForm.aws_region) { ElMessage.warning('请选择 AWS 区域'); return; }
    deployLoading.value = true;
    try {
      const res = await resourceSpaces.distribute({
        resourceId: deployForm.resource_id,
        awsAccountId: Number(deployForm.aws_account_id),
        region: deployForm.aws_region,
        cloudflareAccountId: selectedAccountId.value ? Number(selectedAccountId.value) : undefined,
        password: deployForm.distribute_password || undefined,
        expiration: deployForm.distribute_expiration,
        burnOnRead: deployForm.distribute_burn_on_read,
      });
      ElMessage.success('资源部署成功');
      // 返回分发地址时展示
      if (res?.url) {
        ElMessageBox.alert(res.url, '分发地址', { confirmButtonText: '复制', callback: () => {
          navigator.clipboard.writeText(res.url).then(() => ElMessage.success('已复制'));
        }});
      }
      deployVisible.value = false;
    } catch (e: any) {
      ElMessage.error(e?.message || '资源部署失败');
    } finally {
      deployLoading.value = false;
    }
    return;
  }

  if (!deployForm.worker_id.trim()) {
    ElMessage.warning(deployForm.deployType === 'pages' ? '请输入 Pages 项目名' : '请输入 Worker 名称');
    return;
  }
  if (deployForm.deployType === 'worker' && !deployForm.content.trim()) {
    ElMessage.warning('请输入脚本内容');
    return;
  }
  if (deployForm.deployType === 'pages') {
    if (!deployForm.gitlab_repo.trim()) { ElMessage.warning('请输入 GitLab 仓库地址'); return; }
    if (!pagesAccessToken.value) { ElMessage.warning('请先完成 GitLab 授权'); return; }
  }
  deployLoading.value = true;
  try {
    const payload: Parameters<typeof cfWorker.deploy>[0] = {
      account_id: Number(selectedAccountId.value),
      worker_name: deployForm.worker_id,
      force_update: deployForm.force_update,
    };
    if (deployForm.deployType === 'worker') {
      payload.worker = { worker_content: deployForm.content };
    } else {
      payload.pages = {
        gitlab_repo: deployForm.gitlab_repo,
        gitlab_branch: deployForm.gitlab_branch || 'main',
        gitlab_token: pagesAccessToken.value,
        gitlab_assets_path: deployForm.gitlab_assets_path || '/',
        html_handling: deployForm.html_handling,
        not_found_handling: deployForm.not_found_handling,
      };
    }
    await cfWorker.deploy(payload);
    ElMessage.success(deployForm.isUpdate ? '更新成功' : '部署成功');
    deployVisible.value = false;
    loadWorkers();
  } catch (e: any) {
    ElMessage.error(e?.message || '操作失败');
  } finally {
    deployLoading.value = false;
  }
};

// ====== GitLab OAuth（Pages 部署） ======
// 复用 projectV2 的 Token 缓存键，用户只需授权一次
const TOKEN_STORAGE_KEY = 'projectV2.gitlabToken';
const CLIENT_IDS_KEY = 'projectV2.clientIds';

const pagesAccessToken = ref('');
const oauthLoading = ref(false);
const branchLoading = ref(false);
const gitlabBranches = ref<string[]>([]);
const cachedClientIds = ref<string[]>([]);

const extractBase = (repo: string): string => {
  try { return new URL(repo.trim()).origin; } catch { return ''; }
};

// ── Client ID 历史 ──────────────────────────────────────
function loadClientIds(base: string): string[] {
  try {
    const raw = localStorage.getItem(`${CLIENT_IDS_KEY}.${encodeURIComponent(base)}`);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveClientId(base: string, clientId: string) {
  if (!base || !clientId) return;
  const ids = loadClientIds(base).filter(id => id !== clientId);
  ids.unshift(clientId);
  localStorage.setItem(`${CLIENT_IDS_KEY}.${encodeURIComponent(base)}`, JSON.stringify(ids.slice(0, 10)));
}

// ── Token 缓存 ──────────────────────────────────────────
const loadCachedOAuthToken = () => {
  const base = extractBase(deployForm.gitlab_repo);
  if (!base) return;
  const saved = loadRememberedForm<OAuthStoredToken & Record<string, unknown>>(`${TOKEN_STORAGE_KEY}.${base}`);
  const token = saved.data as Partial<OAuthStoredToken>;
  if (token?.access_token && token.expires_at && Date.now() < token.expires_at - 5000) {
    pagesAccessToken.value = token.access_token;
    if (!deployForm.gitlab_client_id && token.client_id) deployForm.gitlab_client_id = token.client_id;
    fetchBranches();
  }
};

const storeToken = (base: string, clientId: string, res: OAuthTokenResponse) => {
  const created = res.created_at ?? Math.floor(Date.now() / 1000);
  const stored: OAuthStoredToken = {
    base_url: base,
    client_id: clientId,
    access_token: res.access_token,
    token_type: res.token_type,
    expires_in: res.expires_in,
    created_at: created,
    expires_at: (created + res.expires_in) * 1000,
    refresh_token: res.refresh_token,
    scope: res.scope,
  };
  saveRememberedForm<OAuthStoredToken & Record<string, unknown>>(
    `${TOKEN_STORAGE_KEY}.${base}`, true, stored as any
  );
  saveClientId(base, clientId);
  cachedClientIds.value = loadClientIds(base);
};

// ── 仓库地址变化：加载 Client ID 历史 + 检查缓存 Token ──
const handleRepoChange = () => {
  const base = extractBase(deployForm.gitlab_repo);
  if (!base) return;
  const ids = loadClientIds(base);
  cachedClientIds.value = ids;
  if (ids.length && !deployForm.gitlab_client_id) deployForm.gitlab_client_id = ids[0];
  // 有未过期缓存直接复用，省去重新授权
  loadCachedOAuthToken();
};

const handleRepoBlur = () => handleRepoChange();

// ── OAuth 授权 ──────────────────────────────────────────
const handleAuthorize = () => {
  const base = extractBase(deployForm.gitlab_repo);
  const clientId = deployForm.gitlab_client_id.trim();
  if (!base) { ElMessage.warning('请先填写有效的 GitLab 仓库地址'); return; }
  if (!clientId) { ElMessage.warning('请填写 Client ID'); return; }

  const saved = loadRememberedForm<OAuthStoredToken & Record<string, unknown>>(`${TOKEN_STORAGE_KEY}.${base}`);
  const token = saved.data as Partial<OAuthStoredToken>;
  const match = token?.base_url === base && token?.client_id === clientId ? (token as OAuthStoredToken) : undefined;

  // 有效缓存直接复用
  if (match && Date.now() < match.expires_at - 5000) {
    pagesAccessToken.value = match.access_token;
    fetchBranches();
    return;
  }

  // 尝试 refresh_token 静默刷新
  if (match?.refresh_token) {
    oauthLoading.value = true;
    const params = toFormUrlEncoded({
      client_id: clientId,
      grant_type: 'refresh_token',
      refresh_token: match.refresh_token,
    } as unknown as Record<string, string | number | boolean>);
    (request as any)
      .post(`${base}/oauth/token`, params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', token: '' },
        transformResponse: [(data: any) => {
          try { return { code: 200, data: typeof data === 'string' ? JSON.parse(data) : data }; }
          catch { return { code: 200, data }; }
        }],
      })
      .then((data: OAuthTokenResponse) => {
        storeToken(base, clientId, data);
        pagesAccessToken.value = data.access_token;
        fetchBranches();
      })
      .catch(() => openOAuthBrowser(base, clientId))
      .finally(() => { oauthLoading.value = false; });
    return;
  }

  openOAuthBrowser(base, clientId);
  oauthLoading.value = false;
};

const openOAuthBrowser = (base: string, clientId: string) => {
  const authUrl = new URL(`${base}/oauth/authorize`);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', 'fastops://oauth/gitlab');
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('state', Math.random().toString(36).substring(2));
  authUrl.searchParams.set('scope', 'api');
  if (window.electronAPI?.openExternal) {
    window.electronAPI.openExternal(authUrl.toString());
  } else {
    ElMessage.error('需要在 Electron 环境中运行');
  }
};

// ── Deep Link 回调（与 projectV2 共用同一事件） ──────────
const handleDeepLink = (payload: DeepLinkPayload) => {
  // 对话框未显示或不是 Pages 部署时不处理，避免与 projectV2 冲突
  if (!deployVisible.value || deployForm.deployType !== 'pages') return;
  if (payload.path !== 'oauth/gitlab') return;
  const code = payload.query?.code;
  if (!code) return;
  const base = extractBase(deployForm.gitlab_repo);
  const clientId = deployForm.gitlab_client_id.trim();
  if (!base || !clientId) return;

  oauthLoading.value = true;
  const params = toFormUrlEncoded({
    client_id: clientId,
    code,
    grant_type: 'authorization_code',
    redirect_uri: 'fastops://oauth/gitlab',
  } as unknown as Record<string, string | number | boolean>);
  (request as any)
    .post(`${base}/oauth/token`, params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', token: '' },
      transformResponse: [(data: any) => {
        try { return { code: 200, data: typeof data === 'string' ? JSON.parse(data) : data }; }
        catch { return { code: 200, data }; }
      }],
    })
    .then((data: OAuthTokenResponse) => {
      storeToken(base, clientId, data);
      pagesAccessToken.value = data.access_token;
      ElMessage.success('GitLab 授权成功');
      fetchBranches();
    })
    .catch(() => ElMessage.error('获取 access_token 失败'))
    .finally(() => { oauthLoading.value = false; });
};

const onDeepLinkEvent = (e: Event) =>
  handleDeepLink((e as CustomEvent<DeepLinkPayload>).detail);

onMounted(() => {
  window.addEventListener('fastops:deeplink', onDeepLinkEvent);
  if (window.__DEEPLINK_LAST__) {
    handleDeepLink(window.__DEEPLINK_LAST__);
    window.__DEEPLINK_LAST__ = undefined;
  }
});

onUnmounted(() => {
  window.removeEventListener('fastops:deeplink', onDeepLinkEvent);
});

// ── 清除授权 ────────────────────────────────────────────
const handleClearToken = () => {
  const base = extractBase(deployForm.gitlab_repo);
  if (base) {
    localStorage.removeItem(`${TOKEN_STORAGE_KEY}.${base}`);
  }
  pagesAccessToken.value = '';
  gitlabBranches.value = [];
};

// ── 拉取分支 ────────────────────────────────────────────
const fetchBranches = async () => {
  const repo = deployForm.gitlab_repo.trim();
  const token = pagesAccessToken.value;
  const base = extractBase(repo);
  if (!base || !repo || !token) {
    ElMessage.warning('请先完成 GitLab 授权');
    return;
  }
  let projectPath = '';
  try {
    projectPath = new URL(repo).pathname.replace(/^\//, '').replace(/\.git$/, '');
  } catch {
    ElMessage.warning('无法解析仓库地址');
    return;
  }
  branchLoading.value = true;
  try {
    const url = `${base}/api/v4/projects/${encodeURIComponent(projectPath)}/repository/branches`;
    const data = await gitlabGetJsonWithFallback<{ name: string }[]>(url, token, { per_page: 100 });
    gitlabBranches.value = data.map((b: { name: string }) => b.name);
    if (gitlabBranches.value.length && !deployForm.gitlab_branch) {
      deployForm.gitlab_branch = gitlabBranches.value.includes('main')
        ? 'main'
        : gitlabBranches.value[0];
    }
  } catch {
    ElMessage.error('拉取分支列表失败，请检查授权是否有效');
  } finally {
    branchLoading.value = false;
  }
};

// ====== 资源部署 ======
const resourceDrawerVisible = ref(false);
const resourceList = ref<any[]>([]);
const resourceListLoading = ref(false);
const resourceKeyword = ref('');
const resourcePage = ref(1);
const resourcePageSize = 15;
const resourceTotal = ref(0);

const distributeRegionList = ref<{ label: string; value: string }[]>([]);
const distributeRegionLoading = ref(false);

const loadResourceList = async () => {
  resourceListLoading.value = true;
  try {
    const res = await resourceSpaces.list({
      rs_name: resourceKeyword.value || undefined,
      page: resourcePage.value,
      pageSize: resourcePageSize,
    });
    const data = Array.isArray(res) ? res : (res?.list || res?.data || []);
    resourceList.value = data;
    resourceTotal.value = res?.total || data.length;
  } catch (e: any) {
    ElMessage.error(e?.message || '加载资源列表失败');
  } finally {
    resourceListLoading.value = false;
  }
};

const handleSelectResource = (row: any) => {
  deployForm.resource_id = row.rs_id;
  deployForm.resource_name = row.rs_name || row.rs_path;
  resourceDrawerVisible.value = false;
};

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

// 打开抽屉时自动加载第一页
const openResourceDrawer = () => {
  resourceKeyword.value = '';
  resourcePage.value = 1;
  resourceDrawerVisible.value = true;
  loadResourceList();
};

// watch drawer open
import { watch } from 'vue';
watch(resourceDrawerVisible, (val) => {
  if (val) {
    resourceKeyword.value = '';
    resourcePage.value = 1;
    loadResourceList();
  }
});

const handleDistributeAccountChange = async () => {
  deployForm.aws_region = '';
  distributeRegionList.value = [];
  if (!deployForm.aws_account_id) return;
  distributeRegionLoading.value = true;
  try {
    const res = await ec2instance.regionList(String(deployForm.aws_account_id));
    const regions = Array.isArray(res?.regions) ? res.regions : [];
    distributeRegionList.value = convertRegionsToOptions(regions);
  } catch {
    // 区域加载失败不阻断
  } finally {
    distributeRegionLoading.value = false;
  }
};

// ====== 删除 ======
const handleDelete = (item: any) => {
  ElMessageBox.confirm(`确定删除 Worker「${item.id}」吗？`, '删除确认', {
    type: 'warning',
    confirmButtonText: '删除',
    confirmButtonClass: 'el-button--danger',
  }).then(async () => {
    try {
      await cfWorker.delete(Number(selectedAccountId.value), item.id, true);
      ElMessage.success('已删除');
      loadWorkers();
    } catch (e: any) {
      ElMessage.error(e?.message || '删除失败');
    }
  }).catch(() => {});
};
</script>

<style scoped lang="scss">
.workers-page {
  padding: 20px 24px;
  min-height: 100%;
  background: #f5f7fa;
}

.page-header {
  margin-bottom: 24px;

  .page-title {
    display: flex;
    align-items: center;
    gap: 14px;

    .cf-icon {
      font-size: 36px;
      color: #f48120;
      line-height: 1;
    }

    h2 {
      margin: 0 0 4px;
      font-size: 22px;
      font-weight: 700;
      color: #1a1a1a;
    }

    .subtitle {
      margin: 0;
      font-size: 13px;
      color: #606266;
    }
  }
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  gap: 12px;
  flex-wrap: wrap;

  .toolbar-left,
  .toolbar-right {
    display: flex;
    align-items: center;
    gap: 10px;
  }
}

.empty-hint {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 260px;
}

.worker-list {
  min-height: 100px;
}

.worker-card {
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  margin-bottom: 12px;
  overflow: hidden;
  transition: box-shadow 0.2s;

  &:hover {
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  }

  .worker-card-main {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 16px 20px;
  }

  .worker-icon {
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    background: #fff4e8;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;

    .cf-icon.small {
      font-size: 20px;
      color: #f48120;
    }
  }

  .worker-info {
    flex: 1;
    min-width: 0;

    .worker-name {
      font-size: 15px;
      font-weight: 600;
      color: #1a1a1a;
      margin-bottom: 4px;
    }

    .worker-url {
      font-size: 12px;

      .url-link {
        color: #409eff;
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }
  }

  .worker-meta {
    flex-shrink: 0;

    .meta-time {
      font-size: 12px;
      color: #909399;
    }
  }

  .worker-actions {
    flex-shrink: 0;
    display: flex;
    gap: 4px;
  }

  .worker-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 20px;
    background: #fafafa;
    border-top: 1px solid #f0f0f0;

    .footer-deploy {
      font-size: 12px;
      color: #409eff;
      cursor: pointer;

      &:hover {
        text-decoration: underline;
      }
    }

    .footer-metrics {
      display: flex;
      gap: 16px;

      .metric-item {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 12px;
        color: #606266;

        .el-icon {
          font-size: 12px;
          color: #909399;
        }
      }
    }
  }
}

.list-footer {
  font-size: 12px;
  color: #909399;
  padding: 8px 0;
  text-align: center;
}

// 详情对话框
.dialog-loading {
  padding: 20px;
}

.worker-detail {
  .detail-desc {
    margin-bottom: 20px;
  }

  .script-section {
    .script-title {
      font-size: 14px;
      font-weight: 600;
      color: #303133;
      margin-bottom: 8px;
    }
  }
}

.script-editor {
  :deep(textarea) {
    font-family: 'Consolas', 'Monaco', monospace;
    font-size: 12px;
    line-height: 1.6;
  }
}

.form-hint {
  margin-left: 10px;
  font-size: 12px;
  color: #909399;
}

.advanced-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  color: #409eff;
  font-size: 13px;
  user-select: none;

  &:hover {
    opacity: 0.8;
  }

  .toggle-arrow {
    transition: transform 0.2s;

    &.expanded {
      transform: rotate(180deg);
    }
  }
}

.oauth-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.branch-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.url-link {
  color: #409eff;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}

.resource-select-row {
  display: flex;
  gap: 8px;
  width: 100%;
}

.resource-drawer-body {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 12px;
  padding: 4px 0;

  .resource-search-bar {
    flex-shrink: 0;
  }

  .resource-pagination {
    flex-shrink: 0;
    display: flex;
    justify-content: flex-end;
    padding-top: 8px;
  }
}

.form-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}
</style>
