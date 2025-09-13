<template>
  <div class="object-input-container">
    <div class="object-pairs">
      <div v-for="(pair, index) in objectPairs" :key="index" class="key-value-pair">
        <el-input v-model="pair.key" placeholder="属性名" class="key-input" @input="debouncedUpdateValue" />
        <el-input v-model="pair.value" placeholder="属性值" class="value-input" @input="debouncedUpdateValue" />
        <!-- <el-button circle size="small" @click="removePair(index)"> -->
        <el-icon v-if="!isReadonlyKey(pair.key)" size="20" color="" @click="removePair(index)" style="cursor: pointer">
          <Delete />
        </el-icon>
        <el-icon v-else size="20" color="#ccc" style="cursor: not-allowed" title="云函数参数不可删除">
          <Delete />
        </el-icon>
        <!-- </el-button> -->
      </div>
    </div>
    <el-button size="small" type="primary" @click="addPair"> 添加属性 </el-button>
  </div>
</template>

<script setup lang="ts">
import { Delete } from '@element-plus/icons-vue';
import { ref, watch, nextTick } from 'vue';

/**
 * 对象输入组件的属性定义
 */
interface Props {
  /** 对象值 */
  modelValue: Record<string, any>;
  /** 只读键列表 */
  readonlyKeys?: string[];
  /** 是否禁用 */
  disabled?: boolean;
  /** 占位符 */
  placeholder?: {
    key?: string;
    value?: string;
  };
}

/**
 * 组件事件定义
 */
interface Emits {
  /** 更新对象值 */
  (e: 'update:modelValue', value: Record<string, any>): void;
}

/**
 * 组件属性
 */
const props = defineProps<Props>();

/**
 * 组件事件
 */
const emit = defineEmits<Emits>();

/**
 * 对象键值对数组
 */
const objectPairs = ref<Array<{ key: string; value: string }>>([]);

/**
 * 防抖定时器
 */
let updateTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * 是否正在内部更新（避免循环更新）
 */
let isInternalUpdate = false;

/**
 * 检查当前objectPairs是否与modelValue一致
 * @returns {boolean} 是否一致
 */
const isPairsMatchModelValue = (): boolean => {
  try {
    const currentObj: Record<string, string> = {};
    let hasValidPairs = false;

    objectPairs.value.forEach(pair => {
      if (pair.key.trim() && pair.value.trim()) {
        currentObj[pair.key.trim()] = pair.value.trim();
        hasValidPairs = true;
      }
    });

    const modelValueKeys = props.modelValue ? Object.keys(props.modelValue) : [];
    const currentKeys = Object.keys(currentObj);

    // 如果键数量不同，则不一致
    if (modelValueKeys.length !== currentKeys.length) {
      return false;
    }

    // 检查每个键值对是否一致
    for (const key of modelValueKeys) {
      if (currentObj[key] !== String((props.modelValue as Record<string, unknown>)[key])) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
};

/**
 * 初始化对象键值对
 */
const initializePairs = (): void => {
  // 如果是内部更新触发的，跳过重新初始化
  if (isInternalUpdate) {
    return;
  }

  // 如果当前pairs已经与modelValue一致，则不需要重新初始化
  if (isPairsMatchModelValue()) {
    return;
  }

  try {
    if (props.modelValue && Object.keys(props.modelValue).length > 0) {
      const obj = props.modelValue;
      objectPairs.value = Object.entries(obj).map(([key, value]) => ({
        key,
        value: String(value),
      }));
    } else {
      objectPairs.value = [{ key: '', value: '' }];
    }
  } catch (error) {
    console.error('Failed to initialize object pairs:', error);
    objectPairs.value = [{ key: '', value: '' }];
  }
};

/**
 * 添加键值对
 */
const addPair = (): void => {
  console.log('添加键值对', objectPairs.value);
  objectPairs.value.push({ key: '', value: '' });
  updateValue();
};

/**
 * 检查键名是否为只读（不可删除）
 * @param key 键名
 * @returns {boolean} 是否为只读
 */
const isReadonlyKey = (key: string): boolean => {
  return props.readonlyKeys ? props.readonlyKeys.includes(key) : false;
};

/**
 * 移除键值对
 * @param index 索引
 */
const removePair = (index: number): void => {
  const pair = objectPairs.value[index];
  // 检查是否为只读键，如果是则不允许删除
  if (isReadonlyKey(pair.key)) {
    return;
  }

  // if (objectPairs.value.length > 1) {
  objectPairs.value.splice(index, 1);
  updateValue();
  // }
};

/**
 * 防抖更新对象值
 */
const debouncedUpdateValue = (): void => {
  if (updateTimer) {
    clearTimeout(updateTimer);
  }

  updateTimer = setTimeout(() => {
    updateValue();
  }, 300); // 300ms防抖
};

/**
 * 更新对象值
 */
const updateValue = (): void => {
  const obj: Record<string, string> = {};
  let hasValidPairs = false;

  objectPairs.value.forEach(pair => {
    if (pair.key.trim() && pair.value.trim()) {
      obj[pair.key.trim()] = pair.value.trim();
      hasValidPairs = true;
    }
  });

  // 检查新值是否与当前modelValue相同，避免不必要的更新
  const currentModelValue = props.modelValue || {};
  const currentKeys = Object.keys(currentModelValue);
  const newKeys = Object.keys(obj);

  // 比较键数量和内容
  let isChanged = currentKeys.length !== newKeys.length;
  if (!isChanged) {
    for (const key of newKeys) {
      if (obj[key] !== String((currentModelValue as Record<string, unknown>)[key])) {
        isChanged = true;
        break;
      }
    }
  }

  // 只有在值真正改变时才触发更新
  if (isChanged) {
    isInternalUpdate = true;
    emit('update:modelValue', obj);
    nextTick(() => {
      isInternalUpdate = false;
    });
  }
};
/**
 * 监听modelValue变化，同步更新内部状态
 */
watch(
  () => props.modelValue,
  () => {
    initializePairs();
  },
  { immediate: true, deep: true }
);
</script>

<style scoped>
.object-input-container {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 12px;
  background-color: #fafafa;
}

.object-input-container.has-error {
  /* border-color: #f56c6c; */
}

.object-pairs {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}

.key-value-pair {
  display: flex;
  gap: 8px;
  align-items: center;
}

.key-input {
  flex: 1;
}

.value-input {
  flex: 2;
}

.field-error {
  /* color: #f56c6c; */
  font-size: 12px;
  margin-top: 4px;
}
</style>
