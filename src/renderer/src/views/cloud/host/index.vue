<template>
  <div class="page_client_config cloud-host-container">
    <div class="table_date host-list">
      <div class="host-search">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="账号">
            <SelectAccount v-model="searchForm.aws_name" @change="handleAccountChange" />
          </el-form-item>
          <el-form-item label="名称">
            <el-input
              style="width: 200px"
              v-model="searchForm.name"
              placeholder="请输入名称"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item label="邮箱">
            <el-input
              style="width: 200px"
              clearable
              v-model="searchForm.email"
              placeholder="请输入邮箱"
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item label="标签">
            <TagSelector style="width: 200px" v-model="searchForm.tags" type="cloudHost" />
          </el-form-item>
          <el-form-item label="IP">
            <el-input
              style="width: 200px"
              v-model="searchForm.ip"
              placeholder="请输入IP"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item label="状态">
            <el-select
              style="width: 200px"
              v-model="searchForm.state"
              placeholder="请选择状态"
              @change="handleSearchClick"
            >
              <el-option label="全部" value="" />
              <el-option label="运行中" value="running" />
              <el-option label="已停止" value="stopped" />
              <el-option label="停止中" value="stopping" />
              <el-option label="启动中" value="pending" />
              <el-option label="关闭中" value="shutting-down" />
              <!-- <el-option label="已终止" value="terminated" /> -->
              <el-option label="终止中" value="terminating" />
              <el-option label="重启中" value="rebooting" />
            </el-select>
            <!-- <el-radio-group v-model="searchForm.state" @change="handleSearchClick">
              <el-radio label="">全部</el-radio>
              <el-radio label="running">运行中</el-radio>
              <el-radio label="stopped">已停止</el-radio>
              <el-radio label="stopping">停止中</el-radio>
              <el-radio label="pending">启动中</el-radio>
              <el-radio label="shutting-down">关闭中</el-radio>
              <el-radio label="terminated">已终止</el-radio>
              <el-radio label="terminating">终止中</el-radio>
              <el-radio label="rebooting">重启中</el-radio>
            </el-radio-group> -->
          </el-form-item>
          <!-- <el-form-item label="备注">
            <el-input style="width: 200px" v-model="searchForm.mark" placeholder="请输入备注" clearable @keyup.enter="handleSearchClick"></el-input>
          </el-form-item> -->
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
        <!-- <el-input v-model="searchText" placeholder="请输入实例ID或名称" clearable @keyup.enter="handleSearch"></el-input>
        <el-button type="primary" @click="handleSearch">搜索</el-button> -->
      </div>
      <div class="create_btn host-actions">
        <div>
          <el-button id="create-host-btn" type="primary" @click="createClientHandler" style="text-align: right"
            >创建云主机</el-button
          >
          <el-button
            id="batch-command-btn"
            type="default"
            plain
            @click="handleBatchCommand"
            :disabled="selectedServers.length === 0"
          >
            批量发送命令 ({{ selectedServers.length }})
          </el-button>
          <el-button
            id="batch-task-btn"
            type="default"
            plain
            @click="handleBatchTask"
            :disabled="selectedServers.length === 0"
          >
            批量执行任务 ({{ selectedServers.length }})
          </el-button>
          <el-button type="default" plain @click="handleBatchMap" :disabled="selectedServers.length === 0">
            批量映射到服务器 ({{ selectedServers.length }})
          </el-button>
          <el-button type="default" plain @click="handleBatchSecurityGroup" :disabled="selectedServers.length === 0">
            开启安全门 ({{ selectedServers.length }})
          </el-button>
          <el-button
            type="default"
            plain
            @click="handleBatchSecurityGroupClose"
            :disabled="selectedServers.length === 0"
          >
            关闭安全门 ({{ selectedServers.length }})
          </el-button>
        </div>
        <div style="margin-left: auto">
          <el-button type="success" plain @click="handleBatchStart" :disabled="selectedServers.length === 0">
            开机 ({{ selectedServers.length }})
          </el-button>
          <el-button type="danger" plain @click="handleBatchStop" :disabled="selectedServers.length === 0">
            关机 ({{ selectedServers.length }})
          </el-button>
          <el-button type="warning" plain @click="handleBatchRestart" :disabled="selectedServers.length === 0">
            重启 ({{ selectedServers.length }})
          </el-button>
          <el-button type="danger" plain @click="handleBatchTerminate" :disabled="selectedServers.length === 0">
            终止 ({{ selectedServers.length }})
          </el-button>
        </div>
        <div class="table-toolbar">
          <vxe-toolbar ref="toolbarRef" :refresh="{ queryMethod: getData }" custom>
            <template #buttons>
              <!-- 可以在这里添加其他按钮 -->
            </template>
          </vxe-toolbar>
        </div>
      </div>
      <div>
        <!-- <div class="table-toolbar">
          <vxe-toolbar ref="toolbarRef" :refresh="{ queryMethod: getData }" custom>
            <template #buttons> </template>
          </vxe-toolbar>
        </div> -->
        <div class="table-container">
          <vxe-table
            ref="tableRef"
            :data="listData"
            :row-config="{ keyField: 'id', isHover: true }"
            :column-config="{ resizable: true }"
            :sort-config="{
              multiple: false,
              remote: true,
              trigger: 'cell',
              showIcon: true,
              allowBtn: false,
            }"
            :custom-config="customConfig"
            :loading="tableLoading"
            class="host-table"
            @checkbox-change="handleSelectionChange"
            @checkbox-all="handleSelectionChange"
            @sort-change="handleSortChange"
            @toggle-row-expand="handleToggleRowExpand"
            height="100%"
          >
            <vxe-column type="checkbox" field="checkbox" width="55" fixed="left"></vxe-column>
            <vxe-column type="expand" width="60" title="监控">
              <template #content="{ row }">
                <div class="monitor-sticky">
                  <div class="monitor-panel">
                    <div class="monitor-head">
                      <div class="left">
                        <div class="title">
                          <span>运行监控</span
                          ><el-button
                            size="small"
                            style="margin-left: 10px"
                            :loading="metricsMap[row.instance_id]?.loading"
                            @click.stop="refreshHostMetrics(row)"
                          >
                            刷新
                          </el-button>
                        </div>
                        <div class="meta">
                          <span class="k">实例：</span>
                          <span class="v">{{ row.instance_id }}</span>
                          <span v-if="metricsMap[row.instance_id]?.data?.updatedAt" class="sep">·</span>
                          <span v-if="metricsMap[row.instance_id]?.data?.updatedAt" class="t">
                            更新时间：{{ metricsMap[row.instance_id]?.data?.updatedAt }}
                          </span>
                        </div>
                      </div>
                      <div class="right"></div>
                    </div>

                    <el-skeleton
                      v-if="metricsMap[row.instance_id]?.loading && !metricsMap[row.instance_id]?.data"
                      animated
                    >
                      <template #template>
                        <div class="monitor-cards">
                          <div class="m-card" v-for="i in 5" :key="i">
                            <el-skeleton-item variant="text" style="width: 60%; height: 14px" />
                            <el-skeleton-item variant="h3" style="width: 40%; height: 22px; margin-top: 8px" />
                            <el-skeleton-item variant="text" style="width: 80%; height: 12px; margin-top: 10px" />
                          </div>
                        </div>
                      </template>
                    </el-skeleton>

                    <el-alert
                      v-else-if="metricsMap[row.instance_id]?.error"
                      type="error"
                      show-icon
                      :title="metricsMap[row.instance_id]?.error"
                    />

                    <div v-else class="monitor-cards">
                      <div class="m-card" v-for="m in metricsToList(row.instance_id)" :key="m.id">
                        <div class="m-top">
                          <div class="m-label">{{ m.label }}</div>
                          <el-tag v-if="m.display === '-'" size="small" type="info">无数据</el-tag>
                        </div>
                        <div class="m-value">{{ m.display }}</div>
                        <div v-if="m.sub" class="m-sub">{{ m.sub }}</div>
                        <div class="m-time">{{ m.ts ? `采样时间：${m.ts}` : '采样时间：-' }}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </template>
            </vxe-column>
            <!-- <vxe-column type="expand" width="120" title="终端">
            <template #default="{ row }">
              <div style="height: 300px;">
                <TerminalShell :ref="(el: any) => setTableShellRef(el, row.id)"></TerminalShell>
              </div>
            </template>
          </vxe-column> -->
            <vxe-column field="instance_id" title="ID" width="180" sortable>
              <template #default="{ row }">
                <el-tag
                  style="cursor: pointer"
                  size="small"
                  @click="handleCopyInstanceId(row.instance_id)"
                  title="点击复制实例ID"
                >
                  {{ row.instance_id }}
                </el-tag>
              </template>
            </vxe-column>
            <vxe-column field="name" title="名称" sortable width="160" />
            <vxe-column field="instance.State.Name" title="实例状态" sortable width="120">
              <template #default="{ row }">
                <el-tooltip :content="row.instance?.State?.Name">
                  <el-tag :type="getInstanceStatusType(row.instance?.State?.Name)" size="small" v-if="row.active">
                    {{ getInstanceStatusText(row.instance?.State?.Name) }}
                  </el-tag>
                  <el-tag type="danger" size="small" v-else> 已终止 </el-tag>
                </el-tooltip>
                <el-button
                  @click="handleRefreshClick(row)"
                  icon="refresh"
                  circle
                  size="small"
                  :loading="row.loading"
                ></el-button>
              </template>
            </vxe-column>
            <vxe-column field="ssh_user" title="ssh_user" sortable width="120"></vxe-column>
            <!-- <vxe-column
              field="instance.PublicIpAddress"
              title="公有IPv4 地址"
              width="140"
              show-overflow="tooltip"
              sortable
            >
              <template #default="{ row }">
                <el-tag
                  style="cursor: pointer"
                  size="small"
                  @click="handleCopyInstanceId(row.instance.PublicIpAddress)"
                  title="点击复制ID"
                  type="primary"
                  >{{ row.instance.PublicIpAddress || '-' }}</el-tag
                >
              </template>
            </vxe-column> -->

            <vxe-column field="account_name" title="账户名" width="150" sortable>
              <template #default="{ row }">
                <div class="account-name">
                  <div>
                    {{ row.account_name }}
                  </div>
                  <el-icon color="#03bf8a" @click="handleAccountClick(row)">
                    <Search />
                  </el-icon>
                </div>
              </template>
            </vxe-column>
            <vxe-column
              field="instance.PublicIpAddress"
              title="公有IPv4 地址"
              width="140"
              show-overflow="tooltip"
              sortable
            >
              <template #default="{ row }">
                <el-tag
                  style="cursor: pointer"
                  size="small"
                  @click="handleCopyInstanceId(row.instance.PublicIpAddress)"
                  title="点击复制ID"
                  type="primary"
                  >{{ row.instance.PublicIpAddress || '-' }}</el-tag
                >
              </template>
            </vxe-column>
            <vxe-column
              field="instance.PrivateIpAddress"
              title="私有IPv4 地址"
              width="140"
              show-overflow="tooltip"
              sortable
            >
              <template #default="{ row }">
                <el-tag
                  style="cursor: pointer"
                  size="small"
                  @click="handleCopyInstanceId(row.instance.PrivateIpAddress)"
                  title="点击复制ID"
                  type="primary"
                  >{{ row.instance.PrivateIpAddress || '-' }}</el-tag
                >
              </template>
            </vxe-column>
            <vxe-column field="instance.KeyName" title="密钥名称" sortable width="110"></vxe-column>
            <vxe-column field="security_gate" title="安全门" width="100">
              <template #default="{ row }">
                <el-switch v-model="row.has_22" @change="handleSecurityGroupsChange(row)" />
              </template>
            </vxe-column>
            <vxe-column field="region" title="地区" width="140">
              <template #default="{ row }">
                {{ getRegionDisplayName(row.region) }}
              </template>
            </vxe-column>
            <!-- <vxe-column field="active" title="可用状态" sortable width="110">
             <template #default="{ row }">
               <el-tag :type="row.active ? 'success' : 'danger'">{{ row.active ? '可用' : '不可用' }}</el-tag>
             </template>
           </vxe-column> -->
            <vxe-column field="tags" title="标签" min-width="120">
              <template #default="{ row }">
                <el-tag v-for="tag in row.tags" :key="tag">
                  {{ tag }}
                </el-tag>
              </template>
            </vxe-column>
            <vxe-column field="desc" title="备注" min-width="120">
              <template #default="{ row }">
                <RemarkTag :text="row.desc || row.description" />
              </template>
            </vxe-column>
            <vxe-column field="update_time" title="更新时间" width="150" sortable>
              <template #default="{ row }">
                <!-- {{ new Date(Number(row.updatedAt)).toLocaleString() }} -->
                {{ formatDate(row.update_time) }}
              </template>
            </vxe-column>

            <vxe-column field="instance.InstanceType" title="实例" sortable width="100"></vxe-column>
            <vxe-column field="instance.Architecture" title="架构" sortable width="80"></vxe-column>
            <vxe-column field="memory" title="内存" sortable width="80">
              <template #default="{ row }">
                {{ Math.round((row.typeInfo?.MemoryInfo?.SizeInMiB || 0) / 1024) }}GB
              </template>
            </vxe-column>
            <vxe-column field="core_count" title="核心" sortable width="80">
              <template #default="{ row }"> {{ row.instance.CpuOptions.CoreCount || 0 }} </template>
            </vxe-column>
            <vxe-column field="suse_price" title="按照SUSE价格" width="150" show-overflow="tooltip">
              <template #default="{ row }">
                {{ getInstancePrice(row.instance.InstanceType, 'SUSE') }}
              </template>
            </vxe-column>
            <vxe-column field="linux_price" title="按照Linux价格" width="150" show-overflow="tooltip">
              <template #default="{ row }">
                {{ getInstancePrice(row.instance.InstanceType, 'Linux') }}
              </template>
            </vxe-column>
            <vxe-column field="ubuntu_pro_price" title="按照Ubuntu Pro价格" width="160" show-overflow="tooltip">
              <template #default="{ row }">
                {{ getInstancePrice(row.instance.InstanceType, 'Ubuntu Pro') }}
              </template>
            </vxe-column>
            <vxe-column field="Manufacturer" title="处理器" width="120" show-overflow="tooltip">
              <template #default="{ row }"> {{ row.typeInfo?.ProcessorInfo?.Manufacturer || '未知' }} </template>
            </vxe-column>
            <vxe-column field="type.InstanceStorageInfo.TotalSizeInGB" title="存储类型" width="150">
              <template #default="{ row }">
                {{
                  row.typeInfo?.InstanceStorageSupported
                    ? `${row.typeInfo?.InstanceStorageInfo?.TotalSizeInGB || 0}GB SSD`
                    : 'EBS存储'
                }}
              </template>
            </vxe-column>
            <vxe-column
              field="instance.PublicDnsName"
              title="公有IPv4 DNS"
              show-overflow="tooltip"
              width="380"
              sortable
            >
              <template #default="{ row }">
                <el-tag
                  style="cursor: pointer"
                  size="small"
                  @click="handleCopyInstanceId(row.instance.PublicDnsName)"
                  label="点击复制ID"
                  type="primary"
                  >{{ row.instance.PublicDnsName || '-' }}</el-tag
                >
              </template>
            </vxe-column>

            <vxe-column
              field="instance.PrivateDnsName"
              title="私有IPv4 DNS"
              width="320"
              show-overflow="tooltip"
              sortable
            >
              <template #default="{ row }">
                <el-tag
                  style="cursor: pointer"
                  size="small"
                  @click="handleCopyInstanceId(row.instance.PrivateDnsName)"
                  title="点击复制ID"
                  type="primary"
                  >{{ row.instance.PrivateDnsName || '-' }}</el-tag
                >
              </template>
            </vxe-column>

            <vxe-column field="instance.LaunchTime" title="启动时间" sortable width="110">
              <template #default="{ row }">
                <!-- {{ row.instance.LaunchTime === '0' ? '' : formatTime(row.instance.LaunchTime,0,6,'-') }} -->
                <EasyTime :time="row.instance.LaunchTime" />
              </template>
            </vxe-column>
            <vxe-column field="operations" title="操作" :width="160" fixed="right">
              <template #default="{ row }">
                <div class="host-operation-buttons">
                  <template v-if="row.instance.State.Code !== 48">
                    <el-button
                      type="success"
                      plain
                      size="small"
                      v-if="row.instance.State.Code === 80"
                      @click="handleStartClick(row)"
                      >启动</el-button
                    >
                    <el-button
                      type="danger"
                      plain
                      size="small"
                      v-else-if="row.instance.State.Code === 16"
                      @click="handleStopClick(row)"
                      >关闭</el-button
                    >
                    <el-dropdown @click="updateClientConfigHandler(row)" split-button type="primary" size="small">
                      配置
                      <template #dropdown>
                        <el-dropdown-menu>
                          <el-dropdown-item @click="handleShell(row)">Shell</el-dropdown-item>
                          <el-dropdown-item @click="editSecurityGroups(row)">编辑安全组</el-dropdown-item>
                          <el-dropdown-item @click="handleCreateSubnet(row)">新建子网</el-dropdown-item>
                          <el-dropdown-item @click="updateClientSSH(row)">修改</el-dropdown-item>
                          <el-dropdown-item @click="handleSaveTemplate(row)">保存为模板</el-dropdown-item>
                          <el-dropdown-item @click="handleRestartClick(row)">重启</el-dropdown-item>
                          <el-dropdown-item @click="handleDelete(row)">终止</el-dropdown-item>
                          <el-dropdown-item @click="handleViewStatusClick(row)">查看状态</el-dropdown-item>
                          <!-- <el-dropdown-item @click="handleRefreshClick(row)">刷新</el-dropdown-item> -->
                        </el-dropdown-menu>
                      </template>
                    </el-dropdown>
                  </template>
                </div>
              </template>
            </vxe-column>
          </vxe-table>
        </div>
      </div>
      <!-- 分页器 -->
      <el-pagination
        class="host-pagination"
        v-model:currentPage="query.page"
        v-model:page-size="query.size"
        :total="total"
        background
        layout="->,total, sizes, prev, pager, next, jumper"
        :page-sizes="[10, 20, 30, 50]"
        @change="getData"
      />
    </div>
  </div>
  <!-- <editHost ref="editHostRef" @close="getCloseCallBack" /> -->
  <Shell ref="shellRef" />
  <BatchCommandDialog
    v-model="commandDialogVisible"
    :selected-servers="selectedServers"
    @send-command="handleSendCommand"
  />
  <el-dialog v-model="editDialogVisible" title="修改主机信息" width="500px">
    <el-form :model="serverData" :rules="rules" ref="formRef" label-width="120px">
      <el-form-item label="名称" prop="name">
        <el-input v-model="serverData.name" clearable />
      </el-form-item>
    </el-form>
    <el-form :model="serverData" :rules="rules" ref="formRef" label-width="120px">
      <el-form-item label="ssh_user" prop="ssh_user">
        <el-input v-model="serverData.ssh_user" clearable />
      </el-form-item>
    </el-form>
    <el-form :model="serverData" :rules="rules" ref="formRef" label-width="120px">
      <el-form-item label="标签" prop="tags">
        <TagSelector style="width: 200px" v-model="serverData.tags" type="cloudHost" />
      </el-form-item>
    </el-form>
    <el-form :model="serverData" :rules="rules" ref="formRef" label-width="120px">
      <el-form-item label="描述" prop="desc">
        <el-input v-model="serverData.desc" type="textarea" placeholder="请输入描述" rows="3" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="editDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleEditSubmit">确定</el-button>
    </template>
  </el-dialog>
  <hostConfig ref="hostConfigRef" />
  <el-dialog v-model="taskDialogVisible" title="批量执行任务" width="500px">
    <el-form :model="taskData" :rules="rules" ref="formRef" label-width="120px">
      <el-form-item label="任务名称" prop="name">
        <!-- <el-input v-model="taskData.name" clearable /> -->
        <selectTask v-model="taskData.task_id" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="taskDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleTaskSubmit">确定</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="securityVisible" title="编辑安全组" width="600px">
    <el-form>
      <el-form-item label="安全组">
        <selectSecurityGroup
          style="width: 80%"
          v-model="securityData.security_groups"
          :account-id="securityData.account_id"
          :vpcId="securityData.instance.VpcId"
          :region="securityData.region"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="securityVisible = false">取消</el-button>
      <el-button type="primary" @click="handleSecuritySubmit">确定</el-button>
    </template>
  </el-dialog>
  <AddView ref="addRef" @close="getCloseCallBack"></AddView>
</template>
<script setup lang="ts">
import AddView from '@/views/internalNetworkManagement/add.vue';
import hostConfig from './config.vue';
import { ref, onMounted, nextTick, reactive, onUnmounted, useTemplateRef } from 'vue';
import selectSecurityGroup from '@/components/selectSecurityGroup/index.vue';
import {
  ec2instance,
  mapToServer,
  restartServer,
  startServer,
  stopServer,
  terminateServer,
  updateCloudHost,
} from '@/api';
import TagSelector from '@/components/TagSelector/index.vue';
import EasyTime from '@/components/tooltipEasyTime/index.vue';
import SelectAccount from '@/components/selectAccount/index.vue';
import Shell from './components/shell.vue';
import BatchCommandDialog from './components/BatchCommandDialog.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import selectTask from '@/components/selectTask/index.vue';
import { useWindowManagerStore } from '@/stores/windowManager';
import { searchParams } from '@/utils';
import { createCloudHostShellManager, type BatchCommandData } from '@/utils/shellManager';
import { getRegionDisplayName } from '@/utils/aws-regions';
import { formatDate } from '@/utils/date';
import {
  VxeTable,
  VxeColumn,
  VxeToolbar,
  type VxeTableInstance,
  type VxeToolbarInstance,
  type VxeTablePropTypes,
} from 'vxe-table';
import type { DragConfig } from '@/types/typeTeam/table-drag';
import RemarkTag from '@/components/RemarkTag/index.vue';

const windowManagerStore = useWindowManagerStore();
const tableRef = ref<VxeTableInstance>();
const toolbarRef = ref<VxeToolbarInstance>();
const tableLoading = ref(false);
const total = ref(0);

// vxe-table配置
const customConfig = reactive<VxeTablePropTypes.CustomConfig>({
  mode: 'modal',
  storage: true,
  enabled: true,
});
const query = ref({
  page: 1,
  size: 10,
  sort: [] as any,
});
const listData = ref<any>([]);

const selectedServers = ref<any[]>([]);
const commandDialogVisible = ref(false);

//默认查询
const getData = () => {
  getList();
};
const getList = async () => {
  tableLoading.value = true;
  const params = searchParams({ ...query.value, ...searchForm });
  await ec2instance.getList(params).then(res => {
    listData.value = res.list;
    total.value = res.total;

    // 预加载价格数据
    preloadPrices().catch(error => {
      console.warn('预加载价格数据失败:', error);
    });
  });
  tableLoading.value = false;
};
//创建项目
const createClientHandler = () => {
  try {
    windowManagerStore.openDetailWindow({
      windowId: `cloud-host-create`,
      title: `创建云主机`,
      component: 'cloud-host-create',
      params: {},
    });
  } catch (error) {
    console.error('打开详情窗口异常:', error);
    ElMessage.error('打开详情窗口异常');
  }
};
const hostConfigRef = useTemplateRef('hostConfigRef');
//修改项目主机
const updateClientConfigHandler = (row: any) => {
  // editHostRef.value.open(row)
  hostConfigRef.value?.open(row);
  // serverData.value = row
  // editDialogVisible.value = true
  //   if (window.electronAPI) {
  //   try {
  //     window.electronAPI.openDetailWindow({
  //       windowId: `cloud-host-update-${row.id}`,
  //       title: `修改云主机`,
  //       component: 'cloud-host',
  //       params: {
  //         id: row.id,
  //       },
  //     });
  //   } catch (error) {
  //     console.error('打开详情窗口异常:', error);
  //     ElMessage.error('打开详情窗口异常');
  //   }
  // }
};

const updateClientSSH = async (row: any) => {
  serverData.value = { ...row, desc: row?.desc ?? row?.description ?? '' };
  editDialogVisible.value = true;
};
const handleBatchMap = async () => {
  // selectedServers.value
  await ElMessageBox.confirm('确定映射选中的主机吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  });
  try {
    const ids = selectedServers.value.map(item => item.id);
    tableLoading.value = true;
    await mapToServer({ ids });
    ElMessage.success('映射成功');
    getData();
    tableLoading.value = false;
  } catch {
    // ElMessage.error('映射失败')
    tableLoading.value = false;
  }
};
const handleDelete = async (row: any) => {
  try {
    await ElMessageBox.confirm('确定终止选中的主机吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    await terminateServer({ instanceIds: [row.instance_id], aws_account_id: row.account_id });
    ElMessage.success('删除成功');
    getData();
  } catch {}
};
import priceManager from '@/utils/priceManager';
type MetricId = 'cpu' | 'mem' | 'disk' | 'netIn' | 'netOut';
type LatestMetric = {
  id: MetricId;
  label: string;
  ts: string | null;
  value: number | null;
  display: string;
  sub?: string;
};
type HostMetricsData = { updatedAt: string | null; metrics: Record<MetricId, LatestMetric> };
type HostMetricsState = {
  loading: boolean;
  error: string;
  fetchedAt: number;
  data: HostMetricsData | null;
};

const metricsMap = reactive<Record<string, HostMetricsState>>({});

const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes < 0) return '-';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
};
const formatBytesPerSec = (bytesPerSec: number): string => {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec < 0) return '-';
  return `${formatBytes(bytesPerSec)}/s`;
};
const formatPercent = (v: number): string => {
  if (!Number.isFinite(v)) return '-';
  return `${v.toFixed(2)}%`;
};
const formatTs = (ts: string | null): string | null => {
  if (!ts) return null;
  const d = new Date(ts);
  if (!Number.isFinite(d.getTime())) return ts;
  return d.toLocaleString();
};

const ensureMetricsState = (instanceId: string): HostMetricsState => {
  if (!instanceId) {
    return { loading: false, error: '', fetchedAt: 0, data: null };
  }
  if (!metricsMap[instanceId]) {
    metricsMap[instanceId] = { loading: false, error: '', fetchedAt: 0, data: null };
  }
  return metricsMap[instanceId]!;
};

const pickLatestSample = (raw: any): any => {
  // 兼容返回为单对象或数组；只取 timestamp 最新的一条
  const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : null;
  if (!list) return raw;
  let best: any = null;
  let bestTime = -1;
  for (const it of list) {
    const t = new Date(it?.timestamp as any).getTime();
    if (!Number.isFinite(t)) continue;
    if (t > bestTime) {
      bestTime = t;
      best = it;
    }
  }
  return best || (list.length ? list[0] : raw);
};

const normalizeEc2Metrics = (raw: any): HostMetricsData => {
  const defaults: Record<MetricId, LatestMetric> = {
    cpu: { id: 'cpu', label: 'CPU 使用率', ts: null, value: null, display: '-' },
    mem: { id: 'mem', label: '内存使用率', ts: null, value: null, display: '-' },
    disk: { id: 'disk', label: '磁盘使用率', ts: null, value: null, display: '-' },
    netIn: { id: 'netIn', label: '网络入站', ts: null, value: null, display: '-' },
    netOut: { id: 'netOut', label: '网络出站', ts: null, value: null, display: '-' },
  };

  const sample = pickLatestSample(raw);
  const tsText = formatTs(sample?.timestamp ? String(sample.timestamp) : null);
  const updatedAt = tsText;

  // 兼容两种格式：
  // 新格式（MetricSnapshot）：sample.values.cpu_usage_percent
  // 旧格式（原始上报）：sample.cpu.usage_percent
  const v = sample?.values;

  const cpu = Number(v?.cpu_usage_percent ?? sample?.cpu?.usage_percent);
  if (Number.isFinite(cpu)) {
    defaults.cpu = { ...defaults.cpu, ts: tsText, value: cpu, display: formatPercent(cpu) };
  } else {
    defaults.cpu = { ...defaults.cpu, ts: tsText };
  }

  const memPct = Number(v?.memory_usage_percent ?? sample?.memory?.usage_percent);
  const memUsed = Number(sample?.memory?.used_bytes);
  const memTotal = Number(sample?.memory?.total_bytes);
  if (Number.isFinite(memPct)) {
    const sub =
      Number.isFinite(memUsed) && Number.isFinite(memTotal) ? `${formatBytes(memUsed)} / ${formatBytes(memTotal)}` : '';
    defaults.mem = {
      ...defaults.mem,
      ts: tsText,
      value: memPct,
      display: formatPercent(memPct),
      sub: sub || undefined,
    };
  } else {
    defaults.mem = { ...defaults.mem, ts: tsText };
  }

  const diskPct = Number(v?.disk_usage_percent ?? sample?.disk?.usage_percent);
  const diskUsed = Number(sample?.disk?.used_bytes);
  const diskTotal = Number(sample?.disk?.total_bytes);
  const devCount = Array.isArray(sample?.disk?.devices) ? sample.disk.devices.length : 0;
  if (Number.isFinite(diskPct)) {
    const parts: string[] = [];
    if (Number.isFinite(diskUsed) && Number.isFinite(diskTotal))
      parts.push(`${formatBytes(diskUsed)} / ${formatBytes(diskTotal)}`);
    if (devCount > 0) parts.push(`${devCount} 分区`);
    defaults.disk = {
      ...defaults.disk,
      ts: tsText,
      value: diskPct,
      display: formatPercent(diskPct),
      sub: parts.length ? parts.join(' · ') : undefined,
    };
  } else {
    defaults.disk = { ...defaults.disk, ts: tsText };
  }

  const rx = Number(v?.network_rx_bytes_per_sec ?? sample?.network?.rx_bytes_per_sec);
  if (Number.isFinite(rx)) {
    defaults.netIn = { ...defaults.netIn, ts: tsText, value: rx, display: formatBytesPerSec(rx) };
  } else {
    defaults.netIn = { ...defaults.netIn, ts: tsText };
  }

  const tx = Number(v?.network_tx_bytes_per_sec ?? sample?.network?.tx_bytes_per_sec);
  if (Number.isFinite(tx)) {
    defaults.netOut = { ...defaults.netOut, ts: tsText, value: tx, display: formatBytesPerSec(tx) };
  } else {
    defaults.netOut = { ...defaults.netOut, ts: tsText };
  }

  return { updatedAt, metrics: defaults };
};

const fetchHostMetrics = async (row: any, opts?: { force?: boolean }) => {
  const instanceId = String(row?.instance_id || '');
  if (!instanceId) return;
  const st = ensureMetricsState(instanceId);
  /**
   * {
    "timestamp": "2026-01-08T03:50:16.663056554Z",
    "host": {
        "hostname": "ip-172-31-88-220.ec2.internal",
        "instance_id": "i-075e28f3ea2253815"
    },
    "cpu": {
        "usage_percent": 0.15
    },
    "memory": {
        "total_bytes": 8115552256,
        "used_bytes": 224436224,
        "usage_percent": 2.765507718024606
    },
    "disk": {
        "total_bytes": 10668152832,
        "used_bytes": 1990002688,
        "usage_percent": 18.653676220599536,
        "devices": [
            {
                "device": "/dev/nvme0n1p1",
                "path": "/",
                "fstype": "xfs",
                "total_bytes": 10657705984,
                "used_bytes": 1988657152,
                "usage_percent": 18.659335836299988
            },
            {
                "device": "/dev/nvme0n1p128",
                "path": "/boot/efi",
                "fstype": "vfat",
                "total_bytes": 10446848,
                "used_bytes": 1345536,
                "usage_percent": 12.8798274848069
            }
        ]
    },
    "network": {
        "rx_bytes_per_sec": 837.3146908891382,
        "tx_bytes_per_sec": 1265.5176437086523,
        "interfaces": [
            {
                "name": "ens5",
                "rx_bytes_per_sec": 837.3146908891382,
                "tx_bytes_per_sec": 1265.5176437086523
            }
        ]
    }
}
   */
  if (st.loading) return;

  // 避免频繁展开/收起导致重复请求
  if (!opts?.force && st.fetchedAt && Date.now() - st.fetchedAt < 30_000) return;

  st.loading = true;
  st.error = '';
  try {
    const res = await ec2instance.getEc2Metrics(instanceId, { statMinutes: 10 });
    st.data = normalizeEc2Metrics(res);
    st.fetchedAt = Date.now();
  } catch (e: any) {
    st.error = e?.message || '获取监控失败';
  } finally {
    st.loading = false;
  }
};

const refreshHostMetrics = async (row: any) => {
  await fetchHostMetrics(row, { force: true });
};

const handleToggleRowExpand = async (params: any) => {
  const row = params?.row;
  const expanded = !!params?.expanded;
  if (expanded && row?.instance_id) {
    ensureMetricsState(String(row.instance_id));
    await fetchHostMetrics(row);
  }
};

const metricsToList = (instanceId: string): LatestMetric[] => {
  const st = metricsMap[instanceId];
  const d = st?.data;
  if (!d) {
    return [
      { id: 'cpu', label: 'CPU 使用率', ts: null, value: null, display: '-' },
      { id: 'mem', label: '内存使用率', ts: null, value: null, display: '-' },
      { id: 'disk', label: '磁盘使用率', ts: null, value: null, display: '-' },
      { id: 'netIn', label: '网络入站', ts: null, value: null, display: '-' },
      { id: 'netOut', label: '网络出站', ts: null, value: null, display: '-' },
    ];
  }
  return [d.metrics.cpu, d.metrics.mem, d.metrics.disk, d.metrics.netIn, d.metrics.netOut];
};

const handleViewStatusClick = async (row: any) => {
  try {
    // 展开并刷新
    tableRef.value?.setRowExpand?.(row, true);
    ensureMetricsState(String(row?.instance_id || ''));
    await nextTick();
    await fetchHostMetrics(row, { force: true });
  } catch (e) {
    console.warn('查看状态失败:', e);
  }
};
// 价格缓存
const priceCache = ref<Record<string, string>>({});

/**
 * 获取实例价格（同步版本，用于模板）
 * @param instanceType 实例类型
 * @param platform 平台类型
 * @returns 格式化的价格字符串
 */
const getInstancePrice = (instanceType: string, platform: string): string => {
  const cacheKey = `${instanceType}-${platform}`;
  if (priceCache.value[cacheKey]) {
    return priceCache.value[cacheKey];
  }

  // 异步获取价格并缓存
  priceManager.getInstancePrice(instanceType, platform).then(price => {
    priceCache.value[cacheKey] = price;
  });

  return '-'; // 加载中显示
};

/**
 * 预加载价格数据
 */
const preloadPrices = async () => {
  const platforms = ['SUSE', 'Linux', 'Ubuntu Pro'];
  const promises: Promise<void>[] = [];

  listData.value.forEach(item => {
    platforms.forEach(platform => {
      const cacheKey = `${item.instance.InstanceType}-${platform}`;
      if (!priceCache.value[cacheKey]) {
        promises.push(
          priceManager.getInstancePrice(item.instance.InstanceType, platform).then(price => {
            priceCache.value[cacheKey] = price;
          })
        );
      }
    });
  });

  await Promise.all(promises);
};
const handleBatchStart = async () => {
  await ElMessageBox.confirm('确定启动选中的主机吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  });
  try {
    const ids = selectedServers.value.map(item => item.instance_id);
    tableLoading.value = true;
    await startServer({ instanceIds: ids });
    ElMessage.success('启动成功');
    getData();
    tableLoading.value = false;
  } catch {
    // ElMessage.error('映射失败')
    tableLoading.value = false;
  }
};

const handleBatchStop = async () => {
  await ElMessageBox.confirm('确定停止选中的主机吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  });
  try {
    const ids = selectedServers.value.map(item => item.instance_id);
    tableLoading.value = true;
    await stopServer({ instanceIds: ids });
    ElMessage.success('停止成功');
    getData();
    tableLoading.value = false;
  } catch {
    // ElMessage.error('映射失败')
    tableLoading.value = false;
  }
};

const handleBatchRestart = async () => {
  await ElMessageBox.confirm('确定重启选中的主机吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  });
  try {
    const ids = selectedServers.value.map(item => item.instance_id);
    tableLoading.value = true;
    await restartServer({ instanceIds: ids });
    ElMessage.success('重启成功');
    getData();
    tableLoading.value = false;
  } catch {
    // ElMessage.error('映射失败')
    tableLoading.value = false;
  }
};

const handleBatchTerminate = async () => {
  await ElMessageBox.confirm('确定终止选中的主机吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  });
  try {
    const ids = selectedServers.value.map(item => item.instance_id);
    tableLoading.value = true;
    await terminateServer({ instanceIds: ids });
    ElMessage.success('终止成功');
    getData();
    tableLoading.value = false;
  } catch {
    // ElMessage.error('映射失败')
    tableLoading.value = false;
  }
};
const handleStartClick = async (row: any) => {
  try {
    await startServer({ instanceIds: [row.instance_id] });
    ElMessage.success('命令发送成功');
    getData();
  } catch {}
};
const handleStopClick = async (row: any) => {
  try {
    await stopServer({ instanceIds: [row.instance_id], aws_account_id: row.aws_account_id });
    ElMessage.success('命令发送成功');
    getData();
  } catch {}
};
const handleRestartClick = async (row: any) => {
  try {
    await restartServer({ instanceIds: [row.instance_id], aws_account_id: row.aws_account_id });
    ElMessage.success('命令发送成功');
    getData();
  } catch {}
};

const handleRefreshClick = async (row: any) => {
  try {
    row.loading = true;
    const res = await ec2instance.instanceDetail({ instanceId: row?.instance_id });
    ElMessage.success('刷新成功');
    if (res && typeof res === 'object' && Object.keys(res).length > 0) {
      row.instance = res;
    }
    // getData();
  } catch {
    console.error('刷新主机详情失败');
  } finally {
    row.loading = false;
  }
};
const handleSaveTemplate = async (row: any) => {
  ElMessageBox.prompt('请输入模板名称', '保存模板', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputValue: row.name,
  }).then(async templateName => {
    await ec2instance.toTemplate({ id: row.id, name: templateName.value });
    ElMessage.success('保存成功');
  });
};
let unsubscribeOperationComplete: (() => void) | null = null;
import { windowCommunication } from '@/utils/windowCommunication';

onMounted(async () => {
  await nextTick();
  const $table = tableRef.value;
  const $toolbar = toolbarRef.value;
  if ($table && $toolbar) {
    $table.connect($toolbar);
  }
  getData();
  unsubscribeOperationComplete = windowCommunication.onOperationComplete((operation, success, data) => {
    if (operation === 'host-save' && success) {
      ElMessage.success(data?.operation === 'create' ? '主机创建成功' : '主机更新成功');
      getData(); // 刷新主机列表
    }
  });

  // 添加表格横向拖动功能
  initTableDrag({
    longPressDelay: 200,
    dragSpeed: 1,
    excludeSelectors: [
      // 'button',
      // 'input',
      // 'select',
      // 'textarea',
      // 'a',
      '.vxe-cell',
      // '.vxe-cell--text',
      // '.vxe-table--cell-text',
      // '.vxe-table--cell',
      // 'td',
      // 'th',
      // '.el-button',
      // '.el-input',
      // '.el-select',
      // '.el-checkbox',
      // '.el-radio',
      // '.vxe-checkbox',
      // '.vxe-radio'
      'vxe-cell--label',
    ],
  });
});
onUnmounted(() => {
  if (unsubscribeOperationComplete) {
    unsubscribeOperationComplete();
  }
});

// 表格横向拖动功能
const initTableDrag = (config: DragConfig = {}) => {
  const {
    longPressDelay = 100,
    dragSpeed = 2,
    excludeSelectors = [
      '.el-button',
      '.el-switch',
      '.el-tag',
      '.el-dropdown',
      '.el-icon',
      '.vxe-checkbox',
      '.vxe-cell--sort',
    ],
  } = config;
  const tableElement = tableRef.value?.$el;
  if (!tableElement) return;

  const tableBody = tableElement.querySelector('.vxe-table--body-wrapper');
  if (!tableBody) return;

  let isDragging = false;
  let startX = 0;
  let scrollLeft = 0;
  let dragTimer: NodeJS.Timeout | null = null;
  // 拖拽期间阻止文本选中与元素拖拽
  const handleSelectStart = (e: Event) => {
    if (isDragging) {
      e.preventDefault();
    }
  };
  const handleDragStart = (e: DragEvent) => {
    if (isDragging) {
      e.preventDefault();
    }
  };

  const handleMouseDown = (e: MouseEvent) => {
    // 只响应左键
    if (e.button !== 0) return;

    // 检查是否点击在可拖动区域（避免与其他交互元素冲突）
    const target = e.target as HTMLElement;
    if (target.closest(excludeSelectors.join(', '))) {
      return;
    }

    // 记录初始位置，但不立即开始拖动
    startX = e.pageX - tableBody.offsetLeft;
    scrollLeft = tableBody.scrollLeft;

    // 长按检测
    dragTimer = setTimeout(() => {
      isDragging = true;
      tableBody.classList.add('dragging');

      // 只有在长按确认后才阻止默认行为
      e.preventDefault();

      // 添加全局事件监听
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }, longPressDelay);

    // 添加临时的mouseup监听，用于取消长按检测
    document.addEventListener('mouseup', handleEarlyMouseUp, { once: true });
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;

    e.preventDefault();
    const x = e.pageX - tableBody.offsetLeft;
    const walk = (x - startX) * dragSpeed;
    tableBody.scrollLeft = scrollLeft - walk;
  };

  const handleEarlyMouseUp = () => {
    // 如果在长按时间内松开鼠标，取消拖动检测
    if (dragTimer) {
      clearTimeout(dragTimer);
      dragTimer = null;
    }
  };

  const handleMouseUp = () => {
    if (dragTimer) {
      clearTimeout(dragTimer);
      dragTimer = null;
    }

    if (isDragging) {
      isDragging = false;
      tableBody.classList.remove('dragging');
    }

    // 移除全局事件监听
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };

  const handleMouseLeave = () => {
    if (dragTimer) {
      clearTimeout(dragTimer);
      dragTimer = null;
    }
  };

  // 绑定事件
  tableBody.addEventListener('mousedown', handleMouseDown);
  tableBody.addEventListener('mouseleave', handleMouseLeave);
  tableBody.addEventListener('selectstart', handleSelectStart);
  tableBody.addEventListener('dragstart', handleDragStart);

  // 清理函数
  const cleanup = () => {
    tableBody.removeEventListener('mousedown', handleMouseDown);
    tableBody.removeEventListener('mouseleave', handleMouseLeave);
    tableBody.removeEventListener('selectstart', handleSelectStart);
    tableBody.removeEventListener('dragstart', handleDragStart);
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    document.removeEventListener('mouseup', handleEarlyMouseUp);
    if (dragTimer) {
      clearTimeout(dragTimer);
    }
  };

  // 在组件卸载时清理
  onUnmounted(cleanup);
};

// 创建云主机Shell管理器
const shellManager = createCloudHostShellManager();

const handleShell = (row: any) => {
  // 传递完整的row数据，包含ssh_user等信息
  console.log('云主机页面传递的row数据:', row);

  // 使用shell管理器处理，传递完整的row数据
  shellManager.handleShell(row);
};

/**
 * 处理表格选择变化事件
 * @param records 选中的行数据
 */
const handleSelectionChange = ({ records }: { records: any[] }) => {
  selectedServers.value = records;
  console.log('选中的服务器:', selectedServers.value);
};

const handleSecurityGroupsChange = async (row: any) => {
  try {
    if (row.has_22) {
      await ec2instance.enableSsh({ instanceIds: [row.id] });
      ElMessage.success('开启成功');
    } else {
      await ec2instance.disableSsh({ instanceIds: [row.id] });
      ElMessage.success('关闭成功');
    }
  } catch (error) {
    console.log(error);
  } finally {
    getList();
  }
};
/**
 * 打开批量命令弹窗
 */
const handleBatchCommand = () => {
  if (selectedServers.value.length === 0) {
    ElMessage.warning('请先选择要发送命令的云主机');
    return;
  }
  commandDialogVisible.value = true;
};
const taskDialogVisible = ref(false);
const handleBatchTask = () => {
  if (selectedServers.value.length === 0) {
    ElMessage.warning('请先选择要执行任务的云主机');
    return;
  }
  taskDialogVisible.value = true;
};
const taskData = ref({
  task_id: '',
});
const handleTaskSubmit = async () => {
  if (!taskData.value.task_id) {
    ElMessage.warning('请选择任务');
    return;
  }
  try {
    await ec2instance.runTask({
      instanceIds: selectedServers.value.map(item => item.id),
      taskId: taskData.value.task_id,
    });
    ElMessage.success('任务执行成功');
    taskDialogVisible.value = false;
  } catch {
    // ElMessage.error('任务执行失败')
  }
};
const handleAccountClick = (item: any) => {
  searchForm.aws_name = item.account_name;
  handleSearchClick();
};
/**
 * 获取实例状态对应的标签类型
 * @param status 实例状态
 * @returns 标签类型
 */
const getInstanceStatusType = (status: string) => {
  const statusMap: Record<string, string> = {
    running: 'success',
    stopped: 'info',
    stopping: 'warning',
    pending: 'warning',
    'shutting-down': 'warning',
    terminated: 'danger',
    terminating: 'danger',
    rebooting: 'warning',
  };
  return statusMap[status] || 'info';
};

/**
 * 获取实例状态对应的显示文本
 * @param status 实例状态
 * @returns 显示文本
 */
const getInstanceStatusText = (status: string) => {
  const statusMap: Record<string, string> = {
    running: '运行中',
    stopped: '已停止',
    stopping: '停止中',
    pending: '启动中',
    'shutting-down': '关闭中',
    terminated: '已终止',
    terminating: '终止中',
    rebooting: '重启中',
  };
  return statusMap[status] || status;
};

/**
 * 发送命令到选中的云主机
 * @param data 包含服务器列表和命令内容的对象
 */
const handleSendCommand = async (data: { servers: any[]; command: string }) => {
  // 转换为标准的BatchCommandData格式
  const batchCommandData: BatchCommandData = {
    servers: data.servers.map(server => ({
      id: server.id,
      name: server.name,
      instance_id: server.instance_id,
      instance: server.instance,
    })),
    command: data.command,
  };

  // 使用shell管理器处理批量命令
  await shellManager.handleSendCommand(batchCommandData);
};

/**
 * 复制实例ID到剪贴板
 * @param instanceId 实例ID
 */
const handleCopyInstanceId = async (instanceId: string) => {
  try {
    await navigator.clipboard.writeText(instanceId);
    ElMessage.success('复制到剪贴板');
  } catch {
    // 降级方案：使用传统的复制方法
    const textArea = document.createElement('textarea');
    textArea.value = instanceId;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('复制到剪贴板');
    } catch (fallbackError) {
      ElMessage.error('复制失败，请手动复制');
      console.error('复制失败:', fallbackError);
    } finally {
      document.body.removeChild(textArea);
    }
  }
};

const rules = {
  ssh_user: [{ required: true, message: '请输入ssh_user', trigger: 'blur' }],
};
const serverData = ref<any>({});
const editDialogVisible = ref(false);

const handleEditSubmit = async () => {
  const sshUser = String(serverData.value.ssh_user ?? '').trim();
  if (!sshUser) {
    ElMessage.warning('请输入ssh_user');
    return;
  }
  const params = {
    ssh_user: sshUser,
    id: serverData.value.id,
    name: serverData.value.name,
    tags: serverData.value.tags,
    desc: String(serverData.value.desc ?? '').trim(),
  };
  try {
    await updateCloudHost(params);
    editDialogVisible.value = false;
    getData();
  } catch {}
};
const searchForm = reactive({
  aws_name: '',
  name: '',
  email: '',
  mark: '',
  key: '',
  tags: [],
  ip: '',
  state: '',
});
const handleSearchClick = () => {
  query.value.page = 1;
  getData();
};
const handleResetClick = () => {
  query.value.page = 1;
  searchForm.aws_name = '';
  searchForm.name = '';
  searchForm.email = '';
  searchForm.mark = '';
  searchForm.key = '';
  searchForm.tags = [];
  searchForm.ip = '';
  searchForm.state = '';
  getData();
};

// 处理排序变化
const handleSortChange = ({ field, order }: any) => {
  if (order) {
    query.value.sort = [
      {
        key: field.replace('instance.', ''),
        sort: order === 'asc' ? 'ASC' : 'DESC',
      },
    ];
  } else {
    query.value.sort = [];
  }
  query.value.page = 1;
  getData();
};

// 处理账号选择变化
const handleAccountChange = (selectedAccount: any) => {
  // if (selectedAccount) {
  console.log('选中的账号:', selectedAccount);
  // 可以在这里处理账号选择后的逻辑
  handleSearchClick();
  // }
};

const handleBatchSecurityGroup = async () => {
  try {
    // if (row) {
    //   await ElMessageBox.confirm('确定开启安全门吗？', '提示', {
    //     confirmButtonText: '确定',
    //     cancelButtonText: '取消',
    //     type: 'warning',
    //   });
    //   await ec2instance.enableSsh({ instanceIds: [row.id] });
    //   ElMessage.success('开启成功');
    // } else {
    //   await ElMessageBox.confirm('确定批量开启安全门吗？', '提示', {
    //     confirmButtonText: '确定',
    //     cancelButtonText: '取消',
    //     type: 'warning',
    //   });
    //   await ec2instance.enableSsh({ instanceIds: selectedServers.value.map((item: any) => item.id) });
    //   ElMessage.success('开启成功');
    // }
    await ElMessageBox.confirm('确定批量开启安全门吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    await ec2instance.enableSsh({ instanceIds: selectedServers.value.map((item: any) => item.id) });
    ElMessage.success('开启成功');
  } catch {
  } finally {
    getData();
  }
};
const handleBatchSecurityGroupClose = async () => {
  try {
    // if (row) {
    //   await ElMessageBox.confirm('确定关闭安全门吗？', '提示', {
    //     confirmButtonText: '确定',
    //     cancelButtonText: '取消',
    //     type: 'warning',
    //   });
    //   await ec2instance.disableSsh({ instanceIds: [row.id] });
    //   ElMessage.success('关闭成功');
    // } else {
    //   await ElMessageBox.confirm('确定批量关闭安全门吗？', '提示', {
    //     confirmButtonText: '确定',
    //     cancelButtonText: '取消',
    //     type: 'warning',
    //   });
    //   await ec2instance.disableSsh({ instanceIds: selectedServers.value.map((item: any) => item.id) });
    //   ElMessage.success('关闭成功');
    // }
    await ElMessageBox.confirm('确定批量关闭安全门吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    await ec2instance.disableSsh({ instanceIds: selectedServers.value.map((item: any) => item.id) });
    ElMessage.success('关闭成功');
  } catch {
  } finally {
    getData();
  }
};

const securityVisible = ref(false);
const securityData = ref<any>({});
const editSecurityGroups = (row: any) => {
  securityVisible.value = true;
  securityData.value = JSON.parse(JSON.stringify(row));
};

const handleSecuritySubmit = async () => {
  const params = {
    instanceId: securityData.value.id,
    securityGroupIds: securityData.value.security_groups,
  };
  try {
    await ec2instance.modifySecurityGroups(params);
    ElMessage.success('修改成功');
    securityVisible.value = false;
  } catch {}
};

const addRef = ref();
// 创建子网
const handleCreateSubnet = (row: any) => {
  addRef.value.open({ aws_account_id: row.account_id });
};
// 创建子网回调
const getCloseCallBack = () => {
  getData();
};
</script>
<style lang="scss" scoped>
.log-warp {
  height: 380px;
  margin-top: 20px;

  .log-box {
    height: 285px;
    overflow: auto;
    background: #1e1e1e;
  }
}

.page_client_config {
  .page_search {
    display: flex;
    // margin: 40px 0;

    .search_div {
      display: flex;
      margin-right: 20px;
      white-space: nowrap;

      > span {
        line-height: 32px;
        margin-right: 5px;
        font-size: 14px;
      }

      .el-select {
        width: 200px;
        vertical-align: middle;
      }

      .el-input {
        width: 200px;
      }
    }
  }

  display: flex;
  flex-direction: column;
  overflow: auto;
  height: 100%;

  .table_date {
    flex: 1;

    .create_btn {
      // text-align: right;
      display: flex;
      flex-wrap: wrap;
      // justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;

      .left_buttons {
        margin-left: 10px;
        display: flex;
        align-items: center;
        // gap: 10px;

        .selected_count {
          color: #409eff;
          font-size: 14px;
          font-weight: 500;
          margin-left: 10px;
        }
      }
    }
  }
}

.el-badge {
  margin: 0 20px 0 5px;

  .el-radio {
    margin-right: 0px;
  }
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 6px;
  max-width: 200px;
  line-height: 1.2;
}

.monitor-panel {
  padding: 10px 8px;
  background: #f8fafc;
  border: 1px solid #ebeef5;
  border-radius: 10px;
  box-sizing: border-box;
}

.monitor-sticky {
  position: sticky;
  left: 0;
  z-index: 1;
  padding: 2px 0;
}

.monitor-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;

  .title {
    font-weight: 700;
    color: #303133;
    line-height: 18px;
  }

  .meta {
    margin-top: 4px;
    font-size: 12px;
    color: #909399;
    line-height: 16px;

    .k {
      color: #909399;
    }
    .v {
      color: #303133;
      font-weight: 600;
    }
    .sep {
      margin: 0 6px;
    }
    .t {
      color: #606266;
    }
  }
}

.monitor-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 180px));
  gap: 10px;
}

.m-card {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 10px;
  padding: 10px 12px;
  min-height: 86px;

  .m-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .m-label {
    font-size: 12px;
    color: #606266;
    font-weight: 600;
  }

  .m-value {
    margin-top: 8px;
    font-size: 20px;
    font-weight: 800;
    color: #303133;
    letter-spacing: 0.2px;
  }

  .m-sub {
    margin-top: 6px;
    font-size: 12px;
    color: #909399;
    line-height: 16px;
  }

  .m-time {
    margin-top: 6px;
    font-size: 12px;
    color: #909399;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

@media (max-width: 520px) {
  .monitor-cards {
    grid-template-columns: 1fr;
  }
}

.security-group-dialog {
  .security-group-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    padding-bottom: 10px;
    border-bottom: 1px solid #ebeef5;

    .rule-count {
      color: #909399;
      font-size: 14px;
    }
  }

  .security-group-content {
    max-height: 500px;
    overflow-y: auto;

    .security-rule-card {
      border: 1px solid #ebeef5;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 16px;
      background-color: #fafafa;

      .rule-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 16px;

        .rule-title {
          font-weight: 600;
          color: #303133;
          font-size: 16px;
        }
      }

      .rule-form {
        .el-form-item {
          margin-bottom: 16px;
        }
      }
    }

    .empty-state {
      text-align: center;
      padding: 40px 0;
    }
  }
}

.host-operation-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;

  .el-button {
    margin: 0;
  }
}

.host-actions {
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
}

.host-pagination {
  display: flex;
  justify-content: flex-end;
}

.account-name {
  display: flex;
  align-items: center;

  .el-icon {
    cursor: pointer;
    margin-left: 4px;
  }
}
.table-toolbar {
  margin-left: 10px;
}
.table-container {
  margin-top: -15px;
  height: calc(100vh - 350px);
  padding: 10px;
  .host-table {
    border-radius: 10px;
    // overflow: hidden;

    // 表格拖动样式
    :deep(.vxe-table--body-wrapper) {
      cursor: grab;

      &:active {
        cursor: grabbing;
      }

      // 拖动时禁用文本选择
      &.dragging {
        user-select: none;
        cursor: grabbing;
        // 禁用子元素事件，避免产生选中文本或触发复制
        * {
          pointer-events: none;
        }
      }
    }

    // 优化滚动条样式
    :deep(.vxe-table--body-wrapper::-webkit-scrollbar) {
      height: 8px;
    }

    :deep(.vxe-table--body-wrapper::-webkit-scrollbar-track) {
      background: #f1f1f1;
      border-radius: 4px;
    }

    :deep(.vxe-table--body-wrapper::-webkit-scrollbar-thumb) {
      background: #c1c1c1;
      border-radius: 4px;

      &:hover {
        background: #a8a8a8;
      }
    }
  }

  // 基于宽高比的适配
  @media (max-aspect-ratio: 1630/876) {
    height: calc(100vh - 400px);
  }
  @media (min-aspect-ratio: 1630/876) {
    height: calc(100vh - 350px);
  }
}
</style>
