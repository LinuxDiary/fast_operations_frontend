<template>
  <div class="page_client_config">

    <div class="table_date">
      <div style="display: flex;justify-content: space-between;">
        <div class="create_btn server-actions">
          <el-button id="create-server-btn" type="primary" @click="createClientHandler"
            style="text-align: right;">创建服务器</el-button>
          <div class="left_buttons server-batch-actions">
            <el-button id="batch-command-btn" type="default" plain @click="handleOpenBatchCommandDialog"
              :disabled="serverManage.selectedServers.length === 0">批量发送命令</el-button>
            <el-button id="batch-file-btn" type="default" plain @click="handleBatchFile"
              :disabled="serverManage.selectedServers.length === 0">批量发送文件</el-button>
            <span v-if="serverManage.selectedServers.length > 0" class="selected_count">已选择 {{
              serverManage.selectedServers.length }} 台服务器</span>
          </div>
        </div>
        <div class="server-filters" style="display: flex;">
          <el-form-item label="" prop=" all" style="margin-right: 30px;">
            <el-checkbox v-model="serverManage.query.all" @change="getData">全部匹配</el-checkbox>
          </el-form-item>
          <el-form-item label="标签" prop="tag">
            <TagSelector width="200px" v-model="serverManage.query.tags" placeholder="请选择或输入新标签"
              @change="(e)=>serverManage.handleTagChange(e)">
            </TagSelector>
          </el-form-item>
        </div>

      </div>
      <div style="height: calc(100vh - 250px);overflow: auto;">


        <el-table :data="serverManage.tableList" ref="tableRef" row-key="id" v-loading="serverManage.tableLoading"
          class="server-table" @selection-change="handleSelectionChange" @expand-change="handleExpandChange">
          <el-table-column type="selection" width="55"> </el-table-column>
          <el-table-column type="expand" width="120" label="终端">
            <template #default="{ row }">
              <div style="height: 300px;">

                <tableShell :ref="(el) => setTableShellRef(el, row.id)"></tableShell>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="id" label="ID" align="center">
            <!-- <template #default="{ row }">
              <el-tag type="primary" @click="handleCopy(row.id)">{{ row.id }}</el-tag>
            </template> -->
          </el-table-column>
          <el-table-column prop="name" label="名称" align="center"></el-table-column>
          <el-table-column prop="ip" label="IP" align="center"></el-table-column>
          <el-table-column prop="sshport" label="端口" align="center"></el-table-column>
          <el-table-column prop="tags" label="标签" align="center">
            <template #default="{ row }">
              <div class="tags-container">
                <el-tag v-for="(tag, index) in row.tags" effect="light" :key="tag" type="primary" size="small"
                  :style="{ marginRight: index < row.tags.length - 1 ? '6px' : '0', marginBottom: '4px' }">
                  {{ tag }}
                </el-tag>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="type" label="类型" align="center">
            <template #default="{ row }">
              {{ row.type === 0 ? '主机' : '集群' }}
            </template>
          </el-table-column>
          <el-table-column prop="remark" label="备注" align="center"></el-table-column>
          <el-table-column label="操作" :width="440" fixed="right">
            <template #default="{ row }">
              <div class="server-operation-buttons">
                <el-popconfirm title="你确定要删除吗?" @confirm="handleDeleteServer(row.id)">
                  <template #reference>
                    <el-button type="danger" plain size="small">删除</el-button>
                  </template>
                </el-popconfirm>
                <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
                <el-button type="default" size="small" plain @click="handleCloneClick(row)">克隆</el-button>
                <el-button type="default" plain size="small" @click="handleShell(row)">Shell</el-button>
                <el-button type="default" plain size="small" @click="handleOpenTagDialog(row)">打标签</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
  </div>
  <el-dialog v-model="serverManage.tabDialogVisible" title="打标签" width="500px">
    <el-form ref="tagFormRef" label-width="100px">
      <el-form-item label="标签" prop="tag">
        <TagSelector v-model="serverManage.tags" placeholder="请选择或输入新标签">
        </TagSelector>

      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="" @click="serverManage.tabDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleSaveTag">保存</el-button>
    </template>
  </el-dialog>
  <!-- 批量发送命令弹窗 -->
  <BatchCommandDialog v-model="serverManage.commandDialogVisible" :selected-servers="serverManage.selectedServers"
    @send-command="handleSendCommand" />
  <!-- 创建项目 -->
  <editClient ref="editClientConfigRef" @close="getCloseCallBack" />
  <batchUploadFileDialog v-model="serverManage.uploadDialogVisible" :related-id="serverManage.selectedServers"
    @success="handleUploadSuccess" />
  <Shell ref="shellRef" />
</template>
<script setup lang="ts">
import Shell from './components/shell.vue'
import BatchCommandDialog from './components/BatchCommandDialog.vue'
import TagSelector from '@/components/TagSelector/index.vue'
import { ref, reactive, onMounted,  nextTick } from 'vue';
import batchUploadFileDialog from './components/BatchUploadFileDialog.vue';
import editClient from './editClient.vue';
import { Server } from '@/business/server/server';

import tableShell from './components/tableShell.vue';


// 创建服务器业务实例
const serverManage = reactive(new Server());

const tableRef = ref();

const handleUploadSuccess = () => {
  serverManage.uploadDialogVisible = false
  getData()
}

/**
 * 设置tableShell组件的ref
 * @param el 组件实例
 * @param serverId 服务器ID
 */
const setTableShellRef = (el: any, serverId: string) => {
  serverManage.setTableShellRef(el, serverId);
};

/**
 * 获取指定服务器的tableShell组件实例
 * @param serverId 服务器ID
 * @returns tableShell组件实例
 */
const getTableShellRef = (serverId: string) => {
  return serverManage.getTableShellRef(serverId);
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

const editClientConfigRef = ref();

//默认查询
const getData = () => {
  serverManage.getList();
};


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

const tagFormRef = ref()



/**
 * 发送命令到选中的服务器
 * @param data 包含服务器列表和命令内容的对象
 */
const handleSendCommand = async (data: { servers: any[], command: string }) => {
  await serverManage.handleSendCommand(data, tableRef.value)
}

onMounted(async () => {
  serverManage.init();
});


const shellRef = ref<any>(null)
const handleShell = (row: any) => {
  shellRef.value?.open(row)
}

const handleSaveTag = () => {
  serverManage.saveTag()
}

const handleDeleteServer = (id: string) => {
  serverManage.deleteServer(id)
}

const handleCloneClick = (row: any) => {
  serverManage.handleCloneClick(row)
}

const handleOpenTagDialog = (row: any) => {
  serverManage.openTagDialog(row)
}

const handleOpenBatchCommandDialog = () => {
  serverManage.openBatchCommandDialog()
}
const handleSelectionChange = (selection: any[]) => {
  // serverManage.selectedServers = selection
  serverManage.handleSelectionChange(selection)
}

const handleBatchFile = async () => {
  serverManage.openBatchFileDialog();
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
