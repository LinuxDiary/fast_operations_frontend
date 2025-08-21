<template>
  <div class="aws-account-selector">
    <div class="aws-account-selector">
      <span class="selector-label">AWS 账号：</span>
      <el-select v-model="selectedAccount" placeholder="请选择AWS账号" clearable @change="handleAccountChange">
        <el-option v-for="item in awsAccounts" :label="item.name" :value="item.id" :key="item.id"> </el-option>
      </el-select>

      <el-button type="primary" @click="handleCreateSubnet" :disabled="!selectedAccount">新建子网</el-button>
    </div>
  </div>
  <!-- 子网列表 -->
  <div class="subnet_list">
    <el-table :data="tableData" v-loading="loading" border>
      <el-table-column type="index" label="序号" width="60" />
      <el-table-column prop="id" label="id" />
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="instance_count" label="使用数" />
      <el-table-column prop="subnet_id" width="300" label="subnet_id" />
      <el-table-column prop="account_name" label="account_name" />
      <el-table-column prop="vpc_id" label="vpc_id" />
      <el-table-column prop="create_time" label="创建时间">
        <template #default="{ row }">
          {{ new Date(Number(row.create_time)).toLocaleString() }}
        </template>
      </el-table-column>
      <el-table-column prop="update_time" label="更新时间">
        <template #default="{ row }">
          {{ new Date(Number(row.update_time)).toLocaleString() }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <!-- <el-button type="primary" link @click="handleEdit(row)">新建vpc</el-button> -->
          <el-button type="primary" link @click="handleDelete(row)">删除子网</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
  <AddView ref="addRef" @close="getCloseCallBack"></AddView>
</template>
<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { account } from '@/api';
import { internalNetwork } from '@/api/internal';
import { ElMessage, ElMessageBox } from 'element-plus';
import AddView from './add.vue';

const selectedAccount = ref('');
const awsAccounts = ref<any[]>([]);

// 获取AWS账号列表
const getAwsAccounts = async () => {
  try {
    const res = await account.getList({ page: 1, size: 999, type: 'aws' });
    awsAccounts.value = res.list;
    // selectedAccount.value = res?.list[0].id ?? '';
  } catch (error) {
    console.error('获取AWS账号列表失败:', error);
  }
};
// 处理账号变化
const handleAccountChange = (value: string) => {
  // console.log('选择的AWS账号:', value);
  getSubnetList();
};
const addRef = ref();
// 创建子网
const handleCreateSubnet = () => {
  addRef.value.open({ aws_account_id: selectedAccount.value });
};
// 创建用户回调
const getCloseCallBack = () => {
  getSubnetList();
};
// 表格数据
const tableData = ref([]);
// const total = ref(0);
const loading = ref(false);

// 删除用户
const handleDelete = async (row: any) => {
  try {
    await ElMessageBox.confirm('确定要删除该子网吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    await internalNetwork.deleteSub(row.id);
    ElMessage.success('删除成功');
    getSubnetList();
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败');
    }
  }
};
// const handleDelete = (row: any) => {
//   ElMessageBox.confirm('确定要删除该子网吗？', '提示', {
//     type: 'warning',
//   }).then(() => {
//     // TODO: 实现删除逻辑
//     // console.log(row, '88');

//     ElMessage.success('删除成功');
//   });
// };
// 获取子网列表

const getSubnetList = async () => {
  try {
    loading.value = true;
    const data = {
      aws_account_id: selectedAccount.value,
    };
    const res = await internalNetwork.getSubnetList(data);
    // tableData.value = res;
    tableData.value = res.list;
    loading.value = false;
  } catch (error) {
    console.error('获取子网列表失败:', error);
    loading.value = false;
  }
};

onMounted(() => {
  getAwsAccounts();
  getSubnetList();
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
