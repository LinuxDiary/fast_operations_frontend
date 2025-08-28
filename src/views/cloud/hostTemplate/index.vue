<template>
  <div class="page_client_config cloud-host-container">

    <div class="table_date host-list">
      <div class="host-search">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="标签">
            <TagSelector style="width: 200px" v-model="searchForm.tags" type="cloud_host" />
          </el-form-item>
          <el-form-item label="描述">
            <el-input style="width: 200px" v-model="searchForm.mark" placeholder="请输入备注" clearable @keyup.enter="handleSearchClick"></el-input>
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="create_btn host-actions">
        <el-button id="create-host-btn" type="primary" @click="createClientHandler"
          style="text-align: right;">创建开机模板</el-button>
      </div>
      <div>
        <el-table height="calc(100vh - 300px)" :data="listData" ref="tableRef" row-key="id" v-loading="tableLoading"
          class="host-table">
          <el-table-column prop="id" label="ID" width="180">
            <template #default="{ row }">
              <el-tag style="cursor: pointer;" size="small" @click="handleCopyInstanceId(row.id)"
                title="点击复制实例ID">
                {{ row.id }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="name" label="名称"></el-table-column>
          <el-table-column prop="create_time" label="创建时间">
            <template #default="{ row }">
              <EasyTime :time="row.create_time" />
            </template>
          </el-table-column>
          <el-table-column prop="update_time" label="更新时间">
            <template #default="{ row }">
              <EasyTime :time="row.update_time" />
            </template>
          </el-table-column>
          <el-table-column label="操作" :width="140" fixed="right">
            <template #default="{ row }">
              <div class="host-operation-buttons">
                <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
                <el-button type="danger" plain size="small" @click="deleteClientConfigHandler(row)">删除</el-button>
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
  hostTemplate,
  updateCloudHost,
  updateSecurityGroup,
} from '@/api';
import TagSelector from '@/components/TagSelector/index.vue'
import EasyTime from '@/components/tooltipEasyTime/index.vue'
import editHost from './edit.vue'
import { ElMessage } from 'element-plus';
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
  await hostTemplate.getList({ ...query.value, ...searchForm }).then(res => {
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
const deleteClientConfigHandler = async (row: any) => {
  try {
    // await terminateServer({ instanceIds: [row.instance_id], aws_account_id: row.aws_account_id })
    await hostTemplate.delete(row.id)
    ElMessage.success('删除成功')
    getData();
  } catch {
  }
}

// 创建项目回调
const getCloseCallBack = () => {
  getData()
};




onMounted(async () => {
  getData()
});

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
 * 获取指定服务器的tableShell组件实例
 * @param serverId 服务器ID
 * @returns tableShell组件实例
 */
const getTableShellRef = (serverId: string) => {
  return tableShellRefs.value[serverId];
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
