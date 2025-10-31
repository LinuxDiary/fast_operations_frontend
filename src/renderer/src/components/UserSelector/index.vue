<template>
  <div class="user-selector">
    <el-select
      v-model="selectedUserIds"
      multiple
      collapse-tags
      collapse-tags-tooltip
      :max-collapse-tags="3"
      placeholder="请选择用户"
      style="width: 100%"
      :loading="loading"
      @change="handleSelectionChange"
    >
      <el-option v-for="user in users" :key="user.id" :label="user.name" :value="user.id">
        <div class="user-option">
          <span class="user-name">{{ user.name }}</span>
          <span class="user-account">{{ user.accountId }}</span>
        </div>
      </el-option>
    </el-select>

    <!-- 选中用户统计 -->
    <div v-if="selectedUsers.length > 0" class="selected-summary">
      <el-tag
        v-for="user in selectedUsers"
        :key="user.id"
        :color="getUserColor(user.id)"
        effect="light"
        closable
        @close="removeUser(user.id)"
      >
        {{ user.name }}
      </el-tag>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { ElSelect, ElOption, ElTag } from 'element-plus';
import { account } from '@/api';
import type { AwsUser, SimpleAwsUser } from '@/types/aws-statement';

interface Props {
  modelValue: SimpleAwsUser[];
}

interface Emits {
  (e: 'update:modelValue', value: SimpleAwsUser[]): void;
  (e: 'change', value: SimpleAwsUser[]): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 用户列表数据
const users = ref<SimpleAwsUser[]>([]);
const loading = ref(false);

// 选中的用户ID列表
const selectedUserIds = ref<string[]>([]);

// 计算选中的用户对象
const selectedUsers = computed(() => {
  return users.value.filter(user => selectedUserIds.value.includes(user.id));
});

// 获取用户列表
const fetchUsers = async () => {
  try {
    loading.value = true;
    const response = await account.getList({
      page: 1,
      page_size: 1000,
      type: 'aws',
    });

    // 转换后端数据格式为组件所需格式
    users.value = response.list.map((item: AwsUser) => ({
      id: item.id.toString(),
      name: item.name,
      accountId: item.extra_info.access_key_id || '',
      email: item.email,
    }));

    // 默认选中第一项
    if (users.value.length > 0 && selectedUserIds.value.length === 0) {
      selectedUserIds.value = [users.value[0].id];
      handleSelectionChange(selectedUserIds.value);
    }
  } catch (error) {
    console.error('获取用户列表失败:', error);
    users.value = [];
  } finally {
    loading.value = false;
  }
};

// 用户颜色映射（用于图表和标签）
const userColors = [
  '#5470c6',
  '#91cc75',
  '#fac858',
  '#ee6666',
  '#73c0de',
  '#3ba272',
  '#fc8452',
  '#9a60b4',
  '#ea7ccc',
  '#ff9f7f',
];

// 获取用户颜色
const getUserColor = (userId: string) => {
  const index = users.value.findIndex(user => user.id === userId);
  return userColors[index % userColors.length];
};

// 处理选择变化
const handleSelectionChange = (userIds: string[]) => {
  const selectedUsers = users.value.filter(user => userIds.includes(user.id));
  emit('update:modelValue', selectedUsers);
  emit('change', selectedUsers);
};

// 组件挂载时获取用户列表
onMounted(() => {
  fetchUsers();
});

// 移除用户
const removeUser = (userId: string) => {
  selectedUserIds.value = selectedUserIds.value.filter(id => id !== userId);
  handleSelectionChange(selectedUserIds.value);
};

// 监听外部值变化
watch(
  () => props.modelValue,
  newValue => {
    selectedUserIds.value = newValue.map(user => user.id);
  },
  { immediate: true }
);

// 暴露获取颜色的方法
defineExpose({
  getUserColor,
});
</script>

<style scoped>
.user-selector {
  width: 100%;
}

.user-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.user-name {
  font-weight: 500;
}

.user-account {
  font-size: 12px;
  color: #999;
}

.selected-summary {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.selected-summary .el-tag {
  margin-right: 0;
}
</style>
