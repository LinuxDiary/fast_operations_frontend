<template>
  <div class="tag-selector">
    <el-select 
      v-model="selectedValue" 
      placeholder="请选择标签或输入新标签名称" 
      multiple
      filterable
      allow-create
      default-first-option
      :reserve-keyword="false"
      @change="handleTagChange"
    >
      <el-option v-for="item in tagsList" :key="item.key" :label="item.value" :value="item">
        {{ item.value }}
      </el-option>
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

// 定义props和emits
interface Props {
  modelValue?: any[]
}

interface Emits {
  (e: 'update:modelValue', value: any[]): void
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: () => []
})

const emit = defineEmits<Emits>()

// 响应式数据
const tagsList = ref<any[]>([])

// 计算属性实现v-model
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: any[]) => emit('update:modelValue', value)
})

/**
 * 从本地存储获取标签列表
 */
const getLocalTags = () => {
  try {
    const tags = localStorage.getItem('cloudHostTags')
    return tags ? JSON.parse(tags) : []
  } catch (error) {
    console.error('获取本地标签失败:', error)
    return []
  }
}

/**
 * 保存标签到本地存储
 */
const saveLocalTags = (tags: any[]) => {
  try {
    localStorage.setItem('cloudHostTags', JSON.stringify(tags))
  } catch (error) {
    console.error('保存本地标签失败:', error)
  }
}

/**
 * 获取标签列表
 */
const getTagsList = () => {
  const localTags = getLocalTags()
  tagsList.value = localTags
}

/**
 * 创建新标签
 */
const createTag = (inputValue: string) => {
  if (!inputValue || !inputValue.trim()) {
    ElMessage.warning('标签名称不能为空')
    return null
  }
  
  const tagName = inputValue.trim()
  
  // 检查是否已存在相同的标签
  const existingTag = tagsList.value.find(tag => tag.key === tagName || tag.value === tagName)
  if (existingTag) {
    ElMessage.warning(`标签 "${tagName}" 已存在`)
    return null
  }
  
  // 创建标签对象，key和value都使用相同的字符串
  const newTag = {
    key: tagName,
    value: tagName
  }
  
  // 添加到标签列表
  tagsList.value.push(newTag)
  
  // 保存到本地存储
  saveLocalTags(tagsList.value)
  
  ElMessage.success('标签创建成功')
  return newTag
}

/**
 * 处理标签选择变化
 */
const handleTagChange = (value: any[]) => {
  const processedTags: any[] = []
  
  for (const item of value) {
    if (typeof item === 'string') {
      // 用户输入的新标签
      const newTag = createTag(item)
      if (newTag) {
        processedTags.push(newTag)
      }
    } else if (item && typeof item === 'object') {
      // 已存在的标签对象
      processedTags.push(item)
    }
  }
  
  // 更新选中的标签
  selectedValue.value = processedTags
}

// 组件挂载时获取数据
onMounted(() => {
  getTagsList()
})
</script>

<style scoped>
.tag-selector {
  width: 100%;
}

/* 标签选择器样式优化 */
:deep(.el-select-dropdown__item) {
  height: auto !important;
  min-height: 34px;
  padding: 8px 20px;
  line-height: 1.4;
}
</style>