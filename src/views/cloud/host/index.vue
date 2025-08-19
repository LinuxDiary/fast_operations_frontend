<template>
  <div class="page_client_config cloud-host-container">

    <div class="table_date host-list">
      <div class="host-search">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="账号">
            <el-select v-model="searchForm.name" placeholder="请选择账号" style="width: 200px" clearable filterable
              allow-create :filter-method="filterAccount">
              <el-option v-for="item in filteredAccountList" :label="item.name" :value="item.name" :key="item.id">
                <template #default>
                  <div>
                    <span>{{ item.name }}</span>
                    <span style="font-size: 12px; color: #909399;">(
                      <span v-for="tag in item.tags" :key="tag">
                        {{ tag }}
                      </span>
                      )</span>
                  </div>
                </template>
              </el-option>
            </el-select>
          </el-form-item>
          <!-- <el-form-item label="账户key">
            <el-input style="width: 200px" v-model="searchForm.key" placeholder="请输入账户key" clearable @keyup.enter="handleSearchClick"></el-input>
          </el-form-item> -->
          <el-form-item label="邮箱">
            <el-input style="width: 200px" clearable v-model="searchForm.email" placeholder="请输入邮箱"
              @keyup.enter="handleSearchClick"></el-input>
          </el-form-item>
          <el-form-item label="标签">
            <TagSelector style="width: 200px" v-model="searchForm.tags" />
          </el-form-item>
          <el-form-item label="IP">
            <el-input style="width: 200px" v-model="searchForm.ip" placeholder="请输入IP" clearable
              @keyup.enter="handleSearchClick"></el-input>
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
        <el-button type="default" plain @click="handleBatchMap" :disabled="selectedServers.length === 0">
          批量映射到服务器 ({{ selectedServers.length }})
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
        <el-table height="calc(100vh - 300px)" :data="listData" ref="tableRef" row-key="id" v-loading="tableLoading"
          class="host-table" @selection-change="handleSelectionChange" @expand-change="handleExpandChange">
          <el-table-column type="selection" width="55"></el-table-column>
          <el-table-column type="expand" width="120" label="终端">
            <template #default="{ row }">
              <div style="height: 300px;">
                <tableShell :ref="(el: any) => setTableShellRef(el, row.id)"></tableShell>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="instance_id" label="ID" width="180">
            <template #default="{ row }">
              <el-tag style="cursor: pointer;" size="small" @click="handleCopyInstanceId(row.instance_id)"
                title="点击复制实例ID">
                {{ row.instance_id }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="instance.State.Name" label="实例状态">
            <template #default="{ row }">
              <el-tooltip :content="row.instance.State.Name">
                <el-tag :type="getInstanceStatusType(row.instance.State.Name)" size="small">
                  {{ getInstanceStatusText(row.instance.State.Name) }}
                </el-tag>
              </el-tooltip>
            </template>
          </el-table-column>
          <el-table-column prop="ssh_user" label="ssh_user"></el-table-column>
          <el-table-column prop="account_name" label="账户名" width="120">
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
          <el-table-column prop="account_email" label="账户邮箱"></el-table-column>
          <el-table-column prop="mark" label="账户备注"></el-table-column>
          <el-table-column prop="instance.InstanceType" label="实例类型"></el-table-column>
          <el-table-column prop="instance.PublicDnsName" label="公有IPv4 DNS" show-overflow-tooltip width="180">
            <template #default="{ row }">
              <el-tag style="cursor: pointer;" size="small" @click="handleCopyInstanceId(row.instance.PublicDnsName)"
                title="点击复制ID" type="primary">{{ row.instance.PublicDnsName || '-' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="instance.PublicIpAddress" label="公有IPv4 地址" width="180" show-overflow-tooltip>
            <template #default="{ row }">
              <el-tag style="cursor: pointer;" size="small" @click="handleCopyInstanceId(row.instance.PublicIpAddress)"
                title="点击复制ID" type="primary">{{ row.instance.PublicIpAddress || '-' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="instance.PrivateDnsName" label="私有IPv4 DNS" width="180" show-overflow-tooltip>
            <template #default="{ row }">
              <el-tag style="cursor: pointer;" size="small" @click="handleCopyInstanceId(row.instance.PrivateDnsName)"
                title="点击复制ID" type="primary">{{ row.instance.PrivateDnsName || '-' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="instance.PrivateIpAddress" label="私有IPv4 地址" width="180" show-overflow-tooltip>
            <template #default="{ row }">
              <el-tag style="cursor: pointer;" size="small" @click="handleCopyInstanceId(row.instance.PrivateIpAddress)"
                title="点击复制ID" type="primary">{{
                  row.instance.PrivateIpAddress || '-' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="instance.KeyName" label="密钥名称"></el-table-column>
          <el-table-column prop="instance.LaunchTime" label="启动时间">
            <template #default="{ row }">
              <!-- {{ row.instance.LaunchTime === '0' ? '' : formatTime(row.instance.LaunchTime,0,6,'-') }} -->
              <EasyTime :time="row.instance.LaunchTime" />
            </template>
          </el-table-column>
          <el-table-column label="操作" :width="410" fixed="right">
            <template #default="{ row }">
              <div class="host-operation-buttons">
                <el-popconfirm title="你确定要终止吗?" @confirm="handleDelete(row)">
                  <template #reference>
                    <el-button type="primary" size="small">终止</el-button>
                  </template>
                </el-popconfirm>
                <!-- <el-button type="primary" size="small" plain @click="handleCloneClick(row)">克隆</el-button> -->

                <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
                <el-button type="success" plain size="small" v-if="row.status === 48"
                  @click="handleStartClick(row)">启动</el-button>
                <el-button type="danger" plain size="small" v-else @click="handleStopClick(row)">关闭</el-button>
                <el-button type="default" plain size="small" @click="handleRestartClick(row)">重启</el-button>
                <!-- <el-button type="default" plain size="small" @click="handleRefreshClick(row)">刷新</el-button> -->
                <el-button type="default" plain size="small" @click="handleShell(row)">Shell</el-button>
                <el-button type="default" plain size="small"
                  v-if="row.instance.SecurityGroups && row.instance.SecurityGroups.length > 0"
                  @click="handleUpdateSecurityGroup(row)">更新安全策略组</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页器 -->
      <el-pagination class="host-pagination" style="margin-top: 10px;" v-model:currentPage="query.page"
        v-model:page-size="query.size" :total="total" background layout="->,total, sizes, prev, pager, next, jumper"
        :page-sizes="[10, 20, 30, 50]" @change="getData" />
    </div>
  </div>
  <editHost ref="editHostRef" @close="getCloseCallBack" />
  <Shell ref="shellRef" />
  <BatchCommandDialog v-model="commandDialogVisible" :selected-servers="selectedServers"
    @send-command="handleSendCommand" />
  <el-dialog v-model="editDialogVisible" title="修改ssh_user" width="500px">
    <el-form :model="serverData" :rules="rules" ref="formRef" label-width="120px">
      <el-form-item label="ssh_user" prop="ssh_user">
        <el-input v-model="serverData.ssh_user" clearable />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="editDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleEditSubmit">确定</el-button>
    </template>
  </el-dialog>


  <el-dialog v-model="editSecurityGroupDialogVisible" title="修改安全策略组" width="900px" class="security-group-dialog">
    <!-- 操作栏 -->
    <div class="security-group-header">
      <el-button type="primary" icon="Plus" @click="addSecurityGroupRule">新增规则</el-button>
      <span class="rule-count">共 {{ securityGroupRow.length }} 条规则</span>
    </div>

    <!-- 规则列表 -->
    <div class="security-group-content" v-loading="updateLoading">
      <template v-for="(item, index) in securityGroupRow" :key="index">
        <div class="security-rule-card">
          <div class="rule-header">
            <span class="rule-title">规则 {{ index + 1 }}</span>
            <el-button type="danger" size="small" icon="Delete" circle @click="removeSecurityGroupRule(index)"
              :disabled="securityGroupRow.length <= 1" />
          </div>

          <el-form :model="item" :rules="securityGroupRules" ref="formRef" label-width="100px" class="rule-form">
            <el-row :gutter="20">
              <el-col :span="8">
                <el-form-item label="fromPort" prop="fromPort">
                  <el-input-number v-model="item.fromPort" :min="0" :max="65535" placeholder="fromPort"
                    style="width: 100%" />
                </el-form-item>
              </el-col>

              <el-col :span="8">
                <el-form-item label="toPort" prop="toPort">
                  <el-input-number v-model="item.toPort" :min="0" :max="65535" placeholder="toPort"
                    style="width: 100%" />
                </el-form-item>
              </el-col>

              <el-col :span="8">
                <el-form-item label="协议" prop="protocol">
                  <el-select v-model="item.protocol" placeholder="选择协议" style="width: 100%">
                    <el-option label="TCP" value="tcp" />
                    <el-option label="UDP" value="udp" />
                    <el-option label="ICMP" value="icmp" />
                    <el-option label="所有协议" value="-1" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="原CIDR" prop="oldCidr">
                  <el-input v-model="item.oldCidr" placeholder="例如: 0.0.0.0/0" />
                </el-form-item>
              </el-col>

              <el-col :span="12">
                <el-form-item label="新CIDR" prop="newCidr">
                  <el-input v-model="item.newCidr" placeholder="例如: 0.0.0.0/0" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-form-item label="描述" prop="description">
              <el-input v-model="item.description" type="textarea" :rows="2" placeholder="请输入规则描述信息" maxlength="200"
                show-word-limit />
            </el-form-item>
          </el-form>
        </div>
      </template>

      <!-- 空状态 -->
      <div v-if="securityGroupRow.length === 0" class="empty-state">
        <el-empty description="暂无安全组规则">
          <el-button type="primary" @click="addSecurityGroupRule">添加第一条规则</el-button>
        </el-empty>
      </div>
    </div>

    <template #footer>
      <el-button @click="editSecurityGroupDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleUpdateSecurityGroupSubmit" :loading="updateLoading">确定</el-button>
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import { ref, onMounted, nextTick, reactive } from 'vue';
import {
  account,
  getAwsAccountList,
  getCloudHost,
  getSecurityGroup,
  mapToServer,
  restartServer,
  startServer,
  stopServer,
  terminateServer,
  updateCloudHost,
  updateSecurityGroup,
} from '@/api';
import TagSelector from '@/components/TagSelector/index.vue'
import EasyTime from '@/components/tooltipEasyTime/index.vue'
import { formatTime } from '@/utils';
import editHost from './edit.vue'
import Shell from './components/shell.vue'
import tableShell from './components/tableShell.vue'
import BatchCommandDialog from './components/BatchCommandDialog.vue'
import { ElMessage, ElMessageBox } from 'element-plus';
const tableRef = ref();
const tableLoading = ref(false);
const total = ref(0);
const query = ref({
  page: 1,
  size: 10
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
  await getCloudHost({ ...query.value, ...searchForm }).then(res => {
    listData.value = res.list;
    total.value = res.total
  })
  tableLoading.value = false;
}
//创建项目
const createClientHandler = () => {
  editHostRef.value.open()
};
//修改项目主机
const updateClientConfigHandler = (row: any) => {
  // editHostRef.value.open(row)
  serverData.value = row
  editDialogVisible.value = true


};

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
    await terminateServer({ instanceIds: [row.instance_id], aws_account_id: row.aws_account_id })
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
onMounted(async () => {
  getData()
});

const handleShell = (row: any) => {
  console.log('打开Shell终端:', row)
  shellRef.value?.open(row)
}

const editSecurityGroupDialogVisible = ref(false)

const getSecurityGroupRow = ref()
const securityGroupRow = ref<any>([])
const updateLoading = ref(false)
const securityGroupRules = {
  fromPort: [{ required: true, message: '请输入起始端口', trigger: 'blur' }],
  toPort: [{ required: true, message: '请输入结束端口', trigger: 'blur' }],
  protocol: [{ required: true, message: '请选择协议', trigger: 'change' }],
  oldCidr: [{ required: true, message: '请输入原CIDR地址', trigger: 'blur' }],
  newCidr: [{ required: true, message: '请输入新CIDR地址', trigger: 'blur' }]
}

// 新增安全组规则
const addSecurityGroupRule = () => {
  securityGroupRow.value.push({
    fromPort: 80,
    toPort: 80,
    protocol: 'tcp',
    oldCidr: '0.0.0.0/0',
    newCidr: '0.0.0.0/0',
    description: ''
  })
}

// 删除安全组规则
const removeSecurityGroupRule = (index: number) => {
  if (securityGroupRow.value.length > 1) {
    securityGroupRow.value.splice(index, 1)
  }
}
const handleUpdateSecurityGroup = async (row: any) => {
  getSecurityGroupRow.value = row
  updateLoading.value = true
  editSecurityGroupDialogVisible.value = true
  securityGroupRow.value = []
  try {

    const res = await getSecurityGroup(row.instance.SecurityGroups[0].GroupId, { aws_account_id: row.aws_account_id })
    // 将AWS格式的IpPermissions转换为目标格式
    if (res.IpPermissions && res.IpPermissions.length > 0) {
      securityGroupRow.value = res.IpPermissions.map((permission: any) => {
        // 获取第一个IP范围的信息（如果存在）
        const firstIpRange = permission.IpRanges && permission.IpRanges.length > 0 ? permission.IpRanges[0] : {}

        return {
          fromPort: permission.FromPort || 0,
          toPort: permission.ToPort || 0,
          protocol: permission.IpProtocol === '-1' ? '-1' : permission.IpProtocol || 'tcp',
          oldCidr: firstIpRange.CidrIp || '0.0.0.0/0',
          newCidr: firstIpRange.CidrIp || '0.0.0.0/0',
          description: firstIpRange.Description || ''
        }
      })
    } else {
      // 如果没有规则，添加一个默认规则
      securityGroupRow.value = [{
        fromPort: 80,
        toPort: 80,
        protocol: 'tcp',
        oldCidr: '0.0.0.0/0',
        newCidr: '0.0.0.0/0',
        description: ''
      }]
    }

  } catch (error) {
    console.error('获取安全组失败:', error)
  } finally {
    updateLoading.value = false
  }
}
const handleUpdateSecurityGroupSubmit = async () => {
  updateLoading.value = true
  try {
    await updateSecurityGroup({ rules: securityGroupRow.value, aws_account_id: getSecurityGroupRow.value.aws_account_id }, getSecurityGroupRow.value.instance.SecurityGroups[0].GroupId)
    // 这里添加提交安全组更新的逻辑
    console.log('提交安全组规则:', securityGroupRow.value)
    ElMessage.success('安全组规则更新成功')
    editSecurityGroupDialogVisible.value = false
    getList()
  } catch (error) {
    console.error('更新安全组失败:', error)
    ElMessage.error('更新安全组失败')
  } finally {
    updateLoading.value = false
  }
}

/**
 * 设置tableShell组件的ref
 * @param el 组件实例
 * @param serverId 服务器ID
 */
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
    id: serverData.value.id
  }
  try {
    await updateCloudHost(params)
    editDialogVisible.value = false
    getData()
  } catch {

  }

}
const searchForm = reactive({
  name: '',
  email: '',
  mark: '',
  key: '',
  tags: [],
  ip: ''
})
const handleSearchClick = () => {
  query.value.page = 1
  getData()
}
const handleResetClick = () => {
  query.value.page = 1
  searchForm.name = ''
  searchForm.email = ''
  searchForm.mark = ''
  searchForm.key = ''
  searchForm.tags = []
  searchForm.ip = ''
  getData()
}
const accountList = ref<any>([])
const filteredAccountList = ref<any>([])
const getAccountList = async () => {
  const res = await account.getList({ page: 1, page_size: 999, type: 'aws' })
  accountList.value = res.list
  filteredAccountList.value = res.list
}
const filterAccount = (query: string) => {
  if (query) {
    filteredAccountList.value = accountList.value.filter((item: any) => {
      return item.name.toLowerCase().includes(query.toLowerCase()) ||
        (item.tags && item.tags.some((tag: string) => tag.toLowerCase().includes(query.toLowerCase())))
    })
  } else {
    filteredAccountList.value = accountList.value
  }
}
const handleAccountClick = (item: any) => {
  searchForm.name = item.account_name
  handleSearchClick()
}
getAccountList()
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

  .table_date {
    .create_btn {
      // text-align: right;
      display: flex;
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
