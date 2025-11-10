<template>
  <div class="page_client_config">
    <div class="table_date">
      <!-- <div style="display: flex;justify-content: space-between;"> -->
      <div class="host-search">
        <el-form :inline="true" :model="query" class="demo-form-inline">
          <el-form-item label="" prop=" all" style="margin-right: 30px">
            <el-checkbox v-model="query.all" @change="getData">全部匹配</el-checkbox>
          </el-form-item>
          <el-form-item label="标签" prop="tag">
            <TagSelector
              width="200px"
              v-model="query.tags"
              placeholder="请选择或输入新标签"
              @change="handleTagChange"
              type="server"
            />
          </el-form-item>
          <el-form-item label="名称">
            <el-input
              style="width: 200px"
              v-model="query.name"
              placeholder="请输入名称"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="create_btn server-actions">
        <el-button id="create-server-btn" type="primary" @click="createClientHandler" style="text-align: right"
          >创建服务器</el-button
        >
        <div class="left_buttons server-batch-actions">
          <el-button
            id="batch-command-btn"
            type="default"
            plain
            @click="handleBatchCommand"
            :disabled="selectedServers.length === 0"
            >批量发送命令</el-button
          >
          <el-button
            id="batch-command-btn"
            type="default"
            plain
            @click="handleBatchTask"
            :disabled="selectedServers.length === 0"
            >批量执行任务</el-button
          >
          <el-button
            id="batch-file-btn"
            type="default"
            plain
            @click="handleBatchFile"
            :disabled="selectedServers.length === 0"
            >批量发送文件</el-button
          >
          <el-button type="danger" :disabled="selectedServers.length === 0" @click="handleBatchDelete"
            >批量删除 ({{ selectedServers.length }})</el-button
          >
          <span v-if="selectedServers.length > 0" class="selected_count"
            >已选择 {{ selectedServers.length }} 台服务器</span
          >
        </div>
      </div>
      <div class="server-filters" style="display: flex"></div>

      <!-- </div> -->
      <div style="height: calc(100vh - 300px); overflow: auto">
        <el-table
          :data="listData"
          ref="tableRef"
          row-key="id"
          v-loading="tableLoading"
          class="server-table"
          @selection-change="handleSelectionChange"
          @expand-change="handleExpandChange"
          @cell-dblclick="updateClientConfigHandler"
        >
          <el-table-column type="selection" width="55"> </el-table-column>
          <!-- <el-table-column type="expand" width="120" label="终端">
            <template #default="{ row }">
              <div style="height: 300px;">

                <tableShell :ref="(el) => setTableShellRef(el, row.id)"></tableShell>
              </div>
            </template>
          </el-table-column> -->
          <el-table-column prop="id" label="ID" width="60" align="center">
            <!-- <template #default="{ row }">
              <el-tag type="primary" @click="handleCopy(row.id)">{{ row.id }}</el-tag>
            </template> -->
          </el-table-column>
          <el-table-column prop="name" label="名称" align="center"></el-table-column>
          <el-table-column prop="ip" label="IP" align="center">
            <template #default="{ row }">
              <el-tag
                style="cursor: pointer"
                size="small"
                @click="handleCopyInstanceId(row.ip)"
                title="点击复制ID"
                type="primary"
                >{{ row.ip }}</el-tag
              >
            </template>
          </el-table-column>
          <el-table-column prop="sshport" label="端口" align="center"></el-table-column>
          <el-table-column prop="tags" label="标签" width="120" align="left">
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
          <el-table-column prop="create_time" label="创建时间" sortable>
            <template #default="{ row }">
              {{ formatDate(row.create_time) }}
            </template>
          </el-table-column>
          <el-table-column prop="update_time" label="更新时间" sortable>
            <template #default="{ row }">
              <!-- {{ new Date(Number(row.updatedAt)).toLocaleString() }} -->
              {{ formatDate(row.update_time) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" :width="360" fixed="right">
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
      <el-pagination
        class="server-pagination"
        style="margin-top: 10px"
        v-model:currentPage="query.page"
        v-model:page-size="query.size"
        :total="total"
        background
        layout="->,total, sizes, prev, pager, next, jumper"
        :page-sizes="[10, 20, 30, 100]"
        @change="getData"
      />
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
  <BatchCommandDialog
    v-model="commandDialogVisible"
    :selected-servers="selectedServers"
    @send-command="handleSendCommand"
  />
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
import { formatDate } from '@/utils/date';
import Shell from './components/shell.vue';
import BatchCommandDialog from './components/BatchCommandDialog.vue';
import TagSelector from '@/components/TagSelector/index.vue';
import { ref, onMounted, nextTick } from 'vue';
import batchUploadFileDialog from './components/BatchUploadFileDialog.vue';
import editClient from './editClient.vue';
import selectTask from '@/components/selectTask/index.vue';
import { createServerShellManager } from '@/utils/shellManager';

const handleUploadSuccess = (): void => {
  uploadDialogVisible.value = false;
  getData();
};
import { cloneServer, getProjectList, getServerList, host, updateServer } from '@/api';
import { ElMessage, ElMessageBox } from 'element-plus';

const tableRef = ref();
const tableLoading = ref(false);

// 管理tableShell组件的动态ref
const tableShellRefs = ref<Record<string, any>>({});

/**
 * 设置tableShell组件的ref
 * @param el 组件实例
 * @param serverId 服务器ID
 */
const setTableShellRef = (el: any, serverId: string): void => {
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
const getTableShellRef = (serverId: string): any => {
  return tableShellRefs.value[serverId];
};

/**
 * 处理表格展开变化事件
 * @param row 当前行数据
 * @param expandedRows 所有展开的行
 */
const handleExpandChange = (row: any, expandedRows: any[]): void => {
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
  all: false,
  page: 1,
  size: 20,
});
const editClientConfigRef = ref();

const listData = ref<any[]>([]);
const total = ref(0);

//默认查询
const getData = (): void => {
  getList();
};
const configList = ref<any[]>([]);
const getConfigData = async (): Promise<void> => {
  const res = await getProjectList({ page: 1, size: 999 });
  configList.value = res.data;
};
const getList = async (): Promise<void> => {
  tableLoading.value = true;
  await getServerList({ ...query.value }).then(res => {
    listData.value = res.list;
    total.value = res.total;
  });
  tableLoading.value = false;
};
const uploadDialogVisible = ref(false);
//创建项目
const createClientHandler = (): void => {
  editClientConfigRef.value.open();
};
//修改项目服务器
const updateClientConfigHandler = (row: any): void => {
  editClientConfigRef.value.open(row);
};
// 创建项目回调
const getCloseCallBack = (): void => {
  getData();
};
const handleDelete = async (key: string) => {
  ElMessageBox.confirm('确认删除该服务器吗？', '删除服务器', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    await host.delete(key);
    getData();
  });
};
// 多选相关状态
const selectedServers = ref<any[]>([]);
const commandDialogVisible = ref(false);

// 标签相关状态
const tabDilogVisible = ref(false);
const tags = ref<string[]>([]);
const tagFormRef = ref();

const handleCloneClick = (row: any): void => {
  ElMessageBox.confirm('确认克隆该服务器吗？', '克隆服务器', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      // 克隆逻辑
      const res = await cloneServer(row.id);
      if (res) {
        ElMessage.success('服务器克隆成功');
        getData();
      } else {
        // ElMessage.error('项目克隆失败');
      }
    })
    .catch(() => {
      // 用户取消操作
    });
};

// 批量删除处理
const handleBatchDelete = () => {
  if (selectedServers.value.length === 0) {
    ElMessage.warning('请先选择要删除的服务器');
    return;
  }
  ElMessageBox.confirm(`确定要删除选中的 ${selectedServers.value.length} 台服务器吗？`, '批量删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        // 使用Promise.all并发删除多个服务器
        await Promise.all(selectedServers.value.map(server => host.delete(server.id)));
        ElMessage.success(`成功删除 ${selectedServers.value.length} 台服务器`);
        // 清空选择
        selectedServers.value = [];
        tableRef.value?.clearSelection();
        // 刷新列表
        getData();
      } catch (error) {
        console.error('批量删除失败:', error);
        ElMessage.error('批量删除失败，请重试');
      }
    })
    .catch(() => {
      ElMessage.info('已取消删除');
    });
};

// 获取可用标签列表（按最近使用排序）
/**
 * 处理标签变化事件
 * @param values 选中的标签值数组
 */
const handleTagChange = (values: string[]): void => {
  console.log('标签已更改:', values);
  nextTick(() => {
    console.log(query.value);
    getData();
  });
};
const handleSearchClick = (): void => {
  query.value.page = 1; // 搜索时重置到第一页
  getData();
};
const handleResetClick = (): void => {
  query.value = {
    tags: [],
    name: '',
    all: false,
    page: 1,
    size: 20,
  };
  getData();
};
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
      tags: tags.value,
    });
  }
  // 这里可以调用API保存标签到服务器
  console.log('保存标签:', tags.value);
  ElMessage.success('标签保存成功');
  tabDilogVisible.value = false;
  tags.value = [];
  getData();
};

/**
 * 处理表格多选变化
 * @param selection 选中的行数据
 */
const handleSelectionChange = (selection: any[]): void => {
  selectedServers.value = selection;
};

/**
 * 打开批量发送命令弹窗
 */
const handleBatchCommand = (): void => {
  if (selectedServers.value.length === 0) {
    ElMessage.warning('请先选择要发送命令的服务器');
    return;
  }
  commandDialogVisible.value = true;
};
const handleBatchTask = (): void => {
  if (selectedServers.value.length === 0) {
    ElMessage.warning('请先选择要执行任务的服务器');
    return;
  }
  taskDialogVisible.value = true;
};
const taskDialogVisible = ref(false);
const taskData = ref({
  task_id: '',
});
const handleTaskSubmit = async () => {
  if (!taskData.value.task_id) {
    ElMessage.warning('请选择任务');
    return;
  }
  try {
    const res = await host.runTask({
      hostIds: selectedServers.value.map(item => item.id),
      taskId: taskData.value.task_id,
    });
    ElMessage.success('任务执行成功');
    taskDialogVisible.value = false;
  } catch (error) {
    // ElMessage.error('任务执行失败')
  }
};
/**
 * 发送命令到选中的服务器
 * @param data 包含服务器列表和命令内容的对象
 */
const handleSendCommand = async (data: { servers: any[]; command: string }) => {
  // 转换为标准的BatchCommandData格式
  const batchCommandData: BatchCommandData = {
    servers: data.servers.map(server => ({
      id: server.id,
      name: server.name,
      ip: server.ip,
      sshport: server.sshport,
    })),
    command: data.command,
  };

  // 使用shell管理器处理批量命令
  await shellManager.handleSendCommand(batchCommandData);
};

onMounted(async () => {
  getData();
  getConfigData();
});

const shellRef = ref<any>(null);
// 创建服务器Shell管理器
const shellManager = createServerShellManager();
// 用于管理多个shell tab的状态
const shellTabs = ref<Array<{ id: string; name: string; host: string; port: string; active: boolean }>>([]);
const activeShellTab = ref<string>('');

const handleShell = (row: any): void => {
  // 转换为标准的ServerInfo格式
  const serverInfo: ServerInfo = {
    id: row.id,
    name: row.name,
    ip: row.ip,
    sshport: row.sshport,
    username: row.username, // 添加username字段
  };

  // 使用shell管理器处理
  shellManager.handleShell(serverInfo);
};

const currentServer = ref<any>('');
const handleTag = (row: any): void => {
  currentServer.value = row;
  tags.value = row.tags;
  tabDilogVisible.value = true;
};

const handleBatchFile = async (): Promise<void> => {
  if (selectedServers.value.length === 0) {
    ElMessage.error('请选择服务器');
    return;
  }
  uploadDialogVisible.value = true;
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
