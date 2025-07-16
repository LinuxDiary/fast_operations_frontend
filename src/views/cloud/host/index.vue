<template>
  <div class="page_client_config cloud-host-container">

    <div class="table_date host-list">
      <div class="create_btn host-actions">
        <el-button id="create-host-btn" type="primary" @click="createClientHandler" style="text-align: right;">创建云主机</el-button>
        <el-button id="batch-command-btn" type="default" plain @click="handleBatchCommand" :disabled="selectedServers.length === 0">
          批量发送命令 ({{ selectedServers.length }})
        </el-button>
      </div>
      <div style="height: calc(100vh - 250px);overflow: auto;">
        <el-table :data="listData" ref="tableRef" row-key="id" v-loading="tableLoading" class="host-table"
          @selection-change="handleSelectionChange" @expand-change="handleExpandChange">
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
          <el-table-column prop="status" label="实例状态">
            <template #default="{ row }">
              {{ getHostStatus(row.status) }}
            </template>
          </el-table-column>
          <el-table-column prop="ssh_user" label="ssh_user"></el-table-column>
          <el-table-column prop="instance_type" label="示例类型"></el-table-column>
          <el-table-column prop="public_dns_name" label="公有IPv4 DNS" show-overflow-tooltip> </el-table-column>
          <el-table-column prop="public_ip_address" label="公有IPv4 地址"></el-table-column>
          <el-table-column prop="key_name" label="密钥名称"></el-table-column>
          <el-table-column prop="launch_time" label="启动时间">
            <template #default="{ row }">
              {{ row.launch_time === '0' ? '' : formatTime(row.launch_time) }}

            </template>
          </el-table-column>
          <el-table-column label="操作" :width="440" fixed="right">
            <template #default="{ row }">
              <div class="host-operation-buttons">
                <el-popconfirm title="你确定要删除吗?" @confirm="handleDelete(row)">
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
                <el-button type="default" plain size="small" @click="handleRefreshClick(row)">刷新</el-button>
                <el-button type="default" plain size="small" @click="handleShell(row)">Shell</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页器 -->
      <el-pagination class="host-pagination" style="margin-top: 10px;" v-model:currentPage="query.page" v-model:page-size="query.size"
        :total="total" background layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[10, 20, 30, 50]"
        @change="getData" />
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
</template>
<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, watch, computed, nextTick } from 'vue';
import {
  cloneServer,
  deleteServer,
  getCloudHost,
  getProjectList,
  getServerList,
  refreshServer,
  restartServer,
  startServer,
  stopServer,
  terminateServer,
  updateCloudHost,
  updateServer
} from '@/api';
import { formatTime } from '@/utils';
import editHost from './edit.vue'
import Shell from './components/shell.vue'
import tableShell from './components/tableShell.vue'
import BatchCommandDialog from './components/BatchCommandDialog.vue'
import { ElMessage, ElMessageBox } from 'element-plus';
import { fa } from 'element-plus/es/locales.mjs';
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
  await getCloudHost({ ...query.value }).then(res => {
    listData.value = res.list;
  })
  tableLoading.value = false;
}
const uploadDialogVisible = ref(false)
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
const handleDelete = async (row: any) => {
  await terminateServer({ instanceIds: [row.instance_id] })
  getData();
};
// 创建项目回调
const getCloseCallBack = () => {
  getData()
};


const handleCloneClick = (row: any) => {
  ElMessageBox.confirm('确认克隆该主机吗？', '克隆主机', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    // 克隆逻辑
    const res = await cloneServer(row.id);
    if (res) {
      ElMessage.success('主机克隆成功');
      getData();
    } else {
      // ElMessage.error('项目克隆失败');
    }
  }).catch(() => {
    // 用户取消操作
  });
}


const getHostStatus = (status: number) => {
  switch (status) {
    case 0:
      return '启动中';
    case 16:
      return '正在运行';
    case 32:
      return '关闭中';
    case 48:
      return '已终止';
    case 64:
      return '停止中';
    case 80:
      return '已停止';
    default:
      return status;
  }
}
const handleStartClick = async (row: any) => {
  try {
    await startServer({ instanceIds: [row.instance_id] });
    ElMessage.success('命令发送成功');
    getData();
  } catch (error) {
  }
};
const handleStopClick = async (row: any) => {
  try {
    await stopServer({ instanceIds: [row.instance_id] });
    ElMessage.success('命令发送成功');
    getData();
  } catch (error) {
  }
};
const handleRestartClick = async (row: any) => {
  try {
    await restartServer({ instanceIds: [row.instance_id] });
    ElMessage.success('命令发送成功');
    getData();
  } catch (error) {
  }
};
onMounted(async () => {
  getData()
  // getConfigData()
});
const handleRefreshClick = async (row: any) => {
  try {
    await refreshServer(row.instance_id);
    ElMessage.success('刷新成功');
    getData();
  } catch (error) {
  }
}

const handleShell = (row: any) => {
  console.log('打开Shell终端:', row)
  shellRef.value?.open(row)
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

          const onSSHOutput = (data: string) => {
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
    ElMessage.success('实例ID已复制到剪贴板')
  } catch (error) {
    // 降级方案：使用传统的复制方法
    const textArea = document.createElement('textarea')
    textArea.value = instanceId
    document.body.appendChild(textArea)
    textArea.select()
    try {
      document.execCommand('copy')
      ElMessage.success('实例ID已复制到剪贴板')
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
</style>