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

        <!-- 名称：resource 和 pages 类型填 Pages 项目名，worker 类型填 Worker 名称 -->
        <el-form-item :label="deployForm.deployType === 'worker' ? 'Worker 名称' : 'Pages 项目名'" required>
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

          <!-- GitLab 授权 -->
          <el-form-item label="GitLab 授权">
            <GitLabAuthPanel
              :gitlab-url="pagesGitlabBase"
              :visible="deployVisible && deployForm.deployType === 'pages'"
              v-model="pagesAccessToken"
              v-model:client-id="deployForm.gitlab_client_id"
              @authorized="onPagesAuthorized"
            />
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
    <ResourcePickerDrawer
      v-model="resourceDrawerVisible"
      @select="handleSelectResource"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, Refresh, Key, Connection, Calendar, ArrowDown } from '@element-plus/icons-vue';
import { cfWorker } from '@/api/index';
import SelectAccount from '@/components/selectAccount/index.vue';
import selectAwsAccount from '@/components/selectAwsAccount/index.vue';
import ResourcePickerDrawer from '@/components/ResourcePickerDrawer/index.vue';
import GitLabAuthPanel from '@/components/GitLabAuthPanel/index.vue';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';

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
  resource_path: '',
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
  deployForm.resource_path = '';
  pagesAccessToken.value = '';
  gitlabBranches.value = [];
  advancedExpanded.value = false;
  deployVisible.value = true;
};

const handleDeploy = async () => {
  if (deployForm.deployType === 'resource') {
    if (!deployForm.worker_id.trim()) { ElMessage.warning('请输入 Pages 项目名'); return; }
    if (!deployForm.resource_path) { ElMessage.warning('请选择资源'); return; }
    deployLoading.value = true;
    try {
      await cfWorker.deploy({
        account_id: Number(selectedAccountId.value),
        worker_name: deployForm.worker_id,
        force_update: deployForm.force_update,
        pages: { resource_url: deployForm.resource_path } as any,
      });
      ElMessage.success('资源部署成功');
      deployVisible.value = false;
      loadWorkers();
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
const pagesAccessToken = ref('');
const branchLoading = ref(false);
const gitlabBranches = ref<string[]>([]);

// 由仓库地址提取 GitLab 实例根地址，传给 GitLabAuthPanel
const pagesGitlabBase = computed(() => {
  try { return new URL(deployForm.gitlab_repo.trim()).origin; } catch { return ''; }
});

// 仓库地址变化：GitLabAuthPanel 会自动检测 gitlabUrl 变化并尝试加载缓存 token
const handleRepoChange = () => { /* no-op，由 GitLabAuthPanel 自动处理 */ };
const handleRepoBlur = () => { /* no-op */ };

// 授权成功后拉取分支
const onPagesAuthorized = (token: string) => {
  pagesAccessToken.value = token;
  fetchBranches();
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

const handleSelectResource = (row: any) => {
  deployForm.resource_id = row.rs_id;
  deployForm.resource_name = row.rs_name || row.rs_path;
  deployForm.resource_path = row.rs_path || '';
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
