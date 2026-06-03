<template>
  <el-drawer v-model="drawerVisible" :title="isEditMode ? '编辑发布项目' : '新建发布项目'" size="80%" :close-on-click-modal="false" 
    @close="handleClose">
    <div v-loading="pageLoading" class="market-publish-drawer">
      <!-- 基本信息 -->
      <el-form :model="formData" label-width="80px">
        <el-form-item label="项目名称" required>
          <el-input v-model="formData.name" placeholder="请输入项目名称" />
        </el-form-item>
        <el-form-item label="项目描述">
          <el-input v-model="formData.description" type="textarea" :rows="2" placeholder="请输入项目描述（选填）" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="formData.remark" placeholder="备注（选填）" />
        </el-form-item>
      </el-form>

      <el-divider />

      <!-- ====== Amplify 应用 Section ====== -->
      <div class="section-block">
        <div class="section-header">
          <span class="section-title">Amplify 应用</span>
          <el-tag type="info" size="small">这里记录当前发布关联的 Amplify 应用；可先从 Amplify 页面选中已有应用，也可新建</el-tag>
        </div>

        <!-- 账号/区域选择 + 新建按钮 -->
        <div class="amplify-toolbar">
          <el-form :inline="true">
            <el-form-item label="AWS 账号" required>
              <SelectAwsAccount v-model:objValue="createAppCtx.aws_account_id" accountType="aws"
                placeholder="请选择 AWS 账号" style="width: 220px" @change="handleAwsAccountChange" />
            </el-form-item>
            <el-form-item label="区域" required>
              <el-select v-model="createAppCtx.region" placeholder="请选择区域" style="width: 180px" :loading="regionLoading"
                filterable>
                <el-option v-for="r in regionList" :key="r.value" :label="r.label" :value="r.value" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button :disabled="!createAppCtx.aws_account_id || !createAppCtx.region"
                @click="openAmplifyPickerDialog">
                选择应用
              </el-button>
              <el-button type="primary" :disabled="!createAppCtx.aws_account_id || !createAppCtx.region"
                @click="openCreateDialog">
                新建应用
              </el-button>
            </el-form-item>
          </el-form>
        </div>


        <!-- Amplify 应用列表（卡片展示） -->
        <div v-if="amplifyApps.length > 0" class="amplify-apps-grid">
          <div v-for="(app, index) in amplifyApps" :key="index" class="amplify-app-card">
            <div class="app-card-header">
              <span class="app-card-title">{{ app.name }}</span>
              <div class="app-card-actions">
                <el-button type="primary" size="small" plain
                  @click="openCreateCustomDomainDialog(app)">添加自定义域</el-button>
                <el-button type="danger" size="small" text @click="removeAmplifyApp(index)">移除</el-button>
              </div>
            </div>
            <el-collapse class="custom-domain-collapse" :model-value="[`domains-${app.appId}-${index}`]">
              <el-collapse-item :name="`domains-${app.appId}-${index}`">
                <template #title>
                  <div class="custom-domain-collapse-title">
                    <span>自定义域列表</span>
                    <el-tag style="margin-left: 8px" size="small" type="info">{{ app.customDomains?.length || 0
                      }}</el-tag>
                    <el-button size="small" text :loading="amplifyDomainLoadingMap[`${app.region}:${app.appId}`]"
                      @click.stop="loadAmplifyDomains(app)">
                      刷新
                    </el-button>
                  </div>
                </template>
                <div v-if="app.customDomains?.length" class="custom-domain-list">
                  <div v-for="domain in app.customDomains" :key="domain.domainName" style="margin-bottom: 10px"
                    class="custom-domain-item">
                    <div class="custom-domain-main">
                      <el-tag size="small" style="cursor: pointer" @click="copyText(row.type)" type="success">{{ domain.domainName }}</el-tag>
                      <!-- <span class="custom-domain-status">{{ domain.status || 'pending' }}</span> -->
                    </div>
                    <div v-if="domain.certificateVerificationCname" class="custom-domain-dns-record">
                      <el-tag size="small" type="info">CNAME</el-tag>
                      <el-tag size="small" style="cursor: pointer" @click="copyText(domain.certificateVerificationCname)" type="success">{{ domain.certificateVerificationCname }}</el-tag>
                      <el-button size="small" text @click="copyText(domain.certificateVerificationCname)">
                        <template #icon><el-icon>
                            <CopyDocument />
                          </el-icon></template>
                      </el-button>
                    </div>
                    <!-- <div v-if="domain.certificateVerificationDNSRecord" class="custom-domain-dns-record full-record">
                      <span class="dns-record-label">DNS 验证记录</span>
                      <span class="dns-record-value mono">{{ domain.certificateVerificationDNSRecord }}</span>
                      <el-button size="small" text @click="copyText(domain.certificateVerificationDNSRecord)">
                        <template #icon><el-icon><CopyDocument /></el-icon></template>
                      </el-button>
                    </div> -->
                    <div class="custom-domain-actions">
                      <!-- <el-button size="small" type="primary" plain @click="openDnsGuide(domain)">如何配置 DNS</el-button> -->
                      <el-button size="small" @click="openUpdateCustomDomainDialog(app, domain)">编辑</el-button>
                      <el-button size="small" type="danger" plain
                        @click="handleDeleteCustomDomain(app, domain)">删除</el-button>
                    </div>
                  </div>
                </div>
                <el-empty v-else description="暂无自定义域" :image-size="50" />
              </el-collapse-item>
            </el-collapse>
            <div class="app-card-body">
              <div class="app-field-row">
                <span class="field-label">App ID</span>
                <span class="field-value">{{ app.appId }}</span>
                <el-button size="small" text @click="copyText(app.appId)">
                  <template #icon><el-icon>
                      <CopyDocument />
                    </el-icon></template>
                </el-button>
              </div>
              <div class="app-field-row">
                <span class="field-label">默认域名</span>
                <span class="field-value">{{ app.defaultDomain }}</span>
                <el-button size="small" text @click="copyText(app.defaultDomain)">
                  <template #icon><el-icon>
                      <CopyDocument />
                    </el-icon></template>
                </el-button>
              </div>
              <div class="app-field-row" v-if="app.appArn">
                <span class="field-label">ARN</span>
                <span class="field-value arn-text">{{ app.appArn }}</span>
                <el-button size="small" text @click="copyText(app.appArn!)">
                  <template #icon><el-icon>
                      <CopyDocument />
                    </el-icon></template>
                </el-button>
              </div>
              <div class="app-field-row">
                <span class="field-label">区域</span>
                <span class="field-value">{{ app.region }}</span>
              </div>
              <div class="app-field-row" v-if="app.platform">
                <span class="field-label">平台</span>
                <span class="field-value">{{ app.platform }}</span>
              </div>
              <div class="app-field-row" v-if="app.tags && Object.keys(app.tags).length">
                <span class="field-label">标签</span>
                <span class="field-value">{{ Object.keys(app.tags).join(', ') }}</span>
              </div>
            </div>
          </div>
        </div>
        <el-empty v-else description="暂无 Amplify 应用，请先选择账号和区域后新建" :image-size="60" />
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
                新建/选择域名
              </el-button>
            </el-form-item>
          </el-form>
        </div>

        <!-- 已选择账号下的域名列表 -->
        <div v-loading="domainLoading" v-if="createdDomains.length > 0" class="cf-domains-list">
          <div v-for="domain in createdDomains" :key="domain.id" class="cf-domain-card">
            <div class="domain-card-header">
              <div class="domain-info">
                <el-tag style="cursor: pointer" @click="copyText(domain.name)" size="small" type="success" >{{ domain.name }}</el-tag>
                <el-tag size="small" v-if="domain.status === 'active'" type="success"
                  style="margin-left: 8px">可用</el-tag>
                <el-tag size="small" v-else type="danger" style="margin-left: 8px">不可用</el-tag>
              </div>
              <div class="domain-actions">
                <el-button size="small" type="primary" plain @click="startInlineDnsRecord(domain)">添加 DNS 记录</el-button>
                <el-button size="small" type="danger" text @click="removeDomain(domain.id)">移除</el-button>
              </div>
            </div>
            <div class="domain-ns" v-if="domain.name_servers?.length">
              <span class="ns-label">名称服务器：</span>
              <el-tag v-for="ns in domain.name_servers" :key="ns" size="small"
                style="margin-right: 4px; cursor: pointer" @click="copyText(ns)">
                {{ ns }}
              </el-tag>
            </div>
            <!-- DNS 记录列表 -->
            <div class="inline-dns-editor" v-if="inlineDnsRecordForm.zone_id === domain.id">
              <el-select v-model="inlineDnsRecordForm.type" size="small" style="width: 100px">
                <el-option label="CNAME" value="CNAME" />
                <el-option label="A" value="A" />
                <el-option label="TXT" value="TXT" />
                <el-option label="MX" value="MX" />
              </el-select>
              <el-input v-model="inlineDnsRecordForm.name" size="small" placeholder="记录名，如 www" />
              <el-input v-model="inlineDnsRecordForm.content" size="small" placeholder="记录值，可粘贴上方 CNAME" />
              <el-input-number v-model="inlineDnsRecordForm.ttl" size="small" :min="1" :controls="false"
                style="width: 90px" />
              <el-switch v-model="inlineDnsRecordForm.proxied" size="small" active-text="代理" />
              <el-button size="small" type="primary" :loading="inlineDnsSubmitting"
                @click="submitInlineDnsRecord(domain)">提交</el-button>
              <el-button size="small" @click="cancelInlineDnsRecord">取消</el-button>
            </div>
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
                    <el-button type="danger" size="small" text
                      @click="handleDeleteDnsRecord(domain, row)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </div>
            <div v-else class="no-records-hint">暂无 DNS 记录</div>
          </div>
        </div>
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
    <el-dialog v-model="createAppVisible" title="新建 Amplify 应用程序" width="660px" :close-on-click-modal="false"
      append-to-body>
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
          <el-form-item label="GitLab 仓库" required>
            <el-input v-model="createAppForm.gitlab_repo" placeholder="https://gitlab.com/user/repo.git" />
          </el-form-item>
          <el-form-item label="GitLab 授权">
            <GitLabAuthPanel :gitlab-url="ampGitlabBase"
              :visible="createAppVisible && createAppForm.deployMode === 'gitlab'" v-model="glAccessToken"
              v-model:client-id="createAppForm.gitlab_client_id" @authorized="onAmpGitlabAuthorized" />
          </el-form-item>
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
        <el-button type="primary" :loading="createLoading" @click="handleCreateApp">创建</el-button>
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
            placeholder="可从下方 Cloudflare 域名中选择，也可手动输入" style="width: 100%">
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

    <!-- 资源选择抽屉 -->
    <ResourcePickerDrawer v-model="ampResourceDrawerVisible" @select="handleSelectAmpResource" />

    <!-- 创建自定义域弹窗 -->
    <el-dialog v-model="createDomainVisible" title="创建 Amplify 自定义域" width="520px" :close-on-click-modal="false"
      append-to-body>
      <el-form :model="createDomainForm" label-width="100px">
        <el-form-item label="选择账号" required>
          <el-select v-model="createDomainForm.account_id" placeholder="请选择 Cloudflare 账号" style="width: 100%">
            <el-option v-for="acc in selectedCfAccounts" :key="acc.id" :label="`${acc.name} (${acc.email})`"
              :value="acc.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="域名" required>
          <el-input v-model="createDomainForm.name" placeholder="例如：example.com" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDomainVisible = false">取消</el-button>
        <el-button type="primary" :loading="creatingDomain" @click="handleCreateDomain">创建</el-button>
      </template>
    </el-dialog>

    <!-- 添加 DNS 记录弹窗 -->
    <DnsRecordDialog v-model:visible="dnsRecordDialogVisible" :params="dnsRecordDialogParams"
      @submit="handleDnsRecordSubmit" />
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { CopyDocument, Refresh } from '@element-plus/icons-vue';
import type { AmplifyAppSnapshot, DnsRecordFormData } from '@/types/market-publish';
import type { DnsDomain, DnsRecordDialogParams } from '@/types/dns';
import { cloudflareAmplifyProjects, amplify, ec2instance, cloudflare, account } from '@/api';
import SelectAwsAccount from '@/components/selectAwsAccount/index.vue';
import DnsRecordDialog from '@/views/cloud/dns/DnsRecordDialog.vue';
import TagSelector from '@/components/TagSelector/index.vue';
import ResourcePickerDrawer from '@/components/ResourcePickerDrawer/index.vue';
import GitLabAuthPanel from '@/components/GitLabAuthPanel/index.vue';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';
import { convertRegionsToOptions } from '@renderer/utils/aws-regions';
interface Props {
  visible: boolean;
  editId?: number;
}

interface Emits {
  (event: 'update:visible', visible: boolean): void;
  (event: 'saved'): void;
}

const props = withDefaults(defineProps<Props>(), {
  visible: false,
  editId: undefined,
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
});

// ====== Amplify 上下文（账号/区域） ======
const createAppCtx = reactive({
  aws_account_id: '',
  region: '',
});
const regionList = ref<{ label: string; value: string }[]>([]);
const regionLoading = ref(false);



const getRegionLabel = (region: string) => `${regionNameMap[region] || region} (${region})`;

const handleAwsAccountChange = async () => {
  createAppCtx.region = '';
  regionList.value = [];
  if (!createAppCtx.aws_account_id) return;
  regionLoading.value = true;
  try {
    const res = await ec2instance.regionList(String(createAppCtx.aws_account_id));
    const regions = Array.isArray(res?.regions) ? res.regions : [];
    regionList.value = convertRegionsToOptions(regions);
    // regionList.value = regions.map((r: string) => ({
    //   label: getRegionLabel(r),
    //   value: r,
    // })).filter((r: { value: string }) => r.value);
  } catch {
    ElMessage.error('获取区域列表失败');
  } finally {
    regionLoading.value = false;
  }
};

// ====== Amplify 应用列表 ======
const amplifyApps = ref<AmplifyAppSnapshot[]>([]);
const amplifyDomainLoadingMap = ref<Record<string, boolean>>({});
const amplifyPickerVisible = ref(false);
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

const normalizeAmplifyAppSnapshot = (app: Record<string, any>): AmplifyAppSnapshot => ({
  aws_account_id: Number(createAppCtx.aws_account_id),
  region: createAppCtx.region,
  appId: app.appId || app.app_id || '',
  appArn: app.appArn || app.app_arn,
  name: app.name || '',
  defaultDomain: app.defaultDomain || app.default_domain || '',
  repository: app.repository || null,
  platform: app.platform || 'WEB',
  tags: app.tags || {},
  productionBranch: app.productionBranch || app.production_branch || null,
  createTime: app.createTime || app.create_time,
  updateTime: app.updateTime || app.update_time,
});

const isAmplifyAppSelected = (app: AmplifyAppSnapshot) => {
  return amplifyApps.value.some((item) => item.appId === app.appId && item.region === app.region);
};

const openAmplifyPickerDialog = () => {
  if (!createAppCtx.aws_account_id || !createAppCtx.region) {
    ElMessage.warning('请先选择 AWS 账号和区域');
    return;
  }
  amplifyPickerVisible.value = true;
  loadAmplifyAppOptions();
};

const extractCnameTarget = (record?: string) => {
  if (!record) return '';
  const match = record.match(/\bCNAME\b\s+(.+)$/i);
  return (match?.[1] || record).trim().replace(/\.$/, '');
};

const normalizeAmplifyDomain = (domain: Record<string, any>) => {
  const firstSubDomain = Array.isArray(domain.subDomains) && domain.subDomains.length ? domain.subDomains[0] : null;
  const rawRecord =
    domain.certificateVerificationDNSRecord ||
    domain.certificate_verification_dns_record ||
    domain.certificate?.certificateVerificationDNSRecord ||
    domain.certificate?.certificate_verification_dns_record ||
    '';
  return {
    domainName: domain.domainName || domain.domain_name || domain.domain || '',
    subdomain: domain.subdomain || firstSubDomain?.subDomainSetting?.branchName || firstSubDomain?.subdomain || '',
    status: domain.status || domain.domainStatus || 'pending',
    autoSubDomain: domain.autoSubDomain || domain.enableAutoSubDomain || domain.auto_sub_domain,
    certificateVerificationDNSRecord: rawRecord,
    certificateVerificationCname: extractCnameTarget(rawRecord),
  };
};

const loadAmplifyDomains = async (app: AmplifyAppSnapshot) => {
  if (!app.appId) return;
  const key = `${app.region}:${app.appId}`;
  amplifyDomainLoadingMap.value[key] = true;
  try {
    const res = await amplify.listDomains({
      aws_account_id: app.aws_account_id,
      region: app.region,
      appId: app.appId,
    });
    const list = Array.isArray(res?.data) ? res.data : Array.isArray(res?.domains) ? res.domains : Array.isArray(res?.list) ? res.list : Array.isArray(res) ? res : [];
    const domains = list.map((item: Record<string, any>) => normalizeAmplifyDomain(item));
    const idx = amplifyApps.value.findIndex((item) => item.appId === app.appId && item.region === app.region);
    if (idx !== -1) {
      amplifyApps.value[idx] = { ...amplifyApps.value[idx], customDomains: domains };
    }
    if (currentAmplifyApp.value?.appId === app.appId && currentAmplifyApp.value.region === app.region) {
      currentAmplifyApp.value.customDomains = domains;
    }
  } catch {
    ElMessage.error('加载自定义域列表失败');
  } finally {
    amplifyDomainLoadingMap.value[key] = false;
  }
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
    amplifyPickerOptions.value = apps.map((app: Record<string, any>) => normalizeAmplifyAppSnapshot(app));
    // await Promise.all(amplifyPickerOptions.value.map((app) => loadAmplifyDomains(app)));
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
  const snapshot = { ...app, customDomains: app.customDomains || [] };
  amplifyApps.value.push(snapshot);
  amplifyPickerVisible.value = false;
  await loadAmplifyDomains(snapshot);
  ElMessage.success('应用已添加');
};

const removeAmplifyApp = (index: number) => {
  amplifyApps.value.splice(index, 1);
};

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success('已复制到剪贴板');
  } catch {
    ElMessage.warning('复制失败');
  }
};

// ====== 新建 Amplify 应用对话框 ======
const createAppVisible = ref(false);
const createLoading = ref(false);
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
const createCustomDomainForm = reactive({
  domainName: '',
  subdomain: '',
});

const openCreateCustomDomainDialog = (app: AmplifyAppSnapshot) => {
  currentAmplifyApp.value = app;
  createCustomDomainForm.domainName = '';
  createCustomDomainForm.subdomain = '';
  createCustomDomainVisible.value = true;
};

const upsertAmplifyAppCustomDomains = (domains: NonNullable<AmplifyAppSnapshot['customDomains']>) => {
  if (!currentAmplifyApp.value) return;
  currentAmplifyApp.value.customDomains = domains;
  const idx = amplifyApps.value.findIndex((item) => item.appId === currentAmplifyApp.value?.appId && item.region === currentAmplifyApp.value?.region);
  if (idx !== -1) {
    amplifyApps.value[idx] = { ...amplifyApps.value[idx], customDomains: domains };
  }
};

const openDnsGuide = (domain: NonNullable<AmplifyAppSnapshot['customDomains']>[number]) => {
  dnsGuideDomain.value = domain;
  dnsGuideVisible.value = true;
};

const fetchCustomDomainDetail = async (domainName: string) => {
  if (!currentAmplifyApp.value) return null;
  const detail = await amplify.domainDetail({
    aws_account_id: Number(currentAmplifyApp.value.aws_account_id),
    region: currentAmplifyApp.value.region,
    appId: currentAmplifyApp.value.appId,
    domainName,
  });
  return detail?.domain || detail?.data || detail;
};

const openUpdateCustomDomainDialog = (app: AmplifyAppSnapshot, domain: NonNullable<AmplifyAppSnapshot['customDomains']>[number]) => {
  currentAmplifyApp.value = app;
  createCustomDomainForm.domainName = domain.domainName;
  createCustomDomainForm.subdomain = domain.subdomain || '';
  createCustomDomainVisible.value = true;
};

const handleDeleteCustomDomain = async (app: AmplifyAppSnapshot, domain: NonNullable<AmplifyAppSnapshot['customDomains']>[number]) => {
  try {
    await ElMessageBox.confirm(`确认删除自定义域 ${domain.domainName} 吗？`, '提示', { type: 'warning' });
    await amplify.deleteDomain({
      aws_account_id: app.aws_account_id,
      region: app.region,
      appId: app.appId,
      domainName: domain.domainName,
    });
    await loadAmplifyDomains(app);
    ElMessage.success('删除成功');
  } catch {
    // cancel
  }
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
  try {
    await amplify.createDomain({
      aws_account_id: Number(currentAmplifyApp.value.aws_account_id),
      region: currentAmplifyApp.value.region,
      appId: currentAmplifyApp.value.appId,
      domainName: createCustomDomainForm.domainName.trim(),
      subdomain: createCustomDomainForm.subdomain.trim(),
    });
    const detail = await fetchCustomDomainDetail(createCustomDomainForm.domainName.trim());
    const domains = Array.isArray(currentAmplifyApp.value.customDomains)
      ? [...currentAmplifyApp.value.customDomains]
      : [];
    const nextDomain = {
      domainName: detail?.domainName || detail?.domain_name || createCustomDomainForm.domainName.trim(),
      subdomain: detail?.subdomain || createCustomDomainForm.subdomain.trim(),
      status: detail?.status || 'pending',
      autoSubDomain: detail?.autoSubDomain || detail?.auto_sub_domain,
      certificateVerificationDNSRecord: detail?.certificateVerificationDNSRecord || detail?.certificate_verification_dns_record,
    } as NonNullable<AmplifyAppSnapshot['customDomains']>[number];
    const existedIndex = domains.findIndex((item) => item.domainName === nextDomain.domainName);
    if (existedIndex === -1) domains.push(nextDomain);
    else domains[existedIndex] = nextDomain;
    upsertAmplifyAppCustomDomains(domains);
    dnsGuideDomain.value = nextDomain;
    dnsGuideVisible.value = true;
    await loadAmplifyDomains(currentAmplifyApp.value);
    ElMessage.success('自定义域创建成功');
    createCustomDomainVisible.value = false;
  } catch {
    ElMessage.error('自定义域创建失败');
  } finally {
    creatingCustomDomain.value = false;
  }
};

const openCreateDialog = () => {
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
  createAppVisible.value = true;
};

const handleCreateApp = async () => {
  if (createAppForm.deployMode === 'resource') {
    if (!createAppForm.name.trim()) { ElMessage.warning('请输入应用名称'); return; }
    if (!createAppForm.resource_path) { ElMessage.warning('请选择资源'); return; }
    createLoading.value = true;
    try {
      const res = await amplify.createApp({
        aws_account_id: Number(createAppCtx.aws_account_id),
        region: createAppCtx.region,
        name: createAppForm.name,
        tags: createAppForm.tags?.length ? Object.fromEntries(createAppForm.tags.map((t: string) => [t, ''])) : undefined,
        platform: createAppForm.platform,
        resource_url: createAppForm.resource_path,
      });
      pushAppSnapshot(res);
      ElMessage.success('资源部署成功');
      createAppVisible.value = false;
    } catch {
      ElMessage.error('资源部署失败');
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
    const base = {
      aws_account_id: Number(createAppCtx.aws_account_id),
      region: createAppCtx.region,
      name: createAppForm.name,
      tags: createAppForm.tags?.length ? Object.fromEntries(createAppForm.tags.map((t: string) => [t, ''])) : undefined,
      platform: createAppForm.platform,
    };

    if (createAppForm.deployMode === 'zip') {
      const fd = new FormData();
      Object.entries(base).forEach(([k, v]) => { if (v !== undefined) fd.append(k, String(v)); });
      fd.append('file', createAppForm.zipFile!);
      const res = await amplify.createApp(fd);
      pushAppSnapshot(res);
    } else if (createAppForm.deployMode === 's3') {
      const res = await amplify.createApp({ ...base, deploy_s3: createAppForm.deploy_s3 });
      pushAppSnapshot(res);
    } else if (createAppForm.deployMode === 'url') {
      const res = await amplify.createApp({ ...base, deploy_url: createAppForm.deploy_url });
      pushAppSnapshot(res);
    } else {
      // gitlab
      const res = await amplify.createApp({
        ...base,
        deploy_gitlab: {
          gitlab_repo: createAppForm.gitlab_repo,
          gitlab_branch: createAppForm.gitlab_branch || 'main',
          gitlab_token: glAccessToken.value,
        },
      });
      pushAppSnapshot(res);
    }

    ElMessage.success('应用创建成功');
    createAppVisible.value = false;
  } catch {
    ElMessage.error('创建失败');
  } finally {
    createLoading.value = false;
  }
};

const pushAppSnapshot = (res: unknown) => {
  const app = (res as Record<string, unknown>)?.app || (res as Record<string, unknown>)?.data?.app || res;
  const snapshot: AmplifyAppSnapshot = {
    aws_account_id: Number(createAppCtx.aws_account_id),
    region: createAppCtx.region,
    appId: (app as Record<string, string>).appId || (app as Record<string, string>).app_id || '',
    appArn: (app as Record<string, string>).appArn || (app as Record<string, string>).app_arn,
    name: (app as Record<string, string>).name || createAppForm.name,
    defaultDomain: (app as Record<string, string>).defaultDomain || (app as Record<string, string>).default_domain || '',
    platform: (app as Record<string, string>).platform || 'WEB',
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
  amplifyApps.value.push(snapshot);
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

const normalizeCloudflareDomain = (domain: Record<string, any>, accountId?: number): DnsDomain => ({
  account_id: Number(domain.account_id || accountId || 0),
  id: domain.id || domain.zone_id || '',
  cfid: domain.cfid || domain.id || domain.zone_id || '',
  name: domain.name || '',
  status: domain.status || 'active',
  name_servers: domain.name_servers || [],
  original_name_servers: domain.original_name_servers || [],
  create_time: domain.create_time || domain.created_on || '',
  update_time: domain.update_time || domain.modified_on || '',
  records: Array.isArray(domain.records) ? domain.records : [],
  account_name: domain.account_name || '',
  type: domain.type,
});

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
        return list.map((domain: Record<string, any>) => normalizeCloudflareDomain(domain, accountId));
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
const createDomainForm = reactive({
  account_id: undefined as number | undefined,
  name: '',
});

const openCreateDomainDialog = () => {
  if (selectedCfAccounts.value.length === 0) {
    ElMessage.warning('请先选择 Cloudflare 账号');
    return;
  }
  createDomainForm.account_id = selectedCfAccounts.value[0].id;
  createDomainForm.name = '';
  createDomainVisible.value = true;
};

const handleCreateDomain = async () => {
  if (!createDomainForm.account_id || !createDomainForm.name.trim()) {
    ElMessage.warning('请填写完整信息');
    return;
  }
  creatingDomain.value = true;
  try {
    const res = await cloudflare.createDomain({
      account_id: createDomainForm.account_id,
      name: createDomainForm.name.trim(),
    });
    const domain = res?.domain || res;
    createdDomains.value.push(normalizeCloudflareDomain({
      ...domain,
      name: createDomainForm.name.trim(),
      records: [],
    }, createDomainForm.account_id));
    ElMessage.success(`域名 ${createDomainForm.name.trim()} 创建成功`);
    createDomainVisible.value = false;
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

const submitInlineDnsRecord = async (domain: DnsDomain) => {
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
  domain: { id: string; records: { type: string; name: string; content: string }[] },
  record: { type: string; name: string; content: string },
) => {
  ElMessageBox.confirm('确定要删除该 DNS 记录吗？', '提示', { type: 'warning' }).then(() => {
    const idx = domain.records.findIndex(
      (r) => r.type === record.type && r.name === record.name && r.content === record.content,
    );
    if (idx !== -1) {
      domain.records.splice(idx, 1);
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
      amplify_apps: AmplifyAppSnapshot[];
      cloudflare_domains: DnsDomain[];
    };
    formData.name = data.name;
    formData.description = data.description || '';
    formData.remark = data.remark || '';
    amplifyApps.value = (data.amplify_apps || []).map((app) => ({
      ...app,
      customDomains: app.customDomains || [],
    }));
    selectedCfAccountIds.value = data.cloudflare_account_ids || [];
    createdDomains.value = (data.cloudflare_domains || []).map((d) => normalizeCloudflareDomain(d));
    if (amplifyApps.value.length) {
      Promise.all(amplifyApps.value.map((app) => loadAmplifyDomains(app)));
    }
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
  const pendingCustomDomains = amplifyApps.value.flatMap((app) =>
    (app.customDomains || []).filter((domain) => !domain.certificateVerificationDNSRecord)
  );
  if (pendingCustomDomains.length > 0) {
    ElMessage.warning('请先完成自定义域的 DNS 配置，再保存发布项目');
    dnsGuideDomain.value = pendingCustomDomains[0];
    dnsGuideVisible.value = true;
    return;
  }
  saving.value = true;
  try {
    const payload = {
      name: formData.name.trim(),
      description: formData.description,
      cloudflare_account_ids: selectedCfAccountIds.value,
      amplify_apps: amplifyApps.value,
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
        createAppCtx.aws_account_id = '';
        createAppCtx.region = '';
        amplifyApps.value = [];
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

.cf-domains-list {
  display: flex;
  flex-direction: column;
  gap: 12px;

  .cf-domain-card {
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
</style>
