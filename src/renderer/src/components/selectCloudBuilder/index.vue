<template>
  <el-select
    v-model="value"
    :placeholder="placeholder"
    :style="{ width: width }"
    clearable
    filterable
    :filter-method="filterBuilder"
    :loading="loading"
    :disabled="disabled"
    @visible-change="handleVisibleChange"
    @change="handleChange"
  >
    <el-option
      v-for="item in filteredBuilderList"
      :key="item.id"
      :label="item.name || item.meta?.hostname || String(item.id)"
      :value="item.id"
    >
      <template #default>
        <div>
          <span>{{ item.name || item.meta?.hostname || ('#' + item.id) }}</span>
          <span v-if="item.meta?.ip || item.meta?.os" style="font-size: 12px; color: #909399">
            ({{ item.meta?.ip }}<span v-if="item.meta?.ip && item.meta?.os"> · </span>{{ item.meta?.os }})
          </span>
        </div>
      </template>
    </el-option>

    <template #empty>
      <div v-if="!loading" class="empty-state">
        <el-empty description="暂无云打包机器" :image-size="60">
          <el-button type="primary" size="small" @click="handleRefresh"> 刷新数据 </el-button>
        </el-empty>
      </div>
    </template>
  </el-select>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { builder } from '@/api';

interface Props {
  placeholder?: string;
  disabled?: boolean;
  width?: string;
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择云打包机器',
  disabled: false,
  width: '100%',
});

const value = defineModel<string>('objValue',{
  default: '',
});

const builderList = ref<API.CloudBuilderInfo[]>([]);
const filteredBuilderList = ref<API.CloudBuilderInfo[]>([]);
const loading = ref(false);

const getBuilderList = async () => {
  if (loading.value) return;
  try {
    loading.value = true;
    const res = await builder.getList({ page: 1, pageSize: 999 });
    const list: API.CloudBuilderInfo[] = Array.isArray(res) ? res : (res?.list ?? []);
    builderList.value = list;
    filteredBuilderList.value = list;
  } catch (error) {
    //
  } finally {
    loading.value = false;
  }
};

const filterBuilder = (query: string) => {
  if (query) {
    const q = query.toLowerCase();
    filteredBuilderList.value = builderList.value.filter(item => {
      const name = (item.name ?? '').toLowerCase();
      const host = (item.meta?.hostname ?? '').toLowerCase();
      const ip = (item.meta?.ip ?? '').toLowerCase();
      const os = (item.meta?.os ?? '').toLowerCase();
      return name.includes(q) || host.includes(q) || ip.includes(q) || os.includes(q);
    });
  } else {
    filteredBuilderList.value = builderList.value;
  }
};

const handleVisibleChange = async (visible: boolean) => {
  if (visible && builderList.value.length === 0) {
    await getBuilderList();
  }
};

const emit = defineEmits(['change']);
const handleChange = (val: string | number) => {
  const selected = builderList.value.find(item => item.id === val) ?? null;
  emit('change', selected);
};

const handleRefresh = async () => {
  await getBuilderList();
};

onMounted(async () => {
  await getBuilderList();
});

defineExpose({
  refresh: handleRefresh,
  getBuilderList,
});
</script>

<style scoped lang="scss">
.empty-state {
  padding: 20px;
  text-align: center;
}

:deep(.el-select-dropdown__item) {
  height: auto;
  padding: 8px 12px;
}

:deep(.el-select-dropdown__item.hover) {
  background-color: #f5f7fa;
}

:deep(.el-select-dropdown__item.selected) {
  background-color: #ecf5ff;
  color: #409eff;
}
</style>
