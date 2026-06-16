<template>
  <el-drawer
    v-model="drawerVisible"
    :title="isEditMode ? '编辑发布项目' : '新建发布项目'"
    size="80%"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div v-loading="pageLoading" class="market-publish-drawer">
      <!-- 基本信息 -->
      <el-form :model="formData" label-width="80px">
        <el-form-item label="项目名称" required>
          <el-input v-model="formData.name" placeholder="请输入项目名称" />
        </el-form-item>
        <el-form-item label="绑定ip">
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

      <AmplifyAppsSection
        :ctx="createAppCtx"
        :app-slots="appSlots"
        :app-rows="appRows"
        :app-domain-map="appDomainMap"
        :app-domain-loading-map="appDomainLoadingMap"
        :is-any-app-creating="isAnyAppCreating"
        @aws-region-change="handleAwsRegionTemplateChange"
        @open-picker="openAmplifyPickerDialog"
        @open-create="openCreateDialog"
        @open-update="openUpdateAppDialog"
        @clear-slot="clearAppSlot"
        @create-custom-domain="openCreateCustomDomainDialog"
        @app-row-expand="handleAppRowExpand"
        @refresh-domains="refreshAppDomains"
      />

      <el-divider />

      <CloudflareDomainsSection
        v-model:selected-cf-account-ids="selectedCfAccountIds"
        :cf-account-list="cfAccountList"
        :cf-account-loading="cfAccountLoading"
        :created-domains="createdDomains"
        :domain-loading="domainLoading"
        :inline-dns-record-form="inlineDnsRecordForm"
        :inline-dns-submitting="inlineDnsSubmitting"
        :is-dns-records-visible="isDnsRecordsVisible"
        @account-change="loadDomainsBySelectedAccounts"
        @open-create-domain="openCreateDomainDialog"
        @toggle-dns-records="toggleDnsRecords"
        @copy-text="copyText"
        @copy-ns-list="copyNsList"
        @start-inline-dns-record="startInlineDnsRecord"
        @submit-inline-dns-record="submitInlineDnsRecord"
        @cancel-inline-dns-record="cancelInlineDnsRecord"
        @delete-dns-record="handleDeleteDnsRecord"
        @remove-domain="removeDomain"
      />
    </div>

    <template #footer>
      <div class="drawer-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </div>
    </template>

    <!-- ====== 选择 Amplify 应用对话框 ====== -->
    <el-dialog
      v-model="amplifyPickerVisible"
      title="选择 Amplify 应用"
      width="860px"
      :close-on-click-modal="false"
      append-to-body
    >
      <div class="picker-toolbar">
        <el-form :inline="true" :model="amplifyPickerQuery">
          <el-form-item label="应用名称">
            <el-input
              v-model="amplifyPickerQuery.name"
              placeholder="请输入应用名称筛选"
              clearable
              style="width: 220px"
              @keyup.enter="loadAmplifyAppOptions"
            />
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
            <el-button
              type="primary"
              link
              size="small"
              :disabled="isAmplifyAppSelected(row)"
              @click="addAmplifyAppFromPicker(row)"
            >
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
    <el-dialog
      v-model="createAppVisible"
      :title="createAppMode === 'create' ? '新建 Amplify 应用程序' : '更新 Amplify 应用程序'"
      width="min(760px, 92vw)"
      top="6vh"
      class="market-create-app-dialog"
      :close-on-click-modal="false"
      append-to-body
    >
      <el-form :model="createAppForm" label-width="130px" size="default" class="create-app-form">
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
            <el-upload
              ref="zipUploadRef"
              :auto-upload="false"
              :limit="1"
              accept=".zip"
              :on-change="handleZipChange"
              :on-remove="handleZipRemove"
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
          <!-- <el-form-item label="GitLab 仓库" required>
            <el-input v-model="createAppForm.gitlab_repo" placeholder="https://gitlab.com/user/repo.git" />
          </el-form-item> -->
          <GitLabAuthPanel
            :gitlab-url="ampGitlabBase"
            :visible="createAppVisible && createAppForm.deployMode === 'gitlab'"
            v-model="glAccessToken"
            v-model:client-id="createAppForm.gitlab_client_id"
            v-model:repository="createAppForm.gitlab_repo"
            @authorized="onAmpGitlabAuthorized"
          />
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
              <el-input
                :value="createAppForm.resource_name || createAppForm.resource_id"
                placeholder="请选择资源"
                readonly
                style="flex: 1"
              />
              <el-button @click="ampResourceDrawerVisible = true">选择资源</el-button>
            </div>
          </el-form-item>
        </template>
      </el-form>
      <template #footer>
        <el-button @click="createAppVisible = false">取消</el-button>
        <el-button type="primary" :loading="createLoading" @click="handleCreateApp">{{
          createAppMode === 'create' ? '创建' : '更新'
        }}</el-button>
      </template>
    </el-dialog>

    <CreateCustomDomainDialog
      v-model="createCustomDomainVisible"
      :form="createCustomDomainForm"
      @update:form="Object.assign(createCustomDomainForm, $event)"
      :current-amplify-app="currentAmplifyApp"
      :created-domains="createdDomains"
      :creating="creatingCustomDomain"
      @submit="handleCreateCustomDomain"
    />

    <DnsGuideDialog v-model="dnsGuideVisible" :domain="dnsGuideDomain" @copy-text="copyText" />

    <CreateDomainDialog
      v-model="createDomainVisible"
      :form="createDomainForm"
      @update:form="Object.assign(createDomainForm, $event)"
      :selected-cf-accounts="selectedCfAccounts"
      :amplify-bind-options="amplifyBindOptions"
      :creating="creatingDomain"
      @add-row="addCreateDomainRow"
      @submit="handleCreateDomain"
    />
  </el-drawer>
  <!-- 资源选择抽屉 -->
  <ResourcePickerDrawer v-model="ampResourceDrawerVisible" @select="handleSelectAmpResource" />
</template>

<script lang="ts" src="./MarketPublishDrawer.script.ts"></script>

<style scoped lang="scss" src="./MarketPublishDrawer.scss"></style>
