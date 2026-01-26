<template>
  <el-select
    v-model="internalValue"
    multiple
    placeholder="请选择权限"
    style="width: 100%"
    clearable
    popper-class="permission-select__popper"
    collapse-tags
    collapse-tags-tooltip
    :max-collapse-tags="3"
  >
    <template #header>
      <div class="permission-select__header">
        <el-checkbox
          class="permission-select__checkall"
          :model-value="checkAll"
          :indeterminate="indeterminate"
          @change="toggleCheckAll"
        >
          全选
        </el-checkbox>
        <el-input
          v-model="inputText"
          placeholder="搜索权限（名称/键/组）"
          size="small"
          clearable
          @keyup.enter="applySearch"
          style="flex: 1"
        />
        <el-button type="primary" size="small" @click="applySearch" style="margin-left: 8px">搜索</el-button>
      </div>
    </template>
    <el-option v-for="p in filteredOptions" :key="p.value" :label="p.label" :value="p.value" :disabled="p.disabled">
      <div class="vpc-option">
        <span>{{ p.label }}</span>
      </div>
    </el-option>
  </el-select>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';

interface Props {
  modelValue?: number[];
  options: UI.Option[];
}
const props = defineProps<Props>();
const emit = defineEmits<{
  'update:modelValue': [value: number[] | undefined];
}>();

const internalValue = ref<number[] | undefined>(props.modelValue);
watch(
  () => props.modelValue,
  v => {
    internalValue.value = v;
  }
);
watch(internalValue, v => {
  emit('update:modelValue', v);
});

const inputText = ref<string>('');
const keyword = ref<string>('');

const applySearch = () => {
  keyword.value = inputText.value.trim();
};

const filteredOptions = computed<UI.Option[]>(() => {
  if (!keyword.value) return props.options;
  const k = keyword.value.toLowerCase();
  return props.options.filter(opt => {
    const label = String(opt.label ?? '').toLowerCase();
    const valueStr = String(opt.value ?? '').toLowerCase();
    return label.includes(k) || valueStr.includes(k);
  });
});

const selectableValues = computed<number[]>(() => {
  return filteredOptions.value
    .filter(opt => !opt.disabled)
    .map(opt => Number(opt.value))
    .filter(v => Number.isFinite(v));
});

const selectedSet = computed(() => new Set((internalValue.value ?? []).map(v => Number(v))));

const checkedCount = computed(() => selectableValues.value.filter(v => selectedSet.value.has(v)).length);

const checkAll = computed(() => selectableValues.value.length > 0 && checkedCount.value === selectableValues.value.length);

const indeterminate = computed(() => checkedCount.value > 0 && checkedCount.value < selectableValues.value.length);

const toggleCheckAll = (val: boolean | string | number) => {
  const on = Boolean(val);
  internalValue.value = on ? [...selectableValues.value] : [];
};
</script>

<style scoped lang="scss">
.permission-select__header {
  display: flex;
  align-items: center;
  padding: 8px;
  border-bottom: 1px solid var(--el-border-color-light);
  background: var(--el-bg-color);
}
.permission-select__checkall {
  margin-right: 10px;
  flex-shrink: 0;
}
.permission-select__popper {
  min-width: 300px;
}
.vpc-option {
  display: flex;
  align-items: center;
}
</style>
