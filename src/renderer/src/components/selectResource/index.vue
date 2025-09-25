<template>
  <!-- shadow="never" -->
  <el-card class="resource-selector-card">
    <div class="resource-selector">
      <!-- 已选择的标签区域 -->
      <div class="selected-tags-area">
        <div class="selected-tags">
          <el-tag
            v-for="tag in selectedTags"
            :key="tag.value"
            closable
            @close="removeTag(tag)"
            @click="showTagFiles(tag)"
            :class="{ active: activeTag?.value === tag.value }"
            class="resource-tag"
          >
            <el-icon class="tag-icon">
              <Folder v-if="tag.type === 'directory'" />
              <Document v-else />
            </el-icon>
            <FileNameDisplay
              :path="tag.label"
              :maxWidth="'300px'"
              :type="tag.type === 'directory' ? 'directory' : 'file'"
            />
            <!-- {{ tag.label }} -->
          </el-tag>
        </div>

        <!-- 添加按钮 -->
        <el-dropdown
          ref="dropdownRef"
          trigger="click"
          placement="bottom-end"
          popper-class="resource-dropdown-popper"
          @visible-change="handleDropdownVisible"
        >
          <el-button class="add-button" size="small" circle>
            <el-icon><Plus /></el-icon>
          </el-button>

          <template #dropdown>
            <el-dropdown-menu class="resource-dropdown">
              <div class="dropdown-content">
                <div v-if="loading" class="loading-state">
                  <el-icon class="loading-icon"><Loading /></el-icon>
                  <span>加载中...</span>
                </div>
                <div v-else>
                  <div
                    v-for="item in flattenedOptions"
                    :key="item.value"
                    class="resource-option"
                    :style="{ paddingLeft: `${item.level * 20 + 12}px` }"
                    @click="selectResource(item)"
                  >
                    <!-- 展开/收起按钮 -->
                    <div class="expand-button" v-if="item.type === 'directory'" @click.stop="toggleExpand(item)">
                      <el-icon v-if="item.loading">
                        <Loading />
                      </el-icon>
                      <el-icon v-else-if="item.expanded">
                        <ArrowDown />
                      </el-icon>
                      <el-icon v-else>
                        <ArrowRight />
                      </el-icon>
                    </div>
                    <div class="expand-button" v-else></div>

                    <!-- 资源图标 -->
                    <div class="resource-icon">
                      <el-icon v-if="item.type === 'directory'">
                        <Folder />
                      </el-icon>
                      <el-icon v-else>
                        <Document />
                      </el-icon>
                    </div>

                    <span class="resource-label">{{ item.label }}</span>
                  </div>

                  <!-- 空状态 -->
                  <div v-if="flattenedOptions.length === 0" class="empty-state">
                    <el-empty :description="'暂无资源数据'" :image-size="60" />
                  </div>
                </div>
              </div>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>

      <!-- 文件展示区域 -->
      <div v-if="activeTag && tagFiles.length > 0" class="files-display">
        <div class="files-header">
          <span>{{ activeTag.label }} 文件夹内容：</span>
        </div>
        <div class="files-list">
          <div v-for="file in tagFiles" :key="file.rs_id" class="file-item" @click="selectFile(file)">
            <el-icon class="file-icon">
              <Folder v-if="file.rs_type === 'directory'" />
              <Document v-else />
            </el-icon>
            <span class="file-name">{{ file.rs_name }}</span>
            <span class="file-size" v-if="file.size">{{ formatFileSize(file.size) }}</span>
          </div>
        </div>
      </div>
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { Folder, Document, Loading, ArrowRight, ArrowDown, Plus } from '@element-plus/icons-vue';
import { resourceSpace } from '@/api/internal';
import { ElMessage } from 'element-plus';
import FileNameDisplay from '@/components/FileNameDisplay/index.vue';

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

interface TreeNode {
  value: string;
  label: string;
  type: string;
  level: number;
  path: string;
  expanded: boolean;
  loading: boolean;
  children?: TreeNode[];
  parent?: TreeNode;
}

interface Props {
  placeholder?: string;
  disabled?: boolean;
  size?: 'large' | 'default' | 'small';
  multiple?: boolean; // 是否多选，默认为true
  onlyDirectory?: boolean; // 是否只显示目录
  rootPath?: string; // 根路径
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择资源',
  disabled: false,
  size: 'default',
  multiple: true,
  onlyDirectory: false,
  rootPath: '/',
});

const emit = defineEmits(['change', 'file-select']);

const selectedValue = defineModel<string | string[]>();

const loading = ref(false);
const treeData = ref<TreeNode[]>([]);
const selectedTags = ref<TreeNode[]>([]);
const activeTag = ref<TreeNode | null>(null);
const tagFiles = ref<ResourceItem[]>([]);
const dropdownRef = ref();

// 扁平化的选项列表，用于显示
const flattenedOptions = computed(() => {
  const flatten = (nodes: TreeNode[], result: TreeNode[] = []): TreeNode[] => {
    for (const node of nodes) {
      result.push(node);
      if (node.expanded && node.children) {
        flatten(node.children, result);
      }
    }
    return result;
  };
  return flatten(treeData.value);
});

// 获取资源列表
const getResourceList = async (path: string = '/', rsId?: string): Promise<ResourceItem[]> => {
  try {
    const queryData: {
      page: number;
      pageSize: number;
      rs_name: string;
      rs_type: string;
      rs_path: string;
      rs_id?: string;
    } = {
      page: 1,
      pageSize: 999,
      rs_name: '',
      rs_type: '',
      rs_path: path,
    };

    // 如果提供了rs_id，添加到查询参数中
    if (rsId) {
      queryData.rs_id = rsId;
    }

    const res = await resourceSpace.getResourceList(queryData);
    return res.list || [];
  } catch (error) {
    console.error('获取资源列表失败:', error);
    ElMessage.error('获取资源列表失败');
    return [];
  }
};

// 将资源项转换为树节点
const convertToTreeNode = (item: ResourceItem, level: number = 0, parent?: TreeNode): TreeNode => {
  return {
    value: item.rs_id,
    label: item.rs_name,
    type: item.rs_type,
    level,
    path: item.rs_path,
    expanded: false,
    loading: false,
    children: item.rs_type === 'directory' ? [] : undefined,
    parent,
  };
};

// 加载根目录
const loadRootData = async () => {
  loading.value = true;
  try {
    const resources = await getResourceList(props.rootPath);
    treeData.value = resources
      .filter(item => !props.onlyDirectory || item.rs_type === 'directory')
      .map(item => convertToTreeNode(item, 0));
  } catch (error) {
    console.error('加载根目录失败:', error);
  } finally {
    loading.value = false;
  }
};

// 展开/收起节点
const toggleExpand = async (node: TreeNode) => {
  if (node.type !== 'directory') return;

  if (node.expanded) {
    // 收起节点
    node.expanded = false;
    node.children = [];
  } else {
    // 展开节点
    node.loading = true;
    try {
      const resources = await getResourceList(node.path);
      const children = resources
        .filter(item => !props.onlyDirectory || item.rs_type === 'directory')
        .map(item => convertToTreeNode(item, node.level + 1, node));

      node.children = children;
      node.expanded = true;
    } catch (error) {
      console.error('加载子目录失败:', error);
      ElMessage.error('加载子目录失败');
    } finally {
      node.loading = false;
    }
  }
};

// 选择资源
const selectResource = (item: TreeNode) => {
  // 检查是否已经选择
  const existingIndex = selectedTags.value.findIndex(tag => tag.value === item.value);
  if (existingIndex === -1) {
    selectedTags.value.push(item);
    updateSelectedValue();
  }
  // 关闭下拉框
  dropdownRef.value?.handleClose();
};

// 移除标签
const removeTag = (tag: TreeNode) => {
  const index = selectedTags.value.findIndex(t => t.value === tag.value);
  if (index > -1) {
    selectedTags.value.splice(index, 1);
    updateSelectedValue();
  }
  // 如果移除的是当前激活的标签，清空文件显示
  if (activeTag.value?.value === tag.value) {
    activeTag.value = null;
    tagFiles.value = [];
  }
};

// 显示标签文件
const showTagFiles = async (tag: TreeNode) => {
  // 如果点击的是当前激活的标签，则取消激活并收缩
  if (activeTag.value?.value === tag.value) {
    activeTag.value = null;
    tagFiles.value = [];
    return;
  }

  // 否则激活新的标签
  activeTag.value = tag;
  if (tag.type === 'directory') {
    try {
      const files = await getResourceList(tag.path);
      tagFiles.value = files;
    } catch (error) {
      console.error('获取文件夹内容失败:', error);
      tagFiles.value = [];
    }
  } else {
    tagFiles.value = [];
  }
};

// 选择文件
const selectFile = (file: ResourceItem) => {
  emit('file-select', file);
};

// 更新选中值
const updateSelectedValue = () => {
  // 标记为内部更新，避免触发watch重新查询
  isInternalUpdate.value = true;

  if (props.multiple) {
    selectedValue.value = selectedTags.value.map(tag => tag.value);
  } else {
    selectedValue.value = selectedTags.value.length > 0 ? selectedTags.value[0].value : '';
  }
  emit('change', selectedTags.value);
};

// 格式化文件大小
const formatFileSize = (size: number) => {
  if (size < 1024) return size + ' B';
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB';
  if (size < 1024 * 1024 * 1024) return (size / (1024 * 1024)).toFixed(1) + ' MB';
  return (size / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
};

// 处理下拉框显示状态变化
const handleDropdownVisible = async (visible: boolean) => {
  if (visible && treeData.value.length === 0) {
    await loadRootData();
  }
};

// 组件挂载时加载数据
onMounted(async () => {
  // 初始化selectedValue的默认值
  if (selectedValue.value === undefined) {
    selectedValue.value = props.multiple ? [] : '';
  }
  await loadRootData();

  // 如果有初始选中值，需要同步到selectedTags
  if (selectedValue.value) {
    const values = Array.isArray(selectedValue.value) ? selectedValue.value : [selectedValue.value];
    await syncSelectedTags(values);
  }
});

// 标记是否是内部更新，避免循环触发
const isInternalUpdate = ref(false);

// 监听selectedValue变化，同步更新selectedTags
watch(
  () => selectedValue.value,
  async newValue => {
    // 如果是内部更新（如删除操作），跳过同步
    if (isInternalUpdate.value) {
      isInternalUpdate.value = false;
      return;
    }

    if (newValue) {
      const values = Array.isArray(newValue) ? newValue : [newValue];
      selectedTags.value = []; // 清空现有选中项
      await syncSelectedTags(values);
    } else {
      selectedTags.value = [];
    }
  },
  { deep: true }
);

// 根据选中的ID值、mapping信息或TreeNode数据同步selectedTags
const syncSelectedTags = async (selectedData: string[] | Array<{ id: string; mapping_path: string }> | TreeNode[]) => {
  console.log('syncSelectedTags接收到的数据:', selectedData);
  if (selectedData.length === 0) return;

  // 判断传入的数据类型
  const firstItem = selectedData[0];
  const isIdArray = typeof firstItem === 'string';
  const isTreeNodeArray = typeof firstItem === 'object' && 'value' in firstItem && 'label' in firstItem;

  // 如果是TreeNode数组，直接使用
  if (isTreeNodeArray) {
    console.log('直接使用TreeNode数据');
    selectedTags.value = [...(selectedData as TreeNode[])];
    return;
  }
  console.log('数据类型判断 - 是否为ID数组:', isIdArray);

  // 从所有已加载的节点中查找匹配的资源
  const findNodeById = (nodes: TreeNode[], targetId: string): TreeNode | null => {
    for (const node of nodes) {
      if (node.value === targetId) {
        return node;
      }
      if (node.children) {
        const found = findNodeById(node.children, targetId);
        if (found) return found;
      }
    }
    return null;
  };

  // 通过mapping_path和id一起查找资源
  const getResourceByMappingInfo = async (mappingInfo: {
    id: string;
    mapping_path: string;
  }): Promise<ResourceItem | null> => {
    try {
      console.log('通过mapping信息查找资源:', mappingInfo);

      // 直接使用rs_path和rs_id一起查询
      const queryData = {
        page: 1,
        pageSize: 999,
        rs_name: '',
        rs_type: '',
        rs_path: mappingInfo.mapping_path,
        rs_id: mappingInfo.id,
      };

      console.log('联合查询参数:', queryData);
      const res = await resourceSpace.getResourceList(queryData);
      console.log('联合查询结果:', res);

      if (res.list && res.list.length > 0) {
        const foundResource = res.list[0];
        console.log('通过联合查询找到资源:', foundResource);
        return foundResource;
      }

      console.log('联合查询未找到资源，尝试回退到仅通过ID查找');
      // 如果联合查询没找到，回退到仅通过ID查找
      const idQueryData = {
        page: 1,
        pageSize: 999,
        rs_name: '',
        rs_type: '',
        rs_path: '',
        rs_id: mappingInfo.id,
      };
      const idRes = await resourceSpace.getResourceList(idQueryData);
      return idRes.list && idRes.list.length > 0 ? idRes.list[0] : null;
    } catch (error) {
      console.error('通过mapping信息获取资源失败:', error);
      return null;
    }
  };

  // 查找并添加匹配的节点到selectedTags
  for (const item of selectedData) {
    let currentId: string;
    let mappingInfo: { id: string; mapping_path: string } | null = null;

    if (isIdArray) {
      currentId = item as string;
      console.log('正在处理ID:', currentId);
    } else {
      mappingInfo = item as { id: string; mapping_path: string };
      currentId = mappingInfo.id;
      console.log('正在处理mapping信息:', mappingInfo);
    }

    let foundNode = findNodeById(treeData.value, currentId);
    console.log('在treeData中查找结果:', foundNode);

    // 如果在已加载的节点中没找到，尝试通过API获取
    if (!foundNode) {
      console.log('在treeData中未找到，尝试通过API获取');
      let resourceItem: ResourceItem | null = null;

      if (mappingInfo) {
        // 使用mapping信息查找
        resourceItem = await getResourceByMappingInfo(mappingInfo);
      } else {
        // 构造mapping信息进行联合查询
        const constructedMappingInfo = {
          id: currentId,
          mapping_path: props.rootPath, // 使用组件的rootPath属性
        };
        resourceItem = await getResourceByMappingInfo(constructedMappingInfo);
      }

      console.log('API返回的resourceItem:', resourceItem);
      if (resourceItem) {
        foundNode = convertToTreeNode(resourceItem, 0);
        // 如果有mapping信息，使用mapping_path作为label显示
        if (mappingInfo) {
          foundNode.label = mappingInfo.mapping_path;
          foundNode.path = mappingInfo.mapping_path;
        }
        console.log('转换后的foundNode:', foundNode);
      }
    }

    if (foundNode) {
      console.log('找到的节点数据:', foundNode);
      const existingIndex = selectedTags.value.findIndex(tag => tag.value === foundNode.value);
      if (existingIndex === -1) {
        selectedTags.value.push(foundNode);
      }
    } else {
      console.log('未找到对应的节点:', isIdArray ? currentId : mappingInfo);
    }
  }
};

// 根据文件路径预加载目录结构
const preloadPathStructure = async (filePaths: string[]) => {
  console.log(filePaths);
  const pathsToLoad = new Set<string>();

  // 解析所有文件路径，提取需要加载的目录路径
  filePaths.forEach(filePath => {
    const pathParts = filePath.split('/').filter(Boolean);

    // 逐级构建路径，除了最后一个文件名
    for (let i = 0; i < pathParts.length - 1; i++) {
      const dirPath = '/' + pathParts.slice(0, i + 1).join('/');
      pathsToLoad.add(dirPath);
    }
  });

  // 按路径深度排序，确保父目录先加载
  const sortedPaths = Array.from(pathsToLoad).sort((a, b) => {
    return a.split('/').length - b.split('/').length;
  });

  // 逐级加载目录
  for (const path of sortedPaths) {
    await loadDirectoryByPath(path);
  }
};

// 根据路径加载指定目录
const loadDirectoryByPath = async (targetPath: string) => {
  console.log(targetPath);
  const pathParts = targetPath.split('/').filter(Boolean);
  let currentNodes = treeData.value;

  for (const part of pathParts) {
    // 查找当前层级中的目录节点，使用文件夹名匹配
    let targetNode = currentNodes.find(node => node.type === 'directory' && node.label === part);

    if (targetNode) {
      // 如果节点存在但未展开，则展开它
      if (!targetNode.expanded) {
        await toggleExpand(targetNode);
      }
      // 移动到下一层级
      currentNodes = targetNode.children || [];
    } else {
      // 如果找不到节点，可能需要先加载父级目录
      break;
    }
  }
};

// 暴露方法
defineExpose({
  refresh: loadRootData,
  expandNode: toggleExpand,
  syncSelectedTags, // 暴露同步方法供父组件调用
  preloadPathStructure: async (filePaths: string[]) => {
    await preloadPathStructure(filePaths);
    // 预加载完成后，重新同步选中的标签
    if (selectedValue.value) {
      const values = Array.isArray(selectedValue.value) ? selectedValue.value : [selectedValue.value];
      await syncSelectedTags(values);
    }
  },
});
</script>
<style lang="scss">
.resource-dropdown-popper {
  .el-dropdown-menu {
    max-height: 300px;
    overflow-y: auto;
  }
}
</style>
<style scoped lang="scss">
.resource-selector-card {
  margin-bottom: 16px;

  :deep(.el-card__body) {
    padding: 16px;
  }
}

.resource-selector {
  width: 100%;

  .selected-tags-area {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 32px;
    padding: 8px;
    border: 1px solid var(--el-border-color);
    border-radius: 4px;
    background-color: var(--el-fill-color-blank);

    .selected-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      flex: 1;

      .resource-tag {
        display: flex;
        align-items: center;
        gap: 4px;
        cursor: pointer;
        transition: all 0.2s;

        &.active {
          background-color: var(--el-color-primary);
          border-color: var(--el-color-primary);
          color: white;
        }

        .tag-icon {
          font-size: 12px;
        }

        &:hover {
          transform: translateY(-1px);
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
      }
    }

    .add-button {
      flex-shrink: 0;
      width: 24px;
      height: 24px;
      border: 1px dashed var(--el-color-primary);
      color: var(--el-color-primary);
      background-color: transparent;

      &:hover {
        background-color: var(--el-color-primary-light-9);
      }
    }
  }

  .files-display {
    margin-top: 12px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 4px;
    background-color: var(--el-fill-color-blank);

    .files-header {
      padding: 8px 12px;
      background-color: var(--el-fill-color-light);
      border-bottom: 1px solid var(--el-border-color-lighter);
      font-size: 13px;
      color: var(--el-text-color-regular);
    }

    .files-list {
      max-height: 200px;
      overflow-y: auto;

      .file-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        cursor: pointer;
        transition: background-color 0.2s;

        &:hover {
          background-color: var(--el-fill-color-light);
        }

        .file-icon {
          flex-shrink: 0;
          font-size: 14px;
          color: var(--el-text-color-regular);
        }

        .file-name {
          flex: 1;
          font-size: 13px;
          color: var(--el-text-color-primary);
        }

        .file-size {
          flex-shrink: 0;
          font-size: 12px;
          color: var(--el-text-color-secondary);
        }
      }
    }
  }
}

.resource-dropdown {
  .dropdown-content {
    max-width: 300px;

    .loading-state {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px;
      color: var(--el-text-color-secondary);

      .loading-icon {
        animation: rotate 1s linear infinite;
      }
    }

    .resource-option {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      cursor: pointer;
      transition: background-color 0.2s;

      &:hover {
        background-color: var(--el-fill-color-light);
      }

      .expand-button {
        flex-shrink: 0;
        width: 16px;
        height: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        border-radius: 2px;
        transition: background-color 0.2s;

        &:hover {
          background-color: var(--el-color-primary-light-9);
        }

        .el-icon {
          font-size: 12px;
        }
      }

      .resource-icon {
        flex-shrink: 0;
        width: 16px;
        height: 16px;
        display: flex;
        align-items: center;
        justify-content: center;

        .el-icon {
          font-size: 14px;
          color: var(--el-text-color-regular);
        }
      }

      .resource-label {
        flex: 1;
        font-size: 13px;
        color: var(--el-text-color-primary);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    .empty-state {
      padding: 20px;
      text-align: center;
    }
  }
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
