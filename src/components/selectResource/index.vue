<template>
  <el-select popper-class="resource-select-popper" :multiple="multiple" v-model="selectedValue"
    :placeholder="placeholder" :disabled="disabled" :size="size" clearable @change="handleChange"
    @visible-change="handleVisibleChange" style="width: 200px;" :collapse-tags="multiple"
    :collapse-tags-tooltip="multiple" :max-collapse-tags="multiple ? 3 : undefined">
    <el-option v-for="item in flattenedOptions" :key="item.value" :label="item.label" :value="item.value"
      :style="{ paddingLeft: `${item.level * 20 + 12}px`}">
      <div class="resource-option">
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
    </el-option>

    <!-- 空状态 -->
    <template #empty>
      <div v-if="!loading" class="empty-state">
        <el-empty :description="'暂无资源数据'" :image-size="80" />
      </div>
    </template>
  </el-select>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Folder, Document, Loading, ArrowRight, ArrowDown } from '@element-plus/icons-vue'
import { resourceSpace } from '@/api/internal'
import { ElMessage } from 'element-plus'

interface ResourceItem {
  rs_id: string
  rs_name: string
  rs_path: string
  rs_type: 'directory' | 'image' | 'text' | string
  rs_description?: string
  create_time: string
  update_time: string
  size?: number
}

interface TreeNode {
  value: string
  label: string
  type: string
  level: number
  path: string
  expanded: boolean
  loading: boolean
  children?: TreeNode[]
  parent?: TreeNode
}

interface Props {
  placeholder?: string
  disabled?: boolean
  size?: 'large' | 'default' | 'small'
  multiple?: boolean // 是否多选，默认为true
  onlyDirectory?: boolean // 是否只显示目录
  rootPath?: string // 根路径
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择资源',
  disabled: false,
  size: 'default',
  multiple: true,
  onlyDirectory: false,
  rootPath: '/'
})

const emit = defineEmits(['change'])

const selectedValue = defineModel<string | string[]>()

const loading = ref(false)
const treeData = ref<TreeNode[]>([])

// 扁平化的选项列表，用于显示
const flattenedOptions = computed(() => {
  const flatten = (nodes: TreeNode[], result: TreeNode[] = []): TreeNode[] => {
    for (const node of nodes) {
      result.push(node)
      if (node.expanded && node.children) {
        flatten(node.children, result)
      }
    }
    return result
  }
  return flatten(treeData.value)
})

// 获取资源列表
const getResourceList = async (path: string = '/'): Promise<ResourceItem[]> => {
  try {
    const queryData = {
      page: 1,
      pageSize: 999,
      rs_name: '',
      rs_type: '',
      rs_path: path
    }

    const res = await resourceSpace.getResourceList(queryData)
    return res.list || []
  } catch (error) {
    console.error('获取资源列表失败:', error)
    ElMessage.error('获取资源列表失败')
    return []
  }
}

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
    parent
  }
}

// 加载根目录
const loadRootData = async () => {
  loading.value = true
  try {
    const resources = await getResourceList(props.rootPath)
    treeData.value = resources
      .filter(item => !props.onlyDirectory || item.rs_type === 'directory')
      .map(item => convertToTreeNode(item, 0))
  } catch (error) {
    console.error('加载根目录失败:', error)
  } finally {
    loading.value = false
  }
}

// 展开/收起节点
const toggleExpand = async (node: TreeNode) => {
  if (node.type !== 'directory') return

  if (node.expanded) {
    // 收起节点
    node.expanded = false
    node.children = []
  } else {
    // 展开节点
    node.loading = true
    try {
      const resources = await getResourceList(node.path)
      const children = resources
        .filter(item => !props.onlyDirectory || item.rs_type === 'directory')
        .map(item => convertToTreeNode(item, node.level + 1, node))

      node.children = children
      node.expanded = true
    } catch (error) {
      console.error('加载子目录失败:', error)
      ElMessage.error('加载子目录失败')
    } finally {
      node.loading = false
    }
  }
}

// 处理选项点击 - 现在由el-option的默认行为处理选择逻辑

// 处理选择变化
const handleChange = (values: string | string[]) => {
  if (props.multiple) {
    // 多选模式
    const valuesArray = Array.isArray(values) ? values : [values]
    // 获取所有选中的节点（包括文件和文件夹）
    const selectedNodes = flattenedOptions.value.filter(item =>
      valuesArray.includes(item.value)
    )

    selectedValue.value = valuesArray
    emit('change', selectedNodes)
  } else {
    // 单选模式
    const value = Array.isArray(values) ? values[0] : values
    if (value) {
      const selectedNode = flattenedOptions.value.find(item => item.value === value)
      selectedValue.value = value
      emit('change', selectedNode)
    } else {
      selectedValue.value = ''
      emit('change', null)
    }
  }
}

// 处理下拉框显示状态变化
const handleVisibleChange = async (visible: boolean) => {
  if (visible && treeData.value.length === 0) {
    await loadRootData()
  }
}

// 组件挂载时加载数据
onMounted(async () => {
  // 初始化selectedValue的默认值
  if (selectedValue.value === undefined) {
    selectedValue.value = props.multiple ? [] : ''
  }
  await loadRootData()
})

// 根据文件路径预加载目录结构
const preloadPathStructure = async (filePaths: string[]) => {
  console.log(filePaths)
  const pathsToLoad = new Set<string>()

  // 解析所有文件路径，提取需要加载的目录路径
  filePaths.forEach(filePath => {
    const pathParts = filePath.split('/').filter(Boolean)

    // 逐级构建路径，除了最后一个文件名
    for (let i = 0; i < pathParts.length - 1; i++) {
      const dirPath = '/' + pathParts.slice(0, i + 1).join('/')
      pathsToLoad.add(dirPath)
    }
  })

  // 按路径深度排序，确保父目录先加载
  const sortedPaths = Array.from(pathsToLoad).sort((a, b) => {
    return a.split('/').length - b.split('/').length
  })

  // 逐级加载目录
  for (const path of sortedPaths) {
    await loadDirectoryByPath(path)
  }
}

// 根据路径加载指定目录
const loadDirectoryByPath = async (targetPath: string) => {
  console.log(targetPath)
  const pathParts = targetPath.split('/').filter(Boolean)
  let currentNodes = treeData.value

  for (const part of pathParts) {
    // 查找当前层级中的目录节点，使用文件夹名匹配
    let targetNode = currentNodes.find(node =>
      node.type === 'directory' && node.label === part
    )

    if (targetNode) {
      // 如果节点存在但未展开，则展开它
      if (!targetNode.expanded) {
        await toggleExpand(targetNode)
      }
      // 移动到下一层级
      currentNodes = targetNode.children || []
    } else {
      // 如果找不到节点，可能需要先加载父级目录
      break
    }
  }
}

// 暴露方法
defineExpose({
  refresh: loadRootData,
  expandNode: toggleExpand,
  preloadPathStructure
})
</script>
<style lang="scss">
.resource-select-popper {

  .el-select-dropdown__item.is-disabled {
    // color: inherit !important;
    cursor: pointer !important;
    color: var(--el-text-color-regular) !important;

    &:hover {
      background-color: #f5f7fa !important;
    }

    .resource-option {
      .resource-icon .el-icon {
        color: #606266 !important;

        &:hover {
          color: #409eff !important;
        }
      }
    }
  }
}
</style>
<style scoped lang="scss">
.resource-option {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;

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
      cursor: pointer;
      color: #606266;

      &:hover {
        color: #409eff;
      }
    }
  }

  .resource-label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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

.empty-state {
  padding: 20px;
  text-align: center;
}

:deep(.el-select-dropdown__item) {
  height: auto;
  padding: 8px 0;

  &:hover {
    background-color: #f5f7fa;
  }

  &.selected {
    background-color: #ecf5ff;
    color: #409eff;
  }
}
</style>
