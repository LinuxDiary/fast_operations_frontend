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
          <!-- <el-table-column type="expand" width="120" label="终端">
            <template #default="{ row }">
              <div style="height: 300px;">
                <TerminalShell :ref="(el: any) => setTableShellRef(el, row.id)"></TerminalShell>
              </div>
            </template>
          </el-table-column> -->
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
  ElMessageBox.prompt('请输入模板名称', '保存模板', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputValue: row.name
  }).then(async (templateName) => {
    await ec2instance.toTemplate({ id: row.id, name: templateName.value })
    ElMessage.success('保存成功')
  })
}
onMounted(async () => {
  getData()
});

// 用于存储已打开的shell窗口（仅在web环境下使用）
const openedShellWindows = ref<Map<string, Window>>(new Map())

const handleShell = (row: any) => {
  // 检测是否在Electron环境
  const isElectron = !!(window as any).electronAPI
  console.log(row)
  if (isElectron) {
    // Electron环境：使用Electron API创建新窗口
    openShellInElectronWindow(row)
  } else {
    // Web环境：使用新窗口和窗口间通信
    openShellInBrowserWindow(row)
  }
}

/**
 * 在Electron新窗口中打开Shell
 */
const openShellInElectronWindow = (row: any) => {
  if ((window as any).electronAPI && (window as any).electronAPI.openShellWindow) {
    // 监听窗口聚焦事件
    const handleWindowFocused = (data: {serverId: string, serverName: string}) => {
      if (data.serverId === ("host_" + row.instance_id)) {
        // 移除监听器
        if ((window as any).electronAPI.removeShellWindowFocusedListener) {
          (window as any).electronAPI.removeShellWindowFocusedListener()
        }
      }
    }

    // 添加监听器
    if ((window as any).electronAPI.onShellWindowFocused) {
      (window as any).electronAPI.onShellWindowFocused(handleWindowFocused)
    }

    // 使用Electron API创建新窗口或聚焦现有窗口
    (window as any).electronAPI.openShellWindow({
      serverId: "host_" + row.instance_id,
      serverName: row.name,
      host: row.instance.PublicIpAddress || row.instance.PrivateIpAddress,
      port: 22,
      url: `#/shell?serverId=host_${row.instance_id}&serverName=${encodeURIComponent(row.name)}&host=${row.instance.PublicIpAddress || row.instance.PrivateIpAddress}&port=22`
    })
  } else {
    ElMessage.error('Electron API不可用，请更新应用版本')
  }
}

/**
 * 在浏览器新窗口中打开Shell（支持多tab）
 */
const openShellInBrowserWindow = (row: any) => {
  const shellWindowKey = 'shell_main_window'
  let shellWindow = openedShellWindows.value.get(shellWindowKey) as any

  // 检查窗口是否还存在
  if (shellWindow && shellWindow.closed) {
    openedShellWindows.value.delete(shellWindowKey)
    shellWindow = null
  }

  if (!shellWindow) {
    // 创建新的shell窗口
    const shellUrl = `#/shell?mode=multi&serverId=host_${row.instance_id}&serverName=${encodeURIComponent(row.name)}&host=${row.instance.PublicIpAddress || row.instance.PrivateIpAddress}&port=22`
    shellWindow = window.open(
      shellUrl,
      shellWindowKey,
      'width=1200,height=800,resizable=yes,scrollbars=yes'
    )

    if (shellWindow) {
      openedShellWindows.value.set(shellWindowKey, shellWindow)
      shellWindow.focus()

      // 监听窗口关闭事件
      const checkClosed = setInterval(() => {
        if (shellWindow!.closed) {
          openedShellWindows.value.delete(shellWindowKey)
          clearInterval(checkClosed)
        }
      }, 1000)
    } else {
      ElMessage.error('无法打开新窗口，请检查浏览器弹窗设置')
      return
    }
  } else {
    // 窗口已存在，通过postMessage发送新tab信息
    shellWindow.postMessage({
      type: 'ADD_SHELL_TAB',
      data: {
        id: "host_" + row.instance_id,
        name: row.name,
        host: row.instance.PublicIpAddress || row.instance.PrivateIpAddress,
        port: 22
      }
    }, '*')
    shellWindow.focus()
  }
}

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
 * 发送命令到选中的云主机
 * @param data 包含服务器列表和命令内容的对象
 */
const handleSendCommand = async (data: { servers: any[], command: string }) => {
  console.log('批量发送命令:', data)

  if (!data.servers || data.servers.length === 0) {
    ElMessage.warning('请先选择要发送命令的云主机')
    return
  }

  if (!data.command || !data.command.trim()) {
    ElMessage.warning('请输入要发送的命令')
    return
  }

  try {
    const isElectron = !!(window as any).electronAPI

    if (isElectron) {
      // Electron环境：为每个服务器打开独立窗口
      await handleElectronBatchCommand(data)
    } else {
      // Web环境：打开统一窗口，批量插入tab
      await handleWebBatchCommand(data)
    }

  } catch (error) {
    console.error('批量发送命令时出错:', error)
    ElMessage.error('批量发送命令失败，请重试')
  }
}

/**
 * Electron环境下的批量命令处理
 */
const handleElectronBatchCommand = async (data: { servers: any[], command: string }) => {
  console.log('Electron环境：批量打开新窗口')

  // 命令执行结果统计
  const commandResults = ref({
    total: data.servers.length,
    completed: 0,
    success: 0,
    failed: 0
  })

  // 监听窗口聚焦事件
  const handleWindowFocused = (focusData: {serverId: string, serverName: string}) => {
    const server = data.servers.find(s => s.id === focusData.serverId)
    if (server) {
      ElMessage.success(`已聚焦到现有的SSH终端: ${focusData.serverName}`)
    }
  }

  // 监听命令执行结果
  const handleCommandResult = (resultData: {serverId: string, success: boolean, error?: string}) => {
    const server = data.servers.find(s => s.id === resultData.serverId)
    commandResults.value.completed++

    if (resultData.success) {
      commandResults.value.success++
      console.log(`✓ 命令已成功发送到云主机 ${server?.name || resultData.serverId}`)
    } else {
      commandResults.value.failed++
      console.error(`✗ 云主机 ${server?.name || resultData.serverId} 命令执行失败:`, resultData.error)
    }

    // 检查是否所有命令都已完成
    if (commandResults.value.completed === commandResults.value.total) {
      const { success, failed } = commandResults.value
      if (success > 0 && failed === 0) {
        ElMessage.success(`命令已成功发送到 ${success} 台云主机`)
      } else if (success > 0 && failed > 0) {
        ElMessage.warning(`命令发送完成：成功 ${success} 台，失败 ${failed} 台`)
      } else {
        ElMessage.error(`命令发送失败，请检查云主机连接状态`)
      }
    }
  }

  if ((window as any).electronAPI.onShellWindowFocused) {
    (window as any).electronAPI.onShellWindowFocused(handleWindowFocused)
  }

  // 监听命令执行结果（需要先移除之前的监听器）
  if ((window as any).electronAPI.removeCommandListener) {
    (window as any).electronAPI.removeCommandListener()
  }

  // 添加新的监听器
  window.addEventListener('command-execution-result', (event: any) => {
    handleCommandResult(event.detail)
  })

  // 为每个云主机打开独立的Electron窗口
  data.servers.forEach(server => {
    (window as any).electronAPI.openShellWindow({
      serverId: "host_" + server.instance_id,
      serverName: server.name,
      host: server.instance.PublicIpAddress || server.instance.PrivateIpAddress,
      port: 22,
      command: data.command, // 传递要执行的命令
      url: `#/shell?serverId=host_${server.instance_id}&serverName=${encodeURIComponent(server.name)}&host=${server.instance.PublicIpAddress || server.instance.PrivateIpAddress}&port=22`
    })
  })

  ElMessage.success(`已为 ${data.servers.length} 台云主机打开独立窗口并发送命令`)
}

/**
 * Web环境下的批量命令处理
 */
const handleWebBatchCommand = async (data: { servers: any[], command: string }) => {
  console.log('Web环境：打开统一窗口，批量插入tab')

  const shellWindowKey = 'shell_main_window'
  let shellWindow = openedShellWindows.value.get(shellWindowKey) as any

  // 检查窗口是否还存在
  if (shellWindow && shellWindow.closed) {
    openedShellWindows.value.delete(shellWindowKey)
    shellWindow = null
  }

  if (!shellWindow) {
    // 创建新的shell窗口
    const firstServer = data.servers[0]
    const shellUrl = `#/shell?mode=multi&serverId=host_${firstServer.instance_id}&serverName=${encodeURIComponent(firstServer.name)}&host=${firstServer.instance.PublicIpAddress || firstServer.instance.PrivateIpAddress}&port=22`

    shellWindow = window.open(
      shellUrl,
      shellWindowKey,
      'width=1200,height=800,resizable=yes,scrollbars=yes'
    )

    if (!shellWindow) {
      ElMessage.error('无法打开新窗口，请检查浏览器弹窗设置')
      return
    }

    openedShellWindows.value.set(shellWindowKey, shellWindow)
    shellWindow.focus()

    // 监听窗口关闭事件
    const checkClosed = setInterval(() => {
      if (shellWindow!.closed) {
        openedShellWindows.value.delete(shellWindowKey)
        clearInterval(checkClosed)
        // 移除消息监听
        window.removeEventListener('message', handleShellWindowMessage)
      }
    }, 1000)

    // 监听来自shell窗口的消息
    const handleShellWindowMessage = (event: MessageEvent) => {
      if (event.source !== shellWindow) return

      switch (event.data.type) {
        case 'SHELL_WINDOW_READY':
          // 第一个窗口准备完成，开始添加其他tab
          console.log('Shell窗口已准备完成，开始添加其他tab')
          addRemainingTabs()
          break

        case 'TAB_CONNECTION_READY':
          // 某个tab连接已建立，发送命令
          const { serverId } = event.data
          console.log(`云主机 ${serverId} 连接已建立，发送命令`)
          shellWindow.postMessage({
            type: 'SEND_COMMAND_TO_TAB',
            data: {
              serverId,
              command: data.command
            }
          }, '*')
          break

        case 'COMMAND_EXECUTION_RESULT':
          // 命令执行结果
          const { serverId: resultServerId, success, error } = event.data
          const server = data.servers.find(s => s.id === resultServerId)
          if (success) {
            console.log(`✓ 命令已成功发送到云主机 ${server?.name || resultServerId}`)
          } else {
            console.error(`✗ 云主机 ${server?.name || resultServerId} 命令执行失败:`, error)
          }
          break
      }
    }

    window.addEventListener('message', handleShellWindowMessage)

    // 添加剩余的tab
    const addRemainingTabs = () => {
      data.servers.slice(1).forEach((server, index) => {
        setTimeout(() => {
          shellWindow.postMessage({
            type: 'ADD_SHELL_TAB',
            data: {
              id: 'host_'+server.instance_id,
              name: server.name,
              host: server.instance.PublicIpAddress || server.instance.PrivateIpAddress,
              port: 22
            }
          }, '*')
        }, index * 100) // 间隔100ms添加，避免并发问题
      })
    }

    // 为第一个云主机发送命令（当连接建立后）
    shellWindow.postMessage({
      type: 'SET_INITIAL_COMMAND',
      data: {
        command: data.command
      }
    }, '*')

    ElMessage.success(`已打开统一窗口，将为 ${data.servers.length} 台云主机创建tab页并执行命令`)
  } else {
    // 复用现有窗口，为所有云主机添加tab
    shellWindow.focus()

    // 监听来自shell窗口的消息（如果还没有监听的话）
    const handleShellWindowMessage = (event: MessageEvent) => {
      if (event.source !== shellWindow) return

      switch (event.data.type) {
        case 'TAB_CONNECTION_READY':
          // 某个tab连接已建立，发送命令
          const { serverId } = event.data
          console.log(`云主机 ${serverId} 连接已建立，发送命令`)
          shellWindow.postMessage({
            type: 'SEND_COMMAND_TO_TAB',
            data: {
              serverId,
              command: data.command
            }
          }, '*')
          break

        case 'COMMAND_EXECUTION_RESULT':
          // 命令执行结果
          const { serverId: resultServerId, success, error } = event.data
          const server = data.servers.find(s => s.id === resultServerId)
          if (success) {
            console.log(`✓ 命令已成功发送到云主机 ${server?.name || resultServerId}`)
          } else {
            console.error(`✗ 云主机 ${server?.name || resultServerId} 命令执行失败:`, error)
          }
          break
      }
    }

    window.addEventListener('message', handleShellWindowMessage)

    // 为所有云主机添加tab
    data.servers.forEach((server, index) => {
      setTimeout(() => {
        shellWindow.postMessage({
          type: 'ADD_SHELL_TAB',
          data: {
            id: 'host_'+server.instance_id,
            name: server.name,
            host: server.instance.PublicIpAddress || server.instance.PrivateIpAddress,
            port: 22,
            command: data.command // 传递要执行的命令
          }
        }, '*')
      }, index * 100) // 间隔100ms添加，避免并发问题
    })

    ElMessage.success(`已复用现有窗口，为 ${data.servers.length} 台云主机添加tab页并执行命令`)
  }
}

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
