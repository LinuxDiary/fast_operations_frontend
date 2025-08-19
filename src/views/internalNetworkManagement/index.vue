<template>
  <div class="aws-account-selector">
    <div class="aws-account-selector">
      <span class="selector-label">AWS 账号：</span>
      <el-select v-model="selectedAccount" placeholder="请选择AWS账号" @change="handleAccountChange">
        <el-option v-for="item in awsAccounts" :label="item.name" :value="item.id" :key="item.id"> </el-option>
      </el-select>
      <el-button type="primary" @click="handleCreateSubnet" :disabled="!selectedAccount">新建子网</el-button>
    </div>
  </div>
  <div></div>
  <AddView ref="addRef" @close="getCloseCallBack"></AddView>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { account } from '@/api';
import AddView from './add.vue';

const selectedAccount = ref('');
const awsAccounts = ref<any[]>([]);

// 获取AWS账号列表
const getAwsAccounts = async () => {
  try {
    const res = await account.getList({ page: 1, size: 999, type: 'aws' });
    awsAccounts.value = res.list;
    selectedAccount.value = res?.list[0].id ?? '';
  } catch (error) {
    console.error('获取AWS账号列表失败:', error);
  }
};
// 处理账号变化
const handleAccountChange = (value: string) => {
  console.log('选择的AWS账号:', value);
};
const addRef = ref();
// 创建子网
const handleCreateSubnet = () => {
  addRef.value.open();
};
// 创建用户回调
const getCloseCallBack = () => {
  // getData()
};
onMounted(() => {
  getAwsAccounts();
});
</script>

<style lang="scss" scoped>
.internal-network-management {
  padding: 20px;
}
.aws-account-selector {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  .selector-label {
    white-space: nowrap;
    font-size: 14px;
    color: #606266;
  }
  .el-select {
    width: 240px;
  }
  .el-button {
    margin-left: 10px;
  }
}
</style>
