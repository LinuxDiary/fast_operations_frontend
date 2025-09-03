<template>
  <div class="page_client_config cloud-host-container">

    <div class="table_date host-list">
      <div class="host-search">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="账号">
            <SelectAccount v-model="searchForm.aws_name" @change="handleAccountChange" />
          </el-form-item>
          <el-form-item label="名称">
            <el-input style="width: 200px" v-model="searchForm.name" placeholder="请输入名称" clearable
              @keyup.enter="handleSearchClick"></el-input>
          </el-form-item>
          <el-form-item label="邮箱">
            <el-input style="width: 200px" clearable v-model="searchForm.email" placeholder="请输入邮箱"
              @keyup.enter="handleSearchClick"></el-input>
          </el-form-item>
          <el-form-item label="标签">
            <TagSelector style="width: 200px" v-model="searchForm.tags" type="cloudHost" />
          </el-form-item>
          <el-form-item label="IP">
            <el-input style="width: 200px" v-model="searchForm.ip" placeholder="请输入IP" clearable
              @keyup.enter="handleSearchClick"></el-input>
          </el-form-item>
          <el-form-item label="状态">
            <el-select style="width: 200px" v-model="searchForm.state" placeholder="请选择状态" @change="handleSearchClick">
              <el-option label="全部" value="" />
              <el-option label="运行中" value="running" />
              <el-option label="已停止" value="stopped" />
              <el-option label="停止中" value="stopping" />
              <el-option label="启动中" value="pending" />
              <el-option label="关闭中" value="shutting-down" />
              <el-option label="已终止" value="terminated" />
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
        <el-button id="create-host-btn" type="primary" @click="createClientHandler"
          style="text-align: right;">创建云主机</el-button>
        <el-button id="batch-command-btn" type="default" plain @click="handleBatchCommand"
          :disabled="selectedServers.length === 0">
          批量发送命令 ({{ selectedServers.length }})
        </el-button>
        <el-button id="batch-task-btn" type="default" plain @click="handleBatchTask"
          :disabled="selectedServers.length === 0">
          批量执行任务 ({{ selectedServers.length }})
        </el-button>
        <el-button type="default" plain @click="handleBatchMap" :disabled="selectedServers.length === 0">
          批量映射到服务器 ({{ selectedServers.length }})
        </el-button>
        <el-button type="default" plain @click="handleBatchSecurityGroup" :disabled="selectedServers.length === 0">
          开启安全门 ({{ selectedServers.length }})
        </el-button>
        <el-button type="default" plain @click="handleBatchSecurityGroupClose" :disabled="selectedServers.length === 0">
          关闭安全门 ({{ selectedServers.length }})
        </el-button>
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
      <div>
        <el-table height="calc(100vh - 380px)" :data="listData" ref="tableRef" row-key="id" v-loading="tableLoading"
          class="host-table" @selection-change="handleSelectionChange" @expand-change="handleExpandChange"
          @sort-change="handleSortChange">
          <el-table-column type="selection" width="55"></el-table-column>
          <el-table-column type="expand" width="120" label="终端">
            <template #default="{ row }">
              <div style="height: 300px;">
                <tableShell :ref="(el: any) => setTableShellRef(el, row.id)"></tableShell>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="instance_id" label="ID" width="180" sortable="custom">
            <template #default="{ row }">
              <el-tag style="cursor: pointer;" size="small" @click="handleCopyInstanceId(row.instance_id)"
                title="点击复制实例ID">
                {{ row.instance_id }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="name" label="名称" sortable="custom" />
          <el-table-column prop="instance.State.Name" label="实例状态" sortable="custom" width="120">
            <template #default="{ row }">
              <el-tooltip :content="row.instance.State.Name">
                <el-tag :type="getInstanceStatusType(row.instance.State.Name)" size="small" v-if="row.active">
                  {{ getInstanceStatusText(row.instance.State.Name) }}
                </el-tag>
                <el-tag type="danger" size="small" v-else>
                  已终止
                </el-tag>
              </el-tooltip>
              <el-button @click="handleRefreshClick(row)" icon="refresh" circle size="small" :loading="row.loading"></el-button>
            </template>
          </el-table-column>
          <el-table-column prop="ssh_user" label="ssh_user" sortable="custom" width="120"></el-table-column>
          <el-table-column prop="account_name" label="账户名" width="120" sortable="custom">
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
          </el-table-column>
          <el-table-column prop="instance.InstanceType" label="安全门" width="100">
            <template #default="{ row }">
              <el-switch v-model="row.has_22" @change="handleSecurityGroupsChange(row)" />
            </template>
          </el-table-column>
          <!-- <el-table-column prop="active" label="可用状态" sortable="custom" width="110">
            <template #default="{ row }">
              <el-tag :type="row.active ? 'success' : 'danger'">{{ row.active ? '可用' : '不可用' }}</el-tag>
            </template>
          </el-table-column> -->
          <el-table-column label="标签">
            <template #default="{ row }">
              <div>
                <el-tag v-for="tag in row.tags" :key="tag">
                  {{ tag }}
                </el-tag>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="instance.InstanceType" label="实例" sortable="custom"></el-table-column>
          <el-table-column prop="instance.PublicDnsName" label="公有IPv4 DNS" show-overflow-tooltip width="180"
            sortable="custom">
            <template #default="{ row }">
              <el-tag style="cursor: pointer;" size="small" @click="handleCopyInstanceId(row.instance.PublicDnsName)"
                title="点击复制ID" type="primary">{{ row.instance.PublicDnsName || '-' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="instance.PublicIpAddress" label="公有IPv4 地址" width="140" show-overflow-tooltip
            sortable="custom">
            <template #default="{ row }">
              <el-tag style="cursor: pointer;" size="small" @click="handleCopyInstanceId(row.instance.PublicIpAddress)"
                title="点击复制ID" type="primary">{{ row.instance.PublicIpAddress || '-' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="instance.PrivateDnsName" label="私有IPv4 DNS" width="180" show-overflow-tooltip
            sortable="custom">
            <template #default="{ row }">
              <el-tag style="cursor: pointer;" size="small" @click="handleCopyInstanceId(row.instance.PrivateDnsName)"
                title="点击复制ID" type="primary">{{ row.instance.PrivateDnsName || '-' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="instance.PrivateIpAddress" label="私有IPv4 地址" width="140" show-overflow-tooltip
            sortable="custom">
            <template #default="{ row }">
              <el-tag style="cursor: pointer;" size="small" @click="handleCopyInstanceId(row.instance.PrivateIpAddress)"
                title="点击复制ID" type="primary">{{ row.instance.PrivateIpAddress || '-' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="instance.KeyName" label="密钥名称" sortable="custom" width="110"></el-table-column>
          <el-table-column prop="instance.LaunchTime" label="启动时间" sortable="custom" width="110">
            <template #default="{ row }">
              <!-- {{ row.instance.LaunchTime === '0' ? '' : formatTime(row.instance.LaunchTime,0,6,'-') }} -->
              <EasyTime :time="row.instance.LaunchTime" />
            </template>
          </el-table-column>
          <el-table-column label="操作" :width="160" fixed="right">
            <template #default="{ row }">
              <div class="host-operation-buttons">
                <template v-if="row.instance.State.Code !== 48">
                  <el-button type="success" plain size="small"
                    v-if="row.instance.State.Code === 80"
                    @click="handleStartClick(row)">启动</el-button>
                  <el-button type="danger" plain size="small" v-else-if="row.instance.State.Code === 16"
                    @click="handleStopClick(row)">关闭</el-button>
                  <el-dropdown @click="updateClientConfigHandler(row)" split-button type="primary" size="small">
                    配置
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item @click="handleRestartClick(row)">重启</el-dropdown-item>
                        <el-dropdown-item @click="handleRefreshClick(row)">刷新</el-dropdown-item>
                        <el-dropdown-item @click="handleShell(row)">Shell</el-dropdown-item>
                        <el-dropdown-item @click="handleDelete(row)">终止</el-dropdown-item>
                        <el-dropdown-item @click="handleSaveTemplate(row)">保存为模板</el-dropdown-item>
                        <el-dropdown-item @click="updateClientSSH(row)">修改</el-dropdown-item>
                        <el-dropdown-item @click="editSecurityGroups(row)">编辑安全组</el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </template>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页器 -->
    </div>
    <el-pagination class="host-pagination" style="margin-top: 10px;" v-model:currentPage="query.page"
      v-model:page-size="query.size" :total="total" background layout="->,total, sizes, prev, pager, next, jumper"
      :page-sizes="[10, 20, 30, 50]" @change="getData" />
  </div>
  <editHost ref="editHostRef" @close="getCloseCallBack" />
  <Shell ref="shellRef" />
  <BatchCommandDialog v-model="commandDialogVisible" :selected-servers="selectedServers"
    @send-command="handleSendCommand" />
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

  <el-dialog v-model="securityVisible" title="编辑安全组">
    <el-form>
      <el-form-item label="安全组">
        <selectSecurityGroup style="width: 100%;" v-model="securityData.security_groups"
          :account-id="securityData.account_id" :vpcId="securityData.instance.VpcId" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="securityVisible = false">取消</el-button>
      <el-button type="primary" @click="handleSecuritySubmit">确定</el-button>
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import hostConfig from './config.vue'
import { ref, onMounted, nextTick, reactive } from 'vue';
import selectSecurityGroup from '@/components/selectSecurityGroup/index.vue'
import {
  ec2instance,
  mapToServer,
  restartServer,
  startServer,
  stopServer,
  terminateServer,
  updateCloudHost,
} from '@/api';
import TagSelector from '@/components/TagSelector/index.vue'
import EasyTime from '@/components/tooltipEasyTime/index.vue'
import SelectAccount from '@/components/selectAccount/index.vue'
import editHost from './edit.vue'
import Shell from './components/shell.vue'
import tableShell from './components/tableShell.vue'
import BatchCommandDialog from './components/BatchCommandDialog.vue'
import { ElMessage, ElMessageBox } from 'element-plus';
import selectTask from '@/components/selectTask/index.vue'
import { searchParams } from '@/utils';
const tableRef = ref();
const tableLoading = ref(false);
const total = ref(0);
const query = ref({
  page: 1,
  size: 10,
  sort: [] as any
})
const editHostRef = ref()
const shellRef = ref<any>(null)
const listData = ref<any>([]);

// 管理tableShell组件的动态ref
const tableShellRefs = ref<Record<string, any>>({});
const selectedServers = ref<any[]>([]);
const commandDialogVisible = ref(false);

//默认查询
const getData = () => {
  getList()
};
const getList = async () => {
  tableLoading.value = true;
  const params = searchParams({ ...query.value, ...searchForm })
  await ec2instance.getList(params).then(res => {
    listData.value = res.list;
    total.value = res.total
  })
  tableLoading.value = false;
}
//创建项目
const createClientHandler = () => {
  editHostRef.value.open()
};
const hostConfigRef = ref()
//修改项目主机
const updateClientConfigHandler = (row: any) => {
  // editHostRef.value.open(row)
  hostConfigRef.value.open(row)
  // serverData.value = row
  // editDialogVisible.value = true


};

const updateClientSSH = async (row: any) => {
  serverData.value = row
  editDialogVisible.value = true
}
const handleBatchMap = async () => {
  // selectedServers.value
  await ElMessageBox.confirm('确定映射选中的主机吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
  try {
    const ids = selectedServers.value.map(item => item.id)
    tableLoading.value = true
    await mapToServer({ ids })
    ElMessage.success('映射成功')
    getData()
    tableLoading.value = false
  } catch {
    // ElMessage.error('映射失败')
    tableLoading.value = false
  }
}
const handleDelete = async (row: any) => {
  try {
    await ElMessageBox.confirm('确定终止选中的主机吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await terminateServer({ instanceIds: [row.instance_id], aws_account_id: row.account_id })
    ElMessage.success('删除成功')
    getData();
  } catch {
  }
};
// 创建项目回调
const getCloseCallBack = () => {
  getData()
};

const handleBatchStart = async () => {
  await ElMessageBox.confirm('确定启动选中的主机吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
  try {
    const ids = selectedServers.value.map(item => item.instance_id)
    tableLoading.value = true
    await startServer({ instanceIds: ids })
    ElMessage.success('启动成功')
    getData()
    tableLoading.value = false
  } catch {
    // ElMessage.error('映射失败')
    tableLoading.value = false
  }
}

const handleBatchStop = async () => {
  await ElMessageBox.confirm('确定停止选中的主机吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
  try {
    const ids = selectedServers.value.map(item => item.instance_id)
    tableLoading.value = true
    await stopServer({ instanceIds: ids })
    ElMessage.success('停止成功')
    getData()
    tableLoading.value = false
  } catch {
    // ElMessage.error('映射失败')
    tableLoading.value = false
  }
}

const handleBatchRestart = async () => {
  await ElMessageBox.confirm('确定重启选中的主机吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
  try {
    const ids = selectedServers.value.map(item => item.instance_id)
    tableLoading.value = true
    await restartServer({ instanceIds: ids })
    ElMessage.success('重启成功')
    getData()
    tableLoading.value = false
  } catch {
    // ElMessage.error('映射失败')
    tableLoading.value = false
  }
}

const handleBatchTerminate = async () => {
  await ElMessageBox.confirm('确定终止选中的主机吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
  try {
    const ids = selectedServers.value.map(item => item.instance_id)
    tableLoading.value = true
    await terminateServer({ instanceIds: ids })
    ElMessage.success('终止成功')
    getData()
    tableLoading.value = false
  } catch {
    // ElMessage.error('映射失败')
    tableLoading.value = false
  }
}
// const getHostStatus = (status: number) => {
//   switch (status) {
//     case 0:
//       return '启动中';
//     case 16:
//       return '正在运行';
//     case 32:
//       return '关闭中';
//     case 48:
//       return '已终止';
//     case 64:
//       return '停止中';
//     case 80:
//       return '已停止';
//     default:
//       return status;
//   }
// }
const handleStartClick = async (row: any) => {
  try {
    await startServer({ instanceIds: [row.instance_id] });
    ElMessage.success('命令发送成功');
    getData();
  } catch {
  }
};
const handleStopClick = async (row: any) => {
  try {
    await stopServer({ instanceIds: [row.instance_id], aws_account_id: row.aws_account_id });
    ElMessage.success('命令发送成功');
    getData();
  } catch {
  }
};
const handleRestartClick = async (row: any) => {
  try {
    await restartServer({ instanceIds: [row.instance_id], aws_account_id: row.aws_account_id });
    ElMessage.success('命令发送成功');
    getData();
  } catch {
  }
};

const handleRefreshClick = async (row: any) => {
  try {
    row.loading = true
    const res = await ec2instance.instanceDetail({ instanceId: row.instance_id });
    ElMessage.success('刷新成功');
    row.instance = res
    // getData();
  } catch {

  } finally {
    row.loading = false
  }
}
const handleSaveTemplate = async (row: any) => {
  await ec2instance.toTemplate({ id: row.id })
  ElMessage.success('保存成功')
}
onMounted(async () => {
  getData()
});

const handleShell = (row: any) => {
  console.log('打开Shell终端:', row)
  shellRef.value?.open(row)
}
const setTableShellRef = (el: any, serverId: string) => {
  if (el) {
    tableShellRefs.value[serverId] = el;
  } else {
    delete tableShellRefs.value[serverId];
  }
};

/**
 * 获取指定服务器的tableShell组件实例
 * @param serverId 服务器ID
 * @returns tableShell组件实例
 */
const getTableShellRef = (serverId: string) => {
  return tableShellRefs.value[serverId];
};

/**
 * 处理表格展开变化事件
 * @param row 当前行数据
 * @param expandedRows 所有展开的行
 */
const handleExpandChange = (row: any, expandedRows: any[]) => {
  console.log('表格展开变化:', row, expandedRows);
  const isExpanded = expandedRows.some(expandedRow => expandedRow.id === row.id);

  if (isExpanded) {
    // 行被展开，延迟调用tableShell的open方法
    nextTick(() => {
      console.log('尝试打开终端:', row.id);
      const shellRef = getTableShellRef(row.id);
      if (shellRef && typeof shellRef.open === 'function') {
        shellRef.open(row);
      }
    });
  }
};

/**
 * 处理表格选择变化事件
 * @param selection 选中的行数据
 */
const handleSelectionChange = (selection: any[]) => {
  selectedServers.value = selection;
  console.log('选中的服务器:', selectedServers.value);
};

const handleSecurityGroupsChange = async (row: any) => {
  try {
    if (row.has_22) {
      await ec2instance.enableSsh({ instanceIds: [row.id] })
      ElMessage.success('开启成功')
    } else {
      await ec2instance.disableSsh({ instanceIds: [row.id] })
      ElMessage.success('关闭成功')
    }
  } catch (error) {
    console.log(error)
  } finally {
    getList()
  }
}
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
const taskDialogVisible = ref(false)
const handleBatchTask = () => {
  if (selectedServers.value.length === 0) {
    ElMessage.warning('请先选择要执行任务的云主机');
    return;
  }
  taskDialogVisible.value = true;
}
const taskData = ref({
  task_id: ''
})
const handleTaskSubmit = async () => {
  if (!taskData.value.task_id) {
    ElMessage.warning('请选择任务');
    return;
  }
  try {
    await ec2instance.runTask({
      instanceIds: selectedServers.value.map(item => item.id),
      taskId: taskData.value.task_id
    })
    ElMessage.success('任务执行成功')
    taskDialogVisible.value = false
  } catch {
    // ElMessage.error('任务执行失败')
  }
}
const handleAccountClick = (item: any) => {
  searchForm.aws_name = item.account_name
  handleSearchClick()
}
/**
 * 获取实例状态对应的标签类型
 * @param status 实例状态
 * @returns 标签类型
 */
const getInstanceStatusType = (status: string) => {
  const statusMap: Record<string, string> = {
    'running': 'success',
    'stopped': 'info',
    'stopping': 'warning',
    'pending': 'warning',
    'shutting-down': 'warning',
    'terminated': 'danger',
    'terminating': 'danger',
    'rebooting': 'warning'
  }
  return statusMap[status] || 'info'
}

/**
 * 获取实例状态对应的显示文本
 * @param status 实例状态
 * @returns 显示文本
 */
const getInstanceStatusText = (status: string) => {
  const statusMap: Record<string, string> = {
    'running': '运行中',
    'stopped': '已停止',
    'stopping': '停止中',
    'pending': '启动中',
    'shutting-down': '关闭中',
    'terminated': '已终止',
    'terminating': '终止中',
    'rebooting': '重启中'
  }
  return statusMap[status] || status
}

/**
 * 批量发送命令到选中的云主机（并行处理）
 * @param data 包含服务器列表和命令内容的对象
 */
const handleSendCommand = async (data: { servers: any[], command: string }) => {
  console.log('批量发送命令:', data);

  if (!data.servers || data.servers.length === 0) {
    ElMessage.warning('请先选择要发送命令的云主机');
    return;
  }

  if (!data.command || !data.command.trim()) {
    ElMessage.warning('请输入要发送的命令');
    return;
  }

  try {
    console.log('开始独立处理每台服务器...');

    // 每个服务器独立完成整个流程：展开终端 -> 等待连接 -> 等待输出 -> 发送命令
    const serverPromises = data.servers.map(async (server) => {
      try {
        console.log(`开始处理服务器 ${server.name || server.instance_id}`);

        // 1. 检查并展开终端
        let shellRef = getTableShellRef(server.id);
        console.log(`服务器 ${server.name || server.instance_id} 当前shellRef状态:`, !!shellRef);

        if (!shellRef && tableRef.value) {
          console.log(`展开服务器 ${server.name || server.instance_id} 的终端`);
          tableRef.value.toggleRowExpansion(server, true);
          await nextTick();
          await new Promise(resolve => setTimeout(resolve, 500));
        } else if (shellRef) {
          console.log(`服务器 ${server.name || server.instance_id} 终端已展开，直接使用现有引用`);
        }

        // 2. 等待获取shell组件引用
        let retryCount = 0;
        const maxRetries = 60; // 30秒

        while (retryCount < maxRetries && !shellRef) {
          shellRef = getTableShellRef(server.id);
          if (!shellRef) {
            await new Promise(resolve => setTimeout(resolve, 500));
            retryCount++;
          }
        }

        if (!shellRef) {
          throw new Error('终端组件未找到');
        }

        // 3. 等待SSH连接建立
        retryCount = 0;
        while (retryCount < maxRetries) {
          if (shellRef.isSSHConnected && shellRef.isSSHConnected()) {
            break;
          }
          await new Promise(resolve => setTimeout(resolve, 500));
          retryCount++;
        }

        if (!shellRef.isSSHConnected()) {
          throw new Error('SSH连接失败，无法建立连接');
        }

        console.log(`服务器 ${server.name || server.instance_id} SSH连接验证成功`);

        // 4. 检查是否可以直接发送命令或需要等待SSH输出
        console.log(`服务器 ${server.name || server.instance_id} SSH连接已建立，检查是否可以直接发送命令...`);
        const command = data.command; // 保存命令到局部变量

        // 检查终端是否已经有输出历史或者可以直接发送命令
        if (shellRef.hasOutput && shellRef.hasOutput()) {
          console.log(`服务器 ${server.name || server.instance_id} 终端已有输出历史，直接发送命令`);
          const success = shellRef.sendCommand(command);
          if (success) {
            console.log(`✓ 命令已发送到云主机 ${server.name || server.instance_id} (${server.private_ip || server.ip}): ${command}`);
            return { server, success: true };
          } else {
            console.error(`服务器 ${server.name || server.instance_id} 命令发送失败`);
            return { server, success: false, error: '命令发送失败' };
          }
        }

        // 如果没有输出历史，则监听SSH输出消息
        console.log(`服务器 ${server.name || server.instance_id} 监听SSH输出消息...`);
        return new Promise((resolve) => {
          const socket = shellRef.getSocket();
          if (!socket) {
            console.error(`服务器 ${server.name || server.instance_id} 无法获取Socket实例`);
            resolve({ server, success: false, error: '无法获取Socket实例' });
            return;
          }

          let hasReceived = false;
          const timeout = setTimeout(() => {
            if (!hasReceived) {
              console.warn(`服务器 ${server.name || server.instance_id} 等待SSH输出超时，SSH连接可能异常`);
              socket.off('ssh_output', onSSHOutput);

              // 超时后不发送命令，直接返回失败
              resolve({ server, success: false, error: '等待SSH输出超时，连接可能异常' });
            }
          }, 5000); // 增加超时时间到5秒，给SSH连接更多时间

          const onSSHOutput = () => {
            if (!hasReceived) {
              hasReceived = true;
              clearTimeout(timeout);
              socket.off('ssh_output', onSSHOutput);

              console.log(`服务器 ${server.name || server.instance_id} 收到SSH输出，立即发送命令`);

              // 立即发送命令
              const success = shellRef.sendCommand(command);
              if (!success) {
                console.error(`服务器 ${server.name || server.instance_id} 命令发送失败`);
                resolve({ server, success: false, error: '命令发送失败' });
              } else {
                console.log(`✓ 命令已发送到云主机 ${server.name || server.instance_id} (${server.private_ip || server.ip}): ${command}`);
                resolve({ server, success: true });
              }
            }
          };

          socket.on('ssh_output', onSSHOutput);
        });

      } catch (error: any) {
        console.error(`服务器 ${server.name || server.instance_id} 处理失败:`, error.message);
        return { server, success: false, error: error.message };
      }
    });

    // 等待所有服务器处理完成
    const results = await Promise.all(serverPromises);

    // 统计结果
    const successCount = results.filter((result: any) => result.success).length;
    const failCount = data.servers.length - successCount;

    // 显示结果消息
    if (successCount > 0 && failCount === 0) {
      ElMessage.success(`命令已成功发送到 ${successCount} 台云主机`);
    } else if (successCount > 0 && failCount > 0) {
      ElMessage.warning(`命令发送完成：成功 ${successCount} 台，失败 ${failCount} 台`);
    } else {
      ElMessage.error(`命令发送失败，请检查云主机连接状态`);
    }

  } catch (error) {
    console.error('批量发送命令时出错:', error);
    ElMessage.error('批量发送命令失败，请重试');
  }
};

/**
 * 复制实例ID到剪贴板
 * @param instanceId 实例ID
 */
const handleCopyInstanceId = async (instanceId: string) => {
  try {
    await navigator.clipboard.writeText(instanceId)
    ElMessage.success('复制到剪贴板')
  } catch {
    // 降级方案：使用传统的复制方法
    const textArea = document.createElement('textarea')
    textArea.value = instanceId
    document.body.appendChild(textArea)
    textArea.select()
    try {
      document.execCommand('copy')
      ElMessage.success('复制到剪贴板')
    } catch (fallbackError) {
      ElMessage.error('复制失败，请手动复制')
      console.error('复制失败:', fallbackError)
    } finally {
      document.body.removeChild(textArea)
    }
  }
}

const rules = {
  ssh_user: [
    { required: true, message: '请输入ssh_user', trigger: 'blur' }
  ],
}
const serverData = ref<any>({})
const editDialogVisible = ref(false)

const handleEditSubmit = async () => {
  const params = {
    ssh_user: serverData.value.ssh_user,
    id: serverData.value.id,
    name: serverData.value.name,
    tags: serverData.value.tags,
  }
  try {
    await updateCloudHost(params)
    editDialogVisible.value = false
    getData()
  } catch {

  }

}
const searchForm = reactive({
  aws_name: '',
  name: '',
  email: '',
  mark: '',
  key: '',
  tags: [],
  ip: '',
  state: ''
})
const handleSearchClick = () => {
  query.value.page = 1
  getData()
}
const handleResetClick = () => {
  query.value.page = 1
  searchForm.aws_name = ''
  searchForm.name = ''
  searchForm.email = ''
  searchForm.mark = ''
  searchForm.key = ''
  searchForm.tags = []
  searchForm.ip = ''
  searchForm.state = ''
  getData()
}

// 处理排序变化
const handleSortChange = ({ prop, order }: any) => {
  if (order) {
    query.value.sort = [{
      key: prop.replace('instance.', ''),
      sort: order === 'ascending' ? 'ASC' : 'DESC'
    }]
  } else {
    query.value.sort = []
  }
  query.value.page = 1
  getData()
}

// 处理账号选择变化
const handleAccountChange = (selectedAccount: any) => {
  if (selectedAccount) {
    console.log('选中的账号:', selectedAccount)
    // 可以在这里处理账号选择后的逻辑
    handleSearchClick()
  }
}

const handleBatchSecurityGroup = async (row: any) => {
  try {

    if (row) {
      await ElMessageBox.confirm('确定开启安全门吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await ec2instance.enableSsh({ instanceIds: [row.id] })
      ElMessage.success('开启成功')
    } else {
      await ElMessageBox.confirm('确定批量开启安全门吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await ec2instance.enableSsh({ instanceIds: selectedServers.value.map((item: any) => item.id) })
      ElMessage.success('开启成功')
    }
  } catch {

  } finally {
    getData()
  }

}
const handleBatchSecurityGroupClose = async (row: any) => {
  try {
    if (row) {
      await ElMessageBox.confirm('确定关闭安全门吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await ec2instance.disableSsh({ instanceIds: [row.id] })
      ElMessage.success('关闭成功')
    } else {
      await ElMessageBox.confirm('确定批量关闭安全门吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await ec2instance.disableSsh({ instanceIds: selectedServers.value.map((item: any) => item.id) })
      ElMessage.success('关闭成功')
    }
  } catch {

  } finally {
    getData()
  }
}

const securityVisible = ref(false)
const securityData = ref<any>({})
const editSecurityGroups = (row: any) => {
  securityVisible.value = true
  console.log(row)
  securityData.value = row
}

const handleSecuritySubmit = async () => {
  const params = {
    instanceId: securityData.value.id,
    securityGroupIds: securityData.value.security_groups
  }
  try {
    await ec2instance.modifySecurityGroups(params)
    ElMessage.success('修改成功')
    securityVisible.value = false
  } catch {
  }
}
</script>
<style lang="scss" scoped>
.log-warp {
  height: 380px;
  margin-top: 20px;

  .log-box {
    height: 285px;
    overflow: auto;
    background: #1e1e1e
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

      >span {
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
</style>
