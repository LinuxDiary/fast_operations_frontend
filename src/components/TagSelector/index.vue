<template>
  <el-select v-model="selectedTags" :placeholder="placeholder" multiple filterable allow-create default-first-option
    :reserve-keyword="false" :disabled="disabled" :size="size" clearable @change="handleTagChange">
    <template #header v-if="isShowHeader">
      <slot name="header" />
    </template>
    <el-option v-for="tag in availableTags" :key="tag.id" :label="tag.label" :value="tag.value" />
  </el-select>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useTagsStore, type Tag } from '@/stores/tags'

/**
 * 组件属性定义
 */
interface Props {
  modelValue?: string[] // v-model绑定值
  placeholder?: string // 占位符
  disabled?: boolean // 是否禁用
  size?: 'large' | 'default' | 'small' // 尺寸
  maxTags?: number // 最大显示标签数量
  isShowHeader?: boolean // 是否显示header
}

/**
 * 设置默认值
 */
const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择或输入标签',
  disabled: false,
  size: 'default',
  maxTags: 20,
  isShowHeader:false
})

/**
 * 定义事件
 */
interface Emits {
  'update:modelValue': [value: string[]]
  'change': [value: string[]]
}

const emit = defineEmits<Emits>()

// 初始化store
const tagsStore = useTagsStore()

// 响应式数据
const selectedTags = ref<string[]>(props.modelValue || [])

/**
 * 计算属性：获取可用标签列表
 */
const availableTags = computed(() => {
  return tagsStore.getRecentTags(props.maxTags)
})

/**
 * 监听modelValue变化
 */
watch(
  () => props.modelValue,
  (newValue) => {
    selectedTags.value = newValue || []
  },
  { immediate: true }
)

/**
 * 监听selectedTags变化，同步到父组件
 */
watch(
  selectedTags,
  (newValue) => {
    emit('update:modelValue', newValue)
  },
  { deep: true }
)

/**
 * 处理标签变化事件
 * @param values 选中的标签值数组
 */
const handleTagChange = (values: string[]) => {
  values.forEach(value => {
    if (value) {
      // 检查是否是新创建的标签
      const existingTag = tagsStore.getTagByValue(value)
      if (!existingTag) {
        // 自动保存新创建的标签
        tagsStore.addTag(value, value)
      }
    }
  })

  emit('change', values)
}
</script>

<style scoped>
.el-select {
  width: 100%;
}
</style>