<template>
  <div class="file-manager">
    <el-card class="file-manager-card" shadow="never">
      <template #header>
        <div class="card-header">
          <span>文件管理</span>
        </div>
      </template>

      <!-- 当前路径显示 -->
      <div class="path-section">
        <el-form-item label="当前路径">
          <!-- @blur="handlePathChange" -->
          <el-input v-model="currentPath" placeholder="/home/user" @keyup.enter="handlePathChange">
            <template #append>
              <el-button @click="handlePathChange" :loading="pathLoading">
                <el-icon><Refresh /></el-icon>
              </el-button>
            </template>
          </el-input>
        </el-form-item>
      </div>

      <!-- 文件上传 -->
      <div class="upload-section">
        <el-form-item label="文件创建">
          <template v-if="createMode === 'none'">
            <el-button type="primary" @click="startCreateDir" :disabled="!props.serverData"> 创建目录 </el-button>
            <el-button type="primary" @click="startCreateFile" :disabled="!props.serverData" style="margin-left: 8px">
              创建文件
            </el-button>
          </template>
          <template v-else>
            <el-input
              v-model="newEntryName"
              :placeholder="createMode === 'dir' ? '请输入目录名称' : '请输入文件名称'"
              style="width: 260px"
            />
            <el-button @click="cancelCreate" style="margin-left: 8px">取消</el-button>
            <el-button type="primary" :loading="createLoading" @click="confirmCreate" style="margin-left: 8px"
              >确定</el-button
            >
          </template>
        </el-form-item>
        <el-form-item label="文件上传">
          <el-button type="primary" @click="handleUpload" :disabled="!props.serverData">
            <el-icon><Upload /></el-icon>
            上传文件
          </el-button>
          <el-button
            class="batch-delete-btn"
            :class="hasSelection ? 'active' : 'inactive'"
            :disabled="!hasSelection"
            @click="handleBatchDelete"
          >
            批量删除
          </el-button>
          <el-button
            :disabled="!hasSelection"
            class="batch-download-btn"
            :class="hasSelection ? 'active' : 'inactive'"
            @click="handleBatchDownload"
            >批量下载</el-button
          >
        </el-form-item>
      </div>

      <!-- 文件列表 -->
      <div class="file-list-section" v-if="props.serverData && fileList.length > 0">
        <el-divider>文件列表</el-divider>
        <div class="file-table" v-loading="fileListLoading">
          <el-table
            ref="fileTableRef"
            :data="fileList"
            style="width: 100%"
            @row-dblclick="handleFileClick"
            @selection-change="handleSelectionChange"
          >
            <el-table-column type="selection" width="25" :selectable="selectableRow" />
            <el-table-column prop="name" label="名称" min-width="120">
              <template #default="scope">
                <div class="file-name-cell" @contextmenu.prevent="onNameContextMenu(scope.row, scope.$index)">
                  <el-icon class="file-icon">
                    <Folder v-if="scope.row.type === 'd'" />
                    <Document v-else />
                  </el-icon>
                  <template v-if="editingIndex === scope.$index">
                    <el-input
                      class="rename-input"
                      v-model="editingName"
                      size="small"
                      :disabled="renameLoading"
                      @keyup.enter="confirmRename(scope.row)"
                      @blur="confirmRename(scope.row)"
                    />
                  </template>
                  <template v-else>
                    <el-tooltip :content="scope.row.name" placement="top">
                      <span class="file-name">{{ scope.row.name }}</span>
                    </el-tooltip>
                  </template>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="type" label="类型" width="60">
              <template #default="scope">
                <span>{{ scope.row.type === 'd' ? '目录' : '文件' }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="modifyTime" label="修改时间" width="80">
              <template #default="scope">
                <span>{{ formatTime(scope.row.modifyTime) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="size" label="大小" width="90">
              <template #default="scope">
                <span v-if="scope.row.type !== 'd'">{{ formatFileSize(scope.row.size) }}</span>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="80">
              <template #default="scope">
                <el-button size="small" type="primary" @click="handleDownload(scope.row)">下载</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>

      <!-- 空状态 -->
      <!-- <div class="empty-state" v-if="props.serverData && fileList.length === 0 && !fileListLoading">
        <el-empty description="当前目录为空" :image-size="60" />
      </div> -->

      <!-- 错误状态 -->
      <div class="error-state" v-if="props.serverData && hasError && !fileListLoading">
        <el-empty description="加载失败" :image-size="60">
          <el-button type="primary" @click="retryGetFileList">重试</el-button>
        </el-empty>
      </div>
    </el-card>

    <!-- 文件上传对话框（支持进度与取消） -->
    <StreamUploadDialog ref="streamUploadDialogRef" @submit="onStreamUploadSubmit" @cancel="onStreamUploadCancel" />

    <!-- 文件编辑对话框（服务器文件） -->
    <el-dialog v-model="editorVisible" :title="editorDialogTitle" width="80%">
      <codeEdit ref="codeEditRef" v-model="editorContent" :codeHeight="'600px'" />
      <template #footer>
        <el-button @click="editorVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveFile" :loading="saveLoading">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, nextTick } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Refresh, Upload, Folder, Document } from '@element-plus/icons-vue';
// import importCodeDialog from '@/components/importCodeDialog/index.vue';
import StreamUploadDialog from '@/components/streamUploadDialog/index.vue';
import codeEdit from '@/components/codeEdit/index.vue';
import { formatRelativeDayOrDate } from '@/utils/date';
import { ec2instance, host } from '@/api';
import { SourceType, useDownloadStore } from '@renderer/stores/download';
import type { Param } from '@/types/indexApi.d.ts';
import type { FileManagerTypes } from '@/types/typeTeam/file-manager.d.ts';
import { readableStreamToFile, uploadFormDataWithProgressToEc2 } from '@/utils/uploader';
const downloadStore = useDownloadStore(); // 下载管理
type FileItem = FileManagerTypes.FileItem;

interface Props {
  terminalRef?: any; // 终端组件引用，用于发送命令
  serverData?: any; // 服务器完整数据（包含ssh_user等信息）
}

const props = defineProps<Props>();
console.log(props.serverData, 'serverData');
const emit = defineEmits<{
  'server-change': [serverId: string];
  'path-change': [path: string];
  'file-upload': [fileData: any];
}>();

const handleDownload = (file: FileItem) => {
  console.log(file, 'file');
  // 使用WebSocket下载功能
  const isDirectory = file.type === 'd';
  const filename = file.name
    ? `${file.name}${isDirectory ? '.zip' : ''}`
    : `host_${props.serverData?.id}${isDirectory ? '.zip' : ''}`;
  const downloadId = `host_${props.serverData?.id}_${Date.now()}`;
  // props.serverData?.id?.includes('host_')
  if (window.electronAPI) {
    window.electronAPI.sendDetailWindowMessage({
      targetWindowId: 'main',
      message: {
        type: 'download',
        data: {
          downloadId,
          type: SourceType.HOST,
          id: undefined,
          name: file.name || `主机${props.serverData?.id}`,
          filename,
          hostId: props.serverData?.id,
          path: currentPath.value + '/' + file.name,
          cloud_host_id: props.serverData?.cloud_host_id,
        },
      },
    });
    ElMessage.success('已添加到下载队列');
  }
  // downloadStore.startDownload(
  //   downloadId,
  //   SourceType.HOST,
  //   '',
  //   file.name || `项目${props.serverData?.id}`,
  //   filename,
  //   props.serverData?.id,
  //   currentPath.value + file.name
  // );
  // ElMessage.success('已添加到下载队列');
};

const handleBatchDownload = () => {
  if (!hasSelection.value) return;
  if (!window.electronAPI) {
    ElMessage.warning('Electron环境不可用');
    return;
  }
  const basePath = currentPath.value.endsWith('/') ? currentPath.value : `${currentPath.value}/`;
  selectedItems.value.forEach(file => {
    const isDirectory = file.type === 'd';
    const filename = file.name
      ? `${file.name}${isDirectory ? '.zip' : ''}`
      : `host_${props.serverData?.id}${isDirectory ? '.zip' : ''}`;
    const downloadId = `host_${props.serverData?.id}_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
    window.electronAPI.sendDetailWindowMessage({
      targetWindowId: 'main',
      message: {
        type: 'download',
        data: {
          downloadId,
          type: SourceType.HOST,
          id: undefined,
          name: file.name || `主机${props.serverData?.id}`,
          filename,
          hostId: props.serverData?.id,
          path: basePath + file.name,
          cloud_host_id: props.serverData?.cloud_host_id,
        },
      },
    });
  });
  ElMessage.success('已添加到下载队列');
};

// 响应式数据
const currentPath = ref<string>('.');
const fileList = ref<FileItem[]>([]);
const selectedItems = ref<FileItem[]>([]);
const hasSelection = computed(() => selectedItems.value.length > 0);
const fileTableRef = ref<{ clearSelection: () => void } | null>(null);
const pathLoading = ref(false);
const fileListLoading = ref(false);
const streamUploadDialogRef = ref<{
  open: () => void;
  close: () => void;
  clearFiles: () => void;
  startLoading: () => void;
  updateProgress: (loaded: number, total: number, speed: number) => void;
} | null>(null);
const hasError = ref(false);

// 编辑器状态（服务器文件）
const editorVisible = ref(false);
const editorContent = ref<string>('');
const editorDialogTitle = ref<string>('编辑文件');
const editorFilePath = ref<string>('');
const editorHostId = ref<FileManagerTypes.HostId>('');
const editorInstanceId = ref<FileManagerTypes.InstanceId>('');
const editorIsServer = ref<boolean>(false);
const saveLoading = ref(false);
const codeEditRef = ref<{ setEditValue: (value: string) => void } | null>(null);

// 创建目录/文件的交互状态
const createMode = ref<'none' | 'dir' | 'file'>('none');
const newEntryName = ref<string>('');
const createLoading = ref<boolean>(false);

// 重命名交互状态
const editingIndex = ref<number | null>(null);
const editingName = ref<string>('');
const renameLoading = ref<boolean>(false);

// 右键开始重命名
const onNameContextMenu = (row: FileItem, index: number): void => {
  if (row.name === '..') return;
  editingIndex.value = index;
  editingName.value = row.name;
  nextTick(() => {
    // 可在此聚焦输入框（Element Plus 自动聚焦行为依赖版本）
  });
};

// 取消重命名
const cancelRename = (): void => {
  editingIndex.value = null;
  editingName.value = '';
};

// 确认重命名
const confirmRename = async (row: FileItem): Promise<void> => {
  if (editingIndex.value === null) return;
  const newName = editingName.value.trim();
  if (!newName || newName === row.name) {
    cancelRename();
    return;
  }

  const basePath = currentPath.value.endsWith('/') ? currentPath.value : `${currentPath.value}/`;
  const oldPath = `${basePath}${row.name}`;
  const newPath = `${basePath}${newName}`;

  const isServer = props.serverData?.id?.includes('server_');

  try {
    renameLoading.value = true;
    if (isServer) {
      const hostId: FileManagerTypes.HostId = String(props.serverData.id).replace('server_', '');
      const payload: FileManagerTypes.RenameRequest = {
        host_id: hostId,
        oldPath,
        newPath,
      };
      await host.rename(payload);
    } else {
      const instanceId: FileManagerTypes.InstanceId = props.serverData.instance_id;
      const payload: FileManagerTypes.Ec2RenameRequest = {
        instanceId,
        oldPath,
        newPath,
      };
      await ec2instance.renameFileOrDir(payload);
    }

    ElMessage.success('重命名成功');
    cancelRename();
    // 刷新当前目录列表
    getFileList();
  } catch (error) {
    console.error('重命名失败:', error);
    ElMessage.error('重命名失败');
  } finally {
    renameLoading.value = false;
  }
};

// 开始创建目录
const startCreateDir = (): void => {
  createMode.value = 'dir';
  newEntryName.value = '';
};

// 开始创建文件
const startCreateFile = (): void => {
  createMode.value = 'file';
  newEntryName.value = '';
};

// 取消创建
const cancelCreate = (): void => {
  createMode.value = 'none';
  newEntryName.value = '';
};

// 确认创建（服务器页面触发 mkPaths，云主机页面触发 createFileOrDir）
const confirmCreate = async (): Promise<void> => {
  const name = newEntryName.value.trim();
  if (!name) {
    ElMessage.error('请输入名称');
    return;
  }

  const isServer = props.serverData?.id?.includes('server_');
  const basePath = currentPath.value.endsWith('/') ? currentPath.value : `${currentPath.value}/`;
  const targetPath = `${basePath}${name}`;

  try {
    createLoading.value = true;

    if (isServer) {
      // 服务器页面：使用 host.mkPaths
      const hostId: FileManagerTypes.HostId = String(props.serverData.id).replace('server_', '');
      const payload: FileManagerTypes.MkPathsRequest = {
        host_id: hostId,
        remotePath: targetPath,
        dir: createMode.value === 'dir',
      };
      await host.mkPaths(payload);
    } else {
      // 云主机页面：使用 ec2instance.createFileOrDir
      const instanceId: FileManagerTypes.InstanceId = props.serverData.instance_id;
      const payload: FileManagerTypes.Ec2MkPathsRequest = {
        instanceId,
        remotePath: targetPath,
        dir: createMode.value === 'dir',
      };
      await ec2instance.createFileOrDir(payload);
    }

    ElMessage.success(createMode.value === 'dir' ? '目录创建成功' : '文件创建成功');
    cancelCreate();
    // 刷新当前目录列表
    handlePathChange();
  } catch (error) {
    console.error('创建失败:', error);
    ElMessage.error('创建失败');
  } finally {
    createLoading.value = false;
  }
};

// 选择列：控制可选行（不可选择 .. 返回项）
const selectableRow = (row: FileItem) => row.name !== '..';

// 表格选择变化
const handleSelectionChange = (selection: FileItem[]) => {
  selectedItems.value = selection;
};

// 批量删除选中项
const handleBatchDelete = async () => {
  if (!hasSelection.value) return;

  const isCloudHost = props.serverData?.id?.includes('host_');
  const isServer = props.serverData?.id?.includes('server_');

  // 计算路径前缀
  const basePath = currentPath.value.endsWith('/') ? currentPath.value : `${currentPath.value}/`;
  const paths = selectedItems.value.filter(item => item.name !== '..').map(item => `${basePath}${item.name}`);

  if (paths.length === 0) return;

  const hasDir = selectedItems.value.some(item => item.type === 'd');

  try {
    await ElMessageBox.confirm('确定删除选中的文件/目录？此操作不可撤销。', '批量删除', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    });

    if (isServer) {
      const hostId: FileManagerTypes.HostId = String(props.serverData.id).replace('server_', '');
      const payload: FileManagerTypes.DeletePathsRequest = {
        host_id: hostId,
        paths,
        recursive: hasDir,
      };
      await host.deletePaths(payload);
    } else if (isCloudHost) {
      const instanceId: FileManagerTypes.InstanceId = props.serverData?.instance_id;
      const payload: FileManagerTypes.Ec2DeletePathsRequest = {
        instanceId,
        paths,
        recursive: hasDir,
      };
      await ec2instance.deleteFileOrDir(payload);
    } else {
      ElMessage.warning('不支持的服务器类型，无法删除');
      return;
    }

    ElMessage.success('删除成功');
    // 刷新文件列表并清理选择
    getFileList();
    fileTableRef.value?.clearSelection();
    selectedItems.value = [];
  } catch (error) {
    // 用户取消或删除失败
    if ((error as { message?: string }).message) {
      console.error('删除失败:', error);
      ElMessage.error('删除失败');
    }
  }
};

// 保存文件（服务器与云主机）
const handleSaveFile = async () => {
  if (!editorFilePath.value) return;
  try {
    saveLoading.value = true;
    if (editorIsServer.value) {
      if (!editorHostId.value) {
        ElMessage.error('服务器ID不可用');
        return;
      }
      const payload: FileManagerTypes.WriteFileRequest = {
        host_id: editorHostId.value,
        filePath: editorFilePath.value,
        content: editorContent.value,
        overwrite: true,
      };
      await host.writeFile(payload);
    } else {
      if (!editorInstanceId.value) {
        ElMessage.error('实例ID不可用');
        return;
      }
      const payload: FileManagerTypes.Ec2WriteFileRequest = {
        instanceId: editorInstanceId.value,
        filePath: editorFilePath.value,
        content: editorContent.value,
        overwrite: true,
      };
      await ec2instance.writeFile(payload);
    }
    ElMessage.success('保存成功');
    editorVisible.value = false;
    // 保存后刷新列表以更新文件信息
    handlePathChange();
  } catch (error) {
    console.error('保存文件失败:', error);
    ElMessage.error('保存失败');
  } finally {
    saveLoading.value = false;
  }
};

// 处理路径变化
const handlePathChange = () => {
  if (currentPath.value) {
    emit('path-change', currentPath.value);

    // 清除之前的防抖定时器
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    // 设置防抖，300ms后执行请求
    debounceTimer = setTimeout(() => {
      getFileList();
    }, 300);
  }
};

// 请求控制器
let currentRequest: AbortController | null = null;
// 防抖定时器
let debounceTimer: NodeJS.Timeout | null = null;
// 上次请求的参数，用于避免重复请求
let lastRequestParams: { instanceId: string; path: string } | null = null;

// 获取文件列表
const getFileList = async () => {
  // 检查服务器类型
  const isCloudHost = props.serverData?.id?.includes('host_');
  const isServer = props.serverData?.id?.includes('server_');

  if (!isCloudHost && !isServer) {
    console.log('非云主机或服务器，跳过文件列表获取');
    return;
  }

  // 云主机需要instance_id，服务器不需要
  if (isCloudHost && (!props.serverData?.instance_id || !currentPath.value)) {
    console.log('获取文件列表条件不满足:', {
      instanceId: props.serverData?.instance_id,
      currentPath: currentPath.value,
    });
    return;
  }

  if (isServer && !currentPath.value) {
    console.log('服务器获取文件列表条件不满足:', {
      currentPath: currentPath.value,
    });
    return;
  }

  // 检查是否与上次请求参数相同，避免重复请求
  let currentParams: any;
  if (isServer) {
    const hostId = props.serverData.id.replace('server_', '');
    currentParams = {
      host_id: hostId,
      path: currentPath.value,
    };
  } else {
    currentParams = {
      instanceId: props.serverData.instance_id,
      path: currentPath.value,
    };
  }

  if (
    lastRequestParams &&
    JSON.stringify(lastRequestParams) === JSON.stringify(currentParams) &&
    fileListLoading.value
  ) {
    console.log('相同参数的请求正在进行中，跳过重复请求');
    return;
  }

  // 取消之前的请求
  if (currentRequest) {
    currentRequest.abort();
  }

  // 创建新的请求控制器
  currentRequest = new AbortController();

  // 记录当前请求参数
  lastRequestParams = { ...currentParams };

  fileListLoading.value = true;
  hasError.value = false;

  try {
    let requestParams: Param.ec2instanceGetFileListReq | Param.ec2instanceListFilesReq;
    let response: any;

    if (isServer) {
      // 服务器获取文件列表
      const hostId = props.serverData.id.replace('server_', '');
      requestParams = {
        host_id: hostId,
        path: currentPath.value,
      };

      console.log('调用服务器listFiles API:', requestParams);

      // 设置请求超时
      const timeoutId = setTimeout(() => {
        if (currentRequest) {
          currentRequest.abort();
        }
      }, 10000); // 10秒超时

      response = await Promise.race([
        ec2instance.getFileList(requestParams),
        new Promise((_, reject) => {
          setTimeout(() => reject(new Error('请求超时')), 10000);
        }),
      ]);

      clearTimeout(timeoutId);
    } else {
      // 云主机获取文件列表
      requestParams = {
        instanceId: props.serverData.instance_id,
        path: currentPath.value,
      };

      console.log('调用云主机listFiles API:', requestParams);

      // 设置请求超时
      const timeoutId = setTimeout(() => {
        if (currentRequest) {
          currentRequest.abort();
        }
      }, 10000); // 10秒超时

      response = await Promise.race([
        ec2instance.listFiles(requestParams),
        new Promise((_, reject) => {
          setTimeout(() => reject(new Error('请求超时')), 10000);
        }),
      ]);

      clearTimeout(timeoutId);
    }

    console.log('listFiles API响应:', response);

    // 检查响应数据
    if (response) {
      fileList.value = Array.isArray(response) ? response : [];
      hasError.value = false;
    } else {
      fileList.value = [];
      hasError.value = true;
      console.warn('API响应格式异常:', response);
    }
  } catch (error: any) {
    // 如果是取消的请求，不显示错误
    if (error.name === 'AbortError' || error.message === '请求被取消') {
      console.log('请求已取消');
      return;
    }

    console.error('获取文件列表失败:', error);
    console.error('错误详情:', {
      message: error.message,
      response: error.response,
      status: error.response?.status,
      data: error.response?.data,
    });

    // 重置文件列表状态
    fileList.value = [];
    hasError.value = true;

    // 显示用户友好的错误信息
    // let errorMessage = '获取文件列表失败';
    // if (error.message === '请求超时') {
    //   errorMessage = '请求超时，请检查网络连接或服务器状态';
    // } else if (error.response?.status === 404) {
    //   errorMessage = '路径不存在或无权限访问';
    // } else if (error.response?.status === 403) {
    //   errorMessage = '无权限访问该路径';
    // } else if (error.response?.status >= 500) {
    //   errorMessage = '服务器内部错误，请稍后重试';
    // } else if (error.response?.data?.message) {
    //   errorMessage = error.response.data.message;
    // }

    // ElMessage.error(errorMessage);
  } finally {
    fileListLoading.value = false;
    currentRequest = null;
    // 清理请求参数记录
    lastRequestParams = null;
  }
};

// 处理文件点击
const handleFileClick = async (file: FileItem) => {
  // 只有点击目录类型的文件才处理路径变化
  if (file.type === 'd') {
    if (file.name === '..') {
      // 返回上级目录
      const pathParts = currentPath.value.split('/').filter(Boolean);
      if (pathParts.length > 1) {
        pathParts.pop();
        currentPath.value = '/' + pathParts.join('/');
      } else {
        currentPath.value = '/';
      }
    } else {
      // 进入子目录 - 确保路径正确拼接
      let newPath = currentPath.value;
      // 确保路径以/结尾，然后添加目录名
      if (!newPath.endsWith('/')) {
        newPath += '/';
      }
      // 避免双斜杠
      if (newPath === '/') {
        currentPath.value = '/' + file.name;
      } else {
        currentPath.value = newPath + file.name;
      }
    }
    // 路径变化后重新获取文件列表
    handlePathChange();
  } else {
    // 非目录类型：服务器页面点击时读取并编辑文件
    const isServer = props.serverData?.id?.includes('server_');
    try {
      // 计算完整文件路径
      const basePath = currentPath.value.endsWith('/') ? currentPath.value : `${currentPath.value}/`;
      const filePath = `${basePath}${file.name}`;

      if (isServer) {
        // 服务器：使用host接口
        const hostId: FileManagerTypes.HostId = String(props.serverData.id).replace('server_', '');
        const payload: FileManagerTypes.ReadFileRequest = { host_id: hostId, filePath };
        const res = await host.readFile(payload);

        const bytes: FileManagerTypes.ByteArray = Array.isArray(res) ? res : (res as { data: number[] }).data;
        const decoder = new TextDecoder('utf-8');
        const content = decoder.decode(new Uint8Array(bytes));

        editorIsServer.value = true;
        editorHostId.value = hostId;
        editorInstanceId.value = '';
        editorFilePath.value = filePath;
        editorContent.value = content;
        editorDialogTitle.value = `编辑文件 - ${file.name}`;
        editorVisible.value = true;
        await nextTick();
        codeEditRef.value?.setEditValue(content);
      } else {
        // 云主机：使用ec2接口
        const instanceId: FileManagerTypes.InstanceId = props.serverData?.instance_id;
        if (!instanceId) {
          ElMessage.error('实例ID不可用');
          return;
        }
        const payload: FileManagerTypes.Ec2ReadFileRequest = { instanceId, filePath };
        const res = await ec2instance.readFile(payload);

        const bytes: FileManagerTypes.ByteArray = Array.isArray(res) ? res : (res as { data: number[] }).data;
        const decoder = new TextDecoder('utf-8');
        const content = decoder.decode(new Uint8Array(bytes));

        editorIsServer.value = false;
        editorHostId.value = '';
        editorInstanceId.value = instanceId;
        editorFilePath.value = filePath;
        editorContent.value = content;
        editorDialogTitle.value = `编辑文件 - ${file.name}`;
        editorVisible.value = true;
        await nextTick();
        codeEditRef.value?.setEditValue(content);
      }
    } catch (error) {
      ElMessage.error('读取文件失败');
      console.error('读取文件失败:', error);
    }
  }
};

// 处理文件上传
const handleUpload = () => {
  // 检查服务器类型
  const isCloudHost = props.serverData?.id?.includes('host_');
  const isServer = props.serverData?.id?.includes('server_');

  if (!isCloudHost && !isServer) {
    ElMessage.warning('不支持的服务器类型，无法上传文件');
    return;
  }

  // 云主机需要instance_id，服务器不需要
  if (isCloudHost && !props.serverData?.instance_id) {
    ElMessage.warning('服务器数据不可用');
    return;
  }

  streamUploadDialogRef.value?.open();
};

// 上传请求控制器
let uploadRequest: AbortController | null = null;

// 处理文件上传（流式对话框的提交事件）
const onStreamUploadSubmit = async (fileData: {
  stream: ReadableStream;
  fileName: string;
  fileType: string;
  fileSize: number;
  abortController?: AbortController;
  onProgress?: (loaded: number, total: number, speed: number) => void;
}) => {
  // 检查服务器类型
  const isCloudHost = props.serverData?.id?.includes('host_');
  const isServer = props.serverData?.id?.includes('server_');

  if (!isCloudHost && !isServer) {
    ElMessage.warning('不支持的服务器类型，无法上传文件');
    return;
  }

  // 云主机需要instance_id，服务器不需要
  if (isCloudHost && (!props.serverData?.instance_id || !currentPath.value)) {
    ElMessage.error('服务器数据或路径不可用');
    return;
  }

  if (isServer && !currentPath.value) {
    ElMessage.error('路径不可用');
    return;
  }

  // 取消之前的上传请求
  if (uploadRequest) {
    uploadRequest.abort();
  }
  // 使用对话框内的控制器
  uploadRequest = fileData.abortController ?? null;

  try {
    // 将ReadableStream转换为File对象
    const file = await readableStreamToFile(fileData.stream, fileData.fileName, fileData.fileType);

    const isSrv = Boolean(isServer);
    const ids = isSrv
      ? { hostId: String(props.serverData.id).replace('server_', '') }
      : { instanceId: String(props.serverData.instance_id) };

    // 打开loading
    streamUploadDialogRef.value?.startLoading();

    // 主机与云主机上传接口均使用multipart/form-data，避免400
    const formData = new FormData();
    formData.append('file', file);
    await uploadFormDataWithProgressToEc2(formData, currentPath.value, isSrv, ids, {
      abortController: fileData.abortController,
      onProgress: fileData.onProgress,
    });

    ElMessage.success('文件上传成功');

    // 刷新文件列表
    getFileList();

    // 关闭上传对话框
    streamUploadDialogRef.value?.close();

    emit('file-upload', {
      instanceId: isServer ? props.serverData.id.replace('server_', '') : props.serverData.instance_id,
      targetPath: currentPath.value,
    });
  } catch (error: any) {
    // 如果是取消的请求，不显示错误
    if (error.name === 'AbortError' || error.message === '请求被取消') {
      console.log('上传请求已取消');
      return;
    }

    console.error('文件上传失败:', error);

    // 显示用户友好的错误信息
    let errorMessage = '文件上传失败';
    if (error.response?.status === 413) {
      errorMessage = '文件过大，请选择较小的文件';
    } else if (error.response?.status === 403) {
      errorMessage = '无权限上传到该路径';
    } else if (error.response?.status === 507) {
      errorMessage = '服务器存储空间不足';
    } else if (error.response?.status >= 500) {
      errorMessage = '服务器内部错误，请稍后重试';
    } else if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    }

    ElMessage.error(errorMessage);
  } finally {
    // 确保关闭loading状态
    streamUploadDialogRef.value?.close?.();
    uploadRequest = null;
  }
};

// 取消上传
const onStreamUploadCancel = () => {
  if (uploadRequest) {
    uploadRequest.abort();
    uploadRequest = null;
  }
};

// 格式化文件大小
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// 格式化时间（使用通用工具函数，修复同日显示为负天数问题）
const formatTime = (timestamp: number): string => {
  return formatRelativeDayOrDate(timestamp);
};

// 清理所有请求
const cleanupRequests = () => {
  // 取消所有进行中的请求
  if (currentRequest) {
    currentRequest.abort();
    currentRequest = null;
  }

  if (uploadRequest) {
    uploadRequest.abort();
    uploadRequest = null;
  }

  // 清理防抖定时器
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }

  // 清理请求参数记录
  lastRequestParams = null;

  // 重置loading状态
  fileListLoading.value = false;
  pathLoading.value = false;

  // 关闭上传对话框
  streamUploadDialogRef.value?.close?.();
};

// 组件挂载时初始化
onMounted(() => {
  // 如果有serverData，初始化路径并获取文件列表
  if (props.serverData) {
    console.log('FileManager接收到serverData:', props.serverData);
    console.log('serverData中的username:', props.serverData.username);
    console.log('serverData中的ssh_user:', props.serverData.ssh_user);
    console.log('serverData中的instance_id:', props.serverData.instance_id);

    // 设置初始路径为用户home目录，优先使用username
    const userForPath = props.serverData.username || props.serverData.ssh_user;
    if (userForPath) {
      // currentPath.value = `./${userForPath}`;
      currentPath.value = '.';
    } else {
      console.warn('username和ssh_user参数均缺失，使用默认路径');
      currentPath.value = '.';
    }

    // 获取文件列表
    getFileList();
  }
});

// 组件卸载时清理资源
onUnmounted(() => {
  cleanupRequests();
});

// 重试获取文件列表
const retryGetFileList = () => {
  hasError.value = false;
  getFileList();
};

// 暴露方法
defineExpose({
  getFileList,
  retryGetFileList,
  setCurrentPath: (path: string) => {
    // 避免设置相同路径时重复请求
    if (currentPath.value !== path) {
      currentPath.value = path;
      handlePathChange();
    }
  },
});
</script>

<style lang="scss" scoped>
.file-manager {
  width: 100%;
  height: 100%;
  border-right: 1px solid #333;
  background: #1e1e1e;

  .file-manager-card {
    height: 100%;
    border: none;
    border-radius: 0;
    background: #1e1e1e;

    :deep(.el-card__body) {
      padding: 12px;
      height: calc(100% - 50px);
      overflow-y: auto;
      background: #1e1e1e;

      &::-webkit-scrollbar {
        width: 6px;
      }

      &::-webkit-scrollbar-track {
        background: #2d2d30;
      }

      &::-webkit-scrollbar-thumb {
        background: #555;
        border-radius: 3px;

        &:hover {
          background: #666;
        }
      }
    }

    :deep(.el-card__header) {
      background: #252526;
      border-bottom: 1px solid #333;
      padding: 12px 16px;
    }
  }

  .card-header {
    font-weight: 500;
    color: #e4e6ea;
    font-size: 13px;
  }

  .path-section,
  .upload-section {
    margin-bottom: 12px;

    :deep(.el-form-item) {
      margin-bottom: 6px;

      .el-form-item__label {
        font-size: 11px;
        color: #cccccc;
        padding-bottom: 3px;
        font-family: 'Consolas', 'Monaco', monospace;
      }
    }
  }

  .file-list-section {
    height: calc(100% - 160px);
    .file-table {
      max-height: 100%;
      // height: 300px;
      overflow-y: auto;

      &::-webkit-scrollbar {
        width: 6px;
      }

      &::-webkit-scrollbar-track {
        background: #2d2d30;
      }

      &::-webkit-scrollbar-thumb {
        background: #555;
        border-radius: 3px;

        &:hover {
          background: #666;
        }
      }

      .file-name-cell {
        display: flex;
        align-items: center;

        .file-icon {
          margin-right: 8px;
          color: #cccccc;
          font-size: 14px;
        }

        .file-name {
          font-size: 13px;
          color: #e4e6ea;
          font-family: 'Consolas', 'Monaco', monospace;
        }
      }
    }
  }

  .empty-state {
    text-align: center;
    padding: 20px;
    color: #999;
    font-size: 13px;

    :deep(.el-empty__description) {
      color: #999;
    }
  }
}

/* 批量删除按钮状态样式：未选择浅色，有选择深色 */
.batch-delete-btn {
  margin-left: auto;
}
.batch-delete-btn.inactive {
  background-color: #fbc4c4 !important; /* 浅色红 */
  border-color: #fbc4c4 !important;
  color: #ffffff !important;
}
.batch-delete-btn.active {
  background-color: #f56c6c !important; /* 深色红 */
  border-color: #f56c6c !important;
  color: #ffffff !important;
}
.batch-download-btn.inactive {
  background-color: #85b676 !important;
  border-color: #85b676 !important;
  color: #ffffff !important;
}
.batch-download-btn.active {
  background-color: #24b91f !important;
  border-color: #24b91f !important;
  color: #ffffff !important;
}

// 深色主题下的Element Plus组件样式覆盖
:deep(.el-select) {
  .el-input__wrapper {
    background-color: #3c3c3c;
    border-color: #555;

    .el-input__inner {
      color: #e4e6ea;
      font-size: 13px;

      &::placeholder {
        color: #999;
      }
    }
  }

  .el-select__caret {
    color: #999;
  }
}

:deep(.el-input) {
  .el-input__wrapper {
    background-color: #3c3c3c;
    border-color: #555;

    .el-input__inner {
      color: #e4e6ea;
      font-size: 13px;
      font-family: 'Consolas', 'Monaco', monospace;

      &::placeholder {
        color: #999;
      }
    }
  }

  .el-input-group__append {
    background-color: #2d2d30;
    border-color: #555;

    .el-button {
      background-color: #2d2d30;
      border-color: #555;
      color: #e4e6ea;

      &:hover {
        background-color: #37373d;
      }
    }
  }
}

:deep(.el-button) {
  font-size: 12px;
  height: 28px;

  // &.el-button--primary {
  //   background-color: #0e639c;
  //   border-color: #0e639c;

  //   &:hover {
  //     background-color: #1177bb;
  //     border-color: #1177bb;
  //   }
  // }
}

:deep(.el-select-dropdown) {
  background-color: #2d2d30;
  border-color: #555;

  .el-select-dropdown__item {
    color: #e4e6ea;
    font-size: 13px;

    &:hover {
      background-color: #37373d;
    }

    &.selected {
      // background-color: #0e639c;
      color: #fff;
    }
  }
}

:deep(.el-loading-mask) {
  background-color: rgba(30, 30, 30, 0.8);
}

:deep(.el-loading-spinner) {
  .el-loading-text {
    color: #e4e6ea;
  }
}

:deep(.el-divider) {
  border-color: #333;

  .el-divider__text {
    color: #cccccc;
    background-color: #1e1e1e;
    font-size: 12px;
  }
}

:deep(.el-table) {
  background-color: #1e1e1e;
  color: #e4e6ea;
  font-size: 12px;

  .el-table__header {
    background-color: #252526;

    th {
      background-color: #252526;
      border-bottom: 1px solid #333;
      color: #151313;
      font-size: 14px;
      font-weight: 600;
    }
  }

  .el-table__body {
    tr {
      background-color: #1e1e1e;
      cursor: pointer;

      td {
        border-bottom: 1px solid #2d2d30;
        color: #e4e6ea;
        font-size: 12px;
        font-family: 'Consolas', 'Monaco', monospace;
      }
    }

    tr:hover {
      background-color: #808080 !important;
    }

    tr:hover td {
      background-color: #808080 !important;
    }
  }

  .el-table__empty-block {
    background-color: #1e1e1e;
    color: #999;
  }
}
:deep(.file-list-table) {
  .el-table__row:hover {
    background-color: #f5f7fa !important;
  }

  .el-table__row:hover td {
    background-color: #f5f7fa !important;
  }
}
// .upload-section {
//   display: flex;
// }
</style>
