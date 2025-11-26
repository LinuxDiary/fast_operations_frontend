<template>
  <div class="page_client_config cloud-host-container">
    <div class="table_date host-list">
      <div class="host-search">
        <el-form :inline="true" :model="searchForm" class="demo-form-inline">
          <el-form-item label="名称">
            <el-input
              style="width: 200px"
              v-model="searchForm.name"
              placeholder="请输入名称"
              clearable
              @keyup.enter="handleSearchClick"
            ></el-input>
          </el-form-item>
          <el-form-item label="标签">
            <TagSelector style="width: 200px" v-model="searchForm.tags" type="script" />
          </el-form-item>
          <el-form-item>
            <el-button type="default" @click="handleResetClick">重置</el-button>
            <el-button type="primary" @click="handleSearchClick">搜索</el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="create_btn host-actions">
        <div class="left-actions">
          <el-button id="create-host-btn" type="primary" @click="createScriptHandler"> 创建脚本 </el-button>
          <el-button id="import-host-btn" type="" @click="importScriptHandler">
            导入脚本
            <el-tooltip class="item" effect="dark" content="可以导入单个脚本的json文件或多个脚本的zip文件" placement="top">
              <el-icon><Warning /></el-icon> </el-tooltip
          ></el-button>
        </div>
        <div class="right-actions">
          <el-checkbox v-model="isAllSelected" :indeterminate="isIndeterminate" @change="handleSelectAllChange">
            全选
          </el-checkbox>
          <el-button type="danger" :disabled="selectedIds.length === 0" @click="handleBatchDelete">
            批量删除 ({{ selectedIds.length }})
          </el-button>
          <el-button type="primary" @click="handleBatchExport">批量导出</el-button>
        </div>
      </div>
      <div>
        <el-table
          height="calc(100vh - 300px)"
          :data="listData"
          ref="tableRef"
          row-key="id"
          v-loading="tableLoading"
          class="host-table"
          @cell-dblclick="updateClientConfigHandler"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="55"></el-table-column>
          <el-table-column prop="id" label="id">
            <template #default="{ row }">
              <el-tag style="cursor: pointer" size="small" @click="handleCopyInstanceId(row.id)" title="点击复制实例ID">
                {{ row.id }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="name" label="名称"></el-table-column>
          <el-table-column prop="description" label="描述"></el-table-column>
          <el-table-column prop="script_type" label="脚本类型"></el-table-column>
          <el-table-column prop="version" label="版本"></el-table-column>
          <el-table-column label="标签">
            <template #default="{ row }">
              <div>
                <el-tag v-for="tag in row.tags" :key="tag">
                  {{ tag }}
                </el-tag>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="create_time" label="创建时间" sortable>
            <template #default="{ row }">
              <!-- {{ new Date(Number(row.createdAt)).toLocaleString() }} -->
              {{ formatDate(row.create_time) }}
            </template>
          </el-table-column>
          <el-table-column prop="update_time" label="更新时间" sortable>
            <template #default="{ row }">
              <!-- {{ new Date(Number(row.updatedAt)).toLocaleString() }} -->
              {{ formatDate(row.update_time) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" :width="210" fixed="right">
            <template #default="{ row }">
              <div class="host-operation-buttons">
                <el-button type="primary" plain size="small" @click="updateClientConfigHandler(row)">修改</el-button>
                <el-button type="danger" plain size="small" @click="handleDeleteClick(row)">删除</el-button>
                <el-button type="" plain size="small" @click="handleExportClick(row)">导出</el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页器 -->
      <el-pagination
        class="host-pagination"
        style="margin-top: 10px"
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
  <importCodeDialog ref="importCodeDialogRef" @submit="importCodeSubmit" />
  <diffModel ref="diffRef" @confirm="getData" />
</template>
<script setup lang="ts">
import importCodeDialog from '@/components/importCodeDialog/index.vue';

import { formatDate } from '@/utils/date';
import { ref, onMounted, onUnmounted, reactive, computed, useTemplateRef } from 'vue';
import { script } from '@/api';
import TagSelector from '@/components/TagSelector/index.vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { windowCommunication } from '@/utils/windowCommunication';
import { useWindowManagerStore } from '@/stores/windowManager';
import type { Param } from '@/types/indexApi';
import { SourceType } from '@renderer/stores/download';
import diffModel from './components/diffModel.vue';

const windowManagerStore = useWindowManagerStore();
const tableRef = ref();
const tableLoading = ref(false);
const total = ref(0);
const query = ref({
  page: 1,
  size: 10,
});
const editScriptRef = ref();
const listData = ref<any>([]);

// 批量选择相关
const selectedIds = ref<string[]>([]);
const selectedScripts = ref<any[]>([]);

// 全选状态
const isAllSelected = computed({
  get() {
    return listData.value.length > 0 && selectedIds.value.length === listData.value.length;
  },
  set(value: boolean) {
    if (value) {
      selectedIds.value = listData.value.map(item => item.id);
      selectedScripts.value = [...listData.value];
      tableRef.value?.toggleAllSelection();
    } else {
      selectedIds.value = [];
      selectedScripts.value = [];
      tableRef.value?.clearSelection();
    }
  },
});

// 半选状态
const isIndeterminate = computed(() => {
  return selectedIds.value.length > 0 && selectedIds.value.length < listData.value.length;
});

//默认查询
const getData = async () => {
  tableLoading.value = true;
  const params: Param.scriptGetListReq = {
    ...query.value,
    ...searchForm,
  };
  Object.keys(params).forEach(key => {
    if (params[key] === '' || params[key]?.length === 0) {
      delete params[key];
    }
  });
  await script.getList(params).then(res => {
    listData.value = res.list;
    total.value = res.total;
  });
  tableLoading.value = false;
};
//创建项目
const createScriptHandler = async () => {
  // 使用新的脚本编辑窗口
  try {
    const result = await windowManagerStore.openDetailWindow({
      windowId: `script-create-${Date.now()}`,
      title: '新增脚本',
      component: 'script-create',
      params: {},
    });

    if (result.success) {
      console.log('脚本创建窗口打开成功');
    } else {
      console.error('脚本创建窗口打开失败:', result.error);
      ElMessage.error('打开脚本创建窗口失败');
    }
  } catch (error) {
    console.error('打开脚本创建窗口异常:', error);
    ElMessage.error('打开脚本创建窗口异常');
    // 降级到原有方式
    editScriptRef.value.open();
  }
};
//修改脚本
const updateClientConfigHandler = async (row: any) => {
  // 使用新的脚本编辑窗口
  try {
    const result = await windowManagerStore.openDetailWindow({
      windowId: `script-edit-${row.id}`,
      title: `编辑脚本 - ${row.name}`,
      component: 'script-edit',
      params: {
        id: row.id,
      },
    });

    if (result.success) {
      console.log('脚本编辑窗口打开成功');
    } else {
      console.error('脚本编辑窗口打开失败:', result.error);
      ElMessage.error('打开脚本编辑窗口失败');
    }
  } catch (error) {
    console.error('打开脚本编辑窗口异常:', error);
    ElMessage.error('打开脚本编辑窗口异常');
    // 降级到原有方式
    editScriptRef.value.open(row);
  }
};
const handleDeleteClick = (row: any) => {
  ElMessageBox.confirm('确定删除吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await script.delete({ ids: [row.id] });
      getData();
    })
    .catch(() => {
      // 取消删除
    });
};

// 处理表格选择变化
const handleSelectionChange = (selection: any[]) => {
  selectedScripts.value = selection;
  selectedIds.value = selection.map(item => item.id);
};

// 处理全选变化
const handleSelectAllChange = (value: boolean) => {
  isAllSelected.value = value;
};

// 批量删除
const handleBatchDelete = async () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要删除的脚本');
    return;
  }

  try {
    await ElMessageBox.confirm(`确定要删除选中的 ${selectedIds.value.length} 个脚本吗？`, '批量删除确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });

    // 使用 Promise.all 并发删除
    await Promise.all(selectedIds.value.map(id => script.delete({ ids: [id] })));

    ElMessage.success(`成功删除 ${selectedIds.value.length} 个脚本`);

    // 清空选择并刷新列表
    selectedIds.value = [];
    selectedScripts.value = [];
    getData();
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量删除失败，请重试');
    }
  }
};
// 创建项目回调
const getCloseCallBack = () => {
  getData();
};

// 窗口通信监听器
let unsubscribeOperationComplete: (() => void) | null = null;

onMounted(async () => {
  getData();

  // 监听脚本操作完成事件
  unsubscribeOperationComplete = windowCommunication.onOperationComplete((operation, success, data) => {
    if (operation === 'script-save' && success) {
      ElMessage.success(data?.operation === 'create' ? '脚本创建成功' : '脚本更新成功');
      getData(); // 刷新脚本列表
    }
  });
});

// 组件卸载时清理监听器
onUnmounted(() => {
  if (unsubscribeOperationComplete) {
    unsubscribeOperationComplete();
  }
});

const rules = {
  ssh_user: [{ required: true, message: '请输入ssh_user', trigger: 'blur' }],
};
const serverData = ref<any>({});
const editDialogVisible = ref(false);

const handleEditSubmit = async () => {
  const params = {
    ssh_user: serverData.value.ssh_user,
    id: serverData.value.id,
  };
  try {
    await updateCloudHost(params);
    editDialogVisible.value = false;
    getData();
  } catch {}
};
const searchForm = reactive({
  name: '',
  remark: '',
  tags: [],
});
const handleSearchClick = () => {
  query.value.page = 1;
  getData();
};
const handleResetClick = () => {
  query.value.page = 1;
  searchForm.name = '';
  searchForm.remark = '';
  searchForm.tags = [];
  getData();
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
const handleBatchExport = async () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请先选择要导出的脚本');
    return;
  }

  try {
    await ElMessageBox.confirm(`确定要导出选中的 ${selectedIds.value.length} 个脚本吗？`, '批量导出确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    const ids = selectedIds.value.map(id => id.toString());
    // 使用 Promise.all 并发导出
    try {
      // 使用WebSocket下载功能
      const filename = `script_${Date.now()}.zip`;
      const downloadId = `script_${Date.now()}`;
      window.electronAPI.sendDetailWindowMessage({
        targetWindowId: 'main',
        message: {
          type: 'download',
          data: {
            downloadId,
            type: SourceType.SCRIPT,
            id: ids,
            name: filename,
            filename,
          },
        },
      });
      ElMessage.success('已添加到下载队列');
    } catch (error) {
      console.error('导出脚本失败:', error);
      ElMessage.error('导出脚本失败');
    }

    ElMessage.success(`成功导出 ${selectedIds.value.length} 个脚本`);

    // 清空选择
    selectedIds.value = [];
    selectedScripts.value = [];
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量导出失败，请重试');
    }
  }
};

const handleExportClick = async (row: any) => {
  try {
    // 使用WebSocket下载功能
    const filename = row.name ? `script_${row.name}_${row.id}.json` : `script_${row.id}.json`;
    const downloadId = `script_${row.id}_${Date.now()}`;
    window.electronAPI.sendDetailWindowMessage({
      targetWindowId: 'main',
      message: {
        type: 'download',
        data: {
          downloadId,
          type: SourceType.SCRIPT,
          id: [row.id],
          name: row.name || `脚本${row.id}`,
          filename,
        },
      },
    });
    ElMessage.success('已添加到下载队列');
  } catch (error) {
    console.error('导出脚本失败:', error);
    ElMessage.error('导出脚本失败');
  }
};
const importScriptHandler = () => {
  importCodeDialogRef.value?.open();
};
const importCodeDialogRef = useTemplateRef('importCodeDialogRef');
const diffRef = useTemplateRef('diffRef');
const importCodeSubmit = async (formData: FormData) => {
  // await importTemplate(code)
  const res = await script.import(formData);
  if (Array.isArray(res) && res.length === 0) {
    ElMessage.success('导入脚本成功');
    getData();
  } else {
    const payload = Array.isArray(res)
      ? (res as Param.ScriptImportResult[])
      : (() => {
          const maybe = res as unknown as { data?: unknown };
          return Array.isArray(maybe.data)
            ? (maybe.data as Param.ScriptImportResult[])
            : [res as Param.ScriptImportResult];
        })();
    diffRef.value?.open(payload);
  }
  importCodeDialogRef.value?.close();
};

// [{
//     "new": {
//         "name": "测试导入",
//         "script_type": "shell",
//         "description": "你好",
//         "cmd": "啊sett天天天 天天 天",
//         "form_str": "{aaa:<{\"type\":\"string\",\"default\":\"1111\"}>, bbbb:<{\"type\":\"string\",\"default\":\"vvvv\"}>}",
//         "cloud_name": "",
//         "cloud_params": [],
//         "tags": [
//             "阿斯顿发"
//         ],
//         "version": 2
//     },
//     "old": {
//         "create_time": "1763969485375",
//         "update_time": "1763978867098",
//         "id": 213,
//         "name": "测试导入",
//         "script_type": "shell",
//         "description": "你好",
//         "cmd": "啊sett天天天 天天 天",
//         "form_str": "{aaa:<{\"type\":\"string\",\"default\":\"1111\"}>, bbbb:<{\"type\":\"string\",\"default\":\"vvvv\"}>}",
//         "cloud_name": "",
//         "cloud_params": [],
//         "tags": [
//             "阿斯顿发"
//         ],
//         "version": 2
//     }
// }]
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
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;

      .left-actions {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .right-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }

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
</style>
