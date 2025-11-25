<template>
  <div class="resource-config-container">
    <!-- 折叠控制头部 -->
    <div class="resource-config-header" @click="toggleCollapse">
      <div class="header-content">
        <span class="header-title">资源配置 ({{ resources.length }})</span>
        <el-icon class="collapse-icon" :class="{ collapsed: isCollapsed }">
          <ArrowDown />
        </el-icon>
      </div>
    </div>

    <!-- 资源列表区域 -->
    <div v-show="!isCollapsed" class="resource-list-area">
      <div v-if="resources.length === 0">
        <div class="no-resource-message">暂无资源配置</div>
      </div>
      <div v-for="resource in resources" :key="resource.id" class="resource-config-box">
        <div class="resource-config-item">
          <div class="resource-label">
            <el-icon class="resource-type-icon">
              <Folder v-if="resource.type === 'directory'" />
              <Document v-else />
            </el-icon>
            <FileNameDisplay
              :path="resource.label"
              :maxWidth="'300px'"
              :type="resource.type === 'directory' ? 'directory' : 'file'"
            />
            <el-tag
              size="small"
              :class="resource.type === 'directory' ? 'tag-directory' : 'tag-file'"
              class="resource-type-tag"
            >
              {{ resource.type === 'directory' ? '文件夹' : '文件' }}
            </el-tag>
            <div class="bind-change-switch-container">
              <span class="switch-label">自动同步</span>
              <el-switch
                v-model="resource.auto_sync"
                class="bind-change-switch"
                @change="handleAutoSyncChange(resource)"
              />
            </div>
          </div>

          <div class="resource-remote-path-container">
            <el-input
              v-model="resource.inputValue"
              placeholder="请输入映射路径"
              class="resource-input"
              @input="handleInputChange(resource)"
            />
            <el-input
              v-model="resource.mapping_target"
              placeholder="请输入远程路径"
              class="resource-remote-path-input"
              @input="handleMappingTargetChange(resource)"
            />
            <!-- <div class="bind-change-switch-container">
              <span class="switch-label">自动同步</span>
              <el-switch
                v-model="resource.auto_sync"
                class="bind-change-switch"
                @change="handleAutoSyncChange(resource)"
              />
            </div> -->
            <div class="sync-button">
              <el-button type="primary" size="small" @click="handleManualSync(resource)">主动同步</el-button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 新增资源配置区域 -->
    <div class="add-resource-section">
      <div v-if="!showAddInput" class="add-button-container">
        <el-button type="primary" size="small" @click="showAddResourceInput">
          <el-icon><Plus /></el-icon>
          新增资源配置
        </el-button>
      </div>

      <div v-if="showAddInput" class="add-input-container">
        <el-input
          v-model="newResourcePath"
          placeholder="请输入资源路径（文件或文件夹）"
          class="add-resource-input"
          @keyup.enter="confirmAddResource"
        />
        <div class="add-input-actions">
          <el-button size="small" @click="cancelAddResource">取消</el-button>
          <el-button type="primary" size="small" @click="confirmAddResource" :loading="validating"> 确认 </el-button>
        </div>
      </div>
    </div>
  </div>
  <el-dialog
    v-model="syncDialogVisible"
    title="资源同步"
    width="400px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
  >
    <div style="padding-top: 8px">
      <el-progress :percentage="syncPercent" :status="syncStatus" stroke-width="10" />
      <div style="margin-top: 8px; color: #606266; font-size: 13px">{{ syncText }}</div>
    </div>
    <template #footer>
      <el-button @click="cancelSync">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { Folder, Document, Plus, ArrowDown } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { resourceSpace } from '@/api/internal';
import FileNameDisplay from '@/components/FileNameDisplay/index.vue';
import type { ResourceConfigItem, ResourceConfigProps, ResourceConfigEmits } from '@/types/typeTeam/resource-config';
import { useUserStore } from '@/stores/user';
import { routeInterceptor } from '@/utils/routeInterceptor';
import type { Param } from '@/types/internal';

const props = defineProps<ResourceConfigProps>();
const emit = defineEmits<ResourceConfigEmits>();

const resources = ref<ResourceConfigItem[]>([]);

// 折叠状态
const isCollapsed = ref(false);

// 新增资源配置相关状态
const showAddInput = ref(false);
const newResourcePath = ref('');
const validating = ref(false);

// 监听props变化
watch(
  () => props.modelValue,
  newValue => {
    resources.value = [...newValue];
  },
  { immediate: true, deep: true }
);

// 处理输入值变化
const handleInputChange = (resource: ResourceConfigItem) => {
  emitChange();
};

// 处理映射目标变化
const handleMappingTargetChange = (resource: ResourceConfigItem) => {
  emitChange();
};

// 处理自动同步变化
const handleAutoSyncChange = (resource: ResourceConfigItem) => {
  emitChange();
};

// 显示新增资源输入框
const showAddResourceInput = () => {
  showAddInput.value = true;
  newResourcePath.value = '';
};

// 取消新增资源
const cancelAddResource = () => {
  showAddInput.value = false;
  newResourcePath.value = '';
  validating.value = false;
};

// 资源项接口
interface ResourceItem {
  rs_id: string;
  rs_name: string;
  rs_path: string;
  rs_type: 'directory' | 'image' | 'text' | string;
  rs_description?: string;
  create_time: string;
  update_time: string;
  size?: number;
}

// 获取所有资源列表
const getAllResourceList = async (): Promise<ResourceItem[]> => {
  try {
    const queryData = {
      page: 1,
      pageSize: 999,
      rs_name: '',
      rs_type: '',
      rs_path: '',
    };

    const res = await resourceSpace.getResourceList(queryData);
    return res.list || [];
  } catch (error) {
    console.error('获取资源列表失败:', error);
    ElMessage.error('获取资源列表失败');
    return [];
  }
};

// 验证资源路径是否存在
const validateResourcePath = async (path: string): Promise<boolean> => {
  try {
    const resourceList = await getAllResourceList();
    // 在所有资源中查找匹配的路径
    const matchedResource = resourceList.find(resource => resource.rs_path === path);
    return Boolean(matchedResource);
  } catch (error) {
    console.error('验证路径失败:', error);
    return false;
  }
};

// 确认新增资源
const confirmAddResource = async () => {
  if (!newResourcePath.value.trim()) {
    ElMessage.warning('请输入资源路径');
    return;
  }

  validating.value = true;
  try {
    const isValidPath = await validateResourcePath(newResourcePath.value.trim());
    if (isValidPath) {
      // 路径有效，添加到配置列表，仅在新增成功时提示
      const added = await addResourceToList(newResourcePath.value.trim());
      if (added) {
        cancelAddResource();
        ElMessage.success('资源配置添加成功');
      }
    } else {
      ElMessage.error('输入路径不存在或不匹配，请重新输入');
    }
  } catch (error) {
    console.error('添加资源失败:', error);
    ElMessage.error('添加资源失败，请重试');
  } finally {
    validating.value = false;
  }
};

// 将资源添加到配置列表，返回是否添加成功
const addResourceToList = async (path: string): Promise<boolean> => {
  try {
    const resourceList = await getAllResourceList();
    // 在所有资源中查找匹配的路径
    const matchedResource = resourceList.find(resource => resource.rs_path === path);

    if (matchedResource) {
      // 检查是否已经存在相同路径的资源
      const existingIndex = resources.value.findIndex(item => item.path === path);
      if (existingIndex !== -1) {
        ElMessage.warning('该资源路径已存在');
        return false;
      }

      // 创建新的资源配置项
      const newResourceConfig: ResourceConfigItem = {
        id: matchedResource.rs_id,
        label: path,
        inputValue: path,
        path: path,
        type: matchedResource.rs_type === 'directory' ? 'directory' : 'file',
        mapping_target: '',
        auto_sync: false,
      };

      resources.value.push(newResourceConfig);
      emitChange();
      return true;
    }
  } catch (error) {
    console.error('添加资源到列表失败:', error);
    throw error;
  }
  return false;
};

// 切换折叠状态
const toggleCollapse = () => {
  isCollapsed.value = !isCollapsed.value;
};

// 发出变化事件
const emitChange = () => {
  emit('update:modelValue', resources.value);
  emit('change', resources.value);
};

// 主动同步处理
const handleManualSync = async (resource: ResourceConfigItem) => {
  const hostIds = props.hostIds ?? [];
  const cloudHostIds = props.cloudHostIds ?? [];

  const isEmptyArray = (arr: unknown): arr is unknown[] => Array.isArray(arr) && arr.length === 0;

  if (isEmptyArray(hostIds) && isEmptyArray(cloudHostIds)) {
    ElMessage.warning('请选择服务器或云主机');
    return;
  }

  if (!resource.inputValue || !resource.mapping_target) {
    ElMessage.warning('请输入映射路径和远程路径');
    return;
  }

  try {
    await ElMessageBox.confirm(
      `确定要将资源 ${resource.inputValue} 同步到远程路径 ${resource.mapping_target} 吗？`,
      '确认同步',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    );

    ElMessage.info('资源同步开始，请稍候…');

    const payload: Param.syncResourceSpaceRequest = {
      resourceSpacePath: resource.inputValue,
      remotePath: resource.mapping_target,
      hostIds,
      cloudHostIds,
      bindChange: false,
    };

    await startSyncWithProgress(payload);
  } catch (err) {
    // 用户取消不视为错误
    if (String(err).includes('cancel')) return;
    console.error('同步资源失败:', err);
    ElMessage.error('同步失败，请稍后重试');
  }
};

const syncDialogVisible = ref(false);
const syncPercent = ref(0);
const syncStatus = ref<'success' | 'exception' | 'warning' | undefined>(undefined);
const syncText = ref('');
const syncAbortController = ref<AbortController | null>(null);

const startSyncWithProgress = async (payload: Param.syncResourceSpaceRequest) => {
  const store = useUserStore();
  const baseURL = routeInterceptor.getBaseURL();
  syncPercent.value = 0;
  syncStatus.value = undefined;
  syncText.value = '正在准备同步';
  syncDialogVisible.value = true;
  const controller = new AbortController();
  syncAbortController.value = controller;

  const res = await fetch(`${baseURL}/resource-spaces/syncResourcesToRemote`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json;charset=UTF-8',
      Authorization: store.token,
    },
    body: JSON.stringify(payload),
    signal: controller.signal,
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const ct = res.headers.get('content-type') || '';
  if (ct.includes('text/event-stream') && res.body) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\n\n');
      buffer = parts.pop() ?? '';
      for (const part of parts) {
        const lines = part.split('\n');
        const dataLines = lines.filter(l => l.startsWith('data:')).map(l => l.slice(5).trim());
        if (dataLines.length === 0) continue;
        const dataStr = dataLines.join('\n');
        try {
          const evt: Param.SyncResourceSpaceSseEvent = JSON.parse(dataStr);
          if (evt.type === 'progress') {
            const p = Math.max(0, Math.min(100, evt.data.progress));
            syncPercent.value = p;
            syncText.value = evt.data.message ?? `正在同步... ${p}%`;
          } else if (evt.type === 'complete') {
            syncPercent.value = 100;
            syncStatus.value = 'success';
            syncText.value = '同步完成';
            ElMessage.success('同步完成');
            syncDialogVisible.value = false;
          } else if (evt.type === 'error') {
            syncStatus.value = 'exception';
            syncText.value = evt.data.message ?? '同步失败';
            ElMessage.error(syncText.value);
            syncDialogVisible.value = false;
          }
        } catch {}
      }
    }
    if (syncPercent.value < 100 && syncStatus.value !== 'exception') {
      syncPercent.value = 100;
      syncStatus.value = 'success';
      syncText.value = '同步完成';
      ElMessage.success('同步完成');
      syncDialogVisible.value = false;
    }
  } else {
    await res.text();
    syncPercent.value = 100;
    syncStatus.value = 'success';
    syncText.value = '同步完成';
    ElMessage.success('同步完成');
    syncDialogVisible.value = false;
  }
};

const cancelSync = () => {
  if (syncAbortController.value) {
    syncAbortController.value.abort();
  }
  syncStatus.value = 'exception';
  syncText.value = '已取消';
  syncDialogVisible.value = false;
};
</script>

<style scoped lang="scss">
.resource-config-container {
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background-color: #fafafa;
  width: 100%;

  .resource-config-header {
    padding: 3px 16px;
    background-color: #f0f2f5;
    border-bottom: 1px solid #e4e7ed;
    cursor: pointer;
    transition: background-color 0.2s;

    &:hover {
      background-color: #e6f7ff;
    }

    .header-content {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .header-title {
        font-weight: 500;
        color: #606266;
        font-size: 14px;
      }

      .collapse-icon {
        transition: transform 0.3s ease;
        color: #909399;

        &.collapsed {
          transform: rotate(-90deg);
        }
      }
    }
  }

  .resource-list-area {
    // min-height: 80px;
    max-height: 200px;
    overflow: auto;
    padding: 10px;
    .no-resource-message {
      text-align: center;
      color: #909399;
      font-size: 14px;
    }

    .resource-config-box {
      // margin-bottom: 12px;
      gap: 12px;
    }

    .resource-config-item {
      // display: flex;
      // align-items: center;
      margin-bottom: 12px;
      gap: 12px;
      // padding: 12px;

      &:last-child {
        margin-bottom: 0;
      }

      .resource-label {
        min-width: 120px;
        font-weight: 500;
        color: #606266;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        margin-bottom: 8px;
        gap: 8px;

        .resource-type-icon {
          font-size: 16px;
          color: #606266;
        }

        .resource-type-tag {
          // margin-left: auto;
          margin-top: 8px;
          &.tag-directory {
            color: #2495ff;
            background: rgba(36, 149, 255, 0.2);
          }
          &.tag-file {
            color: #37cba2;
          }
        }
        .bind-change-switch-container {
          margin-left: auto;
          // margin-bottom: 5px;
          display: flex;
          align-items: center;
          justify-content: space-around;
          align-items: center;

          .switch-label {
            font-size: 14px;
            color: #606266;
            margin-right: 8px;
          }

          .bind-change-switch {
            margin-left: 0;
          }
        }
      }

      .resource-input {
        flex: 1;
        margin-bottom: 8px;
      }
    }
  }
}

.resource-remote-path-container {
  // width: 50%;
  display: flex;

  .resource-remote-path-input {
    // width: 240px;
    margin-left: 5px;
    flex: 1;
    margin-bottom: 8px;
  }

  .sync-button {
    margin-left: 10px;
    // margin-top: 2px;
  }
}

.add-resource-section {
  padding: 12px;
  border-top: 1px solid #e4e7ed;
  background-color: #f8f9fa;

  .add-button-container {
    text-align: center;
  }

  .add-input-container {
    .add-resource-input {
      margin-bottom: 12px;
    }

    .add-input-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }
  }
}
</style>
