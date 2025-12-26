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
          
          
          <div class="form-config" :style="{ maxHeight: formConfigExpanded ? 'calc(100vh - 380px)' : '80px' }">
            <div class="form-config__bar">
              <div class="form-config__hint">
                <el-tag size="small" :type="localData.form_str ? 'success' : 'info'">
                  {{ localData.form_str ? '已配置' : '未配置' }}
                </el-tag>
              </div>
              <el-switch
                v-model="formConfigExpanded"
                :disabled="displayModel"
                active-text="展开"
                inactive-text="简洁"
              />
            </div>
            <el-input class="form-custom-input" v-model="localData.form_str" readonly  placeholder="请输入表单结构" v-if="!formConfigExpanded"/>
            <FastForm
              :simple="!formConfigExpanded"
              v-model:config="localData.form_str"
              class="form-config__editor"
              
            />
          </div>
        </el-form-item>

        <!-- 变量值 (Value) -->
        <el-form-item label="变量值">
          <FastFormRender
            v-if="localData.form_str"
            :data="Handle.parse(localData.form_str)"
            v-model:form="localData.content"
            style="width: 100%"
          />
          <div v-else class="no-config-tip">请先配置表单结构</div>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { FastForm, FastFormRender, Handle } from 'fast-form';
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

// 表单配置折叠/展开：展开时为“完整编辑”，收起时为“simple(简洁)模式”
const formConfigExpanded = ref(false);

watch(
  () => localData.value.form_str,
  v => {
    // 没有配置时，强制收起（保持 UI 简洁）
    if (!String(v || '').trim()) formConfigExpanded.value = false;
  }
);

// 处理表单配置变化
const handleFormStrChange = () => {
  // 当表单结构变化时，尝试更新 content 结构但不丢失原有数据
  if (localData.value.content === '' || !localData.value.content) {
    localData.value.content = {};
  }

  try {
    // 获取新的结构默认值
    const newStructure = Handle.getDefault(Handle.parse(localData.value.form_str));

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

.form-config {
  width: 100%;
  overflow: hidden;
  position: relative;
  .form-custom-input{
    position: absolute;
    top: 39px;
    left: 10px;
    width: 80%;
    // height: 100%;
    z-index: 1;
  }
}

.form-config__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 6px;
}

.form-config__hint {
  display: flex;
  align-items: center;
  gap: 8px;
}

.form-config__editor {
  width: 100%;
}
</style>
