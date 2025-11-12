<template>
  <el-card class="select-resource-container">
    <!-- 已选择的资源标签区域 -->
    <div class="selected-tags-area">
      <div v-if="selectedTags.length === 0" class="empty-placeholder">
        {{ placeholder }}
      </div>
      <div v-else class="tags-container">
        <el-tag
          v-for="tag in selectedTags"
          :key="tag.value"
          closable
          size="default"
          :class="['resource-tag', { 'tag-selected': selectedTagForHighlight === tag.value }]"
          @close="removeTag(tag)"
          @click="handleTagClick(tag)"
        >
          <div class="tag-content">
            <el-icon class="tag-icon">
              <Folder v-if="tag.type === 'directory'" />
              <Document v-else />
            </el-icon>
            <FileNameDisplay
              :path="tag.label"
              :maxWidth="'200px'"
              :type="tag.type === 'directory' ? 'directory' : 'file'"
            />
          </div>
        </el-tag>
      </div>
    </div>

    <!-- 资源展示区域 -->
    <div v-if="resourceTree.length > 0" class="resources-display-area">
      <div class="resources-header">
        <!-- <h4>{{ currentClickedTag?.label }} 下的资源</h4> -->
        <!-- <el-button size="small" text @click="clearResourcesDisplay">
          <el-icon><Close /></el-icon>
        </el-button> -->
      </div>
      <div v-loading="resourcesLoading" class="resources-list">
        <NestedNode v-for="node in resourceTree" :key="node.id" :node="node" :level="0" />
      </div>
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { Folder, Document, Close } from '@element-plus/icons-vue';
import { resourceSpace } from '@/api/internal';
import { ElMessage } from 'element-plus';
import FileNameDisplay from '@/components/FileNameDisplay/index.vue';
import NestedNode from './NestedNode.vue';
import { joinPath } from '@/utils/path';
import type { ResourceConfigItem } from '@/types/typeTeam/resource-config';
import type { ResourceNode } from '@/types/typeTeam/select-resource';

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
  multiple?: boolean;
  onlyDirectory?: boolean;
  rootPath?: string;
  modelValue?: ResourceConfigItem[];
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择资源',
  disabled: false,
  size: 'default',
  multiple: true,
  onlyDirectory: false,
  rootPath: '/',
  modelValue: () => [],
});

const emit = defineEmits<{
  'update:modelValue': [value: ResourceConfigItem[]];
  change: [value: ResourceConfigItem[]];
}>();

// 响应式数据
const selectedTags = ref<TreeNode[]>([]);
const selectedValue = ref<string>('');
const resourceOptions = ref<ResourceItem[]>([]);
const loading = ref(false);
const resourceTree = ref<ResourceNode[]>([]);
const currentClickedTag = ref<TreeNode | null>(null);
const resourcesLoading = ref(false);
const selectedTagForHighlight = ref<string | null>(null);

// 监听modelValue变化，更新selectedTags
watch(
  () => props.modelValue,
  newValue => {
    if (newValue && newValue.length > 0) {
      selectedTags.value = newValue.map(item => ({
        value: String(item.id),
        label: item.label,
        path: item.path,
        type: item.type,
        level: 0,
        expanded: false,
        loading: false,
        children: item.type === 'directory' ? [] : undefined,
        parent: undefined,
      }));
    } else {
      selectedTags.value = [];
    }
  },
  { immediate: true, deep: true }
);

// 搜索资源
const searchResources = async (query: string) => {
  if (!query) {
    resourceOptions.value = [];
    return;
  }

  loading.value = true;
  try {
    const queryData = {
      page: 1,
      pageSize: 50,
      rs_name: query,
      rs_type: props.onlyDirectory ? 'directory' : '',
      rs_path: '',
      rs_id: '',
    };

    const res = await resourceSpace.getResourceList(queryData);
    resourceOptions.value = res.list || [];
  } catch (error) {
    console.error('搜索资源失败:', error);
    ElMessage.error('搜索资源失败');
    resourceOptions.value = [];
  } finally {
    loading.value = false;
  }
};

// 处理选择变化
const handleSelectChange = (value: string) => {
  if (!value) return;

  const selectedResource = resourceOptions.value.find(item => item.rs_id === value);
  if (!selectedResource) return;

  // 检查是否已存在
  const existingIndex = selectedTags.value.findIndex(tag => tag.value === value);
  if (existingIndex !== -1) {
    ElMessage.warning('该资源已存在');
    selectedValue.value = '';
    return;
  }

  // 添加到选中标签
  const newTag: TreeNode = {
    value: selectedResource.rs_id,
    label: selectedResource.rs_path,
    path: selectedResource.rs_path,
    type: selectedResource.rs_type,
    level: 0,
    expanded: false,
    loading: false,
    children: selectedResource.rs_type === 'directory' ? [] : undefined,
    parent: undefined,
  };

  selectedTags.value.push(newTag);
  selectedValue.value = '';

  // 发出更新事件
  emitUpdate();
};

// 处理tag点击事件
const handleTagClick = async (tag: TreeNode) => {
  // 处理高亮选中状态
  if (selectedTagForHighlight.value === tag.value) {
    // 如果点击的是已选中的tag，取消选中
    selectedTagForHighlight.value = null;
  } else {
    // 选中当前tag
    selectedTagForHighlight.value = tag.value;
  }

  if (tag.type !== 'directory') {
    ElMessage.info('只有文件夹类型的资源可以展开查看子资源');
    return;
  }

  // 如果点击的是同一个tag，则切换展开/折叠状态
  if (currentClickedTag.value && currentClickedTag.value.value === tag.value) {
    if (resourceTree.value.length > 0) {
      // 当前是展开状态，点击折叠
      clearResourcesDisplay();
    } else {
      // 当前是折叠状态，点击展开
      await loadTagResources(tag.path);
    }
  } else {
    // 点击的是不同的tag，直接展开
    currentClickedTag.value = tag;
    await loadTagResources(tag.path);
  }
};

// 加载指定路径下的资源
const loadTagResources = async (path: string) => {
  resourcesLoading.value = true;
  try {
    const queryData = {
      page: 1,
      pageSize: 100,
      rs_name: '',
      rs_type: '',
      rs_path: path,
      rs_id: '',
    };

    const res = await resourceSpace.getResourceList(queryData);
    const list: ResourceItem[] = res.list || [];
    // 将返回的资源转换为树节点，父路径为当前点击的标签路径
    resourceTree.value = list.map((item: ResourceItem) => {
      const isDir = item.rs_type === 'directory';
      const childPath = joinPath(path, item.rs_name, { ensureTrailingSlash: isDir });
      const displayPath = isDir ? childPath : childPath.replace(/\/+$/, '');
      const node: ResourceNode = {
        id: String(item.rs_id),
        name: item.rs_name,
        type: isDir ? 'directory' : (item.rs_type || 'file'),
        path: displayPath,
        parentPath: path,
        expanded: false,
        loading: false,
        children: isDir ? [] : undefined,
      };
      return node;
    });
  } catch (error) {
    console.error('加载资源失败:', error);
    ElMessage.error('加载资源失败');
    resourceTree.value = [];
  } finally {
    resourcesLoading.value = false;
  }
};

// 清除资源展示
const clearResourcesDisplay = () => {
  resourceTree.value = [];
  currentClickedTag.value = null;
};

// 处理资源项点击
const handleResourceItemClick = (resource: ResourceItem) => {
  // 检查是否已存在
  const existingIndex = selectedTags.value.findIndex(tag => tag.value === resource.rs_id);
  if (existingIndex !== -1) {
    ElMessage.warning('该资源已存在');
    return;
  }

  // 添加到选中标签
  const newTag: TreeNode = {
    value: resource.rs_id,
    label: resource.rs_path,
    path: resource.rs_path,
    type: resource.rs_type,
    level: 0,
    expanded: false,
    loading: false,
    children: resource.rs_type === 'directory' ? [] : undefined,
    parent: undefined,
  };

  selectedTags.value.push(newTag);
  emitUpdate();
  ElMessage.success('资源添加成功');
};

// 移除标签
const removeTag = (tag: TreeNode) => {
  const index = selectedTags.value.findIndex(item => item.value === tag.value);
  if (index !== -1) {
    selectedTags.value.splice(index, 1);

    // 如果移除的tag是当前正在展示资源的tag，清空资源展示区域
    if (currentClickedTag.value && currentClickedTag.value.value === tag.value) {
      clearResourcesDisplay();
    }

    // 如果移除的tag是当前高亮的tag，取消高亮
    if (selectedTagForHighlight.value === tag.value) {
      selectedTagForHighlight.value = null;
    }

    emitUpdate();
  }
};

// 发出更新事件（保留已存在资源的配置）
const emitUpdate = () => {
  // 将现有的配置列表按ID建立索引，用于保留配置
  const existingMap = new Map<string, ResourceConfigItem>(
    (props.modelValue ?? []).map(item => [String(item.id), item])
  );

  const resourceConfigItems: ResourceConfigItem[] = selectedTags.value.map(tag => {
    const existing = existingMap.get(String(tag.value));
    return {
      id: tag.value,
      label: tag.label,
      // 如果已有配置，保留用户填过的映射路径，否则默认使用当前路径
      inputValue: existing ? existing.inputValue : tag.path,
      path: tag.path,
      type: tag.type as 'directory' | 'file',
      // 保留远程路径与自动同步配置
      mapping_target: existing ? existing.mapping_target : '',
      auto_sync: existing ? existing.auto_sync : false,
    };
  });

  emit('update:modelValue', resourceConfigItems);
  emit('change', resourceConfigItems);
};

// 暴露方法供父组件调用
defineExpose({
  syncSelectedTags: (data: TreeNode[]) => {
    selectedTags.value = [...data];
  },
});
</script>

<style scoped lang="scss">
.select-resource-container {
  width: 100%;
  min-height: 120px;

  .selected-tags-area {
    min-height: 40px;
    // margin-bottom: 12px;
    padding: 2px 8px;
    border: 1px dashed #d9d9d9;
    border-radius: 6px;
    background-color: #fafafa;

    .empty-placeholder {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 44px;
      color: #999;
      font-size: 14px;
    }

    .tags-container {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: flex-start;

      .resource-tag {
        max-width: 300px;
        height: auto;
        padding: 8px 12px;
        margin: 4px 8px 4px 0;
        cursor: pointer;
        transition: all 0.3s ease;
        border-radius: 6px;
        background-color: #f0f2f5;
        border: 1px solid #d9d9d9;

        &:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          border-color: rgb(105, 140, 92);
          background-color: #ecf5ff;
        }

        &:active {
          transform: translateY(0);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
        }

        &.tag-selected {
          background-color: rgba(55, 203, 162, 0.2);
          // border-color: #37cba2;
          color: #37cba2;
          transform: translateY(-1px);
          box-shadow: 0 3px 8px rgba(73, 194, 111, 0.3);

          .tag-content .tag-icon {
            color: #37cba2;
          }

          &:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(64, 158, 255, 0.4);
          }
        }

        .tag-content {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          font-weight: 500;

          .tag-icon {
            flex-shrink: 0;
            font-size: 16px;
            color: #606266;
          }
        }
      }
    }
  }

  .resources-display-area {
    margin-top: 5px;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    background-color: #ffffff;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
    overflow: hidden;
    animation: slideDown 0.3s ease-out;

    @keyframes slideDown {
      from {
        opacity: 0;
        transform: translateY(-10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .resources-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 4px 18px;
      border-bottom: 1px solid #e4e7ed;
      background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);

      h4 {
        margin: 0;
        font-size: 15px;
        font-weight: 600;
        color: #495057;
        display: flex;
        align-items: center;
        gap: 8px;

        &::before {
          content: '';
          width: 4px;
          height: 16px;
          background: linear-gradient(135deg, #409eff, #67c23a);
          border-radius: 2px;
        }
      }

      .el-button {
        color: #909399;

        &:hover {
          color: #f56c6c;
          background-color: #fef0f0;
        }
      }
    }

    .resources-list {
      max-height: 320px;
      overflow-y: auto;
      padding: 12px;

      &::-webkit-scrollbar {
        width: 6px;
      }

      &::-webkit-scrollbar-track {
        background: #f1f1f1;
        border-radius: 3px;
      }

      &::-webkit-scrollbar-thumb {
        background: #c1c1c1;
        border-radius: 3px;

        &:hover {
          background: #a8a8a8;
        }
      }
      .resource-item-box {
        margin-bottom: 6px;
      }
      .resource-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 0px 16px;
        border-radius: 6px;
        border: 1px solid transparent;
        margin-bottom: 6px;
        .resource-type-tag {
          &.tag-directory {
            color: #2495ff;
            background: rgba(36, 149, 255, 0.2);
          }
          &.tag-file {
            color: #37cba2;
          }
        }

        &:last-child {
          margin-bottom: 0;
        }

        .resource-item-icon {
          flex-shrink: 0;
          font-size: 18px;
          color: #606266;
        }

        .el-tag {
          margin-right: auto;
          font-size: 12px;
        }
      }

      .resource-item-readonly {
        cursor: default;
        background-color: #f8f9fa;
        border-color: #e9ecef;
        opacity: 0.8;

        .resource-item-icon {
          color: #868e96;
        }
      }
    }
  }
}
</style>
