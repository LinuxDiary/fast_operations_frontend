<template>
  <el-select popper-class="resource-select-popper" :multiple="multiple" v-model="selectedValue"
    :placeholder="placeholder" :disabled="disabled" :size="size" clearable @change="handleChange"
    @visible-change="handleVisibleChange" style="width: 200px;" :collapse-tags="multiple"
    :collapse-tags-tooltip="multiple" :max-collapse-tags="multiple ? 3 : undefined">
    <el-option v-for="item in flattenedOptions" :key="item.value" :label="item.label" :value="item.value"
      :style="{ paddingLeft: `${item.level * 20 + 12}px` }" :disabled="!multiple && item.type === 'directory'"
      @click.stop="handleOptionClick(item, $event)">
      <div class="resource-option">
        <div class="resource-icon">
          <el-icon v-if="item.type === 'directory' && !item.expanded">
            <FolderOpened />
          </el-icon>
          <el-icon v-else-if="item.type === 'directory' && item.expanded">
            <Folder />
          </el-icon>
          <el-icon v-else>
            <Document />
          </el-icon>
        </div>
        <span class="resource-label">{{ item.label }}</span>
        <el-icon v-if="item.loading" class="loading-icon">
          <Loading />
        </el-icon>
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
import { FolderOpened, Folder, Document, Loading } from '@element-plus/icons-vue'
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

// 处理选项点击
const handleOptionClick = async (item: TreeNode, event: Event) => {
  if (item.type === 'directory') {
    // 如果是目录，展开/收起，并阻止事件冒泡
    event.preventDefault()
    event.stopPropagation()
    await toggleExpand(item)
    return false
  }
  // 文件夹不加入已选项，只有文件才能被选中
}

// 处理选择变化
const handleChange = (values: string | string[]) => {
  if (props.multiple) {
    // 多选模式
    const valuesArray = Array.isArray(values) ? values : [values]
    // 过滤掉文件夹，只保留文件
    const fileNodes = flattenedOptions.value.filter(item =>
      valuesArray.includes(item.value) && item.type !== 'directory'
    )

    // 更新selectedValue，移除文件夹的值
    const fileValues = fileNodes.map(node => node.value)
    selectedValue.value = fileValues

    emit('change', fileNodes)
  } else {
    // 单选模式
    const value = Array.isArray(values) ? values[0] : values
    if (value) {
      const selectedNode = flattenedOptions.value.find(item => item.value === value)
      if (selectedNode && selectedNode.type !== 'directory') {
        selectedValue.value = value
        emit('change', selectedNode)
      } else {
        // 如果选择的是文件夹，清空选择
        selectedValue.value = ''
        emit('change', null)
      }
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
  width: 100%;

  .resource-icon {
    margin-right: 8px;
    display: flex;
    align-items: center;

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

  .loading-icon {
    margin-left: auto;
    color: #409eff;
    animation: rotate 1s linear infinite;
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
