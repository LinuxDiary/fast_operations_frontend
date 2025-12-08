<template>
  <el-select
    v-model="value"
    :placeholder="placeholder"
    :style="{ width: width }"
    :disabled="disabled"
    clearable
    multiple
    :loading="loading"
    @visible-change="handleVisibleChange"
    @change="handleChange"
    class="user-select"
  >
    <template #header>
      <div class="search-header">
        <el-input
          v-model="localSearchUsername"
          placeholder="搜索用户名称"
          clearable
          @input="handleSearchInput"
          @keyup.enter="handleSearchClick"
          style="width: 250px"
        />
        <el-select
          v-model="localStatus"
          placeholder="请选择用户状态"
          clearable
          style="width: 200px"
          @change="handleSearchClick"
        >
          <el-option label="启用" value="1" />
          <el-option label="禁用" value="0" />
        </el-select>
        <el-button type="primary" @click="handleSearchClick" class="search-btn"> 搜索 </el-button>
      </div>
    </template>

    <el-option
      v-for="item in userList"
      :key="String(item.id)"
      :label="item.username"
      :value="type === 'id' ? item.id : item.username"
    >
      <template #default>
        <div class="option-row">
          <span class="option-name">{{ item.username }}</span>
          <span class="option-status" :class="Number(item.status) === 1 ? 'enabled' : 'disabled'">
            {{ Number(item.status) === 1 ? '启用' : '禁用' }}
          </span>
        </div>
      </template>
    </el-option>

    <template #empty>
      <div v-if="!loading" class="empty-state">
        <el-empty description="暂无用户数据" :image-size="60">
          <el-button type="primary" size="small" @click="refresh">刷新数据</el-button>
        </el-empty>
      </div>
    </template>
  </el-select>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { debounce } from 'lodash-es';
import { userManage } from '@/api/internal';
import type { Param } from '@/types/internal';
import type { API } from '@/types/api';

interface Props {
  placeholder?: string;
  disabled?: boolean;
  width?: string;
  type?: 'id' | 'username';
  pageSize?: number;
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择用户',
  disabled: false,
  width: '200px',
  type: 'id',
  pageSize: 999,
});

const value = defineModel<Array<string | number>>({ default: [] });

const userList = ref<API.UserInfo[]>([]);
const loading = ref(false);

const localSearchUsername = ref('');
const localStatus = ref<string>('');

const buildParams = (): Param.getUserListRequest => {
  const p: Param.getUserListRequest = { page: 1, pageSize: props.pageSize };
  if (localSearchUsername.value.trim()) p.username = localSearchUsername.value.trim();
  if (localStatus.value !== '') p.status = Number(localStatus.value);
  return p;
};

const fetchUsers = async (): Promise<void> => {
  if (loading.value) return;
  loading.value = true;
  try {
    const params = buildParams();
    const res = (await userManage.getUserList(params)) as unknown as API.PaginatedResponse<API.UserInfo>;
    const list = res.data ?? res.list ?? [];
    userList.value = list;
  } finally {
    loading.value = false;
  }
};

const handleVisibleChange = async (visible: boolean): Promise<void> => {
  if (visible && userList.value.length === 0) {
    await fetchUsers();
  }
};

const emit = defineEmits<{
  (e: 'change', users: API.UserInfo[]): void;
}>();

const handleChange = (vals: Array<string | number>): void => {
  const selected = userList.value.filter(u => {
    const comp = props.type === 'id' ? u.id : u.username;
    return vals.some(v => String(v) === String(comp));
  });
  emit('change', selected);
};

const handleSearchInput = debounce(() => {
  fetchUsers();
}, 300);

const handleSearchClick = () => {
  fetchUsers();
};

const refresh = async (): Promise<void> => {
  await fetchUsers();
};

onMounted(async () => {
  await fetchUsers();
});

defineExpose({ refresh });
</script>

<style scoped lang="scss">
.user-select {
  width: 100%;
}

.search-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
}

.empty-state {
  padding: 20px;
  text-align: center;
}

.option-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.option-name {
  font-size: 14px;
}

.option-status {
  font-size: 12px;
  color: #909399;
}

.option-status.enabled {
  color: #67c23a;
}

.option-status.disabled {
  color: #f56c6c;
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
