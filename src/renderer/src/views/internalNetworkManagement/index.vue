<template>
  <div class="aws-account-box">
    <div class="aws-account-selector">
      <el-form :inline="true">
        <el-form-item label="AWS 账号">
          <el-select v-model="selectedAccount" placeholder="请选择AWS账号" clearable @change="handleAccountChange">
            <el-option v-for="item in awsAccounts" :label="item.name" :value="item.id" :key="item.id"> </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="">
          <el-button type="primary" @click="handleCreateSubnet" :disabled="!selectedAccount">新建子网</el-button>
        </el-form-item>
      </el-form>
      <!-- <span class="selector-label">AWS 账号：</span>
      <el-select v-model="selectedAccount" placeholder="请选择AWS账号" clearable @change="handleAccountChange">
        <el-option v-for="item in awsAccounts" :label="item.name" :value="item.id" :key="item.id"> </el-option>
      </el-select>

      <el-button type="primary" @click="handleCreateSubnet" :disabled="!selectedAccount">新建子网</el-button> -->
    </div>
    <div>
      <el-form :inline="true" :model="queryForm">
        <el-form-item label="用户名称">
          <el-input style="width: 200px" v-model="queryForm.name" placeholder="请输入用户名称" clearable />
        </el-form-item>
        <el-form-item label="标签">
          <!-- <el-select style="width: 200px" v-model="queryForm.status" placeholder="请选择用户状态" clearable>
            <el-option label="启用" value="1" />
            <el-option label="禁用" value="0" />
          </el-select> -->
          <TagSelector style="width: 100%" v-model="queryForm.tags" type="internalNetwork" />
        </el-form-item>
        <el-form-item label="">
          <el-radio-group v-model="queryForm.active">
            <el-radio value="">全部</el-radio>
            <el-radio :value="true">可用</el-radio>
            <el-radio :value="false">不可用</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="getSubnetList(true)">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
  <!-- 子网列表 -->
  <div class="subnet_list">
    <el-table style="height: calc(100vh - 320px); overflow: auto" :data="tableData" v-loading="loading">
      <el-table-column type="index" label="序号" width="60" />
      <el-table-column prop="id" label="id" width="100">
        <template #default="{ row }">
          <el-tag style="cursor: pointer" size="small" @click="handleCopyInstanceId(row.id)" title="点击复制实例ID">
            {{ row.id }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="名称" width="180" />
      <el-table-column prop="instance_count" label="使用数" />
      <el-table-column prop="subnet_id" width="300" label="subnet_id">
        <template #default="{ row }">
          <el-tag
            style="cursor: pointer"
            size="small"
            @click="handleCopyInstanceId(row.subnet_id)"
            title="点击复制实例ID"
          >
            {{ row.subnet_id }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="account_name" label="account_name" width="180" />
      <el-table-column prop="vpc_id" label="vpc_id" width="300">
        <template #default="{ row }">
          <el-tag style="cursor: pointer" size="small" @click="handleCopyInstanceId(row.vpc_id)" title="点击复制实例ID">
            {{ row.vpc_id }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="subnet.CidrBlock" label="子网网段" width="170">
        <template #default="{ row }">
          <el-tag
            style="cursor: pointer"
            size="small"
            @click="handleCopyInstanceId(row.subnet.CidrBlock)"
            title="点击复制实例ID"
          >
            {{ row.subnet.CidrBlock }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="active" label="是否可用">
        <template #default="{ row }">
          <el-tag :type="row.active ? 'success' : 'danger'">
            {{ row.active ? '可用' : '不可用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="tags" label="标签" width="200">
        <template #default="{ row }">
          <div style="display: flex; flex-wrap: wrap; gap: 5px">
            <el-tag v-for="item in row.tags" :key="item">
              {{ item }}
            </el-tag>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="create_time" label="创建时间" width="200">
        <template #default="{ row }">
          {{ new Date(Number(row.create_time)).toLocaleString() }}
        </template>
      </el-table-column>
      <el-table-column prop="update_time" label="更新时间" width="200">
        <template #default="{ row }">
          {{ new Date(Number(row.update_time)).toLocaleString() }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <!-- <el-button type="primary" link @click="handleEdit(row)">新建vpc</el-button> -->
          <el-button type="danger" link @click="handleDelete(row)" class="but-operation" style="border-color: #f5414f"
            >删除子网</el-button
          >
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页器 -->
    <el-pagination
      class="pagination"
      v-model:current-page="queryForm.page"
      v-model:page-size="queryForm.page_size"
      :total="total"
      :page-sizes="[10, 20, 50, 100]"
      layout="total, sizes, prev, pager, next, jumper"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
    />
  </div>
  <AddView ref="addRef" @close="getCloseCallBack"></AddView>
</template>
<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue';
import { account } from '@/api';
import { internalNetwork } from '@/api/internal';
import { ElMessage, ElMessageBox } from 'element-plus';
import AddView from './add.vue';
import TagSelector from '@/components/TagSelector/index.vue';

const selectedAccount = ref('');
const awsAccounts = ref<any[]>([]);
// 查询表单
const queryForm = reactive({
  name: '',
  tags: [],
  active: '',
  page: 1,
  page_size: 10,
});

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
  console.log('选择的AWS账号:', value);
  getSubnetList();
};
const addRef = ref();
// 创建子网
const handleCreateSubnet = () => {
  addRef.value.open({ aws_account_id: selectedAccount.value });
};
// 创建子网回调
const getCloseCallBack = () => {
  getSubnetList();
};
// 表格数据
const tableData = ref([]);
const total = ref(0);
const loading = ref(false);
/**
 * 复制实例ID到剪贴板
 * @param instanceId 实例ID
 */
const handleCopyInstanceId = async (instanceId: string) => {
  try {
    await navigator.clipboard.writeText(instanceId);
    ElMessage.success('实例ID已复制到剪贴板');
  } catch {
    // 降级方案：使用传统的复制方法
    const textArea = document.createElement('textarea');
    textArea.value = instanceId;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('实例ID已复制到剪贴板');
    } catch (fallbackError) {
      ElMessage.error('复制失败，请手动复制');
      console.error('复制失败:', fallbackError);
    } finally {
      document.body.removeChild(textArea);
    }
  }
};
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

const getSubnetList = async (isResetting?: boolean | undefined) => {
  if (loading.value) {
    return;
  }
  if (isResetting) {
    queryForm.page = 1;
  }
  try {
    loading.value = true;
    const data: any = {
      aws_account_id: selectedAccount.value,
      ...queryForm,
    };

    Object.keys(data).forEach(key => {
      if (data[key] === '' || data[key]?.length === 0) {
        delete data[key];
      }
    });
    const res = await internalNetwork.getSubnetList(data);
    // tableData.value = res;
    tableData.value = res.list;
    total.value = res.total;
    loading.value = false;
  } catch (error) {
    console.error('获取子网列表失败:', error);
    loading.value = false;
  }
};
// 重置查询
const handleReset = () => {
  queryForm.name = '';
  queryForm.active = '';
  queryForm.tags = [];
  getSubnetList(true);
};
// 分页方法
const handleSizeChange = (val: number) => {
  queryForm.page_size = val;
  getSubnetList();
};
const handleCurrentChange = (val: number) => {
  queryForm.page = val;
  getSubnetList();
};

onMounted(() => {
  getAwsAccounts();
  getSubnetList();
});
</script>

<style lang="scss" scoped>
.aws-account-box {
  display: flex;
  justify-content: space-between;
}
.internal-network-management {
  padding: 20px;
}
.but-operation {
  padding: 5px;
}
.aws-account-selector {
  display: flex;
  align-items: center;
  // gap: 10px;
  margin-bottom: 20px;
  .selector-label {
    white-space: nowrap;
    font-size: 14px;
    color: #606266;
  }
  .el-select {
    width: 200px;
  }
  .el-button {
    margin-left: 10px;
  }
}
.pagination {
  display: flex;
  justify-content: right;
  margin-top: 10px;
}
</style>
