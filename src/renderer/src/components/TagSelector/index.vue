<template>
  <div @click.stop @mousedown.stop @mouseup.stop style="width: 200px">
    <el-select
      v-model="selectedTags"
      :placeholder="placeholder"
      multiple
      filterable
      allow-create
      default-first-option
      collapse-tags
      collapse-tags-tooltip
      :max-collapse-tags="3"
      style="width: 100%"
      :reserve-keyword="false"
      :disabled="disabled"
      :size="size"
      clearable
      @change="handleTagChange"
      @click.stop
      @mousedown.stop
      @mouseup.stop
    >
      <template #header>
        <el-checkbox
          v-model="isAllSelected"
          :indeterminate="isIndeterminate"
          @change="handleSelectAllChange"
          :disabled="availableTags.length === 0"
          @click.stop
          @mousedown.stop
        >
          全选
        </el-checkbox>
      </template>
      <el-option
        v-for="tag in availableTags"
        :key="tag"
        :label="tag"
        :value="tag"
        @click.stop
        @mousedown.stop
        @mouseup.stop
      >
        <div class="tag-option-content">
          <span class="tag-label">{{ tag }}</span>
          <el-icon class="tag-delete-icon" @click.stop="handleDeleteTag(tag)">
            <Close />
          </el-icon>
        </div>
      </el-option>
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useTagsStore } from '@/stores/tags';
import { Close } from '@element-plus/icons-vue';
// import { getAllTags } from '@/api'

/**
 * 组件属性定义
 */
interface Props {
  modelValue?: string[]; // v-model绑定值
  placeholder?: string; // 占位符
  disabled?: boolean; // 是否禁用
  size?: 'large' | 'default' | 'small'; // 尺寸
  maxTags?: number; // 最大显示标签数量
  isShowHeader?: boolean; // 是否显示header
  type?: string; // 标签类型标识
}

/**
 * 设置默认值
 */
const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择或输入标签',
  disabled: false,
  size: 'default',
  maxTags: 20,
  isShowHeader: false,
  type: 'default',
});

/**
 * 定义事件
 */
interface Emits {
  'update:modelValue': [value: string[]];
  change: [value: string[]];
}

const emit = defineEmits<Emits>();

// 初始化store
const tagsStore = useTagsStore();

// 响应式数据
const selectedTags = ref<string[]>(props.modelValue || []);

/**
 * 计算属性：是否全选
 */
const isAllSelected = computed({
  get: () => {
    if (availableTags.value.length === 0) return false;
    return availableTags.value.every(tag => selectedTags.value.includes(tag));
  },
  set: (value: boolean) => {
    if (value) {
      // 全选：选中所有可用标签
      selectedTags.value = availableTags.value;
    } else {
      // 取消全选：清空选中的标签
      selectedTags.value = [];
    }
  },
});

/**
 * 计算属性：是否为半选状态
 */
const isIndeterminate = computed(() => {
  const selectedCount = selectedTags.value.filter(value =>
    availableTags.value.some((tag: any) => tag === value)
  ).length;
  return selectedCount > 0 && selectedCount < availableTags.value.length;
});

/**
 * 计算属性：获取可用标签列表（根据类型获取对应的标签）
 */
const availableTags = computed(() => {
  // 获取指定类型的标签
  const storeTags = tagsStore.getRecentTags(props.type, props.maxTags);

  // 去重
  const uniqueTags = storeTags.reduce((acc: string[], current: string) => {
    const exists = acc.find(tag => tag === current);
    if (!exists) {
      acc.push(current);
    }
    return acc;
  }, []);

  // 限制数量
  return uniqueTags.slice(0, props.maxTags);
});

/**
 * 监听modelValue变化
 */
watch(
  () => props.modelValue,
  newValue => {
    selectedTags.value = newValue || [];
  },
  { immediate: true }
);

/**
 * 监听selectedTags变化，同步到父组件
 */
watch(
  selectedTags,
  newValue => {
    emit('update:modelValue', newValue);
  },
  { deep: true }
);

/**
 * 处理标签变化事件
 * @param values 选中的标签值数组
 */
const handleTagChange = (values: string[]) => {
  values.forEach(value => {
    if (value) {
      // 检查是否是新创建的标签
      const existingTag = tagsStore.getTagByValue(value, props.type);
      if (!existingTag) {
        // 自动保存新创建的标签到指定类型
        tagsStore.addTag(value, props.type);
      }
    }
  });

  emit('change', values);
};

/**
 * 处理全选checkbox变化
 * @param value 是否选中
 */
const handleSelectAllChange = (value: boolean) => {
  isAllSelected.value = value;
};

/**
 * 处理删除标签
 * @param tag 要删除的标签
 */
const handleDeleteTag = (tag: string) => {
  // 从tags store中删除标签
  tagsStore.removeTag(tag, props.type);

  // 如果当前选中的标签中包含被删除的标签，也要从选中列表中移除
  if (selectedTags.value.includes(tag)) {
    selectedTags.value = selectedTags.value.filter(t => t !== tag);
  }
};

// const allTags = ref<any>([])
// const getTags = async () => {
//   const res = await getAllTags()
//   allTags.value = res.tags
// }
onMounted(async () => {
  // await getTags()
});
</script>

<style scoped>
.el-select {
  width: 100%;
}

.tag-option-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.tag-label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tag-delete-icon {
  margin-left: 8px;
  color: #c0c4cc;
  cursor: pointer;
  transition: color 0.3s;
  flex-shrink: 0;
}

.tag-delete-icon:hover {
  color: #f56c6c;
}
</style>
