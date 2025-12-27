<template>
  <el-select
    v-model="value"
    :placeholder="placeholder"
    :loading="loading"
    @visible-change="handleVisibleChange"
    class="cf-domain-select"
    @change="handleChange"
    clearable
    :disabled="disabled"
  >
    <template #header>
      <div class="search-header">
        <el-input
          v-model="localSearchKeyword"
          placeholder="搜索域名"
          clearable
          @input="handleSearchInput"
          @keyup.enter="handleSearchClick"
          style="width: 250px"
        />
        <el-button type="primary" @click="handleSearchClick" class="search-btn"> 搜索 </el-button>
      </div>
    </template>

    <el-option v-for="item in domainList" :key="item.id" :label="item.name" :value="item.name" class="domain-option">
      <div class="option-content">
        <div class="option-main">
          <div class="domain-wrap">
            <div class="domain-name">
              <span class="option-name">{{ item.name }}</span>
              <el-tag v-if="item.status" size="small" class="option-tag">{{ item.status }}</el-tag>
            </div>
            <div class="domain-info">
              <span class="domain-id">ID: {{ item.id }}</span>
            </div>
          </div>
        </div>
      </div>
    </el-option>
  </el-select>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { cloudflare } from '@/api';
import type { Param } from '@/types/indexApi';
import type { DnsDomain } from '@/types/dns';
import { searchParams } from '@/utils';

interface Props {
  placeholder?: string;
  disabled?: boolean;
  accountId?: string | number;
  defaultFirst?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择域名',
  disabled: false,
  accountId: undefined,
  defaultFirst: false,
});

const value = defineModel<string>('objValue',{
  default: '',
});

const domainList = ref<DnsDomain[]>([]);
const loading = ref(false);
const localSearchKeyword = ref('');

const getDomainList = async () => {
  if (loading.value) return;
  try {
    loading.value = true;
    const params: Param.cloudflareGetListReq = {
      page: 1,
      size: 999,
      name: localSearchKeyword.value,
      account_id: props.accountId,
    };
    const updatedParams = searchParams({ ...params });
    const res = await cloudflare.getList(updatedParams);
    domainList.value = (res?.list ?? []) as DnsDomain[];
  } finally {
    loading.value = false;
  }
};

const handleSearchInput = () => {
  getDomainList();
};

const handleSearchClick = () => {
  getDomainList();
};

const handleVisibleChange = async (visible: boolean) => {
  if (visible && domainList.value.length === 0) {
    await getDomainList();
    if (props.defaultFirst && domainList.value.length > 0) {
      value.value = domainList.value[0].id;
      emit('change', domainList.value[0]);
    }
  }
};

const emit = defineEmits<{
  (e: 'change', domain: DnsDomain | null): void;
}>();

const handleChange = (val: string) => {
  const selected = domainList.value.find(d => d.id === val) || null;
  emit('change', selected);
};

const refresh = async (): Promise<void> => {
  await getDomainList();
};

onMounted(async () => {
  await getDomainList();
  if (props.defaultFirst && domainList.value.length > 0) {
    value.value = domainList.value[0].id;
    emit('change', domainList.value[0]);
  }
});

defineExpose({ refresh, getDomainList });
</script>

<style scoped lang="scss">
.cf-domain-select {
  width: 100%;
}

.search-header {
  background-color: #fafafa;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 350px;
}

.search-btn {
  padding: 4px 8px;
  font-size: 12px;
}

.domain-option {
  height: auto;
  padding: 8px 12px;
}

.option-content {
  width: 100%;
}

.option-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;

  .domain-wrap {
    width: 100%;
    line-height: 14px;

    .domain-name {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 16px;

      .option-name {
        font-weight: 500;
        font-size: 16px;
        color: #303133;
      }
    }

    .domain-info {
      margin: 2px 0;
      display: flex;
      align-items: center;
      gap: 8px;

      .domain-id {
        font-size: 12px;
        color: #666;
      }
    }
  }
}

.option-tag {
  font-size: 11px;
  padding: 2px 6px;
}
</style>