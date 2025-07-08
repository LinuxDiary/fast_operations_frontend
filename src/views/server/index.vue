<template>
  <div class="page_client_config">

    <div class="table_date">
      <div>
        <el-form inline>
          <el-form-item label="标签" prop="tag">
            <TagSelector width="200px" v-model="query.tags" placeholder="请选择或输入新标签" @change="handleTagChange">
            </TagSelector>
          </el-form-item>
          <el-form-item label="" prop="all">
            <el-checkbox v-model="query.all" @change="getData">全部匹配</el-checkbox>
          </el-form-item>

        </el-form>
      </div>
      <div class="create_btn">
        <el-button type="primary" @click="createClientHandler" style="text-align: right;">创建服务器</el-button>
        <div class="left_buttons">
          <el-button type="success" @click="handleBatchCommand"
            :disabled="selectedServers.length === 0">批量发送命令</el-button>
          <el-button type="success" @click="handleBatchFile" :disabled="selectedServers.length === 0">批量发送文件</el-button>
          <span v-if="selectedServers.length > 0" class="selected_count">已选择 {{ selectedServers.length }} 台服务器</span>
        </div>
      </div>
      <el-table border style="height: calc(100vh - 250px);" :data="listData" ref="tableRef" row-key="id"
        v-loading="tableLoading" @selection-change="handleSelectionChange" @expand-change="handleExpandChange">
        <el-table-column type="selection" width="55"></el-table-column>
        <el-table-column type="expand" width="120" label="终端">
          <template #default="{ row }">
            <div style="height: 300px;">

              <tableShell :ref="(el) => setTableShellRef(el, row.id)"></tableShell>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="id" label="ID">
          <!-- <template #default="{ row }">
            <el-tag type="primary" @click="handleCopy(row.id)">{{ row.id }}</el-tag>
          </template> -->
        </el-table-column>
        <el-table-column prop="name" label="名称"></el-table-column>
        <el-table-column prop="ip" label="IP"></el-table-column>
        <el-table-column prop="sshport" label="端口"></el-table-column>
        <el-table-column prop="tags" label="标签">
          <template #default="{ row }">
            <div class="tags-container">
              <el-tag v-for="(tag, index) in row.tags" :key="tag" type="primary" size="small"
                :style="{ marginRight: index < row.tags.length - 1 ? '6px' : '0', marginBottom: '4px' }">
                {{ tag }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型">
          <template #default="{ row }">
            {{ row.type === 0 ? '主机' : '集群' }}
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注"></el-table-column>
        <el-table-column label="操作" :width="440" fixed="right">
          <template #default="{ row }">
            <el-popconfirm title="你确定要删除吗?" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button type="primary" size="small">删除</el-button>
              </template>
            </el-popconfirm>
            <el-button type="primary" size="small" plain @click="handleCloneClick(row)">克隆</el-button>

            <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
            <!-- <el-button type="primary" plain size="small" @click="handleUpload(row)">上传密钥</el-button> -->
            <el-button type="primary" plain size="small" @click="handleShell(row)">Shell</el-button>
            <el-button type="primary" plain size="small" @click="handleTag(row)">打标签</el-button>
          </template>
        </el-table-column>
      </el-table>
      <!-- 分页器 -->
      <!-- <el-pagination style="margin-top: 10px;" v-model:currentPage="query.page" v-model:page-size="query.size"
        :total="total" background layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[100, 200, 300, 500]"
        @change="getData" /> -->
    </div>
  </div>
  <el-dialog v-model="runDialogVisible" title="请选择要执行的脚本" width="500px">
    <el-form ref="runFormRef" label-width="100px">
      <el-form-item label="脚本内容" prop="scriptContent">
        <el-select v-model="scriptContent" placeholder="请选择脚本">
          <el-option v-for="item in selectConfigList" :key="item.id" :label="item.name" :value="item.id"></el-option>
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="" @click="runDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleRunConfrim">执行</el-button>
    </template>
  </el-dialog>
  <el-dialog v-model="tabDilogVisible" title="打标签" width="500px">
    <el-form ref="tagFormRef" label-width="100px">
      <el-form-item label="标签" prop="tag">
        <TagSelector v-model="tags" placeholder="请选择或输入新标签">
        </TagSelector>

      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="" @click="tabDilogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleSaveTag">保存</el-button>
    </template>
  </el-dialog>
  <!-- 批量发送命令弹窗 -->
  <BatchCommandDialog v-model="commandDialogVisible" :selected-servers="selectedServers"
    @send-command="handleSendCommand" />
  <!-- 创建项目 -->
  <editClient ref="editClientConfigRef" @close="getCloseCallBack" />
  <!-- <UploadDialog v-model="uploadDialogVisible" :related-id="currentCheckId" /> -->
  <batchUploadFileDialog v-model="uploadDialogVisible" :related-id="selectedServers" @success="handleUploadSuccess"/>
  <Shell ref="shellRef" />
</template>
<script setup lang="ts">
import UploadDialog from './components/UploadDialog.vue';
import Shell from './components/shell.vue'
import BatchCommandDialog from './components/BatchCommandDialog.vue'
import TagSelector from '@/components/TagSelector/index.vue'
import { ref, reactive, onMounted, onUnmounted, watch, computed, nextTick } from 'vue';
import batchUploadFileDialog from './components/BatchUploadFileDialog.vue';
import editClient from './editClient.vue';
const handleUploadSuccess = () => {
  uploadDialogVisible.value = false
  getData()
}
import {
  cloneServer,
  deleteServer,
  getProjectList,
  getServerList,
  runScript,
  updateServer
} from '@/api';
import { useClipboard, useWebSocket } from '@vueuse/core'
import { ElMessage, ElMessageBox } from 'element-plus';
import { useTagsStore } from '@/stores/tags';

import tableShell from './components/tableShell.vue';

// 初始化stores
const tagsStore = useTagsStore();

const tableRef = ref();
const tableLoading = ref(false);

// 管理tableShell组件的动态ref
const tableShellRefs = ref<Record<string, any>>({});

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
  // 检查当前行是否被展开
  const isExpanded = expandedRows.some(expandedRow => expandedRow.id === row.id);

  if (isExpanded) {
    // 行被展开，延迟调用tableShell的open方法
    // 使用nextTick确保组件已经渲染完成
    nextTick(() => {
      const shellRef = getTableShellRef(row.id);
      if (shellRef && typeof shellRef.open === 'function') {
        shellRef.open(row);
      }
    });
  }
};

const { copy } = useClipboard({ legacy: true });    // 复制
const total = ref(0);
const query = ref({
  tags: [],
  all: false
})
const editClientConfigRef = ref();

const listData = ref<any>([]);

const previewComponentRef = ref();

const copyClientRef = ref();
//默认查询
const getData = () => {
  getList()
};
const configList = ref<any>([])
const getConfigData = async () => {
  const res = await getProjectList({ page: 1, size: 999 })
  configList.value = res.data
}
const getList = async () => {
  tableLoading.value = true;
  await getServerList({ ...query.value }).then(res => {
    listData.value = res.list;
  })
  tableLoading.value = false;
}
const uploadDialogVisible = ref(false)
//创建项目
const createClientHandler = () => {
  editClientConfigRef.value.open()
};
//修改项目服务器
const updateClientConfigHandler = (row: any) => {
  editClientConfigRef.value.open(row)

};
// 创建项目回调
const getCloseCallBack = () => {
  getData()
};
const selectConfigList = computed(() => {
  return configList.value.filter((filter: { id: any; }) => {

    return serverConfigList.value.findIndex((find: any) => find === filter.id) > -1

  })
})
const runDialogVisible = ref(false)
const scriptContent = ref<any>()
const serverConfigList = ref<any>()
const handleDelete = async (key: string) => {
  await deleteServer(key)
  getData();
};

const currentCheckId = ref()

// 多选相关状态
const selectedServers = ref<any[]>([])
const commandDialogVisible = ref(false)

// 标签相关状态
const tabDilogVisible = ref(false)
const tags = ref<string[]>([])
const tagFormRef = ref()

const handleCloneClick = (row:any) => {
  ElMessageBox.confirm('确认克隆该服务器吗？', '克隆服务器', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    // 克隆逻辑
    const res = await cloneServer(row.id);
    if (res) {
      ElMessage.success('服务器克隆成功');
      getData();
    } else {
      // ElMessage.error('项目克隆失败');
    }
  }).catch(() => {
    // 用户取消操作
  });
}
// 获取可用标签列表（按最近使用排序）
/**
 * 处理标签变化事件
 * @param values 选中的标签值数组
 */
const handleTagChange = (values: string[]) => {
  console.log('标签已更改:', values)
  nextTick(() => {
    console.log(query.value)
    getData()
  })

}


/**
 * 保存标签
 */
const handleSaveTag = async () => {
  // if (tags.value.length === 0) {
  //   ElMessage.warning('请选择或输入标签')
  //   return
  // }
  if (currentServer.value) {
    await updateServer({
      id: currentServer.value.id,
      tags: tags.value
    })
  }
  // 这里可以调用API保存标签到服务器
  console.log('保存标签:', tags.value)
  ElMessage.success('标签保存成功')
  tabDilogVisible.value = false
  tags.value = []
  getData()
}

/**
 * 处理表格多选变化
 * @param selection 选中的行数据
 */
const handleSelectionChange = (selection: any[]) => {
  selectedServers.value = selection
}

/**
 * 打开批量发送命令弹窗
 */
const handleBatchCommand = () => {
  if (selectedServers.value.length === 0) {
    ElMessage.warning('请先选择要发送命令的服务器')
    return
  }
  commandDialogVisible.value = true
}

/**
 * 发送命令到选中的服务器
 * @param data 包含服务器列表和命令内容的对象
 */
const handleSendCommand = async (data: { servers: any[], command: string }) => {
  console.log('批量发送命令:', data)

  if (!data.servers || data.servers.length === 0) {
    ElMessage.warning('请先选择要发送命令的服务器')
    return
  }

  if (!data.command || !data.command.trim()) {
    ElMessage.warning('请输入要发送的命令')
    return
  }

  try {
    let successCount = 0
    let failCount = 0

    // 遍历选中的服务器，先展开行并等待SSH连接建立，然后发送命令
    const promises = data.servers.map(async (server) => {
      try {
        // 先检查服务器行是否已展开
        let shellRef = getTableShellRef(server.id)

        if (!shellRef) {
          // 如果未展开，先展开对应的服务器行
          console.log(`展开服务器 ${server.name} 的终端...`)

          // 使用Element Plus表格的toggleRowExpansion方法展开行
          if (tableRef.value) {
            tableRef.value.toggleRowExpansion(server, true)
          }

          // 等待组件渲染和初始化
          await new Promise(resolve => setTimeout(resolve, 1000))

          // 重新获取shell组件引用
          shellRef = getTableShellRef(server.id)
        }

        if (!shellRef) {
          failCount++
          console.warn(`✗ 服务器 ${server.name} 的终端组件未找到`)
          return
        }

        // 等待SSH连接建立并收到初始消息（最多等待15秒）
        let retryCount = 0
        const maxRetries = 30 // 15秒，每次等待500ms
        let messageCount = 0
        let lastMessageTime = 0

        console.log(`等待服务器 ${server.name} SSH连接建立...`)

        // 监听SSH消息以计算收到的消息数量
        const originalSocket = shellRef.getSocket && shellRef.getSocket()
        let messageHandler = null
        
        if (originalSocket) {
          messageHandler = () => {
            messageCount++
            lastMessageTime = Date.now()
          }
          originalSocket.on('ssh_ready', messageHandler)
          originalSocket.on('ssh_output', messageHandler)
        }

        while (retryCount < maxRetries) {
          // 检查SSH连接状态
          if (shellRef.isSSHConnected && shellRef.isSSHConnected()) {
            console.log(`服务器 ${server.name} SSH已连接，收到 ${messageCount} 条消息`)
            
            // 如果收到了两条或更多消息，立即发送命令
             if (messageCount >= 2) {
               // 清理事件监听器
               if (originalSocket && messageHandler) {
                 originalSocket.off('ssh_ready', messageHandler)
                 originalSocket.off('ssh_output', messageHandler)
               }
               
               const success = shellRef.sendCommand(data.command)
               if (success) {
                 successCount++
                 console.log(`✓ 命令已发送到服务器 ${server.name} (${server.ip}): ${data.command}`)
                 return
               } else {
                 failCount++
                 console.warn(`✗ 发送命令到服务器 ${server.name} 失败`)
                 return
               }
             }
             // 如果只收到一条消息，检查是否已等待足够时间
             else if (messageCount === 1) {
               const timeSinceLastMessage = Date.now() - lastMessageTime
               // 如果距离最后一条消息已超过2秒，则发送命令
               if (timeSinceLastMessage > 2000) {
                 console.log(`服务器 ${server.name} 等待超时，仅收到1条消息，继续发送命令`)
                 
                 // 清理事件监听器
                 if (originalSocket && messageHandler) {
                   originalSocket.off('ssh_ready', messageHandler)
                   originalSocket.off('ssh_output', messageHandler)
                 }
                 
                 const success = shellRef.sendCommand(data.command)
                 if (success) {
                   successCount++
                   console.log(`✓ 命令已发送到服务器 ${server.name} (${server.ip}): ${data.command}`)
                   return
                 } else {
                   failCount++
                   console.warn(`✗ 发送命令到服务器 ${server.name} 失败`)
                   return
                 }
               }
             }
          }

          // 等待500ms后重试
          await new Promise(resolve => setTimeout(resolve, 500))
          retryCount++
        }

        // 超时未连接 - 清理事件监听器
        if (originalSocket && messageHandler) {
          originalSocket.off('ssh_ready', messageHandler)
          originalSocket.off('ssh_output', messageHandler)
        }
        
        failCount++
        console.warn(`✗ 服务器 ${server.name} SSH连接超时，无法发送命令`)

      } catch (error) {
        failCount++
        console.error(`✗ 发送命令到服务器 ${server.name} 失败:`, error)
      }
    })

    await Promise.all(promises)

    // 显示执行结果
    if (failCount === 0) {
      ElMessage.success(`命令已成功发送到 ${successCount} 台服务器`)
    } else if (successCount === 0) {
      ElMessage.error(`所有 ${failCount} 台服务器命令发送失败，请确保目标服务器的终端已展开并连接`)
    } else {
      ElMessage.warning(`${successCount} 台成功，${failCount} 台失败。失败的服务器可能终端未展开或未连接`)
    }

  } catch (error) {
    console.error('批量发送命令失败:', error)
    ElMessage.error('批量发送命令失败，请重试')
  }
}

onMounted(async () => {
  getData()
  getConfigData()
});


const handleRunConfrim = async () => {
  if (!scriptContent.value) {
    ElMessage.warning('请选择脚本')
    return
  }
  try {

    runScript({ config_id: scriptContent.value, id: currentCheckId.value })
    ElMessage.success("执行成功");
    runDialogVisible.value = false
  } catch (error) {
    // ElMessage.error("执行失败");
  }
}
const shellRef = ref<any>(null)
const handleShell = (row: any) => {

  shellRef.value?.open(row)
}
const currentServer = ref<any>('')
const handleTag = (row: any) => {
  currentServer.value = row
  tags.value = row.tags
  tabDilogVisible.value = true
}

const searchData = reactive({
  tags: [],
  all: false
})

const handleBatchFile = async () => {
  if (selectedServers.value.length === 0) {
    ElMessage.error('请选择服务器')
    return
  }
  uploadDialogVisible.value=true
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