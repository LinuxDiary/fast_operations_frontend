<template>
  <div class="step-host">

    <!-- 加载中 -->
    <div v-if="servicesLoading" class="services-loading">
      <el-icon class="is-loading" size="24"><Loading /></el-icon>
      <span>正在扫描项目服务，请稍候…</span>
    </div>

    <!-- 服务卡片列表 -->
    <template v-else-if="services.length > 0">
      <!-- 顶部操作：全选切换 + 新建服务 -->
      <div class="toolbar">
        <el-checkbox
          :model-value="isAllSelected"
          :indeterminate="isIndeterminate"
          @change="toggleSelectAll"
        >全选（已选 {{ selectedIds.length }} / {{ services.length }}）</el-checkbox>
        <div class="toolbar__spacer" />
        <el-button v-if="projectId" size="small" @click="openCreateServiceDialog">
          <el-icon><Plus /></el-icon>新建服务
        </el-button>
      </div>

      <div v-for="svc in services" :key="svc.id" class="svc-card">

        <!-- 服务头：勾选 + 点击收起/展开 -->
        <div class="svc-card__header">
          <el-checkbox
            :model-value="selectedIds.includes(svc.id)"
            @change="(v: boolean) => toggleService(svc.id, v)"
            @click.stop
          />
          <div class="svc-card__header-main" @click="toggleCollapse(svc.id)">
            <el-tag
              :type="svc.service_type === 'frontend' ? 'success' : 'primary'"
              size="small"
              style="flex-shrink:0"
            >{{ svc.service_type === 'frontend' ? '前端' : '后端' }}</el-tag>
            <span class="svc-card__name">{{ svc.service_name }}</span>
            <span class="svc-card__url">{{ svc.resource_url }}</span>
            <el-tag v-if="svc.config_status?.ready" type="success" size="small" style="flex-shrink:0">已就绪</el-tag>
            <el-tooltip
              v-else
              :content="'缺少配置：' + (svc.config_status?.missing ?? []).join('、')"
              placement="top"
            >
              <el-tag type="warning" size="small" style="flex-shrink:0;cursor:default">待配置</el-tag>
            </el-tooltip>
            <el-icon class="collapse-icon" :class="{ 'is-collapsed': collapsedIds.has(svc.id) }">
              <ArrowDown />
            </el-icon>
          </div>
          <!-- 删除服务：单独放在 header 右侧，避免触发折叠 -->
          <el-popconfirm
            title="确认删除该服务？此操作不可撤销。"
            confirm-button-text="删除"
            cancel-button-text="取消"
            @confirm="deleteService(svc)"
          >
            <template #reference>
              <el-button
                type="danger"
                size="small"
                link
                :loading="deletingServiceIds.has(svc.id)"
                @click.stop
              >
                <el-icon><Delete /></el-icon>
              </el-button>
            </template>
          </el-popconfirm>
        </div>

        <!-- 资源列表（可折叠） -->
        <div v-show="!collapsedIds.has(svc.id)" class="svc-card__body">
          <div v-if="svc.resources?.length" class="res-list">
            <div v-for="res in svc.resources" :key="res.id" class="res-item">

              <!-- 资源类型标题 + 删除按钮 -->
              <div class="res-item__title">
                <el-tag size="small" effect="plain" type="info">
                  {{ RESOURCE_LABELS[res.resource_type] || res.resource_type }}
                </el-tag>
                <el-popconfirm
                  title="确认删除该资源？"
                  confirm-button-text="删除"
                  cancel-button-text="取消"
                  @confirm="deleteResource(svc, res)"
                >
                  <template #reference>
                    <el-button
                      type="danger"
                      size="small"
                      link
                      :loading="deletingIds.has(res.id)"
                    >
                      <el-icon><Delete /></el-icon>删除
                    </el-button>
                  </template>
                </el-popconfirm>
              </div>

              <!-- 已绑定：只读 tag 渲染（按资源类型） -->
              <div v-if="isBound(res)" class="res-item__bound">

                <!-- cloudflare_domain -->
                <template v-if="res.resource_type === 'cloudflare_domain'">
                  <template v-if="findZone(res)">
                    <CopyTag
                      v-for="t in cfDomainTags(findZone(res))"
                      :key="t.key"
                      :label="t.label"
                      :value="t.value"
                      @click="copyText(t.value)"
                    />
                  </template>
                  <span v-else-if="loadingFlags.cfZones" class="res-item__loading">
                    <el-icon class="is-loading"><Loading /></el-icon> 加载中…
                  </span>
                  <span v-else-if="loadedFlags.cfZones" class="res-item__missing">
                    未找到匹配的域名（zone_id:
                    {{ res.config_json?.id || res.config_json?.zone_id }}）
                  </span>
                </template>

                <!-- cloudflare_worker -->
                <template v-else-if="res.resource_type === 'cloudflare_worker'">
                  <template v-if="findWorker(res)">
                    <CopyTag
                      v-for="t in cfWorkerTags(findWorker(res), res)"
                      :key="t.key"
                      :label="t.label"
                      :value="t.value"
                      @click="copyText(t.value)"
                    />
                  </template>
                  <span v-else-if="loadingFlags.cfWorkers" class="res-item__loading">
                    <el-icon class="is-loading"><Loading /></el-icon> 加载中…
                  </span>
                  <span v-else-if="loadedFlags.cfWorkers" class="res-item__missing">
                    未找到匹配的 Worker（worker_name: {{ res.config_json?.worker_name }}）
                  </span>
                </template>

                <!-- amplify -->
                <template v-else-if="res.resource_type === 'amplify'">
                  <template v-if="findApp(res)">
                    <CopyTag
                      v-for="t in amplifyAppTags(findApp(res), res)"
                      :key="t.key"
                      :label="t.label"
                      :value="t.value"
                      @click="copyText(t.value)"
                    />
                    <!-- 分支懒加载：首次渲染时触发 -->
                    <template v-if="(onAmplifyExpand(res), amplifyBranches[res.config_json.app_id])">
                      <CopyTag
                        v-for="b in amplifyBranches[res.config_json.app_id]"
                        :key="'b-' + b.branchName"
                        :label="'分支'"
                        :value="`${b.branchName}${b.stage ? '(' + b.stage + ')' : ''}`"
                        @click="copyText(b.branchName)"
                      />
                    </template>
                  </template>
                  <span v-else-if="loadingFlags.amplify" class="res-item__loading">
                    <el-icon class="is-loading"><Loading /></el-icon> 加载中…
                  </span>
                  <span v-else-if="loadedFlags.amplify" class="res-item__missing">
                    未找到匹配的 Amplify 应用（app_id: {{ res.config_json?.app_id }}）
                  </span>
                </template>

                <!-- host：EC2 分支 -->
                <template v-else-if="res.resource_type === 'host' && hostBranch(res) === 'ec2'">
                  <template v-if="findEc2(res)">
                    <CopyTag
                      v-for="t in ec2Tags(findEc2(res))"
                      :key="t.key"
                      :label="t.label"
                      :value="t.value"
                      @click="copyText(t.value)"
                    />
                  </template>
                  <span v-else-if="loadingFlags.ec2" class="res-item__loading">
                    <el-icon class="is-loading"><Loading /></el-icon> 加载中…
                  </span>
                  <span v-else-if="loadedFlags.ec2" class="res-item__missing">
                    未找到匹配的云主机（instance_id:
                    {{ res.config_json?.instance_id || res.config_json?.aws_instance_id }}）
                  </span>
                </template>

                <!-- host：服务器分支 -->
                <template v-else-if="res.resource_type === 'host' && hostBranch(res) === 'server'">
                  <template v-if="findServer(res)">
                    <CopyTag
                      v-for="t in serverTags(findServer(res))"
                      :key="t.key"
                      :label="t.label"
                      :value="t.value"
                      @click="copyText(t.value)"
                    />
                  </template>
                  <span v-else-if="loadingFlags.servers" class="res-item__loading">
                    <el-icon class="is-loading"><Loading /></el-icon> 加载中…
                  </span>
                  <span v-else-if="loadedFlags.servers" class="res-item__missing">
                    未找到匹配的服务器（host_id: {{ res.config_json?.host_id }}）
                  </span>
                </template>

                <!-- cloud_instance：EC2 分支（aws_instance_id ↔ /ec2instance/list.instance_id） -->
                <template v-else-if="res.resource_type === 'cloud_instance' && cloudInstBranch(res) === 'ec2'">
                  <template v-if="findEc2(res)">
                    <CopyTag
                      v-for="t in ec2Tags(findEc2(res))"
                      :key="t.key"
                      :label="t.label"
                      :value="t.value"
                      @click="copyText(t.value)"
                    />
                  </template>
                  <span v-else-if="loadingFlags.ec2" class="res-item__loading">
                    <el-icon class="is-loading"><Loading /></el-icon> 加载中…
                  </span>
                  <span v-else-if="loadedFlags.ec2" class="res-item__missing">
                    未找到匹配的云主机（aws_instance_id: {{ res.config_json?.aws_instance_id }}）
                  </span>
                </template>

                <!-- cloud_instance：服务器分支（仅有 host_id 时兜底） -->
                <template v-else-if="res.resource_type === 'cloud_instance' && cloudInstBranch(res) === 'server'">
                  <template v-if="findServer(res)">
                    <CopyTag
                      v-for="t in serverTags(findServer(res))"
                      :key="t.key"
                      :label="t.label"
                      :value="t.value"
                      @click="copyText(t.value)"
                    />
                  </template>
                  <span v-else-if="loadingFlags.servers" class="res-item__loading">
                    <el-icon class="is-loading"><Loading /></el-icon> 加载中…
                  </span>
                  <span v-else-if="loadedFlags.servers" class="res-item__missing">
                    未找到匹配的服务器（host_id: {{ res.config_json?.host_id }}）
                  </span>
                </template>

                <!-- registry -->
                <template v-else-if="res.resource_type === 'registry'">
                  <CopyTag
                    v-for="t in registryTags(res)"
                    :key="t.key"
                    :label="t.label"
                    :value="t.value"
                    @click="copyText(t.value)"
                  />
                  <span v-if="loadingFlags.registry" class="res-item__loading">
                    <el-icon class="is-loading"><Loading /></el-icon> 校验仓库中…
                  </span>
                  <span
                    v-else-if="loadedFlags.registry && res.config_json?.repository && !isRegistryRepoKnown(res)"
                    class="res-item__missing"
                  >
                    仓库未在 catalog 中找到：{{ res.config_json?.repository }}
                  </span>
                </template>

                <!-- ssl_cert -->
                <template v-else-if="res.resource_type === 'ssl_cert'">
                  <CopyTag label="域名" :value="res.config_json?.domain" @click="copyText(res.config_json?.domain)" />
                  <CopyTag
                    v-if="res.config_json?.cert_name"
                    label="证书名"
                    :value="res.config_json.cert_name"
                    @click="copyText(res.config_json.cert_name)"
                  />
                  <CopyTag
                    v-if="res.config_json?.cert_id"
                    label="证书ID"
                    :value="res.config_json.cert_id"
                    @click="copyText(res.config_json.cert_id)"
                  />
                  <!-- 异步加载证书状态；保证首次渲染触发 -->
                  <template v-if="(ensureCertStatus(res), certStatusCache[res.id] && !certStatusCache[res.id]._error)">
                    <CopyTag
                      v-for="t in sslStatusTags(certStatusCache[res.id])"
                      :key="t.key"
                      :label="t.label"
                      :value="t.value"
                      @click="copyText(t.value)"
                    />
                  </template>
                  <span v-else-if="certStatusCache[res.id]?._error" class="res-item__missing">证书状态查询失败</span>
                  <span v-else-if="certStatusLoading[res.id]" class="res-item__loading">
                    <el-icon class="is-loading"><Loading /></el-icon> 加载证书状态…
                  </span>
                </template>

                <!-- cloud_host_template -->
                <template v-else-if="res.resource_type === 'cloud_host_template'">
                  <template v-if="findTemplate(res)">
                    <CopyTag
                      v-for="t in templateTags(findTemplate(res))"
                      :key="t.key"
                      :label="t.label"
                      :value="t.value"
                      @click="copyText(t.value)"
                    />
                  </template>
                  <span v-else-if="loadingFlags.templates" class="res-item__loading">
                    <el-icon class="is-loading"><Loading /></el-icon> 加载中…
                  </span>
                  <span v-else-if="loadedFlags.templates" class="res-item__missing">
                    未找到匹配的主机模板（template_id: {{ res.config_json?.template_id }}）
                  </span>
                </template>

                <!-- 原始数据：默认收起，点击按钮切换 -->
                <div v-if="rawShownIds.has(res.id)" class="res-item__raw">
                  <template v-for="(val, key) in res.config_json" :key="String(key)">
                    <CopyTag
                      v-if="!HIDDEN_KEYS.includes(String(key))"
                      :label="String(key)"
                      :value="val == null ? '' : String(val)"
                      @click="copyText(val)"
                    />
                  </template>
                </div>

                <div class="res-item__footer">
                  <span class="res-item__id">ID: {{ res.id }}</span>
                  <el-button link size="small" type="primary" @click="toggleRaw(res.id)">
                    {{ rawShownIds.has(res.id) ? '收起原始数据' : '原始数据' }}
                  </el-button>
                </div>
              </div>

              <!-- 未绑定：沿用原有表单编辑 -->
              <template v-else>
                <el-form label-width="140px" label-position="left" size="small" class="res-form">
                  <!-- cloud_host_template：3 个关键字段改为选择器，与"创建主机模板"保持一致 -->
                  <template v-if="res.resource_type === 'cloud_host_template'">
                    <el-form-item label="aws_account_id">
                      <SelectAwsAccount
                        :objValue="getField(res.id, 'aws_account_id', res.config_json?.aws_account_id)"
                        accountType="aws"
                        placeholder="请选择账号"
                        style="width: 100%"
                        @update:objValue="(v: any) => onTemplateAccountChange(res, v)"
                      />
                    </el-form-item>
                    <el-form-item label="region">
                      <el-select
                        :model-value="getField(res.id, 'region', res.config_json?.region)"
                        :disabled="!currentAccountId(res)"
                        :loading="resRegionCache[res.id]?.loading"
                        placeholder="请选择区域"
                        style="width: 100%"
                        clearable
                        @visible-change="(v: boolean) => v && ensureRegionsForRes(res)"
                        @update:model-value="(v: any) => setField(res.id, 'region', v ?? '')"
                      >
                        <el-option
                          v-for="r in (resRegionCache[res.id]?.list ?? [])"
                          :key="r.value"
                          :label="r.label"
                          :value="r.value"
                        />
                      </el-select>
                    </el-form-item>
                    <el-form-item label="template_id">
                      <SelectHostTemplate
                        class="res-form__full-select"
                        :objValue="getField(res.id, 'template_id', res.config_json?.template_id)"
                        placeholder="请选择模板"
                        @update:objValue="(v: any) => setField(res.id, 'template_id', v == null ? '' : String(v))"
                      />
                    </el-form-item>
                    <!-- config_json 里除上面 3 个字段外的其余字段，沿用通用 input -->
                    <template v-for="(val, key) in res.config_json" :key="key">
                      <el-form-item
                        v-if="!HIDDEN_KEYS.includes(String(key)) && !CLOUD_HOST_TEMPLATE_SELECT_FIELDS.includes(String(key))"
                        :label="String(key)"
                      >
                        <el-input
                          :model-value="getField(res.id, String(key), val)"
                          :placeholder="val !== null && val !== '' ? String(val) : ''"
                          clearable
                          @update:model-value="setField(res.id, String(key), $event)"
                        />
                      </el-form-item>
                    </template>
                  </template>

                  <!-- 其他资源类型：通用 input 遍历 -->
                  <template v-else>
                    <template v-for="(val, key) in res.config_json" :key="key">
                      <el-form-item v-if="!HIDDEN_KEYS.includes(String(key))" :label="String(key)">
                        <el-input
                          :model-value="getField(res.id, String(key), val)"
                          :placeholder="val !== null && val !== '' ? String(val) : ''"
                          clearable
                          @update:model-value="setField(res.id, String(key), $event)"
                        />
                      </el-form-item>
                    </template>
                  </template>
                </el-form>

                <div class="res-item__footer">
                  <span class="res-item__id">ID: {{ res.id }}</span>
                  <el-button
                    type="primary"
                    size="small"
                    :loading="savingIds.has(res.id)"
                    :disabled="!hasChanges(res.id)"
                    @click="saveResource(svc, res)"
                  >保存修改</el-button>
                </div>
              </template>

            </div>
          </div>

          <div v-else class="res-empty">该服务暂无资源配置</div>

          <!-- 新增资源操作 -->
          <div class="res-actions">
            <el-dropdown
              trigger="click"
              :disabled="addingServiceId === svc.id"
              @command="(type: string) => addResource(svc, type)"
            >
              <el-button size="small" :loading="addingServiceId === svc.id">
                <el-icon><Plus /></el-icon>添加资源
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    v-for="t in ADDABLE_RESOURCE_TYPES"
                    :key="t"
                    :command="t"
                  >{{ RESOURCE_LABELS[t] || t }}</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>

      </div>
    </template>

    <!-- 无服务 -->
    <div v-else class="no-services">
      <el-empty description="请先在第一步完成项目配置，系统将自动扫描服务列表" :image-size="60" />
      <!-- 已有项目但服务为空时，允许手动创建 -->
      <div v-if="projectId" class="no-services__actions">
        <el-button size="small" @click="openCreateServiceDialog">
          <el-icon><Plus /></el-icon>新建服务
        </el-button>
      </div>
    </div>

    <!-- 资源选择抽屉（新建服务 → 资源管理来源） -->
    <ResourcePickerDrawer v-model="showAddResource" @select="onAddResourceService" />

    <!-- 新建服务统一弹窗 -->
    <el-dialog
      v-model="showCreateServiceDialog"
      title="新建服务"
      width="560px"
      :close-on-click-modal="false"
      @close="resetCreateServiceForm"
    >
      <el-form label-width="90px" label-position="left">
        <!-- 类型选择 -->
        <el-form-item label="来源类型">
          <el-radio-group v-model="createServiceType">
            <el-radio value="resource">资源管理</el-radio>
            <el-radio value="gitlab">GitLab 仓库</el-radio>
          </el-radio-group>
        </el-form-item>

        <!-- 资源管理：点击按钮打开选择抽屉，已选后显示路径 -->
        <template v-if="createServiceType === 'resource'">
          <el-form-item label="资源路径">
            <div class="create-svc-resource">
              <el-input
                :model-value="selectedResourceRow?.rs_path ?? ''"
                placeholder="请点击右侧按钮选择资源"
                readonly
                style="flex:1"
              />
              <el-button size="small" style="margin-left:8px" @click="showAddResource = true">
                选择资源
              </el-button>
            </div>
          </el-form-item>
        </template>

        <!-- GitLab：授权 → 搜仓库 → 选分支 -->
        <template v-else>
          <el-form-item label="GitLab 授权">
            <GitLabAuthPanel
              :visible="showCreateServiceDialog"
              :auto-discover="true"
              v-model="gitlabForm.token"
              v-model:client-id="gitlabForm.clientId"
              @authorized="onGitlabAuthorized"
            />
          </el-form-item>

          <template v-if="gitlabForm.token">
            <el-form-item label="仓库搜索">
              <el-select
                v-model="gitlabForm.repo_url"
                filterable
                remote
                :remote-method="searchRepos"
                :loading="repoLoading"
                placeholder="输入关键字搜索，或直接展开选择"
                style="width: 100%"
                value-key="http_url_to_repo"
                @focus="onRepoSelectFocus"
                @change="onRepoChange"
              >
                <el-option
                  v-for="r in repos"
                  :key="r.id"
                  :label="r.name_with_namespace"
                  :value="r.http_url_to_repo"
                />
              </el-select>
            </el-form-item>

            <el-form-item v-if="gitlabForm.repo_url" label="默认分支">
              <el-select
                v-model="gitlabForm.default_branch"
                filterable
                allow-create
                :loading="branchLoading"
                placeholder="选择或输入分支名"
                style="width: 100%"
              >
                <el-option v-for="b in branches" :key="b" :label="b" :value="b" />
              </el-select>
            </el-form-item>
          </template>

          <el-form-item v-else label=" ">
            <el-text type="info" size="small">完成 GitLab 授权后即可选择仓库和分支</el-text>
          </el-form-item>
        </template>
      </el-form>

      <template #footer>
        <el-button @click="showCreateServiceDialog = false">取消</el-button>
        <el-button
          type="primary"
          :loading="creatingService"
          :disabled="createServiceType === 'resource'
            ? !selectedResourceRow
            : !gitlabForm.token || !gitlabForm.repo_url"
          @click="confirmCreateService"
        >确认创建</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch, defineComponent, h } from 'vue';
import { ElMessage, ElTag } from 'element-plus';
import { Loading, ArrowDown, Delete, Plus } from '@element-plus/icons-vue';
import {
  releaseApi,
  cloudflare,
  cfWorker,
  amplify,
  ec2instance,
  getServerList,
  hostTemplate,
  registry,
} from '@/api/index';
// cloud_host_template 三个字段改成选择器时需要的外部依赖
import SelectAwsAccount from '@/components/selectAwsAccount/index.vue';
import SelectHostTemplate from '@/components/selectHostTemplate/index.vue';
import { convertRegionsToOptions } from '@renderer/utils/aws-regions';
// 新建服务弹窗复用的外部依赖（资源选择 + GitLab 授权）
import ResourcePickerDrawer from '@/components/ResourcePickerDrawer/index.vue';
import GitLabAuthPanel from '@/components/GitLabAuthPanel/index.vue';
import { gitlabGetJsonWithFallback } from '@/utils/gitlab';
import { normalizeAmplifyAppSnapshot } from '@/utils/amplify';

// 不展示的内部字段（系统自动生成，无需用户编辑）
const HIDDEN_KEYS = ['placeholder', 'run_id'];

// cloud_host_template 资源中走自定义选择器的 3 个字段；
// 其余字段仍退回通用 el-input 渲染
const CLOUD_HOST_TEMPLATE_SELECT_FIELDS = ['aws_account_id', 'region', 'template_id'];

const RESOURCE_LABELS: Record<string, string> = {
  cloudflare_domain:   'Cloudflare 域名',
  cloudflare_worker:   'Cloudflare Worker',
  amplify:             'AWS Amplify',
  host:                '云主机',
  cloud_instance:      'AWS 云主机',
  cloud_host_template: '主机模板',
  ssl_cert:            'SSL 证书',
  registry:            '镜像仓库',
};

// 可由用户手动添加的资源类型
// 注意：后端禁止手动添加 amplify 和 cloudflare_worker（由发布流程自动生成）
const ADDABLE_RESOURCE_TYPES = [
  'cloudflare_domain',
  'registry',
  'host',
  'cloud_host_template',
  'ssl_cert',
];

// 各资源类型默认字段结构，与后端 RESOURCE_TYPE_CONFIG.placeholder_config 对齐
// 用于新增资源时预填，便于用户直接编辑
const RESOURCE_PLACEHOLDER_CONFIG: Record<string, Record<string, any>> = {
  cloudflare_domain:   { zone_id: '', domain: '' },
  registry:            { image: '', full_image: '', repository: '', tag: '', digest: '' },
  host:                { host_id: '', instance_id: '', instance_name: '', host: '', port: 22, username: '' },
  cloud_host_template: { template_id: '', aws_account_id: '', region: '' },
  ssl_cert:            { cert_id: '', cert_name: '', domain: '' },
};

const props = defineProps<{
  modelValue: Record<string, any>;
  services: any[];
  servicesLoading?: boolean;
  /** 已创建的项目 ID，保存资源时需要 */
  projectId?: number | null;
}>();

// 通知父组件重新拉取服务列表（新建服务成功后触发）
const emit = defineEmits<{ (e: 'refresh'): void }>();

// ── 折叠状态 ─────────────────────────────────────────────
const collapsedIds = reactive(new Set<string>());
const toggleCollapse = (id: string) => {
  if (collapsedIds.has(id)) collapsedIds.delete(id);
  else collapsedIds.add(id);
};

// ── 服务勾选（与父组件 selectedServiceIds 双向同步） ────
// 父级 deployConfig 是 reactive 对象，v-model 的整体赋值不会生效；
// 这里直接在同一引用上 mutate 数组，才能让勾选/取消都被响应
const selectedIds = computed<string[]>(() => props.modelValue.selectedServiceIds ?? []);

const ensureSelectedArray = (): string[] => {
  if (!Array.isArray(props.modelValue.selectedServiceIds)) {
    props.modelValue.selectedServiceIds = [];
  }
  return props.modelValue.selectedServiceIds;
};

const toggleService = (id: string, checked: boolean) => {
  const arr = ensureSelectedArray();
  const idx = arr.indexOf(id);
  if (checked && idx === -1) arr.push(id);
  else if (!checked && idx !== -1) arr.splice(idx, 1);
};

const isAllSelected = computed(() =>
  props.services.length > 0 && selectedIds.value.length === props.services.length,
);
const isIndeterminate = computed(() =>
  selectedIds.value.length > 0 && selectedIds.value.length < props.services.length,
);

const toggleSelectAll = (v: boolean | string | number) => {
  const arr = ensureSelectedArray();
  arr.splice(0, arr.length);
  if (v) arr.push(...props.services.map((s) => s.id));
};

// ── 字段编辑缓存 ─────────────────────────────────────────
// 结构：{ [resourceId]: { [field]: newValue } }
const editingData = reactive<Record<string, Record<string, string>>>({});

const getField = (resId: string, key: string, original: any): string => {
  if (editingData[resId] && key in editingData[resId]) return editingData[resId][key];
  return original !== null && original !== undefined ? String(original) : '';
};

const setField = (resId: string, key: string, value: string) => {
  if (!editingData[resId]) editingData[resId] = {};
  editingData[resId][key] = value;
};

const hasChanges = (resId: string) => !!editingData[resId] && Object.keys(editingData[resId]).length > 0;

// ── cloud_host_template 专用：账号/区域/模板 3 个字段的选择器联动 ──
// 每个资源按 resId 单独缓存 region 列表，避免多资源互相覆盖；
// accountId 用于去重（切换账号后重新拉取）
type ResRegionEntry = { accountId: string; list: { label: string; value: string }[]; loading: boolean };
const resRegionCache = reactive<Record<string, ResRegionEntry>>({});

// 当前 resId 下用户（或 config_json）持有的 account_id，统一字符串形态
const currentAccountId = (res: any): string => {
  const v = getField(res.id, 'aws_account_id', res?.config_json?.aws_account_id);
  return v ?? '';
};

const loadRegionsForRes = async (resId: string, accountId: string) => {
  if (!accountId) {
    resRegionCache[resId] = { accountId: '', list: [], loading: false };
    return;
  }
  // 已按同一 accountId 加载过则跳过
  if (resRegionCache[resId]?.accountId === accountId && resRegionCache[resId].list.length > 0) return;
  resRegionCache[resId] = { accountId, list: [], loading: true };
  try {
    const r: any = await ec2instance.regionList(accountId);
    resRegionCache[resId] = { accountId, list: convertRegionsToOptions(r?.regions ?? []), loading: false };
  } catch {
    resRegionCache[resId] = { accountId, list: [], loading: false };
  }
};

// 账号切换：写入 editingData，并清空 region、重新拉 region 列表
const onTemplateAccountChange = async (res: any, val: any) => {
  const accId = val == null ? '' : String(val);
  setField(res.id, 'aws_account_id', accId);
  setField(res.id, 'region', '');
  await loadRegionsForRes(res.id, accId);
};

// 首次展开 region 下拉时确保列表已就绪
const ensureRegionsForRes = (res: any) => {
  const accId = currentAccountId(res);
  if (accId) loadRegionsForRes(res.id, accId);
};

// ── 保存资源 config_json ──────────────────────────────────
const savingIds = ref(new Set<string>());

const saveResource = async (svc: any, res: any) => {
  if (!props.projectId) { ElMessage.warning('项目尚未创建，无法保存'); return; }
  const changes = editingData[res.id];
  if (!changes || Object.keys(changes).length === 0) { ElMessage.info('未作任何修改'); return; }

  // 将编辑后的字段合并回原始 config_json，尽量保留原类型
  const newConfigJson = { ...res.config_json };
  for (const [k, v] of Object.entries(changes)) {
    const original = res.config_json[k];
    if (typeof original === 'number') newConfigJson[k] = Number(v);
    else if (typeof original === 'boolean') newConfigJson[k] = v === 'true';
    else newConfigJson[k] = v;
  }

  savingIds.value.add(res.id);
  try {
    await releaseApi.updateResource(props.projectId, svc.id, res.id, {
      config_json: newConfigJson,
    });
    ElMessage.success('保存成功');
    res.config_json = newConfigJson;
    delete editingData[res.id];
  } catch (err: any) {
    ElMessage.error(err?.message ?? '保存失败');
  } finally {
    savingIds.value.delete(res.id);
  }
};

// ── 删除资源 ──────────────────────────────────────────────
const deletingIds = ref(new Set<string>());

const deleteResource = async (svc: any, res: any) => {
  if (!props.projectId) { ElMessage.warning('项目尚未创建'); return; }
  deletingIds.value.add(res.id);
  try {
    await releaseApi.deleteResources(props.projectId, svc.id, [res.id]);
    // 本地更新服务的 resources 数组
    svc.resources = (svc.resources ?? []).filter((r: any) => r.id !== res.id);
    delete editingData[res.id];
    ElMessage.success('删除成功');
  } catch (err: any) {
    ElMessage.error(err?.message ?? '删除失败');
  } finally {
    deletingIds.value.delete(res.id);
  }
};

// ── 新增资源 ──────────────────────────────────────────────
const addingServiceId = ref<string | null>(null);

const addResource = async (svc: any, resourceType: string) => {
  if (!props.projectId) { ElMessage.warning('项目尚未创建'); return; }
  addingServiceId.value = svc.id;
  try {
    // 带上 placeholder 标记 + 类型默认字段，便于用户在编辑区看到待填字段
    const configJson = {
      placeholder: true,
      ...(RESOURCE_PLACEHOLDER_CONFIG[resourceType] ?? {}),
    };
    const created = await releaseApi.addResource(props.projectId, svc.id, {
      resource_type: resourceType,
      config_json: configJson,
    });
    if (!svc.resources) svc.resources = [];
    svc.resources.push(created);
    ElMessage.success('添加成功，请填写配置后保存');
  } catch (err: any) {
    ElMessage.error(err?.message ?? '添加资源失败');
  } finally {
    addingServiceId.value = null;
  }
};

// ── 新建服务（统一弹窗：资源管理 / GitLab 仓库） ──────────
const showCreateServiceDialog = ref(false);
// 当前选中的来源类型
const createServiceType = ref<'resource' | 'gitlab'>('resource');
// 已选中的资源行（资源管理来源时使用）
const selectedResourceRow = ref<any>(null);
const creatingService = ref(false);

// 资源选择抽屉（共用，通过 selectedResourceRow 传递结果）
const showAddResource = ref(false);

const openCreateServiceDialog = () => {
  createServiceType.value = 'resource';
  selectedResourceRow.value = null;
  resetGitlabForm();
  showCreateServiceDialog.value = true;
};

const resetCreateServiceForm = () => {
  selectedResourceRow.value = null;
  resetGitlabForm();
};

// 资源抽屉选中后：存入 selectedResourceRow，不立即提交
const onAddResourceService = (row: any) => {
  selectedResourceRow.value = row;
};

// 统一提交：根据 createServiceType 分支
const confirmCreateService = async () => {
  if (!props.projectId) { ElMessage.warning('项目尚未创建'); return; }

  if (createServiceType.value === 'resource') {
    const row = selectedResourceRow.value;
    if (!row) { ElMessage.warning('请先选择资源'); return; }
    const resourceUrl = row?.rs_path ?? row?.path ?? '';
    if (!resourceUrl) { ElMessage.warning('所选资源路径为空'); return; }
    const serviceName = (row?.name || resourceUrl.replace(/\/$/, '').split('/').pop() || '').toString();
    if (serviceName.length < 2) { ElMessage.warning('资源名称过短，无法作为服务名'); return; }
    creatingService.value = true;
    try {
      await releaseApi.createService(props.projectId, {
        service_name: serviceName,
        resource_url: resourceUrl,
      });
      ElMessage.success('服务创建成功');
      showCreateServiceDialog.value = false;
      emit('refresh');
    } catch (err: any) {
      ElMessage.error(err?.message ?? '创建服务失败');
    } finally {
      creatingService.value = false;
    }
  } else {
    if (!gitlabForm.value.repo_url || !gitlabForm.value.token) return;
    const repoName = gitlabForm.value.repo_url.split('/').pop()?.replace(/\.git$/, '') || gitlabForm.value.repo_url;
    if (repoName.length < 2) { ElMessage.warning('仓库名过短，无法作为服务名'); return; }
    creatingService.value = true;
    try {
      await releaseApi.createService(props.projectId, {
        service_name: repoName,
        gitlab: {
          gitlab_token: gitlabForm.value.token,
          gitlab_repos: [{
            repo_url: gitlabForm.value.repo_url,
            default_branch: gitlabForm.value.default_branch || 'main',
          }],
        },
      });
      ElMessage.success('服务创建成功');
      showCreateServiceDialog.value = false;
      emit('refresh');
    } catch (err: any) {
      ElMessage.error(err?.message ?? '创建服务失败');
    } finally {
      creatingService.value = false;
    }
  }
};

// ── GitLab 授权 / 仓库选择（供新建服务弹窗使用） ─────────
const gitlabForm = ref({ repo_url: '', token: '', clientId: '', default_branch: '' });
const repos = ref<any[]>([]);
const repoLoading = ref(false);
const branches = ref<string[]>([]);
const branchLoading = ref(false);

const resetGitlabForm = () => {
  gitlabForm.value = { repo_url: '', token: '', clientId: '', default_branch: '' };
  repos.value = [];
  branches.value = [];
};

const loadAllRepos = async () => {
  const lastBase = localStorage.getItem('projectV2.gitlabToken.lastBase') ?? '';
  if (!lastBase || !gitlabForm.value.token) return;
  await searchRepos('', lastBase);
};

const onGitlabAuthorized = async (token: string) => {
  gitlabForm.value.token = token;
  await loadAllRepos();
};

watch(() => gitlabForm.value.token, (val) => {
  if (val && repos.value.length === 0) loadAllRepos();
});

const onRepoSelectFocus = () => {
  if (repos.value.length === 0) loadAllRepos();
};

const searchRepos = async (query: string, baseOverride?: string) => {
  const base = baseOverride
    || (() => { try { return new URL(gitlabForm.value.repo_url.trim()).origin; } catch { return ''; } })()
    || localStorage.getItem('projectV2.gitlabToken.lastBase')
    || '';
  const { token } = gitlabForm.value;
  if (!base || !token) return;
  repoLoading.value = true;
  try {
    const data = await gitlabGetJsonWithFallback(
      `${base}/api/v4/projects?membership=true&search=${encodeURIComponent(query)}&per_page=100`,
      token,
    );
    repos.value = Array.isArray(data) ? data : [];
  } finally {
    repoLoading.value = false;
  }
};

const onRepoChange = async (url: string) => {
  if (!url || !gitlabForm.value.token) return;
  gitlabForm.value.default_branch = '';
  branchLoading.value = true;
  try {
    const base = new URL(url.trim()).origin;
    const projectPath = url.replace(base + '/', '').replace(/\.git$/, '');
    const data = await gitlabGetJsonWithFallback(
      `${base}/api/v4/projects/${encodeURIComponent(projectPath)}/repository/branches?per_page=50`,
      gitlabForm.value.token,
    );
    branches.value = Array.isArray(data) ? data.map((b: any) => b.name) : [];
    if (branches.value.length > 0) {
      gitlabForm.value.default_branch =
        branches.value.find((b) => b === 'main' || b === 'master') ?? branches.value[0];
    }
  } finally {
    branchLoading.value = false;
  }
};

// ── 删除服务 ──────────────────────────────────────────────
const deletingServiceIds = ref(new Set<string>());

const deleteService = async (svc: any) => {
  if (!props.projectId) { ElMessage.warning('项目尚未创建'); return; }
  deletingServiceIds.value.add(svc.id);
  try {
    await releaseApi.deleteServices(props.projectId, [svc.id]);
    ElMessage.success('服务已删除');
    emit('refresh');
  } catch (err: any) {
    ElMessage.error(err?.message ?? '删除服务失败');
  } finally {
    deletingServiceIds.value.delete(svc.id);
  }
};

// ── 已绑定判定：按资源类型看主键字段是否非空 ──────────────
// 主键字段非空 => 说明该资源已实际绑定到云端对象，走只读 tag 渲染；
// 否则走原有 el-form 编辑
const isNonEmpty = (v: any): boolean => v !== null && v !== undefined && v !== '';

const isBound = (res: any): boolean => {
  const c = res?.config_json ?? {};
  switch (res?.resource_type) {
    case 'cloudflare_domain':   return isNonEmpty(c.id) || isNonEmpty(c.zone_id);
    case 'cloudflare_worker':   return isNonEmpty(c.worker_name);
    case 'amplify':             return isNonEmpty(c.app_id);
    case 'host':                return isNonEmpty(c.instance_id) || isNonEmpty(c.aws_instance_id) || isNonEmpty(c.host_id);
    case 'cloud_instance':      return isNonEmpty(c.aws_instance_id) || isNonEmpty(c.aws_cloud_instance_id) || isNonEmpty(c.host_id);
    case 'registry':            return isNonEmpty(c.full_image) || isNonEmpty(c.repository);
    case 'ssl_cert':            return isNonEmpty(c.domain);
    case 'cloud_host_template': return isNonEmpty(c.template_id);
    default: return false;
  }
};

// ── 点击复制 ──────────────────────────────────────────────
const copyText = (value: any) => {
  const text = value === null || value === undefined ? '' : String(value);
  if (!text) { ElMessage.info('内容为空'); return; }
  // 降级兼容：老环境没有 navigator.clipboard
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch { /* noop */ }
    document.body.removeChild(ta);
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(
      () => ElMessage.success('已复制'),
      () => { fallback(); ElMessage.success('已复制'); },
    );
  } else {
    fallback();
    ElMessage.success('已复制');
  }
};

// ── 账号 / 区域取值（来自父组件 deployConfig，位于 props.modelValue） ──
const awsAccountId = computed<number | null>(() => {
  const v = props.modelValue?.awsAccountId;
  return v != null && v !== '' ? Number(v) : null;
});
const cfAccountId = computed<number | null>(() => {
  const v = props.modelValue?.cfAccountId;
  return v != null && v !== '' ? Number(v) : null;
});
const awsRegion = computed<string>(() => String(props.modelValue?.awsRegion ?? ''));

// ── 列表缓存：一次装载，多资源共享 ────────────────────────
// 结构说明：
// cfZones: cloudflare.getList 返回的 zone[]，每 zone 含 records[]、account_id、name_servers 等
// cfWorkers: cfWorker.list 返回的 worker[]（id / url / modified_on / handlers 等）
// amplifyApps: amplify.listApps 返回的 app[]（appId / name / defaultDomain / productionBranch 等）
// amplifyBranches: { [appId]: branch[] } —— 按需懒加载
// ec2Instances / servers / templates: 对应列表
// registryRepos: string[]，仓库名
const cfZones = ref<any[]>([]);
const cfWorkers = ref<any[]>([]);
const amplifyApps = ref<any[]>([]);
const amplifyBranches = reactive<Record<string, any[]>>({});
const ec2Instances = ref<any[]>([]);
const servers = ref<any[]>([]);
const templates = ref<any[]>([]);
const registryRepos = ref<string[]>([]);

// 每个列表只拉一次；loaded=已完成（成功或失败都算），loading=请求中
const loadedFlags = reactive({
  cfZones: false,
  cfWorkers: false,
  amplify: false,
  ec2: false,
  servers: false,
  templates: false,
  registry: false,
});
const loadingFlags = reactive({
  cfZones: false,
  cfWorkers: false,
  amplify: false,
  ec2: false,
  servers: false,
  templates: false,
  registry: false,
});

// ssl_cert 状态按资源 id 缓存（domain → cert 状态）
const certStatusCache = reactive<Record<string, any>>({});
const certStatusLoading = reactive<Record<string, boolean>>({});

// 已绑定资源的「原始数据」折叠状态（默认收起，仅显示匹配到的 tag）
const rawShownIds = reactive(new Set<string>());
const toggleRaw = (id: string) => {
  if (rawShownIds.has(id)) rawShownIds.delete(id);
  else rawShownIds.add(id);
};

// 统一包装：去重（in-flight 或已完成都跳过）、切换 loading / loaded 状态
type LoaderKey = keyof typeof loadedFlags;
const runLoader = async (key: LoaderKey, fetcher: () => Promise<void>) => {
  if (loadedFlags[key] || loadingFlags[key]) return;
  loadingFlags[key] = true;
  try {
    await fetcher();
  } finally {
    loadingFlags[key] = false;
    loadedFlags[key] = true;
  }
};

const loadCfZones = () =>
  runLoader('cfZones', async () => {
    if (!cfAccountId.value) { cfZones.value = []; return; }
    try {
      const res = await cloudflare.getList({ account_id: cfAccountId.value, page: 1, size: 1000 });
      cfZones.value = res?.list ?? [];
    } catch { cfZones.value = []; }
  });

const loadCfWorkers = () =>
  runLoader('cfWorkers', async () => {
    if (!cfAccountId.value) { cfWorkers.value = []; return; }
    try {
      const res = await cfWorker.list(cfAccountId.value);
      cfWorkers.value = Array.isArray(res) ? res : (res?.list ?? []);
    } catch { cfWorkers.value = []; }
  });

const loadAmplifyApps = () =>
  runLoader('amplify', async () => {
    if (!awsAccountId.value || !awsRegion.value) { amplifyApps.value = []; return; }
    try {
      const res = await amplify.listApps({
        aws_account_id: awsAccountId.value,
        region: awsRegion.value,
        maxResults: 100,
      });
      const list = Array.isArray(res?.list) ? res.list : Array.isArray(res?.apps) ? res.apps : [];
      const fallback = { aws_account_id: awsAccountId.value, region: awsRegion.value };
      amplifyApps.value = list
        .map((item: unknown) => normalizeAmplifyAppSnapshot(item, fallback))
        .filter((item): item is NonNullable<ReturnType<typeof normalizeAmplifyAppSnapshot>> => item !== null);
    } catch { amplifyApps.value = []; }
  });

const loadEc2 = () =>
  runLoader('ec2', async () => {
    if (!awsAccountId.value) { ec2Instances.value = []; return; }
    try {
      const res = await ec2instance.getList({ account_id: awsAccountId.value, page: 1, size: 1000 });
      ec2Instances.value = res?.list ?? [];
    } catch { ec2Instances.value = []; }
  });

const loadServers = () =>
  runLoader('servers', async () => {
    try {
      const res = await getServerList({ all: true, page: 1, size: 1000 });
      servers.value = res?.list ?? [];
    } catch { servers.value = []; }
  });

const loadTemplates = () =>
  runLoader('templates', async () => {
    try {
      const res = await hostTemplate.getList({ page: 1, page_size: 1000 });
      templates.value = res?.list ?? [];
    } catch { templates.value = []; }
  });

const loadRegistry = () =>
  runLoader('registry', async () => {
    try {
      const res = await registry.catalog({ limit: 1000 });
      registryRepos.value = res?.repositories ?? [];
    } catch { registryRepos.value = []; }
  });

// ssl_cert：按 domain 先匹配 zone，再拉证书状态
const ensureCertStatus = async (res: any) => {
  const domain = res?.config_json?.domain;
  if (!domain || certStatusCache[res.id] || certStatusLoading[res.id]) return;
  await loadCfZones();
  const zone = findZoneByDomain(domain);
  if (!zone) return;
  certStatusLoading[res.id] = true;
  try {
    const data = await cloudflare.getCertificateStatus({
      account_id: zone.account_id,
      zone_id: zone.id,
    });
    certStatusCache[res.id] = data?.data ?? data?.result ?? data ?? null;
  } catch {
    certStatusCache[res.id] = { _error: true };
  } finally {
    certStatusLoading[res.id] = false;
  }
};

// 首屏并发加载所有需要的列表
// 注意：收集类型时不过滤 isBound。第一步走完后进入第二步时，资源通常还是 placeholder，
// 若按 isBound 过滤会导致空集、任何列表都不拉；后续用户填入 ID 也无法触发匹配。
// 改为"只要存在该类型资源就加载对应列表"，配合缓存去重，代价可控。
const loadAllForServices = () => {
  const types = new Set<string>();
  for (const svc of props.services ?? []) {
    for (const r of (svc?.resources ?? [])) {
      if (r?.resource_type) types.add(r.resource_type);
    }
  }
  if (types.has('cloudflare_domain') || types.has('ssl_cert')) loadCfZones();
  if (types.has('cloudflare_worker')) loadCfWorkers();
  if (types.has('amplify')) loadAmplifyApps();
  if (types.has('host') || types.has('cloud_instance')) {
    // host / cloud_instance 都可能走 EC2 或服务器分支，统一预加载
    loadEc2();
    loadServers();
  }
  if (types.has('registry')) loadRegistry();
  if (types.has('cloud_host_template')) loadTemplates();
  // ssl_cert 的证书状态按资源逐个拉
  for (const svc of props.services ?? []) {
    for (const r of (svc?.resources ?? [])) {
      if (r.resource_type === 'ssl_cert' && isBound(r)) ensureCertStatus(r);
    }
  }
};

onMounted(loadAllForServices);
watch(() => props.services, loadAllForServices, { deep: false });

// ── 匹配函数：按主键字段在列表里找到目标对象 ──────────────
// cloudflare_domain 资源实际关联的是一个 zone（不是具体 DNS record）：
// config_json.id / zone_id 与 list 接口返回的 zone.id 一致
const findZone = (res: any): any | null => {
  const c = res?.config_json ?? {};
  const zoneId = c.id || c.zone_id;
  if (!zoneId) return null;
  return cfZones.value.find((z: any) => z.id === zoneId) ?? null;
};

const findZoneByDomain = (domain: string): any | null => {
  if (!domain) return null;
  // 优先精确匹配；否则尝试 domain 以 zone.name 结尾（子域命中主域）
  const exact = cfZones.value.find((z: any) => z.name === domain);
  if (exact) return exact;
  return cfZones.value.find((z: any) => typeof z.name === 'string' && domain.endsWith(z.name)) ?? null;
};

const findWorker = (res: any) => {
  const key = res?.config_json?.worker_name;
  if (!key) return null;
  return cfWorkers.value.find((w: any) => w.id === key || w.script_name === key) ?? null;
};

const findApp = (res: any) => {
  const id = res?.config_json?.app_id;
  if (!id) return null;
  return amplifyApps.value.find((a: any) => a.appId === id) ?? null;
};

const ensureAmplifyBranches = async (appId: string) => {
  if (!appId || amplifyBranches[appId] || !awsAccountId.value || !awsRegion.value) return;
  try {
    const res = await amplify.listBranches({
      aws_account_id: awsAccountId.value,
      region: awsRegion.value,
      appId,
    });
    amplifyBranches[appId] = res?.list ?? res?.branches ?? [];
  } catch {
    amplifyBranches[appId] = [];
  }
};

const findEc2 = (res: any) => {
  // 兼容两种存法：instance_id（后端 host 资源）与 aws_instance_id（新字段）
  const id = res?.config_json?.instance_id || res?.config_json?.aws_instance_id;
  if (!id) return null;
  return (
    ec2Instances.value.find(
      (i: any) =>
        i.instance_id === id ||
        i.aws_instance_id === id ||
        i.instance?.InstanceId === id,
    ) ?? null
  );
};

const findServer = (res: any) => {
  const id = res?.config_json?.host_id;
  if (!id) return null;
  return servers.value.find((s: any) => String(s.id) === String(id)) ?? null;
};

const findTemplate = (res: any) => {
  const id = res?.config_json?.template_id;
  if (!id) return null;
  return templates.value.find((t: any) => String(t.id) === String(id)) ?? null;
};

// registry 只是确认 repository 是否存在于 catalog 里
const isRegistryRepoKnown = (res: any): boolean => {
  const repo = res?.config_json?.repository;
  if (!repo) return false;
  return registryRepos.value.includes(repo);
};

// ── host 子分支判定：EC2（instance_id 或 aws_instance_id）优先，否则服务器（host_id） ──
const hostBranch = (res: any): 'ec2' | 'server' | null => {
  const c = res?.config_json ?? {};
  if (isNonEmpty(c.instance_id) || isNonEmpty(c.aws_instance_id)) return 'ec2';
  if (isNonEmpty(c.host_id)) return 'server';
  return null;
};

// ── cloud_instance 子分支判定：
// 优先用 aws_instance_id（与 /api/ec2instance/list4 的 instance_id 比对），
// 兼容 aws_cloud_instance_id；如果仅有 host_id 才落到服务器列表
const cloudInstBranch = (res: any): 'ec2' | 'server' | null => {
  const c = res?.config_json ?? {};
  if (isNonEmpty(c.aws_instance_id) || isNonEmpty(c.aws_cloud_instance_id)) return 'ec2';
  if (isNonEmpty(c.host_id)) return 'server';
  return null;
};

// 触发 amplify 分支懒加载（模板里绑定）
const onAmplifyExpand = (res: any) => {
  const id = res?.config_json?.app_id;
  if (id) ensureAmplifyBranches(id);
};

// ── 时间格式化：统一为 YYYY-MM-DD HH:mm:ss ─────────────
// 能识别：纯数字字符串/数字（秒/毫秒时间戳）、ISO 字符串（Date.parse 可解析）
const pad2 = (n: number) => String(n).padStart(2, '0');
const formatTime = (v: any): string => {
  if (v === null || v === undefined || v === '') return '';
  let d: Date | null = null;
  if (typeof v === 'number' || /^-?\d+$/.test(String(v))) {
    const n = Number(v);
    // 10 位及以下按秒，否则按毫秒
    d = new Date(n < 1e12 ? n * 1000 : n);
  } else if (typeof v === 'string') {
    const t = Date.parse(v);
    if (!Number.isNaN(t)) d = new Date(t);
  }
  if (!d || Number.isNaN(d.getTime())) return String(v);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} `
    + `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
};

// ── 各类型 tag 字段清单 ─────────────────────────────────
// 仅保留非空字段，避免 "xx：-" 的噪声
// 第三个参数：字符串当作 key；对象形式可传 { key, time }
const pick = (
  label: string,
  value: any,
  keyOrOpts?: string | { key?: string; time?: boolean },
) => {
  if (value === null || value === undefined || value === '') return null;
  const opts = typeof keyOrOpts === 'string' ? { key: keyOrOpts } : (keyOrOpts ?? {});
  let v: string;
  if (opts.time) v = formatTime(value);
  else if (Array.isArray(value)) v = value.join(', ');
  else v = String(value);
  return { key: opts.key ?? label, label, value: v };
};
const tags = (...items: (ReturnType<typeof pick>)[]) =>
  items.filter((x): x is NonNullable<typeof x> => x !== null);

const cfDomainTags = (zone: any) => {
  return tags(
    pick('域名', zone?.name),
    pick('状态', zone?.status),
    pick('类型', zone?.type),
    pick('Zone ID', zone?.id, 'zoneId'),
    pick('账号', zone?.account_name),
    pick('账号ID', zone?.account_id, 'accId'),
    pick('CF ID', zone?.cfid),
    pick('NS', zone?.name_servers),
    pick('记录数量', Array.isArray(zone?.records) ? zone.records.length : null, 'recCnt'),
    pick('SSL 模式', zone?.ssl_automatic_mode, 'ssl'),
    pick('强制 HTTPS', zone?.always_use_https, 'https'),
    pick('创建时间', zone?.create_time, { time: true }),
    pick('更新时间', zone?.update_time, { time: true }),
  );
};

const cfWorkerTags = (worker: any, res: any) => tags(
  pick('名称', worker?.id),
  pick('URL', worker?.url),
  pick('修改时间', worker?.modified_on, { time: true }),
  pick('Handlers', worker?.handlers),
  pick('账号ID', res?.config_json?.account_id ?? worker?.account_id),
);

const amplifyAppTags = (app: any, res: any) => tags(
  pick('应用名', app?.name),
  pick('平台', app?.platform),
  pick('默认域名', app?.defaultDomain),
  pick('生产分支', app?.productionBranch?.branchName),
  pick('App ID', app?.appId),
  pick('appArn', app?.appArn),
  pick('区域', res?.config_json?.region ?? awsRegion.value),
);

const ec2Tags = (inst: any) => tags(
  pick('实例ID', inst?.instance_id),
  pick('名称', inst?.name),
  pick('状态', inst?.instance?.State?.Name),
  pick('公网IP', inst?.instance?.PublicIpAddress),
  pick('内网IP', inst?.instance?.PrivateIpAddress),
  pick('SSH用户', inst?.ssh_user),
  pick('账号', inst?.account_name),
);

const serverTags = (server: any) => tags(
  pick('ID', server?.id),
  pick('名称', server?.name),
  pick('IP', server?.ip),
  pick('端口', server?.sshport),
  pick('类型', server?.type),
  pick('标签', server?.tags),
);

const registryTags = (res: any) => {
  const c = res?.config_json ?? {};
  return tags(
    pick('仓库', c.repository),
    pick('镜像', c.image),
    pick('Tag', c.tag),
    pick('Digest', c.digest),
    pick('完整镜像', c.full_image),
  );
};

// 证书状态：从 getCertificateStatus 响应中提取证书包的关键字段
const sslStatusTags = (data: any) => {
  if (!data) return [];
  const universal = data?.universal_ssl;
  const packs: any[] = data?.certificate_packs ?? [];
  const firstPack = packs[0];
  const firstCert = firstPack?.certificates?.[0];
  return tags(
    pick('Universal SSL', universal?.enabled ? '启用' : '禁用', 'uni'),
    pick('证书机构', universal?.certificate_authority),
    pick('证书包状态', firstPack?.status, 'packStatus'),
    pick('验证方式', firstPack?.validation_method),
    pick('有效期(天)', firstPack?.validity_days),
    pick('颁发机构', firstCert?.issuer),
    pick('到期时间', firstCert?.expires_on, { time: true }),
    pick('证书包总数', packs.length || null, 'packs'),
  );
};

const templateTags = (t: any) => tags(
  pick('ID', t?.id),
  pick('名称', t?.name),
  pick('创建时间', t?.create_time, { time: true }),
  pick('更新时间', t?.update_time, { time: true }),
);

// ── CopyTag：点击复制的 el-tag 小组件（内联定义，避免新建文件） ──
const CopyTag = defineComponent({
  name: 'CopyTag',
  props: {
    label: { type: String, required: true },
    value: { type: [String, Number, Boolean], default: '' },
  },
  emits: ['click'],
  setup(p, { emit }) {
    return () =>
      h(
        ElTag,
        {
          size: 'small',
          effect: 'plain',
          class: 'copy-tag',
          onClick: () => emit('click'),
        },
        {
          default: () => `${p.label}：${p.value ?? '-'}`,
        },
      );
  },
});
</script>

<style scoped lang="scss">
.step-host {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 4px;

  &__spacer { flex: 1; }
}

.services-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  height: 120px;
  color: var(--el-text-color-secondary);
  font-size: 14px;
}

.no-services {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 24px 0;

  &__actions {
    display: flex;
    gap: 8px;
  }
}

// ── 服务卡片 ──────────────────────────────────────────────
.svc-card {
  border: 1px solid var(--el-border-color-light);
  border-radius: 10px;
  overflow: hidden;

  &__header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 16px;
    background: var(--el-fill-color-extra-light);
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  &__header-main {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    cursor: pointer;
    user-select: none;
  }

  &__name {
    font-size: 14px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  &__url {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__body {
    display: flex;
    flex-direction: column;
  }
}

// ── 资源列表 ──────────────────────────────────────────────
.res-list {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.res-item {
  padding: 14px 16px;
  border-bottom: 1px solid var(--el-border-color-lighter);

  &:last-child { border-bottom: none; }

  &__title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 8px;
  }

  &__id {
    font-size: 11px;
    color: var(--el-text-color-placeholder);
    font-family: monospace;
  }
}

.res-form {
  :deep(.el-form-item) {
    margin-bottom: 8px;
  }
  :deep(.el-form-item__label) {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    font-family: monospace;
  }
  // SelectHostTemplate 组件内部写死 style="width: 200px"，这里强制拉满
  .res-form__full-select {
    width: 100% !important;
  }
}

// ── 已绑定：tag 展示区 ──
.res-item__bound {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 4px;
  align-items: center;

  :deep(.copy-tag) {
    cursor: pointer;
    user-select: none;
    transition: transform 0.1s;
    &:hover { transform: translateY(-1px); }
  }
}

// 原始数据：风格略弱化，与匹配数据区分开
.res-item__raw {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 8px;
  padding: 6px 8px;
  background: var(--el-fill-color-lighter);
  border: 1px dashed var(--el-border-color-lighter);
  border-radius: 4px;
  width: 100%;
}

.res-item__missing {
  font-size: 12px;
  color: var(--el-color-warning);
  padding: 2px 0;
}

.res-item__loading {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.collapse-icon {
  margin-left: auto;
  color: var(--el-text-color-secondary);
  transition: transform 0.25s;
  flex-shrink: 0;

  &.is-collapsed { transform: rotate(-90deg); }
}

.res-empty {
  padding: 16px;
  font-size: 13px;
  color: var(--el-text-color-placeholder);
  text-align: center;
}

.res-actions {
  padding: 10px 16px;
  border-top: 1px solid var(--el-border-color-lighter);
  background: var(--el-fill-color-extra-light);
}

// 新建服务弹窗：资源路径行（输入框 + 选择按钮横排）
.create-svc-resource {
  display: flex;
  align-items: center;
  width: 100%;
}
</style>
