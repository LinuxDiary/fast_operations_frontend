<template>
  <el-drawer v-model="drawerVisible" :title="isEditMode ? '编辑发布项目' : '新建发布项目'" size="80%" :close-on-click-modal="false"
    @close="handleClose">
    <div v-loading="pageLoading" class="market-publish-drawer">
      <!-- 基本信息 -->
      <el-form :model="formData" label-width="80px">
        <el-form-item label="项目名称" required>
          <el-input v-model="formData.name" placeholder="请输入项目名称" />
        </el-form-item>
         <el-form-item label="绑定ip" >
          <el-input v-model="formData.bind_ip" placeholder="请输入绑定ip" />
        </el-form-item>
        <!-- <el-form-item label="项目描述">
          <el-input v-model="formData.description" type="textarea" :rows="2" placeholder="请输入项目描述（选填）" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="formData.remark" placeholder="备注（选填）" />
        </el-form-item> -->
      </el-form>

      <el-divider />

      <!-- ====== Amplify 应用 Section ====== -->
      <div class="section-block">
        <div class="section-header">
          <span class="section-title">Amplify 应用</span>
          <el-tag type="info" size="small">固定分为前端应用和后端应用两个槽位，可分别选择、新建、更新和移除</el-tag>
        </div>

        <div class="amplify-toolbar">
          <AwsRegionTemplateSelector v-model:aws-account-id="createAppCtx.aws_account_id"
            v-model:region="createAppCtx.region" @change="handleAwsRegionTemplateChange" />
        </div>

        <div class="amplify-apps-grid fixed-two-apps">
          <div v-for="slot in appSlots" :key="slot.key" class="amplify-app-card">
            <div class="app-card-header">
              <div>
                <div class="app-card-slot-title">{{ slot.title }}</div>
                <div class="app-card-title">{{ slot.app?.name || '未选择应用' }}</div>
              </div>
              <div class="app-card-actions">
                <el-button size="small" :disabled="!createAppCtx.aws_account_id || !createAppCtx.region"
                  @click="openAmplifyPickerDialog(slot.key)">选择应用</el-button>
                <el-button size="small" type="primary" :loading="isAnyAppCreating"
                  :disabled="!createAppCtx.aws_account_id || !createAppCtx.region || isAnyAppCreating"
                  @click="openCreateDialog(slot.key)">
                  {{ isAnyAppCreating ? '创建中' : '新建应用' }}
                </el-button>
                <el-button v-if="slot.app" size="small" @click="openUpdateAppDialog(slot.key, slot.app)">更新</el-button>
                <el-button v-if="slot.app" size="small" type="danger" text
                  @click="clearAppSlot(slot.key)">删除</el-button>
              </div>
            </div>

            <div v-if="amplifyAppStreamLogs[slot.key]?.length" class="stream-log-title">应用操作日志</div>
            <div v-if="amplifyAppStreamLogs[slot.key]?.length" class="stream-log-box">
              <div v-for="(log, logIndex) in amplifyAppStreamLogs[slot.key]" :key="logIndex" class="stream-log-line">{{
                log }}</div>
            </div>
            <div v-if="amplifyDomainStreamLogsBySlot[slot.key]?.length" class="stream-log-title">自定义域操作日志</div>
            <div v-if="amplifyDomainStreamLogsBySlot[slot.key]?.length" class="stream-log-box">
              <div
                v-for="(log, logIndex) in amplifyDomainStreamLogsBySlot[slot.key]"
                :key="logIndex"
                class="stream-log-line"
              >
                {{ log }}
              </div>
            </div>

            <template v-if="slot.app">
              <div class="slot-footer">
                <el-button size="lager" type="primary" plain @click="openCreateCustomDomainDialog(slot.key, slot.app)">
                  添加自定义域
                </el-button>
              </div>
            </template>
            <el-empty v-else description="暂未选择应用" :image-size="60" />
          </div>
        </div>
      </div>

      <el-divider />

      <!-- ====== Cloudflare 域名 Section ====== -->
      <div class="section-block">
        <div class="section-header">
          <span class="section-title">Cloudflare 域名解析</span>
          <el-tag type="info" size="small">这里记录正式域名的 DNS 解析；建议 CNAME 指向 Amplify 默认域名</el-tag>
        </div>

        <!-- Cloudflare 账号多选 -->
        <div class="cf-account-select">
          <el-form :inline="true">
            <el-form-item label="Cloudflare 账号" required>
              <el-select v-model="selectedCfAccountIds" multiple placeholder="请选择 Cloudflare 账号（可多选）"
                style="width: 400px" :loading="cfAccountLoading" @change="loadDomainsBySelectedAccounts">
                <el-option v-for="acc in cfAccountList" :key="acc.id" :label="`${acc.name} (${acc.email})`"
                  :value="acc.id" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :disabled="selectedCfAccountIds.length === 0" @click="openCreateDomainDialog">
                新建域名
              </el-button>
            </el-form-item>
          </el-form>
        </div>

        <!-- 已选择账号下的域名列表 -->
        <el-card v-loading="domainLoading" v-if="createdDomains.length > 0" class="cf-domains-card">
          <template #header>
            <div class="cf-domains-card-header">
              <span>已选择域名</span>
              <el-tag size="small" type="info">{{ createdDomains.length }}</el-tag>
            </div>
          </template>
          <div class="cf-domains-list">
            <div v-for="domain in createdDomains" :key="domain.id" class="cf-domain-item">
              <div class="domain-card-header">
                <div class="domain-info">
                  <el-tag style="cursor: pointer" @click="copyText(domain.name)" size="small" type="success">
                    {{ domain.name }}
                  </el-tag>
                  <el-tag
                    size="small"
                    v-if="domain.status === 'active'"
                    type="success"
                    style="margin-left: 8px"
                  >
                    可用
                  </el-tag>
                  <el-tag size="small" v-else type="danger" style="margin-left: 8px">不可用</el-tag>
                </div>
                <div class="domain-actions">
                  <el-button size="small" @click="toggleDnsRecords(domain.id)">
                    {{ isDnsRecordsVisible(domain.id) ? '隐藏 DNS 记录' : '查看 DNS 记录' }}
                  </el-button>
                  <el-button size="small" type="primary" plain @click="startInlineDnsRecord(domain)">添加 DNS 记录</el-button>
                  <el-button size="small" type="danger" text @click="removeDomain(domain.id)">移除</el-button>
                </div>
              </div>
              <div class="domain-ns" v-if="domain.name_servers?.length">
                <span class="ns-label">名称服务器：</span>
                <el-tag v-for="ns in domain.name_servers" :key="ns" size="small" style="margin-right: 4px">
                  {{ ns }}
                </el-tag>
                <el-button size="small" text @click="copyNsList(domain.name_servers)">
                  <template #icon>
                    <el-icon><CopyDocument /></el-icon>
                  </template>
                  复制 NS
                </el-button>
              </div>
              <div class="inline-dns-editor" v-if="inlineDnsRecordForm.zone_id === domain.id">
                <el-select v-model="inlineDnsRecordForm.type" size="small" style="width: 100px">
                  <el-option label="CNAME" value="CNAME" />
                  <el-option label="A" value="A" />
                  <el-option label="TXT" value="TXT" />
                  <el-option label="MX" value="MX" />
                </el-select>
                <el-input v-model="inlineDnsRecordForm.name" size="small" placeholder="记录名，如 www" />
                <el-input v-model="inlineDnsRecordForm.content" size="small" placeholder="记录值，可粘贴上方 CNAME" />
                <el-input-number
                  v-model="inlineDnsRecordForm.ttl"
                  size="small"
                  :min="1"
                  :controls="false"
                  style="width: 90px"
                />
                <el-switch v-model="inlineDnsRecordForm.proxied" size="small" active-text="代理" />
                <el-button size="small" type="primary" :loading="inlineDnsSubmitting" @click="submitInlineDnsRecord">提交</el-button>
                <el-button size="small" @click="cancelInlineDnsRecord">取消</el-button>
              </div>
              <div v-if="isDnsRecordsVisible(domain.id)" class="dns-records-panel">
                <div v-if="domain.records?.length" class="dns-records-table">
                  <el-table :data="domain.records" size="small" stripe>
                    <el-table-column prop="type" label="类型" width="80">
                      <template #default="{ row }">
                        <el-tag size="small">{{ row.type }}</el-tag>
                      </template>
                    </el-table-column>
                    <el-table-column prop="name" label="名称" min-width="140" show-overflow-tooltip />
                    <el-table-column prop="content" label="内容" min-width="160" show-overflow-tooltip />
                    <el-table-column prop="ttl" label="TTL" width="60" />
                    <el-table-column label="代理" width="60">
                      <template #default="{ row }">
                        <el-tag :type="row.proxied ? 'success' : 'info'" size="small">
                          {{ row.proxied ? '是' : '否' }}
                        </el-tag>
                      </template>
                    </el-table-column>
                    <el-table-column label="操作" width="80" fixed="right">
                      <template #default="{ row }">
                        <el-button type="danger" size="small" text @click="handleDeleteDnsRecord(domain, row)">删除</el-button>
                      </template>
                    </el-table-column>
                  </el-table>
                </div>
                <div v-else class="no-records-hint">暂无 DNS 记录</div>
              </div>
            </div>
          </div>
        </el-card>
        <el-empty v-else :description="selectedCfAccountIds.length ? '所选账号下暂无域名，可点击新建/选择域名创建' : '请先选择 Cloudflare 账号'"
          :image-size="60" />
      </div>
    </div>

    <template #footer>
      <div class="drawer-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </div>
    </template>

    <!-- ====== 选择 Amplify 应用对话框 ====== -->
    <el-dialog v-model="amplifyPickerVisible" title="选择 Amplify 应用" width="860px" :close-on-click-modal="false"
      append-to-body>
      <div class="picker-toolbar">
        <el-form :inline="true" :model="amplifyPickerQuery">
          <el-form-item label="应用名称">
            <el-input v-model="amplifyPickerQuery.name" placeholder="请输入应用名称筛选" clearable style="width: 220px"
              @keyup.enter="loadAmplifyAppOptions" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" :loading="amplifyPickerLoading" @click="loadAmplifyAppOptions">筛选</el-button>
            <el-button @click="resetAmplifyPickerQuery">重置</el-button>
          </el-form-item>
        </el-form>
      </div>
      <el-table :data="filteredAmplifyOptions" v-loading="amplifyPickerLoading" height="420" stripe row-key="appId">
        <el-table-column prop="name" label="应用名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="appId" label="App ID" min-width="150" show-overflow-tooltip />
        <el-table-column prop="defaultDomain" label="默认域名" min-width="220" show-overflow-tooltip />
        <el-table-column prop="platform" label="平台" width="110" />
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" :disabled="isAmplifyAppSelected(row)"
              @click="addAmplifyAppFromPicker(row)">
              {{ isAmplifyAppSelected(row) ? '已添加' : '添加' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="amplifyPickerVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- ====== 创建 Amplify 应用对话框 ====== -->
    <el-dialog v-model="createAppVisible" :title="createAppMode === 'create' ? '新建 Amplify 应用程序' : '更新 Amplify 应用程序'"
      width="660px" :close-on-click-modal="false" append-to-body>
      <el-form :model="createAppForm" label-width="130px" size="default">
        <el-form-item label="应用名称" required>
          <el-input v-model="createAppForm.name" placeholder="请输入应用名称" />
        </el-form-item>
        <el-form-item label="标签">
          <TagSelector v-model="createAppForm.tags" style="width: 100%" />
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
            <el-upload ref="zipUploadRef" :auto-upload="false" :limit="1" accept=".zip" :on-change="handleZipChange"
              :on-remove="handleZipRemove">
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
          <!-- <el-form-item label="GitLab 仓库" required>
            <el-input v-model="createAppForm.gitlab_repo" placeholder="https://gitlab.com/user/repo.git" />
          </el-form-item> -->
            <GitLabAuthPanel :gitlab-url="ampGitlabBase"
              :visible="createAppVisible && createAppForm.deployMode === 'gitlab'" v-model="glAccessToken"
              v-model:client-id="createAppForm.gitlab_client_id"  v-model:repository="createAppForm.gitlab_repo" @authorized="onAmpGitlabAuthorized" />
          <el-form-item label="分支">
            <div class="branch-row">
              <el-select v-model="createAppForm.gitlab_branch" filterable allow-create default-first-option
                placeholder="请先完成授权" style="flex: 1" :loading="glBranchLoading">
                <el-option v-for="b in glBranches" :key="b" :label="b" :value="b" />
              </el-select>
              <el-button :loading="glBranchLoading" :disabled="!glAccessToken || !createAppForm.gitlab_repo"
                size="small" @click="fetchGitlabBranches">
                <el-icon>
                  <Refresh />
                </el-icon>
              </el-button>
            </div>
          </el-form-item>
        </template>

        <!-- 资源部署 -->
        <template v-if="createAppForm.deployMode === 'resource'">
          <el-form-item label="资源" required>
            <div class="resource-select-row">
              <el-input :value="createAppForm.resource_name || createAppForm.resource_id" placeholder="请选择资源" readonly
                style="flex: 1" />
              <el-button @click="ampResourceDrawerVisible = true">选择资源</el-button>
            </div>
          </el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="createAppVisible = false">取消</el-button>
        <el-button type="primary" :loading="createLoading" @click="handleCreateApp">{{ createAppMode === 'create' ? '创建'
          : '更新' }}</el-button>
      </template>
    </el-dialog>

    <!-- 创建自定义域弹窗 -->
    <el-dialog v-model="createCustomDomainVisible" title="创建 Amplify 自定义域" width="560px" :close-on-click-modal="false"
      append-to-body>
      <el-form :model="createCustomDomainForm" label-width="130px">
        <el-form-item label="当前应用">
          <el-input :value="currentAmplifyApp?.name || ''" disabled />
        </el-form-item>
        <el-form-item label="自定义域名" required>
          <el-select v-model="createCustomDomainForm.domainName" filterable allow-create default-first-option
            placeholder="可从下方 Cloudflare 域名中选择，也可手动输入" style="width: 100%" @change="handleCustomDomainNameChange">
            <el-option v-for="domain in createdDomains" :key="domain.id" :label="domain.name" :value="domain.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="子域名">
          <el-input v-model="createCustomDomainForm.subdomain" placeholder="例如：www（可选）" />
        </el-form-item>
        <el-alert type="info" :closable="false" show-icon title="创建完成后，请根据下方的 DNS 验证记录在 Cloudflare 中添加解析，再保存发布项目。" />
      </el-form>
      <template #footer>
        <el-button @click="createCustomDomainVisible = false">取消</el-button>
        <el-button type="primary" :loading="creatingCustomDomain" @click="handleCreateCustomDomain">创建</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="dnsGuideVisible" title="如何配置 DNS" width="720px" append-to-body :close-on-click-modal="false">
      <div v-if="dnsGuideDomain" class="dns-guide-panel">
        <el-alert type="info" :closable="false" show-icon
          title="业务顺序：先创建 Amplify 自定义域 → 获取验证记录 → 去 Cloudflare 配 DNS → 返回后再保存发布项目。" />
        <el-steps direction="vertical" :active="3" class="dns-guide-steps">
          <el-step title="步骤 1" description="确认这是一个 Amplify 自定义域，不是 Cloudflare 域名记录本身。" />
          <el-step title="步骤 2" description="在 Cloudflare 里添加对应的 CNAME 解析，让访问流量指向 Amplify。" />
          <el-step title="步骤 3" description="补充下方验证记录，等待 Amplify 证书验证完成后，再保存发布项目。" />
        </el-steps>
        <div class="dns-guide-box">
          <div class="dns-guide-row">
            <span class="dns-guide-label">自定义域</span>
            <span class="dns-guide-value">{{ dnsGuideDomain.domainName }}</span>
          </div>
          <div class="dns-guide-row" v-if="dnsGuideDomain.autoSubDomain">
            <span class="dns-guide-label">自动子域</span>
            <span class="dns-guide-value">{{ dnsGuideDomain.autoSubDomain }}</span>
          </div>
          <div class="dns-guide-row" v-if="dnsGuideDomain.certificateVerificationDNSRecord">
            <span class="dns-guide-label">验证记录</span>
            <span class="dns-guide-value mono">{{ dnsGuideDomain.certificateVerificationDNSRecord }}</span>
            <el-button size="small" text
              @click="copyText(dnsGuideDomain.certificateVerificationDNSRecord)">复制</el-button>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="dnsGuideVisible = false">先去配置 DNS</el-button>
        <el-button type="primary" @click="dnsGuideVisible = false">我已完成，继续保存</el-button>
      </template>
    </el-dialog>



    <!-- 创建域名弹窗 -->
    <el-dialog v-model="createDomainVisible" title="新建域名" width="640px" :close-on-click-modal="false"
      append-to-body>
      <el-form :model="createDomainForm" label-width="100px">
        <el-form-item label="选择账号" required>
          <el-select v-model="createDomainForm.account_id" placeholder="请选择 Cloudflare 账号" style="width: 100%">
            <el-option v-for="acc in selectedCfAccounts" :key="acc.id" :label="`${acc.name} (${acc.email})`"
              :value="acc.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="域名" required>
          <div class="create-domain-list">
            <div v-for="(item, idx) in createDomainForm.domains" :key="idx" class="create-domain-row">
              <el-button :icon="Plus" circle plain type="primary" @click="addCreateDomainRow" />
              <el-input v-model="item.name" placeholder="例如：example.com" style="flex: 1" />
              <el-select
                v-model="item.bind_target"
                clearable
                placeholder="绑定应用（可选）"
                style="width: 160px"
              >
                <el-option label="前端应用" value="frontend_app" />
                <el-option label="后端应用" value="backend_app" />
              </el-select>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDomainVisible = false">取消</el-button>
        <el-button type="primary" :loading="creatingDomain" @click="handleCreateDomain">创建</el-button>
      </template>
    </el-dialog>

  </el-drawer>
      <!-- 资源选择抽屉 -->
    <ResourcePickerDrawer v-model="ampResourceDrawerVisible" @select="handleSelectAmpResource" />
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { CopyDocument, Refresh, Plus } from '@element-plus/icons-vue';
import type { AmplifyAppSnapshot } from '@/types/market-publish';
import type { DnsDomain, DnsRecord } from '@/types/dns';
import { cloudflareAmplifyProjects, amplify, cloudflare, account } from '@/api';
import TagSelector from '@/components/TagSelector/index.vue';
import ResourcePickerDrawer from '@/components/ResourcePickerDrawer/index.vue';
import GitLabAuthPanel from '@/components/GitLabAuthPanel/index.vue';
import AwsRegionTemplateSelector from './AwsRegionTemplateSelector.vue';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';
import { normalizeAmplifyAppSnapshot as normalizeAmplifyAppSnapshotRaw } from '@/utils/amplify';
interface Props {
  visible: boolean;
  editId?: number;
  defaultAwsAccountId?: string;
  defaultRegion?: string;
}

interface Emits {
  (event: 'update:visible', visible: boolean): void;
  (event: 'saved'): void;
}

const props = withDefaults(defineProps<Props>(), {
  visible: false,
  editId: undefined,
  defaultAwsAccountId: '',
  defaultRegion: '',
});

const emit = defineEmits<Emits>();

const drawerVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val),
});

const isEditMode = computed(() => !!props.editId);
const saving = ref(false);

// ====== 基础表单 ======
const formData = reactive({
  name: '',
  description: '',
  remark: '',
  bind_ip: '',
});

// ====== Amplify 上下文（账号/区域） ======
const createAppCtx = reactive({
  aws_account_id: '',
  region: '',
});

const handleAwsRegionTemplateChange = (value: { awsAccountId: string; region: string }) => {
  createAppCtx.aws_account_id = value.awsAccountId;
  createAppCtx.region = value.region;
};

// ====== Amplify 应用列表 ======
const frontendApp = ref<AmplifyAppSnapshot | null>(null);
const backendApp = ref<AmplifyAppSnapshot | null>(null);
const amplifyAppStreamLogs = ref<Record<string, string[]>>({});
const amplifyDomainStreamLogsBySlot = ref<Record<'frontend_app' | 'backend_app', string[]>>({
  frontend_app: [],
  backend_app: [],
});
const amplifyPickerVisible = ref(false);
const activeAppSlot = ref<'frontend_app' | 'backend_app'>('frontend_app');
// 跟踪每个应用槽位的创建状态
const appCreatingStatus = ref<Record<'frontend_app' | 'backend_app', boolean>>({
  frontend_app: false,
  backend_app: false,
});
const isAnyAppCreating = computed(() => appCreatingStatus.value.frontend_app || appCreatingStatus.value.backend_app);
const appSlots = computed(() => [
  { key: 'frontend_app' as const, title: '前端应用', app: frontendApp.value, creating: appCreatingStatus.value.frontend_app },
  { key: 'backend_app' as const, title: '后端应用', app: backendApp.value, creating: appCreatingStatus.value.backend_app },
]);
const amplifyPickerLoading = ref(false);
const amplifyPickerOptions = ref<AmplifyAppSnapshot[]>([]);
const amplifyPickerQuery = reactive({
  name: '',
});

const filteredAmplifyOptions = computed(() => {
  const keyword = amplifyPickerQuery.name.trim().toLowerCase();
  if (!keyword) return amplifyPickerOptions.value;
  return amplifyPickerOptions.value.filter((app) => {
    return [app.name, app.appId, app.defaultDomain]
      .some((value) => String(value || '').toLowerCase().includes(keyword));
  });
});

const normalizeAmplifyAppSnapshot = (app: Record<string, unknown>): AmplifyAppSnapshot => {
  const fallback = { aws_account_id: Number(createAppCtx.aws_account_id), region: createAppCtx.region };
  const normalized = normalizeAmplifyAppSnapshotRaw(app, fallback);
  return (
    normalized ?? {
      aws_account_id: fallback.aws_account_id,
      region: fallback.region,
      appId: '',
      name: '',
      defaultDomain: '',
    }
  );
};

const getAllSelectedApps = () => [frontendApp.value, backendApp.value].filter(Boolean) as AmplifyAppSnapshot[];

const isAmplifyAppSelected = (app: AmplifyAppSnapshot) => {
  return getAllSelectedApps().some((item) => item.appId === app.appId && item.region === app.region);
};

const openAmplifyPickerDialog = (slot: 'frontend_app' | 'backend_app') => {
  if (!createAppCtx.aws_account_id || !createAppCtx.region) {
    ElMessage.warning('请先选择 AWS 账号和区域');
    return;
  }
  activeAppSlot.value = slot;
  amplifyPickerVisible.value = true;
  loadAmplifyAppOptions();
};

const setAppToSlot = (slot: 'frontend_app' | 'backend_app', app: AmplifyAppSnapshot | null) => {
  if (slot === 'frontend_app') frontendApp.value = app;
  else backendApp.value = app;
};

const loadAmplifyAppOptions = async () => {
  if (!createAppCtx.aws_account_id || !createAppCtx.region) return;
  amplifyPickerLoading.value = true;
  try {
    const res = await amplify.listApps({
      aws_account_id: Number(createAppCtx.aws_account_id),
      region: createAppCtx.region,
      maxResults: 100,
    });
    const apps = Array.isArray(res?.apps) ? res.apps : Array.isArray(res?.list) ? res.list : [];
    amplifyPickerOptions.value = apps.map((app: Record<string, unknown>) => normalizeAmplifyAppSnapshot(app));
  } catch {
    ElMessage.error('加载 Amplify 应用列表失败');
  } finally {
    amplifyPickerLoading.value = false;
  }
};

const resetAmplifyPickerQuery = () => {
  amplifyPickerQuery.name = '';
  loadAmplifyAppOptions();
};

const addAmplifyAppFromPicker = async (app: AmplifyAppSnapshot) => {
  if (isAmplifyAppSelected(app)) return;
  setAppToSlot(activeAppSlot.value, { ...app });
  amplifyPickerVisible.value = false;
  ElMessage.success('应用已设置');
};

const clearAppSlot = (slot: 'frontend_app' | 'backend_app') => {
  setAppToSlot(slot, null);
};

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success('已复制到剪贴板');
  } catch {
    ElMessage.warning('复制失败');
  }
};

const dnsRecordsVisibleMap = ref<Record<string, boolean>>({});

const isDnsRecordsVisible = (domainId: string): boolean => {
  return Boolean(dnsRecordsVisibleMap.value[domainId]);
};

const toggleDnsRecords = (domainId: string) => {
  dnsRecordsVisibleMap.value[domainId] = !dnsRecordsVisibleMap.value[domainId];
};

const copyNsList = (nameServers: string[] | undefined) => {
  const list = Array.isArray(nameServers) ? nameServers.filter((ns) => typeof ns === 'string' && ns.trim()) : [];
  if (list.length === 0) {
    ElMessage.warning('暂无名称服务器');
    return;
  }
  void copyText(list.join('\n'));
};

const parseCnameVerificationRecord = (record: string): { name: string; content: string } | null => {
  const raw = String(record || '').trim();
  if (!raw) return null;
  const match = raw.match(/^(.+?)\s+CNAME\s+(.+?)\s*$/i);
  if (!match) return null;
  const left = String(match[1] || '').trim().replace(/\.$/, '');
  const right = String(match[2] || '').trim().replace(/\.$/, '');
  if (!left || !right) return null;
  return { name: left, content: right };
};

const findCloudflareDomainForFqdn = (fqdn: string): DnsDomain | null => {
  const target = String(fqdn || '').trim().replace(/\.$/, '');
  if (!target) return null;
  const candidates = createdDomains.value.filter((d) => {
    const zoneName = String(d.name || '').trim().replace(/\.$/, '');
    if (!zoneName) return false;
    return target === zoneName || target.endsWith(`.${zoneName}`);
  });
  if (candidates.length === 0) return null;
  return candidates.sort((a, b) => String(b.name || '').length - String(a.name || '').length)[0] || null;
};

const createDnsRecordFromAmplifyVerification = async (fqdn: string, record: string) => {
  const domain = findCloudflareDomainForFqdn(fqdn);
  if (!domain) {
    ElMessage.warning('未找到匹配的 Cloudflare 域名，无法自动创建 DNS 记录');
    return;
  }
  const parsed = parseCnameVerificationRecord(record);
  if (!parsed) {
    ElMessage.warning('未能解析证书验证记录，无法自动创建 DNS 记录');
    return;
  }
  inlineDnsRecordForm.account_id = domain.account_id;
  inlineDnsRecordForm.zone_id = domain.id;
  inlineDnsRecordForm.type = 'CNAME';
  inlineDnsRecordForm.name = parsed.name;
  inlineDnsRecordForm.content = parsed.content;
  inlineDnsRecordForm.ttl = 300;
  inlineDnsRecordForm.proxied = false;

  inlineDnsSubmitting.value = true;
  try {
    const res = await cloudflare.createDnsRecord({
      account_id: inlineDnsRecordForm.account_id,
      zone_id: inlineDnsRecordForm.zone_id,
      record: {
        type: inlineDnsRecordForm.type,
        name: inlineDnsRecordForm.name.trim(),
        content: inlineDnsRecordForm.content.trim(),
        ttl: inlineDnsRecordForm.ttl,
        proxied: inlineDnsRecordForm.proxied,
      },
    });
    ElMessage.success('已自动创建证书验证 DNS 记录');

    const normalizeDnsRecord = (raw: unknown): DnsRecord => {
      const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
      const getString = (key: string): string => (typeof obj[key] === 'string' ? (obj[key] as string) : '');
      const getNumber = (key: string): number => (typeof obj[key] === 'number' ? (obj[key] as number) : 0);
      const getBoolean = (key: string): boolean => (typeof obj[key] === 'boolean' ? (obj[key] as boolean) : false);
      const getRecord = (key: string): Record<string, unknown> => {
        const v = obj[key];
        return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
      };
      const getStringArray = (key: string): string[] => {
        const v = obj[key];
        return Array.isArray(v) ? v.filter((x) => typeof x === 'string') as string[] : [];
      };
      return {
        id: getString('id'),
        ttl: getNumber('ttl'),
        meta: getRecord('meta'),
        name: getString('name'),
        tags: getStringArray('tags'),
        type: getString('type'),
        comment: obj.comment === null ? null : typeof obj.comment === 'string' ? obj.comment : null,
        content: getString('content'),
        proxied: getBoolean('proxied'),
        settings: getRecord('settings'),
        proxiable: getBoolean('proxiable'),
        created_on: getString('created_on'),
        modified_on: getString('modified_on'),
        priority: typeof obj.priority === 'number' ? obj.priority : undefined,
      };
    };

    const resObj = res && typeof res === 'object' && !Array.isArray(res) ? (res as Record<string, unknown>) : {};
    const recordObj = resObj.result && typeof resObj.result === 'object' && !Array.isArray(resObj.result)
      ? resObj.result
      : resObj.record && typeof resObj.record === 'object' && !Array.isArray(resObj.record)
        ? resObj.record
        : resObj;
    const createdRecord = normalizeDnsRecord(recordObj);
    const idx = createdDomains.value.findIndex((d) => d.id === domain.id);
    if (idx !== -1 && createdRecord.id) {
      const list = Array.isArray(createdDomains.value[idx].records) ? createdDomains.value[idx].records : [];
      createdDomains.value[idx].records = [...list, createdRecord];
    }
    cancelInlineDnsRecord();
  } catch {
    ElMessage.error('自动创建 DNS 记录失败');
  } finally {
    inlineDnsSubmitting.value = false;
  }
};

// ====== 新建 Amplify 应用对话框 ======
const createAppVisible = ref(false);
const createLoading = ref(false);
const createAppMode = ref<'create' | 'update'>('create');
const editingApp = ref<AmplifyAppSnapshot | null>(null);
const zipUploadRef = ref();
const createAppForm = reactive({
  name: '',
  tags: [] as string[],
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
  resource_path: '',
});

// GitLab 相关
const glAccessToken = ref('');
const glBranches = ref<string[]>([]);
const glBranchLoading = ref(false);
const ampGitlabBase = computed(() => {
  try {
    return new URL(createAppForm.gitlab_repo.trim()).origin;
  } catch {
    return '';
  }
});

const onAmpGitlabAuthorized = (token: string) => {
  glAccessToken.value = token;
  fetchGitlabBranches();
};

const fetchGitlabBranches = async () => {
  const repo = createAppForm.gitlab_repo.trim();
  const base = ampGitlabBase.value;
  if (!base || !repo || !glAccessToken.value) {
    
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
    const data = await gitlabGetJsonWithFallback<{ name: string }[]>(
      url,
      glAccessToken.value,
      { per_page: 100 },
    );
    glBranches.value = Array.isArray(data) ? data.map((item) => item.name).filter(Boolean) : [];
  } catch {
    ElMessage.error('获取 GitLab 分支失败');
  } finally {
    glBranchLoading.value = false;
  }
};

const handleDeployModeChange = () => {
  if (createAppForm.deployMode !== 'gitlab') {
    glAccessToken.value = '';
    glBranches.value = [];
  }
};

const handleZipChange = (f: { raw: File }) => {
  createAppForm.zipFile = f.raw;
};

const handleZipRemove = () => {
  createAppForm.zipFile = null;
};

// 资源部署
const ampResourceDrawerVisible = ref(false);

const handleSelectAmpResource = (row: { rs_id?: string; rs_name?: string; rs_path?: string }) => {
  createAppForm.resource_id = row.rs_id || '';
  createAppForm.resource_name = row.rs_name || row.rs_path || '';
  createAppForm.resource_path = row.rs_path || '';
};

// 自定义域
const createCustomDomainVisible = ref(false);
const creatingCustomDomain = ref(false);
const dnsGuideVisible = ref(false);
const dnsGuideDomain = ref<NonNullable<AmplifyAppSnapshot['customDomains']>[number] | null>(null);
const currentAmplifyApp = ref<AmplifyAppSnapshot | null>(null);
const currentCustomDomainSlot = ref<'frontend_app' | 'backend_app'>('frontend_app');
const createCustomDomainForm = reactive({
  domainName: '',
  subdomain: '',
});

const handleCustomDomainNameChange = (value: string) => {
  const nextValue = String(value || '').trim();
  if (!nextValue) {
    createCustomDomainForm.subdomain = '';
    return;
  }
  createCustomDomainForm.subdomain = `api.${nextValue}`;
};

const openCreateCustomDomainDialog = (slot: 'frontend_app' | 'backend_app', app: AmplifyAppSnapshot) => {
  currentCustomDomainSlot.value = slot;
  currentAmplifyApp.value = app;
  createCustomDomainForm.domainName = '';
  createCustomDomainForm.subdomain = '';
  createCustomDomainVisible.value = true;
};

type AppSlotKey = 'frontend_app' | 'backend_app';

const buildFallbackFqdn = (domainName: string, subdomain: string): string => {
  const d = String(domainName || '').trim().replace(/\.$/, '');
  const s = String(subdomain || '').trim().replace(/\.$/, '');
  if (!d) return s;
  if (!s) return d;
  if (s.includes('.')) return s;
  return `${s}.${d}`;
};

const createAmplifyCustomDomainForSlot = async (slot: AppSlotKey, app: AmplifyAppSnapshot, domainName: string, subdomain: string) => {
  if (!app.appId) return;
  const awsAccountId = Number(app.aws_account_id);
  if (!awsAccountId || !app.region) return;

  amplifyDomainStreamLogsBySlot.value[slot] = [];

  const onDomainStreamMessage = (event: unknown) => {
    const eventObj = event as Record<string, unknown>;
    const isDone = String(eventObj?.type || eventObj?.status || '').toLowerCase() === 'done';
    if (!isDone) {
      const message = getStreamMessage(event);
      if (message) {
        amplifyDomainStreamLogsBySlot.value[slot] = [
          ...(amplifyDomainStreamLogsBySlot.value[slot] || []),
          message,
        ];
      }
      return;
    }

    const data = eventObj.data;
    const dataObj =
      data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
    const certificateObj =
      dataObj.certificate && typeof dataObj.certificate === 'object' && !Array.isArray(dataObj.certificate)
        ? (dataObj.certificate as Record<string, unknown>)
        : {};
    const record =
      typeof dataObj.certificateVerificationDNSRecord === 'string'
        ? dataObj.certificateVerificationDNSRecord
        : typeof certificateObj.certificateVerificationDNSRecord === 'string'
          ? certificateObj.certificateVerificationDNSRecord
          : '';
    const fqdn =
      typeof dataObj.domainName === 'string'
        ? dataObj.domainName
        : buildFallbackFqdn(domainName, subdomain);
    if (record) {
      void createDnsRecordFromAmplifyVerification(fqdn, record);
    }
    amplifyDomainStreamLogsBySlot.value[slot] = [];
  };

  await amplify.createDomainStream({
    aws_account_id: awsAccountId,
    region: app.region,
    appId: app.appId,
    domainName,
    subdomain,
  }, onDomainStreamMessage);
};

const handleCreateCustomDomain = async () => {
  if (!currentAmplifyApp.value?.appId) {
    ElMessage.warning('请选择应用');
    return;
  }
  if (!createCustomDomainForm.domainName.trim()) {
    ElMessage.warning('请输入自定义域名');
    return;
  }
  creatingCustomDomain.value = true;
  const domainName = createCustomDomainForm.domainName.trim();
  createCustomDomainVisible.value = false;
  try {
    await createAmplifyCustomDomainForSlot(
      currentCustomDomainSlot.value,
      currentAmplifyApp.value,
      domainName,
      createCustomDomainForm.subdomain.trim(),
    );
    ElMessage.success('自定义域创建任务已提交');
  } catch {
    ElMessage.error('自定义域创建失败');
  } finally {
    creatingCustomDomain.value = false;
  }
};

const resetCreateAppForm = () => {
  Object.assign(createAppForm, {
    name: '',
    tags: [] as string[],
    platform: 'WEB',
    deployMode: 'zip' as const,
    zipFile: null as File | null,
    deploy_s3: '',
    deploy_url: '',
    gitlab_repo: '',
    gitlab_branch: 'main',
    gitlab_client_id: '',
    resource_id: '',
    resource_name: '',
    resource_path: '',
  });
  glAccessToken.value = '';
  glBranches.value = [];
  zipUploadRef.value?.clearFiles?.();
};

const openCreateDialog = (slot?: 'frontend_app' | 'backend_app') => {
  if (slot) activeAppSlot.value = slot;
  createAppMode.value = 'create';
  editingApp.value = null;
  resetCreateAppForm();
  createAppVisible.value = true;
};

const openUpdateAppDialog = (slot: 'frontend_app' | 'backend_app', app: AmplifyAppSnapshot) => {
  activeAppSlot.value = slot;
  createAppMode.value = 'update';
  editingApp.value = app;
  resetCreateAppForm();
  createAppForm.name = app.name || '';
  createAppForm.platform = app.platform || 'WEB';
  createAppForm.tags = app.tags ? Object.keys(app.tags) : [];
  createAppVisible.value = true;
};

const handleCreateApp = async () => {
  if (!createAppForm.name.trim()) {
    ElMessage.warning('请输入应用名称');
    return;
  }

  createLoading.value = true;
  const currentSlot = activeAppSlot.value;
  const onAppStreamMessage = (event: unknown) => handleAmplifyStreamMessage(event, currentSlot);
  const shouldShowCreating = createAppMode.value === 'create';
  if (shouldShowCreating) appCreatingStatus.value[currentSlot] = true;
  amplifyAppStreamLogs.value[currentSlot] = [];
  createAppVisible.value = false;
  try {
    const base = {
      aws_account_id: Number(createAppCtx.aws_account_id),
      region: createAppCtx.region,
      name: createAppForm.name,
      tags: createAppForm.tags?.length ? Object.fromEntries(createAppForm.tags.map((t: string) => [t, ''])) : undefined,
      platform: createAppForm.platform,
    };

    if (createAppMode.value === 'update') {
      if (!editingApp.value?.appId) {
        ElMessage.warning('未找到待更新的应用');
        return;
      }
      const res = await amplify.updateAppStream({
        ...base,
        appId: editingApp.value.appId,
      }, onAppStreamMessage);
      pushAppSnapshot(res, currentSlot);
      ElMessage.success('应用更新成功');
      createAppVisible.value = false;
      return;
    }

    if (createAppForm.deployMode === 'resource') {
      if (!createAppForm.resource_path) {
        ElMessage.warning('请选择资源');
        return;
      }
      console.log('21313',base)
      const res = await amplify.createAppStream({
        ...base,
        resource_url: createAppForm.resource_path,
        stream: true,
      }, onAppStreamMessage);
      pushAppSnapshot(res, currentSlot);
      ElMessage.success('资源部署成功');
      createAppVisible.value = false;
      return;
    }

    if (createAppForm.deployMode === 'zip' && !createAppForm.zipFile) {
      ElMessage.warning('请选择 ZIP 文件');
      return;
    }
    if (createAppForm.deployMode === 's3' && !createAppForm.deploy_s3.trim()) {
      ElMessage.warning('请输入 S3 路径');
      return;
    }
    if (createAppForm.deployMode === 'url' && !createAppForm.deploy_url.trim()) {
      ElMessage.warning('请输入源 URL');
      return;
    }
    if (createAppForm.deployMode === 'gitlab') {
      if (!createAppForm.gitlab_repo.trim()) {
        ElMessage.warning('请输入 GitLab 仓库地址');
        return;
      }
      if (!glAccessToken.value) {
        console.log(111111111);
        ElMessage.warning('请先完成 GitLab 授权');
        return;
      }
    }

    if (createAppForm.deployMode === 'zip') {
      const fd = new FormData();
      Object.entries(base).forEach(([k, v]) => {
        if (v !== undefined) fd.append(k, String(v));
      });
      fd.append('file', createAppForm.zipFile!);
      fd.append('stream', 'true');
      const res = await amplify.createAppStream(fd, onAppStreamMessage);
      pushAppSnapshot(res, currentSlot);
    } else if (createAppForm.deployMode === 's3') {
      const res = await amplify.createAppStream({ ...base, deploy_s3: createAppForm.deploy_s3 ,stream: true}, onAppStreamMessage);
      pushAppSnapshot(res, currentSlot);
    } else if (createAppForm.deployMode === 'url') {
      const res = await amplify.createAppStream({ ...base, deploy_url: createAppForm.deploy_url ,stream: true}, onAppStreamMessage);
      pushAppSnapshot(res, currentSlot);
    } else {
      const res = await amplify.createAppStream({
        ...base,
        stream: true,
        deploy_gitlab: {
          gitlab_repo: createAppForm.gitlab_repo,
          gitlab_branch: createAppForm.gitlab_branch || 'main',
          gitlab_token: glAccessToken.value,
        },
      }, onAppStreamMessage);
      pushAppSnapshot(res, currentSlot);
    }

    ElMessage.success('应用创建成功');
    createAppVisible.value = false;
  } catch (error: unknown) {
    console.error(error);
    ElMessage.error(createAppMode.value === 'create' ? '创建失败' : '更新失败');
  } finally {
    createLoading.value = false;
    if (shouldShowCreating) appCreatingStatus.value[currentSlot] = false;
  }
};
const getStreamMessage = (event: unknown): string => {
  if (!event) return '';
  if (typeof event === 'string') return event;
  const eventObj = event as Record<string, unknown>;
  return String(
    eventObj.message ||
    eventObj.msg ||
    (eventObj.data as Record<string, unknown>)?.message ||
    (eventObj.data as Record<string, unknown>)?.msg ||
    eventObj.step ||
    eventObj.status ||
    JSON.stringify(event)
  );
};

const handleAmplifyStreamMessage = (event: unknown, slot: 'frontend_app' | 'backend_app') => {
  const eventObj = event as Record<string, unknown>;
  const isDone = String(eventObj?.type || eventObj?.status || '').toLowerCase() === 'done';

  if (!isDone) {
    const message = getStreamMessage(event);
    if (message) {
      amplifyAppStreamLogs.value[slot] = [...(amplifyAppStreamLogs.value[slot] || []), message];
    }
  }

  if (isDone) {
    const data = eventObj.data as Record<string, unknown>;
    const local = data?.local as Record<string, unknown>;
    if (local) {
      const snapshot = normalizeAmplifyAppSnapshot(local);
      setAppToSlot(slot, snapshot);
    }
    amplifyAppStreamLogs.value[slot] = [];
  }
};
const pushAppSnapshot = (res: unknown, slot: 'frontend_app' | 'backend_app') => {
  const resObj = res as Record<string, unknown>;
  const app = resObj?.app || (resObj?.data as Record<string, unknown>)?.app || res;
  const appObj = app as Record<string, string>;
  const snapshot: AmplifyAppSnapshot = {
    aws_account_id: Number(createAppCtx.aws_account_id),
    region: createAppCtx.region,
    appId: appObj.appId || appObj.app_id || '',
    appArn: appObj.appArn || appObj.app_arn,
    name: appObj.name || createAppForm.name,
    defaultDomain: appObj.defaultDomain || appObj.default_domain || '',
    platform: appObj.platform || 'WEB',
    tags: createAppForm.tags?.length ? Object.fromEntries(createAppForm.tags.map((t: string) => [t, ''])) : {},
    productionBranch: (app as Record<string, unknown>).productionBranch
      ? {
        branchName: ((app as Record<string, unknown>).productionBranch as Record<string, string>).branchName,
        lastDeployTime: ((app as Record<string, unknown>).productionBranch as Record<string, number>).lastDeployTime,
        status: ((app as Record<string, unknown>).productionBranch as Record<string, string>).status,
      }
      : null,
    createTime: (app as Record<string, number>).createTime || Date.now(),
    updateTime: (app as Record<string, number>).updateTime || Date.now(),
    customDomains: Array.isArray((app as Record<string, unknown>).customDomains)
      ? (app as Record<string, unknown>).customDomains as AmplifyAppSnapshot['customDomains']
      : [],
  };
  setAppToSlot(slot, snapshot);
};

// ====== Cloudflare 部分 ======
const cfAccountList = ref<{ id: number; name: string; email: string }[]>([]);
const cfAccountLoading = ref(false);
const selectedCfAccountIds = ref<number[]>([]);
const createdDomains = ref<DnsDomain[]>([]);
const domainLoading = ref(false);

const selectedCfAccounts = computed(() => {
  return cfAccountList.value.filter((a) => selectedCfAccountIds.value.includes(a.id));
});

const normalizeCloudflareDomain = (domain: Record<string, unknown>, accountId?: number): DnsDomain => {
  // 安全地访问属性
  const getString = (key: string, altKey?: string): string => {
    const value = domain[key] ?? (altKey ? domain[altKey] : undefined);
    return typeof value === 'string' ? value : '';
  };

  const getNumber = (key: string, altKey?: string): number => {
    const value = domain[key] ?? (altKey ? domain[altKey] : undefined);
    return typeof value === 'number' ? value : 0;
  };

  const getStringArray = (key: string, altKey?: string): string[] => {
    const value = domain[key] ?? (altKey ? domain[altKey] : undefined);
    return Array.isArray(value) ? value.filter(item => typeof item === 'string') : [];
  };

  const getAnyArray = (key: string, altKey?: string): unknown[] => {
    const value = domain[key] ?? (altKey ? domain[altKey] : undefined);
    return Array.isArray(value) ? value : [];
  };

  return {
    account_id: Number(getNumber('account_id') || accountId || 0),
    id: getString('id', 'zone_id'),
    cfid: getString('cfid', 'id') || getString('zone_id'),
    name: getString('name'),
    status: getString('status') || 'active',
    name_servers: getStringArray('name_servers'),
    original_name_servers: getStringArray('original_name_servers'),
    create_time: getString('create_time', 'created_on'),
    update_time: getString('update_time', 'modified_on'),
    records: getAnyArray('records') as DnsRecord[],
    account_name: getString('account_name'),
    type: getString('type'),
  };
};

const loadDomainsBySelectedAccounts = async () => {
  if (selectedCfAccountIds.value.length === 0) {
    createdDomains.value = [];
    return;
  }
  domainLoading.value = true;
  try {
    const domainGroups = await Promise.all(
      selectedCfAccountIds.value.map(async (accountId) => {
        const res = await cloudflare.getList({ account_id: accountId, page: 1, size: 999 });
        const list = Array.isArray(res?.list) ? res.list : [];
        return list.map((domain: Record<string, unknown>) => normalizeCloudflareDomain(domain, accountId));
      }),
    );
    const domainMap = new Map<string, DnsDomain>();
    domainGroups.flat().forEach((domain) => {
      if (domain.id) domainMap.set(`${domain.account_id}:${domain.id}`, domain);
    });
    createdDomains.value = Array.from(domainMap.values());
  } catch {
    ElMessage.error('加载账号下域名失败');
  } finally {
    domainLoading.value = false;
  }
};

const loadCfAccounts = async () => {
  cfAccountLoading.value = true;
  try {
    const res = await account.getList({ page: 1, page_size: 999, type: 'cloudflare' });
    cfAccountList.value = (res.list || []).map((a: { id: number; name: string; email: string; remark?: string }) => ({
      id: a.id,
      name: a.name,
      email: a.email,
    }));
  } catch {
    ElMessage.error('加载 Cloudflare 账号列表失败');
  } finally {
    cfAccountLoading.value = false;
  }
};

// 创建域名
const createDomainVisible = ref(false);
const creatingDomain = ref(false);
type CreateDomainBindTarget = '' | AppSlotKey;
type CreateDomainItem = { name: string; bind_target: CreateDomainBindTarget };
const createDomainForm = reactive({
  account_id: undefined as number | undefined,
  domains: [{ name: '', bind_target: '' }] as CreateDomainItem[],
});

const addCreateDomainRow = () => {
  createDomainForm.domains.push({ name: '', bind_target: '' });
};

const openCreateDomainDialog = () => {
  if (selectedCfAccounts.value.length === 0) {
    ElMessage.warning('请先选择 Cloudflare 账号');
    return;
  }
  createDomainForm.account_id = selectedCfAccounts.value[0].id;
  createDomainForm.domains = [{ name: '', bind_target: '' }];
  createDomainVisible.value = true;
};

const handleCreateDomain = async () => {
  const accountId = createDomainForm.account_id;
  const items = createDomainForm.domains
    .map((d) => ({
      name: String(d.name || '').trim().replace(/\.$/, ''),
      bind_target: d.bind_target,
    }))
    .filter((d) => d.name.length > 0);
  const uniqueNames = Array.from(new Set(items.map((d) => d.name)));
  if (!accountId || uniqueNames.length === 0) {
    ElMessage.warning('请填写完整信息');
    return;
  }
  creatingDomain.value = true;
  try {
    const failed: string[] = [];

    for (const rawName of uniqueNames) {
      try {
        const res = await cloudflare.createDomain({
          account_id: accountId,
          name: rawName,
        });
        const domain = (res && typeof res === 'object' && !Array.isArray(res) ? (res as Record<string, unknown>) : {});
        const domainRaw = domain.domain && typeof domain.domain === 'object' && !Array.isArray(domain.domain)
          ? (domain.domain as Record<string, unknown>)
          : domain;

        createdDomains.value.push(normalizeCloudflareDomain({
          ...domainRaw,
          name: rawName,
          records: [],
        }, accountId));

        const bindTargets = items
          .filter((d) => d.name === rawName && d.bind_target)
          .map((d) => d.bind_target)
          .filter((x): x is AppSlotKey => x === 'frontend_app' || x === 'backend_app');

        const bindTarget = bindTargets[0];
        if (bindTarget) {
          const app = bindTarget === 'frontend_app' ? frontendApp.value : backendApp.value;
          if (!app) {
            ElMessage.warning(`域名 ${rawName} 已创建，但未选择对应应用，跳过添加自定义域`);
          } else {
            await createAmplifyCustomDomainForSlot(bindTarget, app, rawName, `api.${rawName}`);
          }
        }
      } catch {
        failed.push(rawName);
      }
    }

    if (failed.length) {
      ElMessage.error(`部分域名创建失败：${failed.join(', ')}`);
    } else {
      ElMessage.success(`已创建 ${uniqueNames.length} 个域名`);
      createDomainVisible.value = false;
    }
  } catch {
    ElMessage.error('创建域名解析失败');
  } finally {
    creatingDomain.value = false;
  }
};

const removeDomain = (domainId: string) => {
  const idx = createdDomains.value.findIndex((d) => d.id === domainId);
  if (idx !== -1) createdDomains.value.splice(idx, 1);
};

// DNS 记录
const inlineDnsSubmitting = ref(false);
const inlineDnsRecordForm = reactive({
  account_id: 0,
  zone_id: '',
  type: 'CNAME',
  name: '',
  content: '',
  ttl: 300,
  proxied: false,
});

const startInlineDnsRecord = (domain: { id: string; account_id: number }) => {
  inlineDnsRecordForm.account_id = domain.account_id;
  inlineDnsRecordForm.zone_id = domain.id;
  inlineDnsRecordForm.type = 'CNAME';
  inlineDnsRecordForm.name = '';
  inlineDnsRecordForm.content = '';
  inlineDnsRecordForm.ttl = 300;
  inlineDnsRecordForm.proxied = false;
};

const cancelInlineDnsRecord = () => {
  inlineDnsRecordForm.zone_id = '';
};

const submitInlineDnsRecord = async () => {
  if (!inlineDnsRecordForm.name.trim() || !inlineDnsRecordForm.content.trim()) {
    ElMessage.warning('请填写 DNS 记录名和记录值');
    return;
  }
  inlineDnsSubmitting.value = true;
  try {
    await cloudflare.createDnsRecord({
      account_id: inlineDnsRecordForm.account_id,
      zone_id: inlineDnsRecordForm.zone_id,
      record: {
        type: inlineDnsRecordForm.type,
        name: inlineDnsRecordForm.name.trim(),
        content: inlineDnsRecordForm.content.trim(),
        ttl: inlineDnsRecordForm.ttl,
        proxied: inlineDnsRecordForm.proxied,
      },
    });
    ElMessage.success('DNS 记录添加成功');
    cancelInlineDnsRecord();
  } catch {
    ElMessage.error('DNS 记录添加失败');
  } finally {
    inlineDnsSubmitting.value = false;
  }
};

const handleDeleteDnsRecord = (
  domain: DnsDomain,
  record: DnsRecord,
) => {
  ElMessageBox.confirm('确定要删除该 DNS 记录吗？', '提示', { type: 'warning' }).then(() => {
    const idx = domain.records?.findIndex(
      (r) => r.type === record.type && r.name === record.name && r.content === record.content,
    ) ?? -1;
    if (idx !== -1) {
      domain.records?.splice(idx, 1);
      ElMessage.success('DNS 记录已删除');
    }
  }).catch(() => { });
};
const pageLoading = ref(false);
// ====== 加载编辑数据 ======
const loadEditData = async (id: number) => {
  try {
    pageLoading.value = true;
    const res = await cloudflareAmplifyProjects.detail(id);
    const data = res as {
      id: number;
      name: string;
      description: string;
      remark: string;
      cloudflare_account_ids: number[];
      frontend_app?: AmplifyAppSnapshot | null;
      backend_app?: AmplifyAppSnapshot | null;
      cloudflare_domains: DnsDomain[];
      bind_ip?: string;
    };
    formData.name = data.name;
    formData.description = data.description || '';
    formData.remark = data.remark || '';
    formData.bind_ip = data.bind_ip || '';
    createAppCtx.aws_account_id = String(
      data.frontend_app?.aws_account_id ?? data.backend_app?.aws_account_id ?? props.defaultAwsAccountId ?? '',
    );
    createAppCtx.region = String(data.frontend_app?.region ?? data.backend_app?.region ?? props.defaultRegion ?? '');
    frontendApp.value = data.frontend_app ? { ...data.frontend_app } : null;
    backendApp.value = data.backend_app ? { ...data.backend_app } : null;
    selectedCfAccountIds.value = data.cloudflare_account_ids || [];
    createdDomains.value = (data.cloudflare_domains || []).map((d) => normalizeCloudflareDomain(d as unknown as Record<string, unknown>));
    if (selectedCfAccountIds.value.length) {
      loadDomainsBySelectedAccounts();
    }
  } catch {
    ElMessage.error('加载项目数据失败');
  } finally {
    pageLoading.value = false;
  }
};

// ====== 保存 ======
const handleSave = async () => {
  if (!formData.name.trim()) {
    ElMessage.warning('请输入项目名称');
    return;
  }
  saving.value = true;
  try {
    const payload = {
      name: formData.name.trim(),
      description: formData.description,
      cloudflare_account_ids: selectedCfAccountIds.value,
      frontend_app: frontendApp.value,
      backend_app: backendApp.value,
      bind_ip: formData.bind_ip,
           remark: formData.remark,
      cloudflare_domains: createdDomains.value,
    };
    if (isEditMode.value) {
      await cloudflareAmplifyProjects.update(props.editId!, payload);
      ElMessage.success('更新成功');
    } else {
      await cloudflareAmplifyProjects.create(payload);
      ElMessage.success('创建成功');
    }
    emit('saved');
    drawerVisible.value = false;
  } catch {
    ElMessage.error('保存失败');
  } finally {
    saving.value = false;
  }
};

const handleClose = () => {
  if (!saving.value) {
    drawerVisible.value = false;
  }
};

// 重置所有数据
watch(
  () => props.visible,
  (val) => {
    if (val) {
      if (props.editId) {

        loadEditData(props.editId);
      } else {
        formData.name = '';
        formData.description = '';
        formData.remark = '';
        createAppCtx.aws_account_id = props.defaultAwsAccountId || '';
        createAppCtx.region = props.defaultRegion || '';
        frontendApp.value = null;
        backendApp.value = null;
        selectedCfAccountIds.value = [];
        createdDomains.value = [];
        currentAmplifyApp.value = null;
        dnsGuideDomain.value = null;
        dnsGuideVisible.value = false;
        createCustomDomainVisible.value = false;
        createDomainVisible.value = false;
        dnsGuideVisible.value = false;
      }
    }
  },
);

onMounted(() => {
  loadCfAccounts();
});
</script>

<style scoped lang="scss">
.market-publish-drawer {
  padding: 0 16px;
  height: 100%;
  overflow-y: auto;
}

.section-block {
  margin-bottom: 8px;

  .section-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;

    .section-title {
      font-size: 16px;
      font-weight: 600;
    }
  }
}

.amplify-toolbar {
  margin-bottom: 16px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 6px;
}

.amplify-apps-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;

  .amplify-app-card {
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    padding: 12px;
    background: #fff;

    .app-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      padding-bottom: 8px;
      border-bottom: 1px solid #f0f0f0;

      .app-card-title {
        font-weight: 600;
        font-size: 14px;
      }
    }

    .app-card-body {
      .app-field-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 6px;
        font-size: 13px;

        .field-label {
          color: #909399;
          min-width: 70px;
          flex-shrink: 0;
        }

        .field-value {
          flex: 1;
          word-break: break-all;
          color: #303133;
        }

        .arn-text {
          font-size: 11px;
          font-family: monospace;
        }
      }
    }
  }
}

.cf-account-select {
  margin-bottom: 16px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 6px;
}

.cf-domains-card {
  .cf-domains-card-header {
    display: flex;
    align-items: center;
    gap: 8px;
  }
}

.cf-domains-list {
  display: flex;
  flex-direction: column;
  gap: 12px;

  .cf-domain-item {
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    padding: 12px;
    background: #fff;

    .domain-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;

      .domain-info {
        display: flex;
        align-items: center;
      }

      .domain-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
    }

    .domain-ns {
      margin-bottom: 10px;
      font-size: 12px;

      .ns-label {
        color: #909399;
        margin-right: 4px;
      }
    }

    .dns-records-panel {
      margin-top: 8px;
    }

    .dns-records-table {
      margin-top: 8px;
    }

    .no-records-hint {
      padding: 12px;
      text-align: center;
      color: #c0c4cc;
      font-size: 13px;
    }
  }
}

 .stream-log-box {
    margin-top: 8px;
    padding: 12px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    max-height: 200px;
    overflow-y: auto;
    font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
        .stream-log-title {
      position: sticky;
      top: 0;
      background: #f8fafc;
      font-size: 13px;
      font-weight: 600;
      color: #4a5568;
      margin-bottom: 8px;
      padding-bottom: 6px;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }


    .stream-log-line {
      font-size: 12px;
      color: #2d3748;
      line-height: 1.7;
      word-break: break-all;
      white-space: pre-wrap;
      padding: 4px 0;
      border-bottom: 1px solid #edf2f7;

      &:last-child {
        border-bottom: none;
      }

      &:hover {
        background: #edf2f7;
      }

      // 为不同类型的日志添加颜色
      &[data-log-type="info"] {
        color: #3182ce;
      }

      &[data-log-type="success"] {
        color: #38a169;
      }

      &[data-log-type="warning"] {
        color: #d69e2e;
      }

      &[data-log-type="error"] {
        color: #e53e3e;
      }
    }

    // 自定义域日志的特殊样式
    &.domain-stream-log {
      background: #f0fff4;
      border-color: #c6f6d5;

      .stream-log-title {
        background: #f0fff4;
        color: #276749;
      }
    }
  }
.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}

.branch-row {
  display: flex;
  gap: 8px;
  width: 100%;
}

.resource-select-row {
  display: flex;
  gap: 8px;
  width: 100%;
}

.inline-dns-editor {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.create-domain-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.create-domain-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
