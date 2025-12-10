<template>
  <div class="data-editor" @click.stop>
    <div class="editor-content">
      <el-form label-width="100px" size="small" :disabled="displayModel">
        <!-- 描述 -->
        <el-form-item label="描述" style="margin-bottom: 7px">
          <el-input v-model="localData.description" placeholder="请输入描述" clearable />
        </el-form-item>

        <!-- 表单配置 (Type) -->
        <el-form-item label="表单配置" required style="margin-bottom: 7px" v-if="showFormConfig">
          <customFieldBuilder
            v-model="localData.form_str"
            v-model:content="localData.content"
            style="width: 100%; max-height: calc(100vh - 380px)"
          />
        </el-form-item>

        <!-- 变量值 (Value) -->
        <el-form-item label="变量值">
          <anylysisScript
            v-if="localData.form_str"
            v-model="localData.content"
            :typeObj="parsedTypeObj"
            style="width: 100%"
          />
          <div v-else class="no-config-tip">请先配置表单结构</div>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import customFieldBuilder from '@/components/fast-form/builder/index.vue';
import anylysisScript from '@/components/fast-form/renderer/analysis/index.vue';
import TypeParser from '@/components/fast-form/utils/analysis';

interface EditorData {
  form_str: string;
  content: any;
  description: string;
}

interface Props {
  modelValue?: Record<string, any>;
  showFormConfig?: boolean;
  displayModel?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: () => ({}),
  showFormConfig: true,
  displayModel: false,
});

const emit = defineEmits<{
  'update:modelValue': [value: Record<string, any>];
}>();

const localData = ref<EditorData>({
  form_str: '',
  content: {},
  description: '',
});

// 解析 typeObj
const parsedTypeObj = computed(() => {
  if (!localData.value.form_str) return {};
  try {
    return TypeParser.parseType(localData.value.form_str);
  } catch (e) {
    console.error('Parse type error:', e);
    return {};
  }
});

// 处理表单配置变化
const handleFormStrChange = () => {
  // 当表单结构变化时，尝试更新 content 结构但不丢失原有数据
  if (localData.value.content === '' || !localData.value.content) {
    localData.value.content = {};
  }

  try {
    // 获取新的结构默认值
    const newStructure = TypeParser.typeChange(parsedTypeObj.value);

    // 如果 content 是对象，进行合并
    if (Object.prototype.toString.call(localData.value.content) === '[object Object]') {
      // 简单的合并策略，保留已有值
      if (newStructure && typeof newStructure === 'object') {
        // 1. 添加新字段
        for (const key in newStructure) {
          if (localData.value.content[key] === undefined) {
            localData.value.content[key] = newStructure[key];
          }
        }
        // 2. 移除不存在的字段
        for (const key in localData.value.content) {
          if (!(key in newStructure)) {
            delete localData.value.content[key];
          }
        }
      }
    } else {
      // 如果 content 不是对象，重置为新结构
      localData.value.content = newStructure;
    }
  } catch (e) {
    console.error('Type change error:', e);
  }
};

// 标记是否正在内部更新
const isInternalUpdate = ref(false);

// 同步到父组件
const syncToParent = () => {
  isInternalUpdate.value = true;
  emit('update:modelValue', { ...localData.value });
  nextTick(() => {
    isInternalUpdate.value = false;
  });
};

// 监听 form_str 变化，处理结构更新
watch(
  () => localData.value.form_str,
  (newVal, oldVal) => {
    if (newVal !== oldVal) {
      handleFormStrChange();
    }
  }
);

// 监听 localData 变化，同步到父组件
watch(
  localData,
  () => {
    // 避免循环更新
    if (!isInternalUpdate.value) {
      syncToParent();
    }
  },
  { deep: true }
);

// 初始化数据
const initData = (val: any) => {
  if (!val) return;
  // 只有当数据真正不同的时候才更新，避免不必要的重绘或循环
  if (
    val.form_str !== localData.value.form_str ||
    JSON.stringify(val.content) !== JSON.stringify(localData.value.content) ||
    val.description !== localData.value.description
  ) {
    localData.value = {
      form_str: val.form_str || '',
      content: val.content || {},
      description: val.description || '',
    };
  }
};

// 监听外部 modelValue 变化
watch(
  () => props.modelValue,
  newValue => {
    if (!isInternalUpdate.value) {
      initData(newValue);
    }
  },
  { immediate: true, deep: true }
);

defineExpose({
  syncToParent,
});
</script>

<style scoped lang="scss">
.data-editor {
  width: 100%;
  .editor-content {
    padding: 12px;

    .no-config-tip {
      color: #909399;
      font-size: 12px;
      padding: 8px 0;
    }
  }
}
</style>
