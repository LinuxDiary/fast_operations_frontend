<template>
  <div class="page_client_config">

    <div class="table_date">
      <!-- <div style="display: flex;justify-content: space-between;"> -->
      <div class="host-search">
        <el-form :inline="true" :model="query" class="demo-form-inline">
          <el-form-item label="" prop=" all" style="margin-right: 30px;">
            <el-checkbox v-model="query.all" @change="getData">全部匹配</el-checkbox>
          </el-form-item>
          <el-form-item label="标签" prop="tag">
            <TagSelector width="200px" v-model="query.tags" placeholder="请选择或输入新标签" @change="handleTagChange"
              type="server" />
          </el-form-item>
          <el-form-item label="名称">
            <el-input style="width: 200px" v-model="query.name" placeholder="请输入名称" clearable
              @keyup.enter="handleSearchClick"></el-input>
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="create_btn server-actions">
        <el-button id="create-server-btn" type="primary" @click="createClientHandler"
          style="text-align: right;">创建服务器</el-button>
        <div class="left_buttons server-batch-actions">
          <el-button id="batch-command-btn" type="default" plain @click="handleBatchCommand"
            :disabled="selectedServers.length === 0">批量发送命令</el-button>
          <el-button id="batch-command-btn" type="default" plain @click="handleBatchTask"
            :disabled="selectedServers.length === 0">批量执行任务</el-button>
          <el-button id="batch-file-btn" type="default" plain @click="handleBatchFile"
            :disabled="selectedServers.length === 0">批量发送文件</el-button>
          <span v-if="selectedServers.length > 0" class="selected_count">已选择 {{ selectedServers.length }} 台服务器</span>
        </div>
      </div>
      <div class="server-filters" style="display: flex;">

      </div>

      <!-- </div> -->
      <div style="height: calc(100vh - 250px);overflow: auto;">


        <el-table :data="listData" ref="tableRef" row-key="id" v-loading="tableLoading" class="server-table"
          @selection-change="handleSelectionChange" @expand-change="handleExpandChange"
          @cell-dblclick="updateClientConfigHandler">
          <el-table-column type="selection" width="55">
          </el-table-column>
          <!-- <el-table-column type="expand" width="120" label="终端">
            <template #default="{ row }">
              <div style="height: 300px;">

                <tableShell :ref="(el) => setTableShellRef(el, row.id)"></tableShell>
              </div>
            </template>
          </el-table-column> -->
          <el-table-column prop="id" label="ID" align="center">
            <!-- <template #default="{ row }">
              <el-tag type="primary" @click="handleCopy(row.id)">{{ row.id }}</el-tag>
            </template> -->
          </el-table-column>
          <el-table-column prop="name" label="名称" align="center"></el-table-column>
          <el-table-column prop="ip" label="IP" align="center"></el-table-column>
          <el-table-column prop="sshport" label="端口" align="center"></el-table-column>
          <el-table-column prop="tags" label="标签" align="left">
            <template #default="{ row }">
              <el-tag v-for="(tag, index) in row.tags" effect="light" :key="tag" type="primary" size="small">
                {{ tag }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="type" label="类型" align="center">
            <template #default="{ row }">
              {{ row.type === 0 ? '主机' : '集群' }}
            </template>
          </el-table-column>
          <el-table-column prop="remark" label="描述" align="center"></el-table-column>
          <el-table-column label="操作" :width="440" fixed="right">
            <template #default="{ row }">
              <div class="server-operation-buttons">
                <el-button type="danger" plain size="small" @click="handleDelete(row.id)">删除</el-button>
                <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
                <el-button type="default" size="small" plain @click="handleCloneClick(row)">克隆</el-button>

                <!-- <el-button type="primary" plain size="small" @click="handleUpload(row)">上传密钥</el-button> -->
                <el-button type="default" plain size="small" @click="handleShell(row)">Shell</el-button>
                <el-button type="default" plain size="small" @click="handleTag(row)">打标签</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页器 -->
      <!-- <el-pagination style="margin-top: 10px;" v-model:currentPage="query.page" v-model:page-size="query.size"
        :total="total" background layout="->,total, sizes, prev, pager, next, jumper" :page-sizes="[100, 200, 300, 500]"
        @change="getData" /> -->
    </div>
  </div>
  <el-dialog v-model="tabDilogVisible" title="打标签" width="500px">
    <el-form ref="tagFormRef" label-width="100px">
      <el-form-item label="标签" prop="tag">
        <TagSelector v-model="tags" placeholder="请选择或输入新标签" type="server" />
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
  <batchUploadFileDialog v-model="uploadDialogVisible" :related-id="selectedServers" @success="handleUploadSuccess" />
  <Shell ref="shellRef" />
  <el-dialog v-model="taskDialogVisible" title="批量执行任务" width="500px">
    <el-form :model="taskData" ref="formRef" label-width="120px">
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
</template>
<script setup lang="ts">
import Shell from './components/shell.vue'
import BatchCommandDialog from './components/BatchCommandDialog.vue'
import TagSelector from '@/components/TagSelector/index.vue'
import { ref, onMounted, nextTick } from 'vue';
import batchUploadFileDialog from './components/BatchUploadFileDialog.vue';
import editClient from './editClient.vue';
import selectTask from '@/components/selectTask/index.vue'

const handleUploadSuccess = () => {
  uploadDialogVisible.value = false
  getData()
}
import {
  cloneServer,
  deleteServer,
  getProjectList,
  getServerList,
  host,
  updateServer
} from '@/api';
import { ElMessage, ElMessageBox } from 'element-plus';

import tableShell from './components/tableShell.vue';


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

const query = ref({
  tags: [],
  name: '',
  all: false
})
const editClientConfigRef = ref();

const listData = ref<any>([]);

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
const handleDelete = async (key: string) => {
  ElMessageBox.confirm('确认删除该服务器吗？', '删除服务器', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    await host.delete(key)
    getData();
  });
};
// 多选相关状态
const selectedServers = ref<any[]>([])
const commandDialogVisible = ref(false)

// 标签相关状态
const tabDilogVisible = ref(false)
const tags = ref<string[]>([])
const tagFormRef = ref()

const handleCloneClick = (row: any) => {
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
const handleSearchClick = () => {

  getData()
}
const handleResetClick = () => {
  query.value = {
    tags: [],
    name: '',
    all: false
  }
  getData()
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
const handleBatchTask = () => {
  if (selectedServers.value.length === 0) {
    ElMessage.warning('请先选择要执行任务的服务器')
    return
  }
  taskDialogVisible.value = true
}
const taskDialogVisible = ref(false)
const taskData = ref({
  task_id: ''
})
const handleTaskSubmit = async () => {
  if (!taskData.value.task_id) {
    ElMessage.warning('请选择任务');
    return;
  }
  try {
    const res = await host.runTask({
      hostIds: selectedServers.value.map(item => item.id),
      taskId: taskData.value.task_id
    })
    ElMessage.success('任务执行成功')
    taskDialogVisible.value = false
  } catch (error) {
    // ElMessage.error('任务执行失败')
  }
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
    const isElectron = window.__IS_ELECTRON__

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
      console.log(`✓ 命令已成功发送到服务器 ${server?.name || resultData.serverId}`)
    } else {
      commandResults.value.failed++
      console.error(`✗ 服务器 ${server?.name || resultData.serverId} 命令执行失败:`, resultData.error)
    }

    // 检查是否所有命令都已完成
    if (commandResults.value.completed === commandResults.value.total) {
      const { success, failed } = commandResults.value
      if (success > 0 && failed === 0) {
        ElMessage.success(`命令已成功发送到 ${success} 台服务器`)
      } else if (success > 0 && failed > 0) {
        ElMessage.warning(`命令发送完成：成功 ${success} 台，失败 ${failed} 台`)
      } else {
        ElMessage.error(`命令发送失败，请检查服务器连接状态`)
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

  // 为每个服务器打开独立的Electron窗口
  data.servers.forEach(server => {
    (window as any).electronAPI.openShellWindow({
      serverId: "server_" + server.id,
      serverName: server.name,
      host: server.ip,
      port: server.sshport,
      command: data.command, // 传递要执行的命令
      url: `#/shell?serverId=server_${server.id}&serverName=${encodeURIComponent(server.name)}&host=${server.ip}&port=${server.sshport}`
    })
  })

  ElMessage.success(`已为 ${data.servers.length} 台服务器打开独立窗口并发送命令`)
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
     const shellUrl = `#/shell?mode=multi&serverId=server_${firstServer.id}&serverName=${encodeURIComponent(firstServer.name)}&host=${firstServer.ip}&port=${firstServer.sshport}`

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
           console.log(`服务器 ${serverId} 连接已建立，发送命令`)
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
             console.log(`✓ 命令已成功发送到服务器 ${server?.name || resultServerId}`)
           } else {
             console.error(`✗ 服务器 ${server?.name || resultServerId} 命令执行失败:`, error)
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
               id: 'server_'+server.id,
               name: server.name,
               host: server.ip,
               port: server.sshport
             }
           }, '*')
         }, index * 100) // 间隔100ms添加，避免并发问题
       })
     }

     // 为第一个服务器发送命令（当连接建立后）
     shellWindow.postMessage({
       type: 'SET_INITIAL_COMMAND',
       data: {
         command: data.command
       }
     }, '*')

     ElMessage.success(`已打开统一窗口，将为 ${data.servers.length} 台服务器创建tab页并执行命令`)
   } else {
     // 复用现有窗口，为所有服务器添加tab
     shellWindow.focus()

     // 监听来自shell窗口的消息（如果还没有监听的话）
     const handleShellWindowMessage = (event: MessageEvent) => {
       if (event.source !== shellWindow) return

       switch (event.data.type) {
         case 'TAB_CONNECTION_READY':
           // 某个tab连接已建立，发送命令
           const { serverId } = event.data
           console.log(`服务器 ${serverId} 连接已建立，发送命令`)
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
             console.log(`✓ 命令已成功发送到服务器 ${server?.name || resultServerId}`)
           } else {
             console.error(`✗ 服务器 ${server?.name || resultServerId} 命令执行失败:`, error)
           }
           break
       }
     }

     window.addEventListener('message', handleShellWindowMessage)

     // 为所有服务器添加tab
     data.servers.forEach((server, index) => {
       setTimeout(() => {
         shellWindow.postMessage({
           type: 'ADD_SHELL_TAB',
           data: {
             id: 'server_'+server.id,
             name: server.name,
             host: server.ip,
             port: server.sshport,
             command: data.command // 传递要执行的命令
           }
         }, '*')
       }, index * 100) // 间隔100ms添加，避免并发问题
     })

     ElMessage.success(`已复用现有窗口，为 ${data.servers.length} 台服务器添加tab页并执行命令`)
   }
 }

onMounted(async () => {
  getData()
  getConfigData()
});


const shellRef = ref<any>(null)
// 用于存储已打开的shell窗口（仅在web环境下使用）
const openedShellWindows = ref<Map<string, Window>>(new Map())
// 用于管理多个shell tab的状态
const shellTabs = ref<Array<{id: string, name: string, host: string, port: string, active: boolean}>>([])
const activeShellTab = ref<string>('')

const handleShell = (row: any) => {
  // 检测是否在Electron环境
  const isElectron = !!(window as any).electronAPI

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
      if (data.serverId === ("server_" + row.id)) {
        // ElMessage.success(`已聚焦到现有的SSH终端: ${data.serverName}`)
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
      serverId: "server_" + row.id,
      serverName: row.name,
      host: row.ip,
      port: row.sshport,
      url: `#/shell?serverId=server_${row.id}&serverName=${encodeURIComponent(row.name)}&host=${row.ip}&port=${row.sshport}`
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
    const shellUrl = `#/shell?mode=multi&serverId=server_${row.id}&serverName=${encodeURIComponent(row.name)}&host=${row.ip}&port=${row.sshport}`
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
        console.log(22)
    // 窗口已存在，通过postMessage发送新tab信息
    shellWindow.postMessage({
      type: 'ADD_SHELL_TAB',
      data: {
        id: "server_" + row.id,
        name: row.name,
        host: row.host,
        port: row.port
      }
    }, '*')
    shellWindow.focus()
  }
}
const currentServer = ref<any>('')
const handleTag = (row: any) => {
  currentServer.value = row
  tags.value = row.tags
  tabDilogVisible.value = true
}


const handleBatchFile = async () => {
  if (selectedServers.value.length === 0) {
    ElMessage.error('请选择服务器')
    return
  }
  uploadDialogVisible.value = true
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
  // display: flex;
  // flex-wrap: wrap;
  // align-items: center;
  // gap: 6px 6px;
  // max-width: 200px;
  // line-height: 1.2;
}
</style>
