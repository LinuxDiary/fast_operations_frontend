<template>
  <div class="pipeline-page">
    <header class="pipeline-header">
      <div>
        <h2>项目v3</h2>
        <span>基于流水线模板的项目参数、执行和日志查看</span>
      </div>
      <div class="header-actions">
        <el-button :loading="pageLoading" @click="loadAll">刷新</el-button>
        <el-button type="primary" @click="openCreateProject">创建项目</el-button>
      </div>
    </header>

    <section class="summary-strip">
      <div class="summary-item">
        <span class="summary-label">项目</span>
        <strong>{{ projects.length }}</strong>
      </div>
      <div class="summary-item">
        <span class="summary-label">模板</span>
        <strong>{{ templates.length }}</strong>
      </div>
      <div class="summary-item">
        <span class="summary-label">运行中</span>
        <strong>{{ runningCount }}</strong>
      </div>
      <div class="summary-item">
        <span class="summary-label">失败</span>
        <strong class="danger">{{ failedCount }}</strong>
      </div>
    </section>

    <main class="workspace">
      <section class="panel project-panel">
        <div class="panel-title">
          <div>
            <h3>流水线项目</h3>
            <span>创建项目时从模板列表选择模板，参数按模板步骤维护</span>
          </div>
          <el-button type="warning" plain :disabled="selectedProjects.length === 0" @click="openBatchRunDialog">
            批量执行
            <template v-if="selectedProjects.length">({{ selectedProjects.length }})</template>
          </el-button>
        </div>

        <div class="filter-bar">
          <el-input
            v-model="projectQuery.name"
            clearable
            placeholder="搜索项目名"
            class="filter-control"
            @keyup.enter="resetProjectPage"
            @clear="resetProjectPage"
          />
          <el-select
            v-model="projectQuery.templateId"
            clearable
            filterable
            placeholder="全部模板"
            class="filter-control"
            @change="resetProjectPage"
          >
            <el-option v-for="template in templates" :key="template.id" :label="template.name" :value="template.id" />
          </el-select>
          <el-button @click="resetProjectFilters">重置</el-button>
        </div>

        <el-table
          class="project-table"
          :data="pagedProjects"
          v-loading="projectLoading"
          row-key="id"
          height="100%"
          empty-text="暂无流水线项目"
          @selection-change="handleProjectSelectionChange"
        >
          <el-table-column type="selection" width="42" />
          <el-table-column prop="id" label="ID" width="68" />
          <el-table-column label="项目名称" min-width="150" show-overflow-tooltip>
            <template #default="{ row }">
              <button class="link-button strong" @click="focusProjectRuns(row)">{{ row.name }}</button>
            </template>
          </el-table-column>
          <el-table-column label="模板" min-width="220" show-overflow-tooltip>
            <template #default="{ row }">
              {{ getTemplateName(row.template_id) }}
            </template>
          </el-table-column>
          <el-table-column label="步骤" width="84">
            <template #default="{ row }">
              {{ getTemplateSteps(row.template_id).length }}
            </template>
          </el-table-column>
          <el-table-column label="参数" width="84">
            <template #default="{ row }">
              {{ countConfiguredParams(row.params) }}
            </template>
          </el-table-column>
          <el-table-column label="最近执行" width="110">
            <template #default="{ row }">
              <el-tag
                v-if="latestRunByProject.get(row.id)"
                :type="getRunStatusType(latestRunByProject.get(row.id)!.status)"
                size="small"
              >
                {{ getRunStatusText(latestRunByProject.get(row.id)!.status) }}
              </el-tag>
              <span v-else class="muted">未执行</span>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="148">
            <template #default="{ row }">{{ formatTime(row.create_time) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="300" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" plain size="small" @click.stop="openRunDialog(row)">执行</el-button>
              <el-button plain size="small" @click.stop="openEditProject(row)">编辑</el-button>
              <el-button plain size="small" @click.stop="handleCloneProject(row)">克隆</el-button>
              <el-popconfirm title="确定要删除这个流水线项目吗？" @confirm="handleDeleteProject(row)">
                <template #reference>
                  <el-button type="danger" plain size="small" @click.stop>删除</el-button>
                </template>
              </el-popconfirm>
            </template>
          </el-table-column>
        </el-table>

        <el-pagination
          v-model:current-page="projectQuery.page"
          v-model:page-size="projectQuery.size"
          :total="filteredProjects.length"
          :page-sizes="[10, 20, 50]"
          background
          layout="total, sizes, prev, pager, next"
        />
      </section>

      <section class="panel run-panel">
        <div class="panel-title">
          <div>
            <h3>流水线执行</h3>
            <span>后端保留最近 200 条执行记录</span>
          </div>
          <div class="run-actions">
            <el-switch
              v-model="runAutoRefresh"
              active-text="自动刷新"
              inactive-text="手动刷新"
              @change="handleRunAutoRefreshChange"
            />
            <el-button @click="loadRuns" :loading="runLoading">刷新执行</el-button>
          </div>
        </div>

        <div class="filter-bar">
          <el-select
            v-model="runQuery.projectId"
            clearable
            filterable
            placeholder="全部项目"
            class="filter-control"
            @change="resetRunPage"
          >
            <el-option v-for="project in projects" :key="project.id" :label="project.name" :value="project.id" />
          </el-select>
          <el-select
            v-model="runQuery.status"
            clearable
            placeholder="全部状态"
            class="status-filter"
            @change="resetRunPage"
          >
            <el-option label="等待中" value="pending" />
            <el-option label="运行中" value="running" />
            <el-option label="成功" value="success" />
            <el-option label="失败" value="failed" />
            <el-option label="已取消" value="cancelled" />
          </el-select>
        </div>

        <el-table :data="pagedRuns" v-loading="runLoading" row-key="id" height="100%" empty-text="暂无执行记录">
          <el-table-column prop="id" label="Run" width="74" />
          <el-table-column label="项目" min-width="140" show-overflow-tooltip>
            <template #default="{ row }">
              {{ getProjectName(row.project_id) }}
            </template>
          </el-table-column>
          <el-table-column label="入口" min-width="100" show-overflow-tooltip>
            <template #default="{ row }">
              <span v-if="row.entry_step_key">{{ row.entry_step_key }}</span>
              <span v-else class="muted">全量</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="92">
            <template #default="{ row }">
              <el-tag :type="getRunStatusType(row.status)" size="small">{{ getRunStatusText(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="当前步骤" min-width="112" show-overflow-tooltip>
            <template #default="{ row }">{{ row.current_step_key || '-' }}</template>
          </el-table-column>
          <el-table-column label="耗时" width="96">
            <template #default="{ row }">{{ formatDuration(row.started_at, row.finished_at) }}</template>
          </el-table-column>
          <el-table-column label="创建时间" width="136">
            <template #default="{ row }">{{ formatTime(row.create_time) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="178" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="openRunDetail(row)">详情</el-button>
              <el-button v-if="canRetry(row.status)" type="warning" link size="small" @click="handleRetryRun(row)">
                重试
              </el-button>
              <el-button v-if="canCancel(row.status)" type="danger" link size="small" @click="handleCancelRun(row)">
                取消
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <el-pagination
          v-model:current-page="runQuery.page"
          v-model:page-size="runQuery.size"
          :total="filteredRuns.length"
          :page-sizes="[10, 20, 50]"
          background
          layout="total, sizes, prev, pager, next"
        />
      </section>
    </main>

    <el-drawer v-model="projectDrawerVisible" :title="projectDrawerTitle" size="760px" destroy-on-close>
      <el-form
        ref="projectFormRef"
        :model="projectForm"
        :rules="projectFormRules"
        label-position="top"
        class="drawer-form"
      >
        <div class="form-grid">
          <el-form-item label="项目名称" prop="name">
            <el-input v-model="projectForm.name" maxlength="120" show-word-limit placeholder="请输入项目名称" />
          </el-form-item>
          <el-form-item label="流水线模板" prop="template_id">
            <el-select
              v-model="projectForm.template_id"
              filterable
              placeholder="请选择模板"
              @change="handleProjectTemplateChange"
            >
              <el-option v-for="template in templates" :key="template.id" :label="template.name" :value="template.id" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item label="描述">
          <el-input v-model="projectForm.description" type="textarea" :rows="2" placeholder="项目说明" />
        </el-form-item>

        <section v-if="selectedProjectTemplate" class="template-readonly">
          <div class="template-title">
            <strong>{{ selectedProjectTemplate.name }}</strong>
            <span>{{ selectedProjectTemplate.steps.length }} 个步骤</span>
          </div>
          <p>{{ selectedProjectTemplate.description || '暂无模板描述' }}</p>
        </section>

        <section class="step-editor-list">
          <div v-for="step in projectFormSteps" :key="step.step_key" class="step-editor">
            <div class="step-head">
              <div>
                <strong>{{ getStepTitle(step) }}</strong>
                <span>{{ step.step_key }} · {{ getStepKindLabel(step.step_kind) }}</span>
              </div>
              <el-tag v-if="step.exposed" type="success" size="small">开放执行</el-tag>
            </div>
            <div v-if="hasRenderableStepParams(step)" class="param-body">
              <GitLabAuthPanel
                v-if="hasGitlabAuthParams(step)"
                class="gitlab-param-panel"
                fixed-project-v2
                repo-picker
                repository-label="GitLab 仓库"
                :visible="projectDrawerVisible"
                :model-value="getStringParamValue(projectForm.params, step.step_key, 'auth_ref')"
                :repository="getStringParamValue(projectForm.params, step.step_key, 'repo_url')"
                @update:model-value="value => setDirectParamValue(projectForm.params, step.step_key, 'auth_ref', value)"
                @authorized="value => setDirectParamValue(projectForm.params, step.step_key, 'auth_ref', value)"
                @update:repository="value => setDirectParamValue(projectForm.params, step.step_key, 'repo_url', value)"
              />
              <div v-if="getVisibleStepParams(step).length" class="param-grid">
                <el-form-item v-for="param in getVisibleStepParams(step)" :key="param.name" class="param-item">
                  <template #label>
                    <span class="param-label">
                      {{ param.name }}
                      <em v-if="param.required">*</em>
                      <small v-if="isWritebackField(step.step_kind, param.name)">自动回写</small>
                    </span>
                  </template>
                  <SelectHost
                    v-if="isHostSelectorParam(param.name)"
                    :obj-value="getSingleSelectValue(projectForm.params, step.step_key, param.name)"
                    :placeholder="param.description || '请选择服务器'"
                    style="width: 100%"
                    @update:obj-value="value => setSingleSelectParam(projectForm.params, step.step_key, param, value)"
                  />
                  <SelectCloudHost
                    v-else-if="isCloudHostSelectorParam(param.name)"
                    :obj-value="getSingleSelectValue(projectForm.params, step.step_key, param.name)"
                    :placeholder="param.description || '请选择云主机'"
                    style="width: 100%"
                    @update:obj-value="value => setSingleSelectParam(projectForm.params, step.step_key, param, value)"
                  />
                  <SelectHostTemplate
                    v-else-if="isLaunchTemplateParam(param.name)"
                    :obj-value="getStringParamValue(projectForm.params, step.step_key, param.name)"
                    width="100%"
                    @update:obj-value="value => setParamValue(projectForm.params, step.step_key, param, value)"
                  />
                  <SelectAwsAccount
                    v-else-if="isAwsAccountParam(param.name)"
                    :obj-value="getStringParamValue(projectForm.params, step.step_key, param.name)"
                    account-type="aws"
                    width="100%"
                    :placeholder="param.description || '请选择 AWS 账号'"
                    @update:obj-value="
                      value => handleAwsAccountParamChange(projectForm.params, step.step_key, param, value)
                    "
                  />
                  <el-select
                    v-else-if="isAwsRegionParam(param.name)"
                    :model-value="getStringParamValue(projectForm.params, step.step_key, param.name)"
                    :loading="isAwsRegionLoading(projectForm.params, step.step_key)"
                    :disabled="!getAwsAccountId(projectForm.params, step.step_key)"
                    filterable
                    clearable
                    :placeholder="param.description || '请选择 AWS 区域'"
                    style="width: 100%"
                    @visible-change="visible => handleAwsRegionVisible(projectForm.params, step.step_key, visible)"
                    @update:model-value="
                      value => handleAwsRegionParamChange(projectForm.params, step.step_key, param, value)
                    "
                  >
                    <el-option
                      v-for="region in getAwsRegionOptions(projectForm.params, step.step_key)"
                      :key="region.value"
                      :label="region.label"
                      :value="region.value"
                    />
                  </el-select>
                  <KeyPairSelector
                    v-else-if="isKeyPairParam(param.name)"
                    :model-value="getStringParamValue(projectForm.params, step.step_key, param.name)"
                    :aws_account_id="getAwsAccountId(projectForm.params, step.step_key)"
                    :region="getStringParamValue(projectForm.params, step.step_key, 'region')"
                    has-secret
                    @update:model-value="value => setParamValue(projectForm.params, step.step_key, param, value)"
                  />
                  <SubnetSelector
                    v-else-if="isSubnetParam(param.name)"
                    :model-value="getParamValue(projectForm.params, step.step_key, param.name)"
                    :aws_account_id="getAwsAccountId(projectForm.params, step.step_key)"
                    :region="getStringParamValue(projectForm.params, step.step_key, 'region')"
                    :disabled="!getAwsAccountId(projectForm.params, step.step_key)"
                    @update:model-value="value => setParamValue(projectForm.params, step.step_key, param, value)"
                  />
                  <SelectStartupTask
                    v-else-if="isStartupTaskParam(param.name)"
                    :model-value="getStringParamValue(projectForm.params, step.step_key, param.name)"
                    style="width: 100%"
                    @update:model-value="value => setParamValue(projectForm.params, step.step_key, param, value)"
                  />
                  <GitLabBranchSelect
                    v-else-if="isGitlabBranchParam(step, param.name)"
                    :model-value="getStringParamValue(projectForm.params, step.step_key, param.name)"
                    :repository="getStringParamValue(projectForm.params, step.step_key, 'repo_url')"
                    :token="getStringParamValue(projectForm.params, step.step_key, 'auth_ref')"
                    fixed-project-v2
                    :placeholder="param.description || '选择或输入分支名'"
                    @update:model-value="value => setParamValue(projectForm.params, step.step_key, param, value)"
                  />
                  <el-input
                    v-else-if="param.type === 'object'"
                    type="textarea"
                    :rows="3"
                    :model-value="projectJsonDrafts[getParamKey(step.step_key, param.name)] || ''"
                    :placeholder="`${param.description}，请输入 JSON 对象`"
                    @update:model-value="
                      value => setJsonDraft(projectJsonDrafts, getParamKey(step.step_key, param.name), value)
                    "
                  />
                  <el-input-number
                    v-else-if="param.type === 'number'"
                    :controls="false"
                    :model-value="getNumberParamValue(projectForm.params, step.step_key, param.name)"
                    :placeholder="param.description"
                    class="full-input"
                    @update:model-value="value => setParamValue(projectForm.params, step.step_key, param, value)"
                  />
                  <el-input
                    v-else
                    clearable
                    :model-value="getStringParamValue(projectForm.params, step.step_key, param.name)"
                    :placeholder="param.description"
                    @update:model-value="value => setParamValue(projectForm.params, step.step_key, param, value)"
                  />
                </el-form-item>
              </div>
            </div>
            <el-empty v-else description="该步骤暂无可配置参数" :image-size="48" />
          </div>
        </section>
      </el-form>
      <template #footer>
        <el-button @click="projectDrawerVisible = false">取消</el-button>
        <el-button type="primary" :loading="projectSaving" @click="submitProject">保存</el-button>
      </template>
    </el-drawer>

    <el-dialog
      v-model="runDialogVisible"
      :title="runDialogTitle"
      width="720px"
      top="5vh"
      class="pipeline-run-dialog"
      destroy-on-close
    >
      <div class="run-dialog-content">
        <div class="run-targets">
          <el-tag v-for="project in runTargets" :key="project.id" effect="plain">{{ project.name }}</el-tag>
        </div>
        <el-form label-position="top" class="drawer-form run-form">
          <el-form-item label="执行范围" class="run-scope-item">
            <div class="scope-switcher" role="radiogroup" aria-label="执行范围">
              <button
                type="button"
                class="scope-button"
                :class="{ active: runForm.entry_step_key === '' }"
                @click="selectRunEntry('')"
              >
                全量执行
              </button>
              <button
                v-for="step in commonRunStepOptions"
                :key="step.step_key"
                type="button"
                class="scope-button"
                :class="{ active: runForm.entry_step_key === step.step_key }"
                @click="selectRunEntry(step.step_key)"
              >
                <span>{{ getStepTitle(step) }}</span>
                <small>{{ step.step_key }}</small>
              </button>
            </div>
          </el-form-item>

          <el-alert
            v-if="runTargets.length > 1 && !runTemplate"
            type="info"
            :closable="false"
            title="已选择多个不同模板的项目；可全量执行，只有公共步骤支持填写本次覆盖参数。"
          />

          <section class="step-editor-list compact run-param-scroll">
            <div v-for="step in runParamSteps" :key="step.step_key" class="step-editor">
              <div class="step-head">
                <div>
                  <strong>{{ getStepTitle(step) }}</strong>
                  <span>本次覆盖参数，不会写回项目参数集</span>
                </div>
              </div>
              <div v-if="hasRenderableStepParams(step)" class="param-body">
                <GitLabAuthPanel
                  v-if="hasGitlabAuthParams(step)"
                  class="gitlab-param-panel"
                  fixed-project-v2
                  repo-picker
                  repository-label="GitLab 仓库"
                  :visible="runDialogVisible"
                  :model-value="getStringParamValue(runForm.params, step.step_key, 'auth_ref')"
                  :repository="getStringParamValue(runForm.params, step.step_key, 'repo_url')"
                  @update:model-value="value => setDirectParamValue(runForm.params, step.step_key, 'auth_ref', value)"
                  @authorized="value => setDirectParamValue(runForm.params, step.step_key, 'auth_ref', value)"
                  @update:repository="value => setDirectParamValue(runForm.params, step.step_key, 'repo_url', value)"
                />
                <div v-if="getVisibleStepParams(step).length" class="param-grid">
                  <el-form-item v-for="param in getVisibleStepParams(step)" :key="param.name" class="param-item">
                    <template #label>
                      <span class="param-label">
                        {{ param.name }}
                        <small v-if="isWritebackField(step.step_kind, param.name)">自动回写</small>
                      </span>
                    </template>
                    <SelectHost
                      v-if="isHostSelectorParam(param.name)"
                      :obj-value="getSingleSelectValue(runForm.params, step.step_key, param.name)"
                      :placeholder="param.description || '请选择服务器'"
                      style="width: 100%"
                      @update:obj-value="value => setSingleSelectParam(runForm.params, step.step_key, param, value)"
                    />
                    <SelectCloudHost
                      v-else-if="isCloudHostSelectorParam(param.name)"
                      :obj-value="getSingleSelectValue(runForm.params, step.step_key, param.name)"
                      :placeholder="param.description || '请选择云主机'"
                      style="width: 100%"
                      @update:obj-value="value => setSingleSelectParam(runForm.params, step.step_key, param, value)"
                    />
                    <SelectHostTemplate
                      v-else-if="isLaunchTemplateParam(param.name)"
                      :obj-value="getStringParamValue(runForm.params, step.step_key, param.name)"
                      width="100%"
                      @update:obj-value="value => setParamValue(runForm.params, step.step_key, param, value)"
                    />
                    <SelectAwsAccount
                      v-else-if="isAwsAccountParam(param.name)"
                      :obj-value="getStringParamValue(runForm.params, step.step_key, param.name)"
                      account-type="aws"
                      width="100%"
                      :placeholder="param.description || '请选择 AWS 账号'"
                      @update:obj-value="
                        value => handleAwsAccountParamChange(runForm.params, step.step_key, param, value)
                      "
                    />
                    <el-select
                      v-else-if="isAwsRegionParam(param.name)"
                      :model-value="getStringParamValue(runForm.params, step.step_key, param.name)"
                      :loading="isAwsRegionLoading(runForm.params, step.step_key)"
                      :disabled="!getAwsAccountId(runForm.params, step.step_key)"
                      filterable
                      clearable
                      :placeholder="param.description || '请选择 AWS 区域'"
                      style="width: 100%"
                      @visible-change="visible => handleAwsRegionVisible(runForm.params, step.step_key, visible)"
                      @update:model-value="
                        value => handleAwsRegionParamChange(runForm.params, step.step_key, param, value)
                      "
                    >
                      <el-option
                        v-for="region in getAwsRegionOptions(runForm.params, step.step_key)"
                        :key="region.value"
                        :label="region.label"
                        :value="region.value"
                      />
                    </el-select>
                    <KeyPairSelector
                      v-else-if="isKeyPairParam(param.name)"
                      :model-value="getStringParamValue(runForm.params, step.step_key, param.name)"
                      :aws_account_id="getAwsAccountId(runForm.params, step.step_key)"
                      :region="getStringParamValue(runForm.params, step.step_key, 'region')"
                      has-secret
                      @update:model-value="value => setParamValue(runForm.params, step.step_key, param, value)"
                    />
                    <SubnetSelector
                      v-else-if="isSubnetParam(param.name)"
                      :model-value="getParamValue(runForm.params, step.step_key, param.name)"
                      :aws_account_id="getAwsAccountId(runForm.params, step.step_key)"
                      :region="getStringParamValue(runForm.params, step.step_key, 'region')"
                      :disabled="!getAwsAccountId(runForm.params, step.step_key)"
                      @update:model-value="value => setParamValue(runForm.params, step.step_key, param, value)"
                    />
                    <SelectStartupTask
                      v-else-if="isStartupTaskParam(param.name)"
                      :model-value="getStringParamValue(runForm.params, step.step_key, param.name)"
                      style="width: 100%"
                      @update:model-value="value => setParamValue(runForm.params, step.step_key, param, value)"
                    />
                    <GitLabBranchSelect
                      v-else-if="isGitlabBranchParam(step, param.name)"
                      :model-value="getStringParamValue(runForm.params, step.step_key, param.name)"
                      :repository="getStringParamValue(runForm.params, step.step_key, 'repo_url')"
                      :token="getStringParamValue(runForm.params, step.step_key, 'auth_ref')"
                      fixed-project-v2
                      :placeholder="param.description || '选择或输入分支名'"
                      @update:model-value="value => setParamValue(runForm.params, step.step_key, param, value)"
                    />
                    <el-input
                      v-else-if="param.type === 'object'"
                      type="textarea"
                      :rows="3"
                      :model-value="runJsonDrafts[getParamKey(step.step_key, param.name)] || ''"
                      :placeholder="`${param.description}，请输入 JSON 对象`"
                      @update:model-value="
                        value => setJsonDraft(runJsonDrafts, getParamKey(step.step_key, param.name), value)
                      "
                    />
                    <el-input-number
                      v-else-if="param.type === 'number'"
                      :controls="false"
                      :model-value="getNumberParamValue(runForm.params, step.step_key, param.name)"
                      :placeholder="param.description"
                      class="full-input"
                      @update:model-value="value => setParamValue(runForm.params, step.step_key, param, value)"
                    />
                    <el-input
                      v-else
                      clearable
                      :model-value="getStringParamValue(runForm.params, step.step_key, param.name)"
                      :placeholder="param.description"
                      @update:model-value="value => setParamValue(runForm.params, step.step_key, param, value)"
                    />
                  </el-form-item>
                </div>
              </div>
              <el-empty v-else description="该步骤暂无可覆盖参数" :image-size="48" />
            </div>
          </section>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="runDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="runSubmitting" @click="submitRun">开始执行</el-button>
      </template>
    </el-dialog>

    <el-drawer v-model="runDetailVisible" title="执行详情" size="720px" destroy-on-close>
      <div v-if="activeRun" class="run-detail">
        <section class="run-meta">
          <div>
            <span>Run ID</span>
            <strong>#{{ activeRun.id }}</strong>
          </div>
          <div>
            <span>项目</span>
            <strong>{{ getProjectName(activeRun.project_id) }}</strong>
          </div>
          <div>
            <span>状态</span>
            <el-tag :type="getRunStatusType(activeRun.status)">{{ getRunStatusText(activeRun.status) }}</el-tag>
          </div>
          <div>
            <span>耗时</span>
            <strong>{{ formatDuration(activeRun.started_at, activeRun.finished_at) }}</strong>
          </div>
        </section>

        <div class="detail-actions">
          <el-button @click="refreshRunDetail" :loading="stepLoading">刷新</el-button>
          <el-button v-if="canRetry(activeRun.status)" type="warning" plain @click="handleRetryRun(activeRun)"
            >重试</el-button
          >
          <el-button v-if="canCancel(activeRun.status)" type="danger" plain @click="handleCancelRun(activeRun)"
            >取消</el-button
          >
        </div>

        <el-timeline v-loading="stepLoading">
          <el-timeline-item
            v-for="step in activeRunSteps"
            :key="step.id"
            :type="getStepTimelineType(step.status)"
            :timestamp="formatTime(step.create_time)"
            placement="top"
          >
            <div class="step-run">
              <div class="step-run-head">
                <div>
                  <strong>{{ step.step_key }}</strong>
                  <span>{{ getStepKindLabel(step.step_kind) }}</span>
                </div>
                <el-tag :type="getStepStatusType(step.status)" size="small">{{
                  getStepStatusText(step.status)
                }}</el-tag>
              </div>
              <div class="step-run-meta">
                <span>开始：{{ formatTime(step.started_at) }}</span>
                <span>完成：{{ formatTime(step.finished_at) }}</span>
                <span>耗时：{{ formatDuration(step.started_at, step.finished_at) }}</span>
              </div>
              <el-alert v-if="step.error_message" type="error" :closable="false" :title="step.error_message" />
              <el-collapse>
                <el-collapse-item title="输入 / 输出 / 日志">
                  <div class="payload-grid">
                    <div>
                      <label>输入</label>
                      <pre>{{ formatJson(step.input_payload) }}</pre>
                    </div>
                    <div>
                      <label>输出</label>
                      <pre>{{ formatJson(step.output_payload) }}</pre>
                    </div>
                  </div>
                  <label class="log-label">日志</label>
                  <pre class="log-block">{{ step.logs || '暂无日志' }}</pre>
                </el-collapse-item>
              </el-collapse>
            </div>
          </el-timeline-item>
        </el-timeline>
      </div>
      <el-empty v-else description="请选择执行记录" />
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { ec2instance } from '@/api';
import { pipelineProjectApi, pipelineRunApi, pipelineTemplateApi } from '@/api/pipeline';
import { formatDate } from '@/utils/date';
import { convertRegionsToOptions, reorderOptionsByRecent } from '@/utils/aws-regions';
import GitLabBranchSelect from '@/components/GitLabBranchSelect/index.vue';
import GitLabAuthPanel from '@/components/GitLabAuthPanel/index.vue';
import KeyPairSelector from '@/views/cloud/host/components/KeyPairSelector.vue';
import SelectAwsAccount from '@/components/selectAwsAccount/index.vue';
import SelectCloudHost from '@/components/selectCloudHost/index.vue';
import SelectHost from '@/components/selectHost/index.vue';
import SelectHostTemplate from '@/components/selectHostTemplate/index.vue';
import SelectStartupTask from '@/components/selectStartupTask/index.vue';
import SubnetSelector from '@/views/cloud/host/components/SubnetSelector.vue';
import type {
  PipelineProject,
  PipelineProjectParams,
  PipelineRun,
  PipelineRunStatus,
  PipelineStepKind,
  PipelineStepParamSchema,
  PipelineStepRun,
  PipelineStepRunStatus,
  PipelineTemplate,
  PipelineTemplateStep,
} from '@/types/project-v3-pipeline';

type JsonDrafts = Record<string, string>;
type AwsRegionOption = { label: string; value: string };

const GITLAB_AUTH_PARAM_NAMES = new Set(['repo_url', 'auth_ref']);
const CLOUD_HOST_PARAM_NAMES = new Set(['cloud_instance_id', 'cloud_instance_resource_id']);
const AWS_ACCOUNT_PARAM_NAMES = new Set(['aws_account_id', 'account_id']);
const AWS_REGION_PARAM_NAMES = new Set(['region', 'aws_region']);

const pageLoading = ref(false);
const projectLoading = ref(false);
const runLoading = ref(false);
const projectSaving = ref(false);
const runSubmitting = ref(false);
const stepLoading = ref(false);
const runAutoRefresh = ref(false);
let runAutoRefreshTimer: ReturnType<typeof window.setInterval> | null = null;

const projects = ref<PipelineProject[]>([]);
const templates = ref<PipelineTemplate[]>([]);
const runs = ref<PipelineRun[]>([]);
const selectedProjects = ref<PipelineProject[]>([]);

const projectQuery = reactive({
  page: 1,
  size: 20,
  name: '',
  templateId: '' as number | '',
});

const runQuery = reactive({
  page: 1,
  size: 20,
  status: '' as PipelineRunStatus | '',
  projectId: '' as number | '',
});

const projectDrawerVisible = ref(false);
const editingProjectId = ref<number | null>(null);
const projectFormRef = ref<FormInstance>();
const projectForm = reactive({
  name: '',
  description: '',
  template_id: undefined as number | undefined,
  params: {} as PipelineProjectParams,
});
const projectJsonDrafts = reactive<JsonDrafts>({});

const runDialogVisible = ref(false);
const runTargets = ref<PipelineProject[]>([]);
const runForm = reactive({
  entry_step_key: '',
  params: {} as PipelineProjectParams,
});
const runJsonDrafts = reactive<JsonDrafts>({});

const runDetailVisible = ref(false);
const activeRun = ref<PipelineRun | null>(null);
const activeRunSteps = ref<PipelineStepRun[]>([]);

const stepKindSchemas = ref<Awaited<ReturnType<typeof pipelineTemplateApi.stepKinds>>>([]);
const awsRegionOptions = reactive<Record<string, AwsRegionOption[]>>({});
const awsRegionLoading = reactive<Record<string, boolean>>({});

const projectFormRules: FormRules = {
  name: [{ required: true, message: '请输入项目名称', trigger: 'blur' }],
  template_id: [{ required: true, message: '请选择流水线模板', trigger: 'change' }],
};

const templateMap = computed(() => new Map(templates.value.map(template => [template.id, template])));
const projectMap = computed(() => new Map(projects.value.map(project => [project.id, project])));
const schemaMap = computed(() => new Map(stepKindSchemas.value.map(schema => [schema.step_kind, schema])));

const runningCount = computed(
  () => runs.value.filter(run => run.status === 'running' || run.status === 'pending').length
);
const failedCount = computed(() => runs.value.filter(run => run.status === 'failed').length);

const filteredProjects = computed(() => {
  const keyword = projectQuery.name.trim().toLowerCase();
  return projects.value.filter(project => {
    const matchName = !keyword || project.name.toLowerCase().includes(keyword);
    const matchTemplate = !projectQuery.templateId || project.template_id === projectQuery.templateId;
    return matchName && matchTemplate;
  });
});

const pagedProjects = computed(() => {
  const start = (projectQuery.page - 1) * projectQuery.size;
  return filteredProjects.value.slice(start, start + projectQuery.size);
});

const filteredRuns = computed(() => {
  return runs.value.filter(run => {
    const matchProject = !runQuery.projectId || run.project_id === runQuery.projectId;
    const matchStatus = !runQuery.status || run.status === runQuery.status;
    return matchProject && matchStatus;
  });
});

const pagedRuns = computed(() => {
  const start = (runQuery.page - 1) * runQuery.size;
  return filteredRuns.value.slice(start, start + runQuery.size);
});

const latestRunByProject = computed(() => {
  const map = new Map<number, PipelineRun>();
  for (const run of runs.value) {
    if (run.project_id == null || map.has(run.project_id)) continue;
    map.set(run.project_id, run);
  }
  return map;
});

const selectedProjectTemplate = computed(() =>
  projectForm.template_id ? templateMap.value.get(projectForm.template_id) : undefined
);

const projectFormSteps = computed(() => selectedProjectTemplate.value?.steps ?? []);

const runDialogTitle = computed(() => {
  if (runTargets.value.length === 1) return `执行流水线 - ${runTargets.value[0].name}`;
  return `批量执行流水线（${runTargets.value.length} 个项目）`;
});

const projectDrawerTitle = computed(() => (editingProjectId.value ? '编辑项目v3' : '创建项目v3'));

const runTemplate = computed(() => {
  const templateIds = Array.from(new Set(runTargets.value.map(project => project.template_id)));
  if (templateIds.length !== 1) return undefined;
  return templateMap.value.get(templateIds[0]);
});

const commonRunStepOptions = computed(() => {
  if (runTargets.value.length === 0) return [];
  const stepLists = runTargets.value.map(project => getTemplateSteps(project.template_id));
  if (stepLists.some(steps => steps.length === 0)) return [];
  const [firstSteps] = stepLists;
  return firstSteps.filter(step =>
    stepLists.every(steps =>
      steps.some(candidate => candidate.step_key === step.step_key && candidate.step_kind === step.step_kind)
    )
  );
});

const runParamSteps = computed(() => {
  if (runForm.entry_step_key) {
    const step = commonRunStepOptions.value.find(item => item.step_key === runForm.entry_step_key);
    return step ? [step] : [];
  }
  return runTemplate.value?.steps ?? [];
});

const loadAll = async () => {
  pageLoading.value = true;
  try {
    await Promise.all([loadTemplates(), loadProjects(), loadRuns(), loadStepKinds()]);
  } finally {
    pageLoading.value = false;
  }
};

const loadTemplates = async () => {
  templates.value = await pipelineTemplateApi.list();
};

const loadStepKinds = async () => {
  stepKindSchemas.value = await pipelineTemplateApi.stepKinds();
};

const loadProjects = async () => {
  projectLoading.value = true;
  try {
    projects.value = await pipelineProjectApi.list();
  } finally {
    projectLoading.value = false;
  }
};

const loadRuns = async () => {
  if (runLoading.value) return;
  runLoading.value = true;
  try {
    runs.value = await pipelineRunApi.list();
  } finally {
    runLoading.value = false;
  }
};

const startRunAutoRefresh = () => {
  stopRunAutoRefresh();
  runAutoRefreshTimer = window.setInterval(() => {
    void loadRuns();
  }, 5000);
};

const stopRunAutoRefresh = () => {
  if (!runAutoRefreshTimer) return;
  window.clearInterval(runAutoRefreshTimer);
  runAutoRefreshTimer = null;
};

const handleRunAutoRefreshChange = (enabled: boolean) => {
  if (enabled) {
    void loadRuns();
    startRunAutoRefresh();
    return;
  }
  stopRunAutoRefresh();
};

const resetProjectPage = () => {
  projectQuery.page = 1;
};

const resetRunPage = () => {
  runQuery.page = 1;
};

const resetProjectFilters = () => {
  projectQuery.name = '';
  projectQuery.templateId = '';
  resetProjectPage();
};

const handleProjectSelectionChange = (rows: PipelineProject[]) => {
  selectedProjects.value = rows;
};

const focusProjectRuns = (project: PipelineProject) => {
  runQuery.projectId = project.id;
  resetRunPage();
};

const clearRecord = (record: Record<string, unknown>) => {
  Object.keys(record).forEach(key => {
    delete record[key];
  });
};

const cloneValue = <T,>(value: T): T => JSON.parse(JSON.stringify(value ?? {}));

const openCreateProject = () => {
  editingProjectId.value = null;
  projectForm.name = '';
  projectForm.description = '';
  projectForm.template_id = templates.value.length === 1 ? templates.value[0].id : undefined;
  projectForm.params = {};
  clearRecord(projectJsonDrafts);
  prepareJsonDrafts(projectForm.params, projectJsonDrafts, projectFormSteps.value);
  projectDrawerVisible.value = true;
};

const openEditProject = (row: PipelineProject) => {
  editingProjectId.value = row.id;
  projectForm.name = row.name;
  projectForm.description = row.description ?? '';
  projectForm.template_id = row.template_id;
  projectForm.params = cloneValue(row.params ?? {});
  clearRecord(projectJsonDrafts);
  prepareJsonDrafts(projectForm.params, projectJsonDrafts, projectFormSteps.value);
  projectDrawerVisible.value = true;
};

const handleProjectTemplateChange = () => {
  projectForm.params = {};
  clearRecord(projectJsonDrafts);
  prepareJsonDrafts(projectForm.params, projectJsonDrafts, projectFormSteps.value);
};

const submitProject = async () => {
  await projectFormRef.value?.validate();
  if (!projectForm.template_id) {
    ElMessage.warning('请选择流水线模板');
    return;
  }
  const params = buildParamsWithObjectDrafts(projectForm.params, projectJsonDrafts, projectFormSteps.value);
  if (!params) return;

  projectSaving.value = true;
  try {
    if (editingProjectId.value) {
      await pipelineProjectApi.update(editingProjectId.value, {
        name: projectForm.name.trim(),
        description: projectForm.description,
        template_id: projectForm.template_id,
        params,
      });
      ElMessage.success('项目已更新');
    } else {
      await pipelineProjectApi.create({
        name: projectForm.name.trim(),
        description: projectForm.description,
        template_id: projectForm.template_id,
        params,
      });
      ElMessage.success('项目已创建');
    }
    projectDrawerVisible.value = false;
    await loadProjects();
  } finally {
    projectSaving.value = false;
  }
};

const handleCloneProject = async (row: PipelineProject) => {
  const { value } = await ElMessageBox.prompt('请输入新项目名称', `克隆 ${row.name}`, {
    inputValue: `${row.name}_copy`,
    inputValidator: value => (String(value || '').trim() ? true : '项目名称不能为空'),
  });
  await pipelineProjectApi.clone(row.id, { name: String(value).trim() });
  ElMessage.success('克隆成功');
  await loadProjects();
};

const handleDeleteProject = async (row: PipelineProject) => {
  await pipelineProjectApi.delete(row.id);
  ElMessage.success('删除成功');
  await loadProjects();
};

const openRunDialog = (project: PipelineProject) => {
  runTargets.value = [project];
  resetRunForm();
  runDialogVisible.value = true;
};

const openBatchRunDialog = () => {
  if (selectedProjects.value.length === 0) {
    ElMessage.warning('请先选择要执行的项目');
    return;
  }
  runTargets.value = [...selectedProjects.value];
  resetRunForm();
  runDialogVisible.value = true;
};

const resetRunForm = () => {
  runForm.entry_step_key = '';
  runForm.params = {};
  clearRecord(runJsonDrafts);
  prepareJsonDrafts(runForm.params, runJsonDrafts, runParamSteps.value);
};

const selectRunEntry = (stepKey: string) => {
  if (runForm.entry_step_key === stepKey) return;
  runForm.entry_step_key = stepKey;
  handleRunEntryChange();
};

const handleRunEntryChange = () => {
  runForm.params = {};
  clearRecord(runJsonDrafts);
  prepareJsonDrafts(runForm.params, runJsonDrafts, runParamSteps.value);
};

const submitRun = async () => {
  if (runTargets.value.length === 0) return;
  const params = buildParamsWithObjectDrafts(runForm.params, runJsonDrafts, runParamSteps.value);
  if (!params) return;

  runSubmitting.value = true;
  try {
    const projectIds = runTargets.value.map(project => project.id);
    if (projectIds.length === 1 && !runForm.entry_step_key) {
      const run = await pipelineRunApi.create({ project_id: projectIds[0], params });
      ElMessage.success(`已创建执行 #${run.id}`);
      runQuery.projectId = projectIds[0];
    } else {
      const results = await pipelineRunApi.batch({
        project_ids: projectIds,
        entry_step_key: runForm.entry_step_key || undefined,
        override_params: params,
      });
      const failed = results.filter(item => item.error);
      if (failed.length) {
        ElMessage.warning(`已发起 ${results.length - failed.length} 个，失败 ${failed.length} 个`);
      } else {
        ElMessage.success(`已发起 ${results.length} 个执行`);
      }
    }
    runDialogVisible.value = false;
    await loadRuns();
  } finally {
    runSubmitting.value = false;
  }
};

const openRunDetail = async (row: PipelineRun) => {
  activeRun.value = row;
  activeRunSteps.value = [];
  runDetailVisible.value = true;
  await loadRunSteps(row.id);
};

const refreshRunDetail = async () => {
  if (!activeRun.value) return;
  const [run] = await Promise.all([pipelineRunApi.detail(activeRun.value.id), loadRunSteps(activeRun.value.id)]);
  activeRun.value = run;
  await loadRuns();
};

const loadRunSteps = async (runId: number) => {
  stepLoading.value = true;
  try {
    activeRunSteps.value = await pipelineRunApi.steps(runId);
  } finally {
    stepLoading.value = false;
  }
};

const handleRetryRun = async (run: PipelineRun) => {
  await pipelineRunApi.retry(run.id);
  ElMessage.success('已重新入队');
  await loadRuns();
  if (activeRun.value?.id === run.id) await refreshRunDetail();
};

const handleCancelRun = async (run: PipelineRun) => {
  await ElMessageBox.confirm(`确定取消执行 #${run.id} 吗？`, '取消执行', { type: 'warning' });
  await pipelineRunApi.cancel(run.id);
  ElMessage.success('已取消');
  await loadRuns();
  if (activeRun.value?.id === run.id) await refreshRunDetail();
};

const getTemplateSteps = (templateId: number | null | undefined) => {
  if (!templateId) return [];
  return templateMap.value.get(templateId)?.steps ?? [];
};

const getTemplateName = (templateId: number | null | undefined) => {
  if (!templateId) return '-';
  return templateMap.value.get(templateId)?.name ?? `模板 #${templateId}`;
};

const getProjectName = (projectId: number | null | undefined) => {
  if (!projectId) return '裸模板执行';
  return projectMap.value.get(projectId)?.name ?? `项目 #${projectId}`;
};

const getStepKindLabel = (kind: PipelineStepKind) => schemaMap.value.get(kind)?.label ?? kind;

const getStepTitle = (step: PipelineTemplateStep | PipelineStepRun) => {
  if ('step_name' in step && step.step_name) return step.step_name;
  return step.step_key;
};

const getStepParams = (step: PipelineTemplateStep) => schemaMap.value.get(step.step_kind)?.params ?? [];

const hasGitlabAuthParams = (step: PipelineTemplateStep) => step.step_kind === 'materialize_gitlab_source_tree';

const isGitlabBranchParam = (step: PipelineTemplateStep, paramName: string) =>
  hasGitlabAuthParams(step) && paramName === 'branch';

const getVisibleStepParams = (step: PipelineTemplateStep) =>
  getStepParams(step).filter(param => !(hasGitlabAuthParams(step) && GITLAB_AUTH_PARAM_NAMES.has(param.name)));

const hasRenderableStepParams = (step: PipelineTemplateStep) =>
  hasGitlabAuthParams(step) || getVisibleStepParams(step).length > 0;

const isWritebackField = (kind: PipelineStepKind, paramName: string) =>
  !!schemaMap.value.get(kind)?.writeback?.some(item => item.param === paramName);

const countConfiguredParams = (params: PipelineProjectParams = {}) =>
  Object.values(params).reduce((count, stepParams) => count + Object.keys(stepParams ?? {}).length, 0);

const getParamKey = (stepKey: string, paramName: string) => `${stepKey}.${paramName}`;

const ensureStepParams = (params: PipelineProjectParams, stepKey: string) => {
  if (!params[stepKey]) params[stepKey] = {};
  return params[stepKey];
};

const getParamValue = (params: PipelineProjectParams, stepKey: string, paramName: string) =>
  params[stepKey]?.[paramName];

const setDirectParamValue = (
  params: PipelineProjectParams,
  stepKey: string,
  paramName: string,
  value: string | number | undefined
) => {
  const stepParams = ensureStepParams(params, stepKey);
  const nextValue = String(value ?? '').trim();
  if (!nextValue) {
    delete stepParams[paramName];
    pruneEmptySteps(params);
    return;
  }
  stepParams[paramName] = nextValue;
};

const getNumberParamValue = (params: PipelineProjectParams, stepKey: string, paramName: string) => {
  const value = getParamValue(params, stepKey, paramName);
  if (value === undefined || value === null || value === '') return undefined;
  const numericValue = Number(value);
  return Number.isNaN(numericValue) ? undefined : numericValue;
};

const getStringParamValue = (params: PipelineProjectParams, stepKey: string, paramName: string) => {
  const value = getParamValue(params, stepKey, paramName);
  return value === undefined || value === null ? '' : String(value);
};

const getSingleSelectValue = (params: PipelineProjectParams, stepKey: string, paramName: string) => {
  const value = getParamValue(params, stepKey, paramName);
  if (value === undefined || value === null || value === '') return [];
  if (typeof value === 'string' || typeof value === 'number') return [value];
  return [String(value)];
};

const setSingleSelectParam = (
  params: PipelineProjectParams,
  stepKey: string,
  param: PipelineStepParamSchema,
  values: Array<string | number>
) => {
  const nextValue = Array.isArray(values) ? values[values.length - 1] : undefined;
  setParamValue(params, stepKey, param, nextValue);
};

const isHostSelectorParam = (paramName: string) => paramName === 'host_id';

const isCloudHostSelectorParam = (paramName: string) => CLOUD_HOST_PARAM_NAMES.has(paramName);

const isLaunchTemplateParam = (paramName: string) => paramName === 'launch_template_id';

const isAwsAccountParam = (paramName: string) => AWS_ACCOUNT_PARAM_NAMES.has(paramName);

const isAwsRegionParam = (paramName: string) => AWS_REGION_PARAM_NAMES.has(paramName);

const isKeyPairParam = (paramName: string) => paramName === 'key_id';

const isSubnetParam = (paramName: string) => paramName === 'subnet_id';

const isStartupTaskParam = (paramName: string) => paramName === 'boot_task_id';

const clearDependentParams = (params: PipelineProjectParams, stepKey: string, paramNames: string[]) => {
  const stepParams = params[stepKey];
  if (!stepParams) return;
  paramNames.forEach(paramName => {
    delete stepParams[paramName];
  });
  pruneEmptySteps(params);
};

const getAwsAccountId = (params: PipelineProjectParams, stepKey: string) =>
  getStringParamValue(params, stepKey, 'aws_account_id') || getStringParamValue(params, stepKey, 'account_id');

const getAwsRegionCacheKey = (accountId: string) => `aws:${accountId}`;

const ensureAwsRegionOption = (accountId: string, region: string) => {
  if (!accountId || !region) return;
  const key = getAwsRegionCacheKey(accountId);
  const list = awsRegionOptions[key] ?? [];
  if (list.some(item => item.value === region)) return;
  awsRegionOptions[key] = [{ label: region, value: region }, ...list];
};

const loadAwsRegions = async (accountId: string) => {
  if (!accountId) return;
  const key = getAwsRegionCacheKey(accountId);
  if (awsRegionOptions[key]?.length || awsRegionLoading[key]) return;
  awsRegionLoading[key] = true;
  try {
    const res = await ec2instance.regionList(accountId);
    const regions = Array.isArray(res?.regions) ? res.regions : [];
    awsRegionOptions[key] = reorderOptionsByRecent(convertRegionsToOptions(regions));
  } catch {
    ElMessage.error('获取 AWS 区域列表失败');
  } finally {
    awsRegionLoading[key] = false;
  }
};

const getAwsRegionOptions = (params: PipelineProjectParams, stepKey: string) => {
  const accountId = getAwsAccountId(params, stepKey);
  const selectedRegion = getStringParamValue(params, stepKey, 'region');
  if (!accountId) return selectedRegion ? [{ label: selectedRegion, value: selectedRegion }] : [];
  ensureAwsRegionOption(accountId, selectedRegion);
  return awsRegionOptions[getAwsRegionCacheKey(accountId)] ?? [];
};

const isAwsRegionLoading = (params: PipelineProjectParams, stepKey: string) => {
  const accountId = getAwsAccountId(params, stepKey);
  return accountId ? Boolean(awsRegionLoading[getAwsRegionCacheKey(accountId)]) : false;
};

const handleAwsRegionVisible = (params: PipelineProjectParams, stepKey: string, visible: boolean) => {
  if (!visible) return;
  const accountId = getAwsAccountId(params, stepKey);
  if (accountId) void loadAwsRegions(accountId);
};

const handleAwsAccountParamChange = (
  params: PipelineProjectParams,
  stepKey: string,
  param: PipelineStepParamSchema,
  value: string | number | undefined
) => {
  setParamValue(params, stepKey, param, value);
  clearDependentParams(params, stepKey, ['region', 'aws_region', 'key_id', 'subnet_id']);
  const accountId = getAwsAccountId(params, stepKey);
  if (accountId) void loadAwsRegions(accountId);
};

const handleAwsRegionParamChange = (
  params: PipelineProjectParams,
  stepKey: string,
  param: PipelineStepParamSchema,
  value: string | number | undefined
) => {
  setParamValue(params, stepKey, param, value);
  clearDependentParams(params, stepKey, ['key_id', 'subnet_id']);
};

const setParamValue = (
  params: PipelineProjectParams,
  stepKey: string,
  param: PipelineStepParamSchema,
  value: string | number | undefined
) => {
  const stepParams = ensureStepParams(params, stepKey);
  if (value === undefined || value === null || value === '') {
    delete stepParams[param.name];
    pruneEmptySteps(params);
    return;
  }
  if (param.type === 'number') {
    const numericValue = Number(value);
    if (Number.isNaN(numericValue)) {
      delete stepParams[param.name];
      pruneEmptySteps(params);
    } else {
      stepParams[param.name] = numericValue;
    }
    return;
  }
  stepParams[param.name] = value;
};

const setJsonDraft = (drafts: JsonDrafts, key: string, value: string | number) => {
  drafts[key] = String(value ?? '');
};

const prepareJsonDrafts = (params: PipelineProjectParams, drafts: JsonDrafts, steps: PipelineTemplateStep[]) => {
  for (const step of steps) {
    for (const param of getStepParams(step)) {
      if (param.type !== 'object') continue;
      const value = params[step.step_key]?.[param.name];
      drafts[getParamKey(step.step_key, param.name)] = value === undefined || value === null ? '' : formatJson(value);
    }
  }
};

const buildParamsWithObjectDrafts = (
  sourceParams: PipelineProjectParams,
  drafts: JsonDrafts,
  steps: PipelineTemplateStep[]
): PipelineProjectParams | null => {
  const params = cloneValue(sourceParams);
  for (const step of steps) {
    for (const param of getStepParams(step)) {
      if (param.type !== 'object') continue;
      const key = getParamKey(step.step_key, param.name);
      const raw = drafts[key];
      const stepParams = ensureStepParams(params, step.step_key);
      if (!raw || !raw.trim()) {
        delete stepParams[param.name];
        continue;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('not object');
        }
        stepParams[param.name] = parsed;
      } catch {
        ElMessage.warning(`${getStepTitle(step)}.${param.name} 不是合法 JSON 对象`);
        return null;
      }
    }
  }
  return pruneEmptySteps(params);
};

const pruneEmptySteps = (params: PipelineProjectParams) => {
  for (const stepKey of Object.keys(params)) {
    if (!params[stepKey] || Object.keys(params[stepKey]).length === 0) {
      delete params[stepKey];
    }
  }
  return params;
};

const formatJson = (value: unknown) => {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
};

const formatTime = (value?: number | string | null) => {
  if (!value) return '-';
  return formatDate(value);
};

const formatDuration = (startedAt?: number | null, finishedAt?: number | null) => {
  if (!startedAt) return '-';
  const end = finishedAt || Date.now();
  const diff = Math.max(0, end - startedAt);
  if (diff < 1000) return `${diff}ms`;
  if (diff < 60 * 1000) return `${Math.round(diff / 1000)}s`;
  return `${Math.floor(diff / 60000)}m ${Math.round((diff % 60000) / 1000)}s`;
};

const getRunStatusText = (status: PipelineRunStatus) =>
  ({
    pending: '等待中',
    running: '运行中',
    success: '成功',
    failed: '失败',
    cancelled: '已取消',
  })[status] ?? status;

const getRunStatusType = (status: PipelineRunStatus) =>
  ({
    pending: 'info',
    running: 'warning',
    success: 'success',
    failed: 'danger',
    cancelled: 'info',
  })[status] as 'success' | 'warning' | 'info' | 'danger';

const getStepStatusText = (status: PipelineStepRunStatus) =>
  ({
    pending: '等待中',
    running: '运行中',
    success: '成功',
    failed: '失败',
    skipped: '已跳过',
  })[status] ?? status;

const getStepStatusType = (status: PipelineStepRunStatus) =>
  ({
    pending: 'info',
    running: 'warning',
    success: 'success',
    failed: 'danger',
    skipped: 'info',
  })[status] as 'success' | 'warning' | 'info' | 'danger';

const getStepTimelineType = (status: PipelineStepRunStatus) => {
  if (status === 'success') return 'success';
  if (status === 'failed') return 'danger';
  if (status === 'running') return 'warning';
  return 'info';
};

const canRetry = (status: PipelineRunStatus) => status === 'failed' || status === 'cancelled';
const canCancel = (status: PipelineRunStatus) => status === 'pending' || status === 'running';

onMounted(loadAll);
onBeforeUnmount(stopRunAutoRefresh);
</script>

<style scoped lang="scss">
.pipeline-page {
  height: 100%;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: #f6f8fb;
  color: var(--el-text-color-primary);
  overflow: hidden;
}

.pipeline-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;

  h2 {
    margin: 0 0 4px;
    font-size: 20px;
    font-weight: 650;
  }

  span {
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }
}

.header-actions,
.detail-actions,
.project-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.run-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.summary-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(120px, 1fr));
  border: 1px solid #dfe6ef;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
}

.summary-item {
  min-height: 62px;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  border-right: 1px solid #eef2f6;

  &:last-child {
    border-right: 0;
  }

  strong {
    font-size: 22px;
    line-height: 1.2;
  }

  .danger {
    color: var(--el-color-danger);
  }
}

.summary-label {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.workspace {
  min-height: 0;
  flex: 1;
  display: grid;
  grid-template-columns: minmax(720px, 1.35fr) minmax(460px, 0.9fr);
  gap: 14px;
}

.panel {
  min-width: 0;
  min-height: 0;
  padding: 14px;
  border: 1px solid #dfe6ef;
  border-radius: 8px;
  background: #fff;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.panel-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  h3 {
    margin: 0 0 2px;
    font-size: 16px;
    font-weight: 650;
  }

  span {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }
}

.filter-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.filter-control {
  width: 220px;
}

.status-filter {
  width: 140px;
}

.project-table {
  min-height: 320px;
}

.link-button {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--el-color-primary);
  cursor: pointer;
  font: inherit;

  &.strong {
    font-weight: 600;
  }

  &:hover {
    text-decoration: underline;
  }
}

.muted {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.drawer-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.template-readonly {
  padding: 12px;
  border: 1px solid #e1e8f0;
  border-radius: 8px;
  background: #f8fafc;

  p {
    margin: 8px 0 0;
    color: var(--el-text-color-secondary);
    font-size: 13px;
    line-height: 1.6;
  }
}

.template-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  span {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }
}

.step-editor-list {
  display: flex;
  flex-direction: column;
  gap: 12px;

  &.compact {
    overflow: auto;
    padding-right: 4px;
  }
}

.step-editor {
  border: 1px solid #e1e8f0;
  border-radius: 8px;
  background: #fff;
  overflow: hidden;
}

.step-head {
  padding: 12px;
  min-height: 58px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: #f7f9fc;
  border-bottom: 1px solid #e9eef5;

  strong {
    display: block;
    font-size: 14px;
    line-height: 1.4;
  }

  span {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }
}

.param-body {
  padding: 12px;
}

.param-body .param-grid {
  padding: 0;
}

.param-grid {
  padding: 12px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 12px;
}

.param-item {
  min-width: 0;
}

.param-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;

  em {
    color: var(--el-color-danger);
    font-style: normal;
  }

  small {
    padding: 1px 5px;
    border-radius: 4px;
    background: #e8f5ee;
    color: #1f8f55;
    font-size: 11px;
  }
}

.full-input {
  width: 100%;
}

.gitlab-param-panel {
  display: block;
  margin-bottom: 12px;
}

.gitlab-param-panel:last-child {
  margin-bottom: 0;
}

:deep(.gitlab-param-panel .el-form-item) {
  margin-bottom: 12px;
}

:deep(.gitlab-param-panel .el-form-item:last-child) {
  margin-bottom: 0;
}

:deep(.host-select),
:deep(.cloud-host-select) {
  width: 100% !important;
}

:deep(.pipeline-run-dialog) {
  height: min(820px, 90vh);
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

:deep(.pipeline-run-dialog .el-dialog__header) {
  flex: 0 0 auto;
  margin-right: 0;
  padding-bottom: 12px;
}

:deep(.pipeline-run-dialog .el-dialog__body) {
  min-height: 0;
  flex: 1 1 auto;
  padding-top: 0;
  padding-bottom: 0;
  overflow: hidden;
}

:deep(.pipeline-run-dialog .el-dialog__footer) {
  flex: 0 0 auto;
  padding-top: 14px;
}

.run-dialog-content {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.run-form {
  min-height: 0;
  height: 100%;
  flex: 1;
  overflow: hidden;
}

.run-targets {
  flex: 0 0 auto;
  margin-bottom: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.run-scope-item {
  flex: 0 0 auto;
  margin-bottom: 12px;
}

.scope-switcher {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.scope-button {
  min-height: 34px;
  max-width: 180px;
  padding: 6px 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  flex-direction: column;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  background: #fff;
  color: var(--el-text-color-regular);
  cursor: pointer;
  font: inherit;
  line-height: 1.2;
  transition:
    border-color 0.16s ease,
    color 0.16s ease,
    background 0.16s ease;

  span,
  small {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: var(--el-text-color-secondary);
    font-size: 11px;
  }

  &:hover {
    border-color: var(--el-color-primary-light-5);
    color: var(--el-color-primary);
  }

  &.active {
    border-color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
    font-weight: 600;
  }
}

.run-param-scroll {
  min-height: 0;
  max-height: none;
  flex: 1 1 auto;
  margin-top: 2px;
  padding-right: 6px;
  padding-bottom: 8px;
  overflow: auto;
}

.run-param-scroll .step-editor {
  flex: 0 0 auto;
}

.run-detail {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.run-meta {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;

  > div {
    padding: 10px;
    border: 1px solid #e1e8f0;
    border-radius: 8px;
    background: #f8fafc;
    min-width: 0;
  }

  span {
    display: block;
    margin-bottom: 4px;
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }

  strong {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 14px;
  }
}

.detail-actions {
  justify-content: flex-end;
}

.step-run {
  padding: 12px;
  border: 1px solid #e1e8f0;
  border-radius: 8px;
  background: #fff;
}

.step-run-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;

  strong {
    display: block;
    font-size: 14px;
  }

  span {
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }
}

.step-run-meta {
  margin: 8px 0;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.payload-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.payload-grid label,
.log-label {
  display: block;
  margin: 0 0 6px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

pre {
  margin: 0;
  padding: 10px;
  max-height: 240px;
  overflow: auto;
  border-radius: 6px;
  background: #111827;
  color: #d1d5db;
  font-size: 12px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
}

.log-block {
  max-height: 320px;
}

@media (max-width: 1280px) {
  .workspace {
    grid-template-columns: 1fr;
  }

  .project-panel,
  .run-panel {
    min-height: 520px;
  }
}

@media (max-width: 820px) {
  .pipeline-page {
    padding: 12px;
  }

  .pipeline-header,
  .panel-title {
    align-items: flex-start;
    flex-direction: column;
  }

  .summary-strip,
  .form-grid,
  .param-grid,
  .payload-grid,
  .run-meta {
    grid-template-columns: 1fr;
  }

  .summary-item {
    border-right: 0;
    border-bottom: 1px solid #eef2f6;
  }

  .filter-control,
  .status-filter {
    width: 100%;
  }
}
</style>
