<template>
  <div @click.stop @mousedown.stop @mouseup.stop>
    <el-select
      :model-value="value"
      :placeholder="placeholder"
      :style="{ width: width }"
      clearable
      filterable
      allow-create
      :filter-method="filterAccount"
      :loading="loading"
      :disabled="disabled"
      :teleported="teleported"
      @visible-change="handleVisibleChange"
      @update:model-value="val => (value = val)"
      @change="handleChange"
    >
    <el-option v-for="item in filteredAccountList" :label="item.name" :value="item[type]" :key="item.id">
      <template #default>
        <div>
          <span>{{ item.name }}</span>
          <span style="font-size: 12px; color: #909399" v-if="item.tags && item.tags.length > 0"
            >(
            <span v-for="(tag, index) in item.tags" :key="tag">
              {{ tag }}<span v-if="index < item.tags.length - 1">, </span>
            </span>
            )
          </span>
        </div>
      </template>
    </el-option>

    <!-- 空状态 -->
    <template #empty>
      <div v-if="!loading" class="empty-state">
        <el-empty description="暂无账号数据" :image-size="60">
          <el-button type="primary" size="small" @click="handleRefresh"> 刷新数据 </el-button>
        </el-empty>
      </div>
    </template>
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, computed } from 'vue';
import { account } from '@/api';
import { ElMessage } from 'element-plus';

interface AccountItem {
  id: string;
  name: string;
  tags?: string[];
  type?: string;
  [key: string]: any;
}

interface Props {
  placeholder?: string;
  disabled?: boolean;
  width?: string;
  accountType?: string; // 账号类型，如 'aws', 'cloudflare' 等
  type?: string;
  teleported?: boolean;
  // 兼容不同用法：部分地方用 v-model，部分地方用 v-model:objValue
  modelValue?: string | number;
  objValue?: string | number;
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择账号',
  disabled: false,
  width: '200px',
  accountType: 'aws',
  type: 'name',
  teleported: true,
  modelValue: undefined,
  objValue: undefined,
});

const emit = defineEmits<{
  (e: 'change', account: AccountItem | null): void;
  (e: 'update:modelValue', v: string | number | undefined): void;
  (e: 'update:objValue', v: string | number | undefined): void;
}>();

const value = computed<string | number | undefined>({
  get: () => (props.objValue ?? props.modelValue) as any,
  set: v => {
    emit('update:modelValue', v);
    emit('update:objValue', v);
  },
});

const accountList = ref<AccountItem[]>([]);
const filteredAccountList = ref<AccountItem[]>([]);
const loading = ref(false);

// 获取账号列表
const getAccountList = async () => {
  if (loading.value) return;

  try {
    loading.value = true;
    const res = await account.getList({
      page: 1,
      page_size: 999,
      type: props.accountType,
    });

    accountList.value = res.list || [];
    filteredAccountList.value = res.list || [];
  } catch (error) {
    console.error('获取账号列表失败:', error);
    // ElMessage.error('获取账号列表失败')
  } finally {
    loading.value = false;
  }
};

// 过滤账号
const filterAccount = (query: string) => {
  if (query) {
    filteredAccountList.value = accountList.value.filter((item: AccountItem) => {
      return (
        item.name.toLowerCase().includes(query.toLowerCase()) ||
        (item.tags && item.tags.some((tag: string) => tag.toLowerCase().includes(query.toLowerCase())))
      );
    });
  } else {
    filteredAccountList.value = accountList.value;
  }
};

// 处理下拉框显示状态变化
const handleVisibleChange = async (visible: boolean) => {
  if (visible && accountList.value.length === 0) {
    await getAccountList();
  }
};

// 处理选择变化
const handleChange = (val: string | number) => {
  // 同步 v-model（兼容 modelValue/objValue）
  value.value = val;
  const selectedAccount = accountList.value.find(item => item[props.type] === val);
  emit('change', selectedAccount || null);
};

// 刷新数据
const handleRefresh = async () => {
  await getAccountList();
};

// 组件挂载时初始化数据
onMounted(async () => {
  await getAccountList();
});

// 暴露方法
defineExpose({
  refresh: handleRefresh,
  getAccountList,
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
