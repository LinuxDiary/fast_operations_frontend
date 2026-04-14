<template>
  <div class="amplify-page">

    <!-- 应用列表视图 -->
    <template v-if="!currentApp">
      <!-- 顶部 -->
      <div class="page-header">
        <div class="header-brand">
          <span class="amplify-logo">Amplify</span>
        </div>
        <div class="header-actions">
          <el-button
            :loading="listLoading"
            @click="loadApps"
            :disabled="!baseParams.aws_account_id || !baseParams.region"
          >
            <el-icon><Refresh /></el-icon>
          </el-button>
          <el-button
            type="primary"
            :disabled="!baseParams.aws_account_id || !baseParams.region"
            @click="openCreateDialog"
          >
            新建应用程序
          </el-button>
        </div>
      </div>

      <!-- 账号/区域选择栏 -->
      <div class="filter-bar">
        <el-form :inline="true" :model="baseParams">
          <el-form-item label="AWS 账号">
            <selectAwsAccount
              v-model:objValue="baseParams.aws_account_id"
              placeholder="请选择 AWS 账号"
              accountType="aws"
              style="width: 240px"
              @change="handleAccountChange"
            />
          </el-form-item>
          <el-form-item label="区域" v-if="baseParams.aws_account_id">
            <el-select
              v-model="baseParams.region"
              placeholder="请选择区域"
              style="width: 200px"
              :loading="regionLoading"
              filterable
              @change="loadApps"
            >
              <el-option
                v-for="r in regionList"
                :key="r.value"
                :label="r.label"
                :value="r.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-input
              v-model="appKeyword"
              placeholder="搜索..."
              clearable
              style="width: 200px"
            >
              <template #prefix><el-icon><Search /></el-icon></template>
            </el-input>
          </el-form-item>
        </el-form>
      </div>

      <!-- 应用表格 -->
      <div class="app-table-wrap" v-loading="listLoading">
        <div v-if="!baseParams.aws_account_id || !baseParams.region" class="empty-hint">
          <el-empty description="请选择 AWS 账号和区域" :image-size="80" />
        </div>
        <template v-else>
          <el-table
            :data="filteredApps"
            border
            stripe
            size="small"
            class="app-table"
            @row-click="openAppDetail"
          >
            <el-table-column label="应用程序名称" min-width="200">
              <template #default="{ row }">
                <span class="app-name-link">{{ row.name }}</span>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="140">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.defaultDomain)" size="small">
                  {{ getStatusLabel(row) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="生产分支" width="160">
              <template #default="{ row }">
                {{ row.productionBranch?.branchName || '-' }}
              </template>
            </el-table-column>
            <el-table-column label="已更新" width="160">
              <template #default="{ row }">
                {{ formatDate(row.updateTime) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="100" align="center">
              <template #default="{ row }">
                <el-button
                  size="small"
                  text
                  type="danger"
                  @click.stop="handleDeleteApp(row)"
                >删除</el-button>
              </template>
            </el-table-column>
          </el-table>

          <div v-if="filteredApps.length === 0 && !listLoading" class="empty-hint" style="padding: 40px 0">
            <el-empty description="暂无应用程序" :image-size="80">
              <el-button type="primary" @click="openCreateDialog">新建应用程序</el-button>
            </el-empty>
          </div>

          <div class="table-footer" v-if="filteredApps.length > 0">
            显示 {{ filteredApps.length }} / {{ appList.length }} 条
          </div>
        </template>
      </div>
    </template>

    <!-- 应用详情视图 -->
    <template v-else>
      <!-- 面包屑导航 -->
      <div class="detail-nav">
        <el-button text @click="currentApp = null" class="back-btn">
          <el-icon><ArrowLeft /></el-icon> 返回应用列表
        </el-button>
        <span class="nav-sep">/</span>
        <span class="nav-current">{{ currentApp.name }}</span>
      </div>

      <div class="detail-page">
        <!-- 常规设置卡片 -->
        <div class="detail-card">
          <div class="card-header">
            <span class="card-title">常规设置</span>
            <el-button size="small" @click="openEditDialog">
              <el-icon><Edit /></el-icon> 编辑
            </el-button>
          </div>

          <div class="settings-grid">
            <div class="setting-item">
              <div class="setting-label">应用程序名称</div>
              <div class="setting-value">{{ currentApp.name }}</div>
            </div>
            <div class="setting-item">
              <div class="setting-label">平台</div>
              <div class="setting-value">{{ currentApp.platform || '-' }}</div>
            </div>
            <div class="setting-item">
              <div class="setting-label">客户分支 URL</div>
              <div class="setting-value">
                <a
                  v-if="currentApp.defaultDomain"
                  :href="`https://${currentApp.productionBranch?.branchName ? currentApp.productionBranch.branchName + '.' : ''}${currentApp.defaultDomain}`"
                  target="_blank"
                  class="url-link"
                >
                  https://{{ currentApp.productionBranch?.branchName ? currentApp.productionBranch.branchName + '.' : '' }}{{ currentApp.defaultDomain }}
                </a>
                <span v-else>-</span>
              </div>
            </div>
            <div class="setting-item">
              <div class="setting-label">应用程序 ARN</div>
              <div class="setting-value arn-value">{{ currentApp.appArn || '-' }}</div>
            </div>
            <div class="setting-item">
              <div class="setting-label">创建时间</div>
              <div class="setting-value">{{ formatDate(currentApp.createTime) }}</div>
            </div>
            <div class="setting-item">
              <div class="setting-label">状态</div>
              <div class="setting-value">
                <el-tag size="small" :type="getStatusType(currentApp.defaultDomain)">
                  {{ getStatusLabel(currentApp) }}
                </el-tag>
              </div>
            </div>
            <div class="setting-item">
              <div class="setting-label">更新时间</div>
              <div class="setting-value">{{ formatDate(currentApp.updateTime) }}</div>
            </div>
            <div class="setting-item" v-if="currentApp.description">
              <div class="setting-label">描述</div>
              <div class="setting-value">{{ currentApp.description || '-' }}</div>
            </div>
          </div>
        </div>

        <!-- 分支列表卡片 -->
        <div class="detail-card">
          <div class="card-header">
            <span class="card-title">分支</span>
            <el-button size="small" type="primary" @click="openCreateBranchDialog">
              添加分支
            </el-button>
          </div>
          <el-table
            :data="branchList"
            v-loading="branchLoading"
            size="small"
            border
          >
            <el-table-column prop="branchName" label="分支名称" min-width="160" />
            <el-table-column label="访问地址" min-width="220">
              <template #default="{ row }">
                <a
                  v-if="currentApp?.defaultDomain"
                  :href="`https://${row.branchName}.${currentApp.defaultDomain}`"
                  target="_blank"
                  class="url-link"
                  style="font-size: 12px"
                >https://{{ row.branchName }}.{{ currentApp.defaultDomain }}</a>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="阶段" width="120">
              <template #default="{ row }">
                <el-tag size="small" :type="row.stage === 'PRODUCTION' ? 'success' : 'info'">
                  {{ row.stage || '-' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="framework" label="框架" width="120" />
            <el-table-column label="自动构建" width="100" align="center">
              <template #default="{ row }">
                <el-tag size="small" :type="row.enableAutoBuild ? 'success' : 'info'">
                  {{ row.enableAutoBuild ? '已启用' : '禁用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="更新时间" width="160">
              <template #default="{ row }">{{ formatDate(row.updateTime) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="80" align="center">
              <template #default="{ row }">
                <el-button size="small" text type="danger" @click="handleDeleteBranch(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <!-- 危险区域：删除应用 -->
        <div class="detail-card danger-card">
          <div class="card-header">
            <span class="card-title">删除应用程序</span>
          </div>
          <div class="danger-body">
            <p class="danger-desc">应用程序一旦被删除，将无法恢复。</p>
            <el-button type="danger" plain @click="handleDeleteApp(currentApp)">
              <el-icon><Delete /></el-icon> 删除应用程序
            </el-button>
          </div>
        </div>
      </div>
    </template>

    <!-- 新建应用对话框 -->
    <el-dialog
      v-model="createAppVisible"
      title="新建应用程序"
      width="660px"
      :close-on-click-modal="false"
    >
      <el-form :model="createAppForm" label-width="130px" size="default">
        <el-form-item label="应用名称" required>
          <el-input v-model="createAppForm.name" placeholder="请输入应用名称" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="createAppForm.description" type="textarea" :rows="2" placeholder="可选" />
        </el-form-item>
        <el-form-item label="平台">
          <el-select v-model="createAppForm.platform" style="width: 100%">
            <el-option label="WEB" value="WEB" />
            <el-option label="WEB_COMPUTE" value="WEB_COMPUTE" />
            <el-option label="WEB_DYNAMIC" value="WEB_DYNAMIC" />
          </el-select>
        </el-form-item>

        <!-- 部署方式选择 -->
        <el-form-item label="部署方式" required>
          <el-radio-group v-model="createAppForm.deployMode" @change="handleDeployModeChange">
            <el-radio-button value="zip">上传 ZIP</el-radio-button>
            <el-radio-button value="s3">Amazon S3</el-radio-button>
            <el-radio-button value="url">任何 URL</el-radio-button>
            <el-radio-button value="gitlab">GitLab 授权</el-radio-button>
            <el-radio-button value="resource">资源部署</el-radio-button>
          </el-radio-group>
        </el-form-item>

        <!-- ZIP 上传 -->
        <template v-if="createAppForm.deployMode === 'zip'">
          <el-form-item label="ZIP 文件" required>
            <el-upload
              ref="zipUploadRef"
              :auto-upload="false"
              :limit="1"
              accept=".zip"
              :on-change="(f: any) => { createAppForm.zipFile = f.raw }"
              :on-remove="() => { createAppForm.zipFile = null }"
            >
              <el-button>选择文件</el-button>
              <template #tip>
                <div class="form-tip">仅支持 .zip 格式</div>
              </template>
            </el-upload>
          </el-form-item>
        </template>

        <!-- Amazon S3 -->
        <template v-if="createAppForm.deployMode === 's3'">
          <el-form-item label="S3 路径" required>
            <el-input v-model="createAppForm.deploy_s3" placeholder="s3://your-bucket/prefix/" />
            <div class="form-tip">格式：s3://bucket-name/prefix/</div>
          </el-form-item>
        </template>

        <!-- 任何 URL -->
        <template v-if="createAppForm.deployMode === 'url'">
          <el-form-item label="源 URL" required>
            <el-input v-model="createAppForm.deploy_url" placeholder="https://example.com/archive.zip" />
            <div class="form-tip">公开可访问的 zip 包 URL</div>
          </el-form-item>
        </template>

        <!-- GitLab 授权 -->
        <template v-if="createAppForm.deployMode === 'gitlab'">
          <el-form-item label="GitLab 仓库" required>
            <el-input
              v-model="createAppForm.gitlab_repo"
              placeholder="https://gitlab.com/user/repo.git"
              @change="handleGitlabRepoChange"
              @blur="handleGitlabRepoChange"
            />
          </el-form-item>
          <el-form-item label="Client ID" required>
            <el-select
              v-model="createAppForm.gitlab_client_id"
              filterable
              allow-create
              default-first-option
              placeholder="GitLab OAuth Application Client ID"
              style="width: 100%"
            >
              <el-option v-for="id in glCachedClientIds" :key="id" :label="id" :value="id" />
            </el-select>
          </el-form-item>
          <el-form-item label="授权状态">
            <div class="oauth-row">
              <el-tag v-if="glAccessToken" type="success">
                <el-icon><Check /></el-icon> 已授权
              </el-tag>
              <el-button
                :type="glAccessToken ? 'default' : 'primary'"
                :loading="glOauthLoading"
                @click="handleGitlabAuthorize"
              >{{ glAccessToken ? '重新授权' : '授权 GitLab' }}</el-button>
              <el-button v-if="glAccessToken" plain @click="handleGitlabClearToken">清除授权</el-button>
            </div>
          </el-form-item>
          <el-form-item label="分支">
            <div class="branch-row">
              <el-select
                v-model="createAppForm.gitlab_branch"
                filterable
                allow-create
                default-first-option
                placeholder="请先完成授权"
                style="flex: 1"
                :loading="glBranchLoading"
              >
                <el-option v-for="b in glBranches" :key="b" :label="b" :value="b" />
              </el-select>
              <el-button
                :loading="glBranchLoading"
                :disabled="!glAccessToken || !createAppForm.gitlab_repo"
                size="small"
                @click="fetchGitlabBranches"
              >
                <el-icon><Refresh /></el-icon>
              </el-button>
            </div>
          </el-form-item>
        </template>

        <!-- 资源部署 -->
        <template v-if="createAppForm.deployMode === 'resource'">
          <el-form-item label="资源" required>
            <div class="resource-select-row">
              <el-input
                :value="createAppForm.resource_name || createAppForm.resource_id"
                placeholder="请选择资源"
                readonly
                style="flex: 1"
              />
              <el-button @click="ampResourceDrawerVisible = true">选择资源</el-button>
            </div>
          </el-form-item>
          <el-form-item label="访问口令">
            <el-input
              v-model="createAppForm.distribute_password"
              placeholder="6位字母数字（可选）"
              maxlength="6"
              show-word-limit
            />
            <div class="form-tip">留空则无口令限制</div>
          </el-form-item>
          <el-form-item label="有效期（秒）">
            <el-input-number
              v-model="createAppForm.distribute_expiration"
              :min="60"
              :step="3600"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="阅后即焚">
            <el-switch v-model="createAppForm.distribute_burn_on_read" />
            <span class="form-tip" style="margin-left: 8px">访问一次后即失效</span>
          </el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="createAppVisible = false">取消</el-button>
        <el-button type="primary" :loading="createLoading" @click="handleCreateApp">创建</el-button>
      </template>
    </el-dialog>

    <!-- 资源选择抽屉 -->
    <el-drawer
      v-model="ampResourceDrawerVisible"
      title="选择资源"
      direction="rtl"
      size="600px"
      :close-on-click-modal="false"
    >
      <div class="resource-drawer-body">
        <div class="resource-search-bar">
          <el-input
            v-model="ampResourceKeyword"
            placeholder="搜索资源名称..."
            clearable
            @input="loadAmpResourceList"
          >
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
        </div>
        <el-table
          :data="ampResourceList"
          v-loading="ampResourceListLoading"
          size="small"
          border
          highlight-current-row
          @row-click="handleSelectAmpResource"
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
              {{ row.rs_size ? formatAmpFileSize(row.rs_size) : '-' }}
            </template>
          </el-table-column>
        </el-table>
        <div class="resource-pagination">
          <el-pagination
            v-model:current-page="ampResourcePage"
            :page-size="ampResourcePageSize"
            :total="ampResourceTotal"
            layout="prev, pager, next"
            small
            @current-change="loadAmpResourceList"
          />
        </div>
      </div>
    </el-drawer>

    <!-- 编辑应用对话框 -->
    <el-dialog
      v-model="editAppVisible"
      title="编辑应用程序"
      width="580px"
      :close-on-click-modal="false"
    >
      <el-form :model="editAppForm" label-width="120px" size="default">
        <el-form-item label="应用名称">
          <el-input v-model="editAppForm.name" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="editAppForm.description" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="平台">
          <el-select v-model="editAppForm.platform" style="width: 100%">
            <el-option label="WEB" value="WEB" />
            <el-option label="WEB_COMPUTE" value="WEB_COMPUTE" />
            <el-option label="WEB_DYNAMIC" value="WEB_DYNAMIC" />
          </el-select>
        </el-form-item>
        <el-form-item label="自动构建">
          <el-switch v-model="editAppForm.enableBranchAutoBuild" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editAppVisible = false">取消</el-button>
        <el-button type="primary" :loading="editLoading" @click="handleEditApp">保存</el-button>
      </template>
    </el-dialog>

    <!-- 新建分支对话框 -->
    <el-dialog
      v-model="createBranchVisible"
      title="添加分支"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="createBranchForm" label-width="110px" size="default">
        <el-form-item label="分支名称" required>
          <el-input v-model="createBranchForm.branchName" placeholder="例如: main" />
        </el-form-item>
        <el-form-item label="阶段">
          <el-select v-model="createBranchForm.stage" style="width: 100%">
            <el-option label="PRODUCTION" value="PRODUCTION" />
            <el-option label="BETA" value="BETA" />
            <el-option label="DEVELOPMENT" value="DEVELOPMENT" />
            <el-option label="EXPERIMENTAL" value="EXPERIMENTAL" />
            <el-option label="PULL_REQUEST" value="PULL_REQUEST" />
          </el-select>
        </el-form-item>
        <el-form-item label="框架">
          <el-input v-model="createBranchForm.framework" placeholder="例如: React" />
        </el-form-item>
        <el-form-item label="自动构建">
          <el-switch v-model="createBranchForm.enableAutoBuild" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createBranchVisible = false">取消</el-button>
        <el-button type="primary" :loading="branchCreateLoading" @click="handleCreateBranch">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, Refresh, ArrowLeft, Edit, Delete, Check } from '@element-plus/icons-vue';
import { amplify, ec2instance, resourceSpaces } from '@/api/index';
import selectAwsAccount from '@/components/selectAwsAccount/index.vue';
import { convertRegionsToOptions } from '@renderer/utils/aws-regions';
import { loadRememberedForm, saveRememberedForm } from '@/utils/persist';
import { toFormUrlEncoded } from '@/utils/form';
import request from '@/api/request';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';
import type { OAuthTokenResponse, OAuthStoredToken } from '@/types/oauth';
import type { DeepLinkPayload } from '@/types/deeplink';

// ====== 账号/区域 ======
const baseParams = reactive<{ aws_account_id: number | string; region: string }>({
  aws_account_id: '',
  region: '',
});
const regionList = ref<{ label: string; value: string }[]>([]);
const regionLoading = ref(false);

const handleAccountChange = async () => {
  baseParams.region = '';
  regionList.value = [];
  appList.value = [];
  currentApp.value = null;
  if (!baseParams.aws_account_id) return;
  regionLoading.value = true;
  try {
    const res = await ec2instance.regionList(String(baseParams.aws_account_id));
    // res.regions 可能为 undefined（账号无权限或接口异常），加容错保护
    const regions = Array.isArray(res?.regions) ? res.regions : [];
    regionList.value = convertRegionsToOptions(regions);
  } catch (e: any) {
    ElMessage.error(e?.message || '获取区域列表失败');
  } finally {
    regionLoading.value = false;
  }
};

// ====== 应用列表 ======
const listLoading = ref(false);
const appList = ref<any[]>([]);
const appKeyword = ref('');
const currentApp = ref<any>(null);

const filteredApps = computed(() => {
  const kw = appKeyword.value.trim().toLowerCase();
  if (!kw) return appList.value;
  return appList.value.filter(a => (a.name || '').toLowerCase().includes(kw));
});

const loadApps = async () => {
  if (!baseParams.aws_account_id || !baseParams.region) return;
  listLoading.value = true;
  try {
    const res = await amplify.listApps({
      aws_account_id: Number(baseParams.aws_account_id),
      region: baseParams.region,
      maxResults: 100,
    });
    appList.value = Array.isArray(res?.list) ? res.list : [];
  } catch (e: any) {
    ElMessage.error(e?.message || '加载应用列表失败');
  } finally {
    listLoading.value = false;
  }
};

const getStatusType = (domain: string) => (domain ? 'success' : 'info');
const getStatusLabel = (row: any) => {
  if (row.productionBranch?.status) return row.productionBranch.status;
  return row.defaultDomain ? '可用' : '待配置';
};

const formatDate = (ts: string | number | undefined) => {
  if (!ts) return '-';
  try {
    return new Date(ts).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return String(ts);
  }
};

// ====== 应用详情 ======
const branchList = ref<any[]>([]);
const branchLoading = ref(false);

const openAppDetail = async (row: any) => {
  currentApp.value = row;
  loadBranches(row);
};

const loadBranches = async (app: any) => {
  branchLoading.value = true;
  branchList.value = [];
  try {
    const res = await amplify.listBranches({
      aws_account_id: Number(baseParams.aws_account_id),
      region: baseParams.region,
      appId: app.appId,
    });
    branchList.value = Array.isArray(res?.list) ? res.list : Array.isArray(res?.branches) ? res.branches : [];
  } catch {
    // 加载失败不阻断详情展示
  } finally {
    branchLoading.value = false;
  }
};

// ====== 新建应用 ======
const createAppVisible = ref(false);
const createLoading = ref(false);
const zipUploadRef = ref();
const createAppForm = reactive({
  name: '',
  description: '',
  platform: 'WEB',
  deployMode: 'zip' as 'zip' | 's3' | 'url' | 'gitlab' | 'resource',
  // ZIP
  zipFile: null as File | null,
  // S3
  deploy_s3: '',
  // URL
  deploy_url: '',
  // GitLab
  gitlab_repo: '',
  gitlab_branch: 'main',
  gitlab_client_id: '',
  // 资源部署
  resource_id: '',
  resource_name: '',
  distribute_password: '',
  distribute_expiration: 3600,
  distribute_burn_on_read: false,
});

const handleDeployModeChange = () => {
  // 切换模式时清空 GitLab OAuth 状态
  if (createAppForm.deployMode !== 'gitlab') {
    glAccessToken.value = '';
    glBranches.value = [];
  }
};

const openCreateDialog = () => {
  Object.assign(createAppForm, {
    name: '', description: '', platform: 'WEB',
    deployMode: 'zip', zipFile: null,
    deploy_s3: '', deploy_url: '',
    gitlab_repo: '', gitlab_branch: 'main', gitlab_client_id: '',
    resource_id: '', resource_name: '',
    distribute_password: '', distribute_expiration: 3600, distribute_burn_on_read: false,
  });
  glAccessToken.value = '';
  glBranches.value = [];
  glCachedClientIds.value = [];
  zipUploadRef.value?.clearFiles?.();
  createAppVisible.value = true;
};

const handleCreateApp = async () => {
  // 资源部署模式独立处理，不需要 Amplify 应用名
  if (createAppForm.deployMode === 'resource') {
    if (!createAppForm.resource_id) { ElMessage.warning('请选择资源'); return; }
    createLoading.value = true;
    try {
      const res = await resourceSpaces.distribute({
        resourceId: createAppForm.resource_id,
        awsAccountId: Number(baseParams.aws_account_id),
        region: baseParams.region,
        password: createAppForm.distribute_password || undefined,
        expiration: createAppForm.distribute_expiration,
        burnOnRead: createAppForm.distribute_burn_on_read,
      });
      ElMessage.success('资源部署成功');
      if (res?.url) {
        ElMessageBox.alert(res.url, '分发地址', {
          confirmButtonText: '复制',
          callback: () => {
            navigator.clipboard.writeText(res.url).then(() => ElMessage.success('已复制'));
          },
        });
      }
      createAppVisible.value = false;
    } catch (e: any) {
      ElMessage.error(e?.message || '资源部署失败');
    } finally {
      createLoading.value = false;
    }
    return;
  }

  if (!createAppForm.name.trim()) { ElMessage.warning('请输入应用名称'); return; }
  if (createAppForm.deployMode === 'zip' && !createAppForm.zipFile) {
    ElMessage.warning('请选择 ZIP 文件'); return;
  }
  if (createAppForm.deployMode === 's3' && !createAppForm.deploy_s3.trim()) {
    ElMessage.warning('请输入 S3 路径'); return;
  }
  if (createAppForm.deployMode === 'url' && !createAppForm.deploy_url.trim()) {
    ElMessage.warning('请输入源 URL'); return;
  }
  if (createAppForm.deployMode === 'gitlab') {
    if (!createAppForm.gitlab_repo.trim()) { ElMessage.warning('请输入 GitLab 仓库地址'); return; }
    if (!glAccessToken.value) { ElMessage.warning('请先完成 GitLab 授权'); return; }
  }
  createLoading.value = true;
  try {
    let payload: any;
    const base = {
      aws_account_id: Number(baseParams.aws_account_id),
      region: baseParams.region,
      name: createAppForm.name,
      description: createAppForm.description || undefined,
      platform: createAppForm.platform,
    };
    if (createAppForm.deployMode === 'zip') {
      // ZIP 模式用 FormData，后端 @ApiConsumes('multipart/form-data')
      const fd = new FormData();
      Object.entries(base).forEach(([k, v]) => { if (v !== undefined) fd.append(k, String(v)); });
      fd.append('file', createAppForm.zipFile!);
      payload = fd;
    } else if (createAppForm.deployMode === 's3') {
      payload = { ...base, deploy_s3: createAppForm.deploy_s3 };
    } else if (createAppForm.deployMode === 'url') {
      payload = { ...base, deploy_url: createAppForm.deploy_url };
    } else {
      payload = {
        ...base,
        deploy_gitlab: {
          gitlab_repo: createAppForm.gitlab_repo,
          gitlab_branch: createAppForm.gitlab_branch || 'main',
          gitlab_token: glAccessToken.value,
        },
      };
    }
    await amplify.createApp(payload);
    ElMessage.success('应用创建成功');
    createAppVisible.value = false;
    loadApps();
  } catch (e: any) {
    ElMessage.error(e?.message || '创建失败');
  } finally {
    createLoading.value = false;
  }
};

// ====== 资源部署（Amplify 新建应用资源模式） ======
const ampResourceDrawerVisible = ref(false);
const ampResourceList = ref<any[]>([]);
const ampResourceListLoading = ref(false);
const ampResourceKeyword = ref('');
const ampResourcePage = ref(1);
const ampResourcePageSize = 15;
const ampResourceTotal = ref(0);

const loadAmpResourceList = async () => {
  ampResourceListLoading.value = true;
  try {
    const res = await resourceSpaces.list({
      rs_name: ampResourceKeyword.value || undefined,
      page: ampResourcePage.value,
      pageSize: ampResourcePageSize,
    });
    const data = Array.isArray(res) ? res : (res?.list || res?.data || []);
    ampResourceList.value = data;
    ampResourceTotal.value = res?.total || data.length;
  } catch (e: any) {
    ElMessage.error(e?.message || '加载资源列表失败');
  } finally {
    ampResourceListLoading.value = false;
  }
};

const handleSelectAmpResource = (row: any) => {
  createAppForm.resource_id = row.rs_id;
  createAppForm.resource_name = row.rs_name || row.rs_path;
  ampResourceDrawerVisible.value = false;
};

const formatAmpFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

watch(ampResourceDrawerVisible, (val) => {
  if (val) {
    ampResourceKeyword.value = '';
    ampResourcePage.value = 1;
    loadAmpResourceList();
  }
});

// ====== GitLab OAuth（新建应用 GitLab 模式，复用 projectV2 Token 缓存） ======
const TOKEN_STORAGE_KEY = 'projectV2.gitlabToken';
const CLIENT_IDS_KEY = 'projectV2.clientIds';

const glAccessToken = ref('');
const glOauthLoading = ref(false);
const glBranchLoading = ref(false);
const glBranches = ref<string[]>([]);
const glCachedClientIds = ref<string[]>([]);

const glExtractBase = (repo: string): string => {
  try { return new URL(repo.trim()).origin; } catch { return ''; }
};

function glLoadClientIds(base: string): string[] {
  try {
    const raw = localStorage.getItem(`${CLIENT_IDS_KEY}.${encodeURIComponent(base)}`);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function glSaveClientId(base: string, clientId: string) {
  if (!base || !clientId) return;
  const ids = glLoadClientIds(base).filter(id => id !== clientId);
  ids.unshift(clientId);
  localStorage.setItem(`${CLIENT_IDS_KEY}.${encodeURIComponent(base)}`, JSON.stringify(ids.slice(0, 10)));
}

// 仓库地址变化：加载 Client ID 历史 + 检测缓存 Token
const handleGitlabRepoChange = () => {
  const base = glExtractBase(createAppForm.gitlab_repo);
  if (!base) return;
  const ids = glLoadClientIds(base);
  glCachedClientIds.value = ids;
  if (ids.length && !createAppForm.gitlab_client_id) createAppForm.gitlab_client_id = ids[0];
  // 有未过期缓存直接复用
  const saved = loadRememberedForm<OAuthStoredToken & Record<string, unknown>>(`${TOKEN_STORAGE_KEY}.${base}`);
  const token = saved.data as Partial<OAuthStoredToken>;
  if (token?.access_token && token.expires_at && Date.now() < token.expires_at - 5000) {
    glAccessToken.value = token.access_token;
    if (!createAppForm.gitlab_client_id && token.client_id) createAppForm.gitlab_client_id = token.client_id;
    fetchGitlabBranches();
  }
};

const glStoreToken = (base: string, clientId: string, res: OAuthTokenResponse) => {
  const created = res.created_at ?? Math.floor(Date.now() / 1000);
  const stored: OAuthStoredToken = {
    base_url: base, client_id: clientId,
    access_token: res.access_token, token_type: res.token_type,
    expires_in: res.expires_in, created_at: created,
    expires_at: (created + res.expires_in) * 1000,
    refresh_token: res.refresh_token, scope: res.scope,
  };
  saveRememberedForm<OAuthStoredToken & Record<string, unknown>>(
    `${TOKEN_STORAGE_KEY}.${base}`, true, stored as any
  );
  glSaveClientId(base, clientId);
  glCachedClientIds.value = glLoadClientIds(base);
};

const handleGitlabAuthorize = () => {
  const base = glExtractBase(createAppForm.gitlab_repo);
  const clientId = createAppForm.gitlab_client_id.trim();
  if (!base) { ElMessage.warning('请先填写有效的 GitLab 仓库地址'); return; }
  if (!clientId) { ElMessage.warning('请填写 Client ID'); return; }

  const saved = loadRememberedForm<OAuthStoredToken & Record<string, unknown>>(`${TOKEN_STORAGE_KEY}.${base}`);
  const token = saved.data as Partial<OAuthStoredToken>;
  const match = token?.base_url === base && token?.client_id === clientId ? (token as OAuthStoredToken) : undefined;

  if (match && Date.now() < match.expires_at - 5000) {
    glAccessToken.value = match.access_token;
    fetchGitlabBranches();
    return;
  }

  if (match?.refresh_token) {
    glOauthLoading.value = true;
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
        glStoreToken(base, clientId, data);
        glAccessToken.value = data.access_token;
        fetchGitlabBranches();
      })
      .catch(() => glOpenOAuthBrowser(base, clientId))
      .finally(() => { glOauthLoading.value = false; });
    return;
  }

  glOpenOAuthBrowser(base, clientId);
};

const glOpenOAuthBrowser = (base: string, clientId: string) => {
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

const handleGitlabDeepLink = (payload: DeepLinkPayload) => {
  // 仅在新建对话框打开且处于 GitLab 模式时响应
  if (!createAppVisible.value || createAppForm.deployMode !== 'gitlab') return;
  if (payload.path !== 'oauth/gitlab') return;
  const code = payload.query?.code;
  if (!code) return;
  const base = glExtractBase(createAppForm.gitlab_repo);
  const clientId = createAppForm.gitlab_client_id.trim();
  if (!base || !clientId) return;

  glOauthLoading.value = true;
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
      glStoreToken(base, clientId, data);
      glAccessToken.value = data.access_token;
      ElMessage.success('GitLab 授权成功');
      fetchGitlabBranches();
    })
    .catch(() => ElMessage.error('获取 access_token 失败'))
    .finally(() => { glOauthLoading.value = false; });
};

const onGlDeepLinkEvent = (e: Event) =>
  handleGitlabDeepLink((e as CustomEvent<DeepLinkPayload>).detail);

onMounted(() => {
  window.addEventListener('fastops:deeplink', onGlDeepLinkEvent);
  if (window.__DEEPLINK_LAST__) {
    handleGitlabDeepLink(window.__DEEPLINK_LAST__);
    window.__DEEPLINK_LAST__ = undefined;
  }
});

onUnmounted(() => {
  window.removeEventListener('fastops:deeplink', onGlDeepLinkEvent);
});

const handleGitlabClearToken = () => {
  const base = glExtractBase(createAppForm.gitlab_repo);
  if (base) localStorage.removeItem(`${TOKEN_STORAGE_KEY}.${base}`);
  glAccessToken.value = '';
  glBranches.value = [];
};

const fetchGitlabBranches = async () => {
  const repo = createAppForm.gitlab_repo.trim();
  const base = glExtractBase(repo);
  if (!base || !repo || !glAccessToken.value) {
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
  glBranchLoading.value = true;
  try {
    const url = `${base}/api/v4/projects/${encodeURIComponent(projectPath)}/repository/branches`;
    const data = await gitlabGetJsonWithFallback<{ name: string }[]>(url, glAccessToken.value, { per_page: 100 });
    glBranches.value = data.map((b: { name: string }) => b.name);
    if (glBranches.value.length && !createAppForm.gitlab_branch) {
      createAppForm.gitlab_branch = glBranches.value.includes('main') ? 'main' : glBranches.value[0];
    }
  } catch {
    ElMessage.error('拉取分支列表失败，请检查授权是否有效');
  } finally {
    glBranchLoading.value = false;
  }
};

// ====== 编辑应用 ======
const editAppVisible = ref(false);
const editLoading = ref(false);
const editAppForm = reactive({
  name: '',
  description: '',
  platform: 'WEB',
  enableBranchAutoBuild: false,
});

const openEditDialog = () => {
  if (!currentApp.value) return;
  Object.assign(editAppForm, {
    name: currentApp.value.name || '',
    description: currentApp.value.description || '',
    platform: currentApp.value.platform || 'WEB',
    enableBranchAutoBuild: currentApp.value.enableBranchAutoBuild || false,
  });
  editAppVisible.value = true;
};

const handleEditApp = async () => {
  if (!currentApp.value) return;
  editLoading.value = true;
  try {
    const res = await amplify.updateApp({
      aws_account_id: Number(baseParams.aws_account_id),
      region: baseParams.region,
      appId: currentApp.value.appId,
      ...editAppForm,
    });
    ElMessage.success('更新成功');
    currentApp.value = { ...currentApp.value, ...res };
    editAppVisible.value = false;
    loadApps();
  } catch (e: any) {
    ElMessage.error(e?.message || '更新失败');
  } finally {
    editLoading.value = false;
  }
};

// ====== 删除应用 ======
const handleDeleteApp = (app: any) => {
  ElMessageBox.confirm(`确定删除应用程序「${app.name}」吗？删除后无法恢复。`, '删除确认', {
    type: 'warning',
    confirmButtonText: '删除',
    confirmButtonClass: 'el-button--danger',
  }).then(async () => {
    try {
      await amplify.deleteApp({
        aws_account_id: Number(baseParams.aws_account_id),
        region: baseParams.region,
        appId: app.appId,
      });
      ElMessage.success('已删除');
      if (currentApp.value?.appId === app.appId) {
        currentApp.value = null;
      }
      loadApps();
    } catch (e: any) {
      ElMessage.error(e?.message || '删除失败');
    }
  }).catch(() => {});
};

// ====== 新建分支 ======
const createBranchVisible = ref(false);
const branchCreateLoading = ref(false);
const createBranchForm = reactive({
  branchName: '',
  stage: 'PRODUCTION',
  framework: '',
  enableAutoBuild: false,
});

const openCreateBranchDialog = () => {
  Object.assign(createBranchForm, { branchName: '', stage: 'PRODUCTION', framework: '', enableAutoBuild: false });
  createBranchVisible.value = true;
};

const handleCreateBranch = async () => {
  if (!createBranchForm.branchName.trim()) {
    ElMessage.warning('请输入分支名称');
    return;
  }
  branchCreateLoading.value = true;
  try {
    await amplify.createBranch({
      aws_account_id: Number(baseParams.aws_account_id),
      region: baseParams.region,
      appId: currentApp.value.appId,
      ...createBranchForm,
    });
    ElMessage.success('分支创建成功');
    createBranchVisible.value = false;
    loadBranches(currentApp.value);
  } catch (e: any) {
    ElMessage.error(e?.message || '创建失败');
  } finally {
    branchCreateLoading.value = false;
  }
};

// ====== 删除分支 ======
const handleDeleteBranch = (branch: any) => {
  ElMessageBox.confirm(`确定删除分支「${branch.branchName}」吗？`, '删除确认', {
    type: 'warning',
    confirmButtonText: '删除',
    confirmButtonClass: 'el-button--danger',
  }).then(async () => {
    try {
      await amplify.deleteBranch({
        aws_account_id: Number(baseParams.aws_account_id),
        region: baseParams.region,
        appId: currentApp.value.appId,
        branchName: branch.branchName,
      });
      ElMessage.success('已删除');
      loadBranches(currentApp.value);
    } catch (e: any) {
      ElMessage.error(e?.message || '删除失败');
    }
  }).catch(() => {});
};
</script>

<style scoped lang="scss">
.amplify-page {
  padding: 20px 24px;
  min-height: 100%;
  background: #f5f7fa;
}

// 应用列表头部
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;

  .header-brand {
    .amplify-logo {
      font-size: 20px;
      font-weight: 800;
      color: #ff9900;
      letter-spacing: -0.5px;
    }
  }

  .header-actions {
    display: flex;
    gap: 10px;
  }
}

.filter-bar {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 12px 16px;
  margin-bottom: 16px;

  :deep(.el-form-item) {
    margin-bottom: 0;
  }
}

.app-table-wrap {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 16px;
  min-height: 200px;
}

.app-table {
  width: 100%;

  :deep(tr) {
    cursor: pointer;

    &:hover td {
      background: #f0f7ff !important;
    }
  }

  .app-name-link {
    color: #409eff;
    font-weight: 500;

    &:hover {
      text-decoration: underline;
    }
  }
}

.table-footer {
  font-size: 12px;
  color: #909399;
  padding: 10px 0 0;
  text-align: right;
}

.empty-hint {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 160px;
}

// 详情视图
.detail-nav {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;

  .back-btn {
    color: #409eff;
    padding: 0;
  }

  .nav-sep {
    color: #c0c4cc;
  }

  .nav-current {
    font-size: 14px;
    font-weight: 600;
    color: #303133;
  }
}

.detail-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-card {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  overflow: hidden;

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 20px;
    border-bottom: 1px solid #f0f0f0;

    .card-title {
      font-size: 15px;
      font-weight: 600;
      color: #303133;
    }
  }

  &.danger-card {
    border-color: #fde2e2;

    .card-header {
      background: #fff5f5;
      border-bottom-color: #fde2e2;

      .card-title {
        color: #f56c6c;
      }
    }
  }

  .danger-body {
    padding: 16px 20px;

    .danger-desc {
      margin: 0 0 14px;
      font-size: 13px;
      color: #606266;
    }
  }
}

.settings-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0;

  .setting-item {
    padding: 14px 20px;
    border-bottom: 1px solid #f5f5f5;
    border-right: 1px solid #f5f5f5;

    &:nth-child(even) {
      border-right: none;
    }

    .setting-label {
      font-size: 12px;
      color: #909399;
      margin-bottom: 6px;
    }

    .setting-value {
      font-size: 13px;
      color: #303133;
      word-break: break-all;

      &.arn-value {
        font-size: 11px;
        font-family: monospace;
        color: #606266;
      }
    }
  }
}

.url-link {
  color: #409eff;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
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

.form-tip {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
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
</style>
