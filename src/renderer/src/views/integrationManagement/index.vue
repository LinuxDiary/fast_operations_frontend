<template>
  <div class="page_client_config integration-page">
    <el-tabs v-model="activeTab" class="integration-tabs">
      <el-tab-pane label="集成服务" name="services">
        <section class="panel">
          <div class="toolbar">
            <el-form :inline="true" :model="searchForm">
              <el-form-item label="服务名称">
                <el-input
                  v-model="searchForm.name"
                  placeholder="请输入服务名称"
                  clearable
                  @keyup.enter="handleSearchClick"
                />
              </el-form-item>
              <el-form-item label="启用状态">
                <el-select v-model="searchForm.enabled" placeholder="全部" clearable style="width: 120px">
                  <el-option label="已启用" :value="true" />
                  <el-option label="已停用" :value="false" />
                </el-select>
              </el-form-item>
              <el-form-item>
                <el-button type="primary" @click="handleSearchClick">搜索</el-button>
                <el-button @click="handleNestedReset">重置</el-button>
              </el-form-item>
            </el-form>
            <el-button type="primary" :icon="Plus" @click="createIntegrationHandler">创建集成服务</el-button>
          </div>
          <el-row v-loading="tableLoading" :gutter="20">
            <el-col v-for="item in listData" :key="item.isc_id" :span="12" :xs="24">
              <div class="card-wrap">
                <div class="card-header">
                  <div class="card-flex">
                    <span class="card-title"><img :src="getServiceIcon(item.isc_type)" /></span>
                    <el-switch active-text="激活" v-model="item.isc_enabled" @change="() => handleSwitchChange(item)" />
                  </div>
                  <div class="server-name">{{ item.isc_name }}</div>
                  <span class="server-desc">{{ item.isc_description || '-' }}</span>
                </div>
                <div class="card-content">
                  <div class="item-warp">
                    <div class="content-item" v-for="(value, key) in item.isc_config" :key="key">
                      <span class="content-label">{{ key }}</span>
                      <span class="content-value">{{ maskConfigValue(String(key), value) }}</span>
                    </div>
                  </div>
                  <div class="content-bottom">
                    <span class="edit-btn" @click="testIntegrationHandler(item)"
                      ><el-icon><Message /></el-icon><span>测试</span></span
                    >
                    <span class="edit-btn" @click="editIntegrationHandler(item)"
                      ><el-icon><Edit /></el-icon><span>编辑</span></span
                    >
                    <span class="danger-btn" @click="deleteIntegrationHandler(item)"
                      ><el-icon><Delete /></el-icon><span>删除</span></span
                    >
                  </div>
                </div>
              </div>
            </el-col>
          </el-row>
        </section>
      </el-tab-pane>

      <el-tab-pane label="联系人接收端" name="contacts">
        <section class="panel">
          <div class="toolbar">
            <el-form :inline="true" :model="contactQuery">
              <el-form-item label="主体类型"
                ><el-select v-model="contactQuery.ownerType" style="width: 120px"
                  ><el-option
                    v-for="item in ownerOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value" /></el-select
              ></el-form-item>
              <el-form-item label="主体 ID"><el-input-number v-model="contactQuery.ownerId" :min="1" /></el-form-item>
              <el-form-item><el-button type="primary" @click="loadContacts">查询</el-button></el-form-item>
            </el-form>
            <el-button type="primary" :icon="Plus" @click="openContactDialog()">新增联系人</el-button>
          </div>
          <el-table v-loading="contactLoading" :data="contactList" border>
            <el-table-column prop="owner_type" label="主体" width="100" />
            <el-table-column prop="owner_id" label="主体 ID" width="100" />
            <el-table-column prop="channel_type" label="渠道" width="140" />
            <el-table-column prop="address" label="接收地址" min-width="220" show-overflow-tooltip />
            <el-table-column prop="remark" label="备注" min-width="160" show-overflow-tooltip />
            <el-table-column label="状态" width="180"
              ><template #default="{ row }"
                ><el-tag :type="row.is_enabled ? 'success' : 'info'">{{ row.is_enabled ? '启用' : '停用' }}</el-tag
                ><el-tag class="ml8" :type="row.is_primary ? 'primary' : 'info'">{{
                  row.is_primary ? '默认' : '普通'
                }}</el-tag></template
              ></el-table-column
            >
            <el-table-column label="操作" width="150" fixed="right"
              ><template #default="{ row }"
                ><el-button link type="primary" @click="openContactDialog(row)">编辑</el-button
                ><el-button link type="danger" @click="deleteContact(row)">删除</el-button></template
              ></el-table-column
            >
          </el-table>
        </section>
      </el-tab-pane>

      <el-tab-pane label="职责绑定" name="responsibilities">
        <section class="panel">
          <div class="toolbar">
            <el-form :inline="true" :model="responsibilityQuery">
              <el-form-item label="作用域"
                ><el-select v-model="responsibilityQuery.scopeType" clearable style="width: 170px"
                  ><el-option
                    v-for="item in scopeOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value" /></el-select
              ></el-form-item>
              <el-form-item label="职责"
                ><el-select v-model="responsibilityQuery.roleKey" clearable style="width: 120px"
                  ><el-option
                    v-for="item in roleOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value" /></el-select
              ></el-form-item>
              <el-form-item
                ><el-button type="primary" @click="loadResponsibilities">查询</el-button
                ><el-button @click="resetResponsibilityQuery">重置</el-button></el-form-item
              >
            </el-form>
            <el-button type="primary" :icon="Plus" @click="openResponsibilityDialog()">新增绑定</el-button>
          </div>
          <el-table v-loading="responsibilityLoading" :data="responsibilityList" border>
            <el-table-column prop="scope_type" label="作用域" width="170" />
            <el-table-column prop="scope_id" label="作用域 ID" width="140" />
            <el-table-column prop="role_key" label="职责" width="120" />
            <el-table-column prop="principal_type" label="负责人类型" width="130" />
            <el-table-column prop="principal_id" label="负责人 ID" width="130" />
            <el-table-column label="操作" width="150" fixed="right"
              ><template #default="{ row }"
                ><el-button link type="primary" @click="openResponsibilityDialog(row)">编辑</el-button
                ><el-button link type="danger" @click="deleteResponsibility(row)">删除</el-button></template
              ></el-table-column
            >
          </el-table>
        </section>
      </el-tab-pane>

      <el-tab-pane label="通知策略" name="policies">
        <section class="panel">
          <div class="toolbar">
            <el-form :inline="true" :model="policyQuery">
              <el-form-item label="事件键"
                ><el-input v-model="policyQuery.eventKey" clearable placeholder="release.failed"
              /></el-form-item>
              <el-form-item label="职责"
                ><el-select v-model="policyQuery.roleKey" clearable style="width: 120px"
                  ><el-option
                    v-for="item in roleOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value" /></el-select
              ></el-form-item>
              <el-form-item
                ><el-button type="primary" @click="loadPolicies">查询</el-button
                ><el-button @click="resetPolicyQuery">重置</el-button></el-form-item
              >
            </el-form>
            <el-button type="primary" :icon="Plus" @click="openPolicyDialog()">新增策略</el-button>
          </div>
          <el-table v-loading="policyLoading" :data="policyList" border>
            <el-table-column prop="event_key" label="事件键" min-width="180" />
            <el-table-column prop="role_key" label="职责" width="120" />
            <el-table-column label="渠道" min-width="190"
              ><template #default="{ row }"
                ><el-tag v-for="item in row.channel_types" :key="item" class="mr8">{{ item }}</el-tag></template
              ></el-table-column
            >
            <el-table-column label="启用" width="90"
              ><template #default="{ row }"
                ><el-tag :type="row.is_enabled ? 'success' : 'info'">{{
                  row.is_enabled ? '启用' : '停用'
                }}</el-tag></template
              ></el-table-column
            >
            <el-table-column prop="description" label="描述" min-width="180" show-overflow-tooltip />
            <el-table-column label="操作" width="150" fixed="right"
              ><template #default="{ row }"
                ><el-button link type="primary" @click="openPolicyDialog(row)">编辑</el-button
                ><el-button link type="danger" @click="deletePolicy(row)">删除</el-button></template
              ></el-table-column
            >
          </el-table>
        </section>
      </el-tab-pane>

      <el-tab-pane label="事件分发测试" name="dispatch">
        <section class="panel dispatch-panel">
          <el-alert title="GitLab Webhook 回调地址" type="info" :closable="false" show-icon
            ><template #default>{{ gitlabWebhookPath }}</template></el-alert
          >
          <el-form :model="dispatchForm" label-width="110px" class="dispatch-form">
            <el-form-item label="事件键" required
              ><el-input v-model="dispatchForm.eventKey" placeholder="release.failed"
            /></el-form-item>
            <el-form-item label="项目 ID" required
              ><el-input-number v-model="dispatchForm.projectId" :min="1"
            /></el-form-item>
            <el-form-item label="职责"
              ><el-select v-model="dispatchForm.roleKey" clearable
                ><el-option
                  v-for="item in roleOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value" /></el-select
            ></el-form-item>
            <el-form-item label="作用域"
              ><el-select v-model="dispatchForm.scopeType" clearable
                ><el-option
                  v-for="item in scopeOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value" /></el-select
            ></el-form-item>
            <el-form-item label="作用域 ID"
              ><el-input v-model="dispatchForm.scopeId" placeholder="可选"
            /></el-form-item>
            <el-form-item label="载荷 JSON"
              ><el-input v-model="dispatchPayloadText" type="textarea" :rows="6" placeholder='{"message":"测试通知"}'
            /></el-form-item>
            <el-form-item
              ><el-button type="primary" :loading="dispatchLoading" @click="testDispatch"
                >发送测试</el-button
              ></el-form-item
            >
          </el-form>
          <pre v-if="dispatchResult" class="result-box">{{ dispatchResult }}</pre>
        </section>
      </el-tab-pane>
    </el-tabs>
  </div>

  <editIntegration :ref="bindEditRef" @close="getCloseCallBack" />

  <el-dialog v-model="contactDialogVisible" :title="contactForm.ce_id ? '编辑联系人' : '新增联系人'" width="560px">
    <el-form :model="contactForm" label-width="100px">
      <el-form-item label="主体类型" required
        ><el-select v-model="contactForm.ownerType"
          ><el-option
            v-for="item in ownerOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value" /></el-select
      ></el-form-item>
      <el-form-item label="主体 ID" required><el-input-number v-model="contactForm.ownerId" :min="1" /></el-form-item>
      <el-form-item label="渠道" required
        ><el-select v-model="contactForm.channelType"
          ><el-option
            v-for="item in channelOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value" /></el-select
      ></el-form-item>
      <el-form-item label="接收地址" required><el-input v-model="contactForm.address" /></el-form-item>
      <el-form-item label="状态"
        ><el-switch v-model="contactForm.isEnabled" active-text="启用" /><el-switch
          class="switch-gap"
          v-model="contactForm.isPrimary"
          active-text="默认" /><el-switch class="switch-gap" v-model="contactForm.isVerified" active-text="已验证"
      /></el-form-item>
      <el-form-item label="备注"><el-input v-model="contactForm.remark" type="textarea" :rows="3" /></el-form-item>
    </el-form>
    <template #footer
      ><el-button @click="contactDialogVisible = false">取消</el-button
      ><el-button type="primary" @click="submitContact">确定</el-button></template
    >
  </el-dialog>

  <el-dialog
    v-model="responsibilityDialogVisible"
    :title="responsibilityForm.rb_id ? '编辑职责绑定' : '新增职责绑定'"
    width="560px"
  >
    <el-form :model="responsibilityForm" label-width="110px">
      <el-form-item label="作用域" required
        ><el-select v-model="responsibilityForm.scopeType"
          ><el-option
            v-for="item in scopeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value" /></el-select
      ></el-form-item>
      <el-form-item label="作用域 ID" required><el-input v-model="responsibilityForm.scopeId" /></el-form-item>
      <el-form-item label="职责" required
        ><el-select v-model="responsibilityForm.roleKey"
          ><el-option
            v-for="item in roleOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value" /></el-select
      ></el-form-item>
      <el-form-item label="负责人类型" required
        ><el-select v-model="responsibilityForm.principalType"
          ><el-option
            v-for="item in principalOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value" /></el-select
      ></el-form-item>
      <el-form-item label="负责人 ID" required
        ><el-input-number v-model="responsibilityForm.principalId" :min="1"
      /></el-form-item>
    </el-form>
    <template #footer
      ><el-button @click="responsibilityDialogVisible = false">取消</el-button
      ><el-button type="primary" @click="submitResponsibility">确定</el-button></template
    >
  </el-dialog>

  <el-dialog v-model="policyDialogVisible" :title="policyForm.np_id ? '编辑通知策略' : '新增通知策略'" width="560px">
    <el-form :model="policyForm" label-width="100px">
      <el-form-item label="事件键" required><el-input v-model="policyForm.eventKey" /></el-form-item>
      <el-form-item label="职责" required
        ><el-select v-model="policyForm.roleKey"
          ><el-option
            v-for="item in roleOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value" /></el-select
      ></el-form-item>
      <el-form-item label="渠道" required
        ><el-select v-model="policyForm.channelTypes" multiple
          ><el-option
            v-for="item in channelOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value" /></el-select
      ></el-form-item>
      <el-form-item label="启用"><el-switch v-model="policyForm.isEnabled" active-text="启用" /></el-form-item>
      <el-form-item label="描述"><el-input v-model="policyForm.description" type="textarea" :rows="3" /></el-form-item>
    </el-form>
    <template #footer
      ><el-button @click="policyDialogVisible = false">取消</el-button
      ><el-button type="primary" @click="submitPolicy">确定</el-button></template
    >
  </el-dialog>
</template>

<script setup lang="ts">
import editIntegration from './edit.vue';
import { useIntegrationManagement } from './composables/useIntegrationManagement';

const {
  Delete,
  Edit,
  Message,
  Plus,
  activeTab,
  bindEditRef,
  channelOptions,
  contactDialogVisible,
  contactForm,
  contactList,
  contactLoading,
  contactQuery,
  createIntegrationHandler,
  deleteContact,
  deleteIntegrationHandler,
  deletePolicy,
  deleteResponsibility,
  dispatchForm,
  dispatchLoading,
  dispatchPayloadText,
  dispatchResult,
  editIntegrationHandler,
  getCloseCallBack,
  getServiceIcon,
  gitlabWebhookPath,
  handleNestedReset,
  handleSearchClick,
  handleSwitchChange,
  listData,
  loadContacts,
  loadPolicies,
  loadResponsibilities,
  maskConfigValue,
  openContactDialog,
  openPolicyDialog,
  openResponsibilityDialog,
  ownerOptions,
  policyDialogVisible,
  policyForm,
  policyList,
  policyLoading,
  policyQuery,
  principalOptions,
  resetPolicyQuery,
  resetResponsibilityQuery,
  responsibilityDialogVisible,
  responsibilityForm,
  responsibilityList,
  responsibilityLoading,
  responsibilityQuery,
  roleOptions,
  scopeOptions,
  searchForm,
  submitContact,
  submitPolicy,
  submitResponsibility,
  tableLoading,
  testDispatch,
  testIntegrationHandler,
} = useIntegrationManagement();
</script>

<style lang="scss" scoped src="./style.scss"></style>
