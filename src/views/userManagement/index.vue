<template>
  <div class="user-management">
    <!-- 搜索栏 -->
    <el-form :inline="true" :model="queryForm" class="search-form">
      <el-form-item label="用户名称">
        <el-input style="width: 200px" v-model="queryForm.username" placeholder="请输入用户名称" clearable />
      </el-form-item>
      <el-form-item label="状态">
        <el-select style="width: 200px" v-model="queryForm.status" placeholder="请选择用户状态" clearable>
          <el-option label="启用" value="1" />
          <el-option label="禁用" value="0" />
        </el-select>
      </el-form-item>
      <!-- <el-form-item label="用户手机号">
        <el-input style="width: 200px" v-model="queryForm.phone" placeholder="请输入用户手机号" clearable />
      </el-form-item> -->
      <el-form-item>
        <el-button type="primary" @click="handleSearch(true)">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>
    <!-- 表格工具栏 -->
    <div class="table-toolbar">
      <el-button type="primary" @click="handleAdd">新建用户</el-button>
    </div>
    <!-- 用户表格 -->
    <el-table style="height: calc(100vh - 300px); overflow: auto" :data="tableData" v-loading="loading" border>
      <!-- <el-table-column type="index" label="序号" width="60" /> -->
      <el-table-column prop="username" label="用户名称" />

      <el-table-column prop="status" label="状态">
        <template #default="{ row }">
          <div
            class="status-indicator"
            :class="{
              'status-enabled': row.status === 1,
              'status-disabled': row.status === 0,
            }"
          >
            ● {{ row.status === 1 ? '正常' : '禁用' }}
          </div>
        </template>
      </el-table-column>
      <!-- <el-table-column prop="phone" label="用户手机号" /> -->
      <el-table-column prop="verification_status" label="是否二次验证">
        <template #default="{ row }">
          <!-- <el-tag :type="row.verification_status === '1' ? 'success' : 'danger'">
            {{ row.status === '1' ? '启用' : '禁用' }}
          </el-tag> -->
          <el-switch
            v-model="row.fa2"
            :active-value="true"
            :inactive-value="false"
            @click="handleVerificationStatusChange('switch', row)"
          />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="400" fixed="right">
        <template #default="{ row }">
          <el-button type="danger" link @click="handleDelete(row)" class="but-operation" style="border-color: #f5414f"
            >删除</el-button
          >
          <el-button type="primary" link @click="handleEdit(row)" class="but-operation" style="border-color: #03bf8a"
            >修改密码</el-button
          >
          <el-button
            link
            class="but-operation"
            @click="handleAdminChangeswitch(row.status ? 'cancel' : 'open', row)"
            :type="row.status ? 'danger' : 'primary'"
            :style="{ 'border-color': row.status ? '#f5414f' : '#03bf8a' }"
          >
            {{ row.status ? '禁用账户' : '启用账户' }}
          </el-button>
          <el-button
            link
            class="but-operation"
            :disabled="row.fa2"
            @click="handleVerificationStatusChange('open', row)"
            style="border-color: #6a6a6a"
            >启用二次验证</el-button
          >
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页器 -->
    <el-pagination
      v-model:current-page="queryForm.page"
      v-model:page-size="queryForm.pageSize"
      :total="total"
      :page-sizes="[10, 20, 50, 100]"
      layout="total, sizes, prev, pager, next, jumper"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
    />
  </div>

  <editAccount ref="editAccountRef" @close="getCloseCallBack" />
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { userManage } from '@/api/internal';
import editAccount from './edit.vue';
const editAccountRef = ref();
// 查询表单
const queryForm = reactive({
  username: '',
  status: '',
  // phone: '',
  page: 1,
  pageSize: 10,
});
// 表格数据
const tableData = ref([]);
const total = ref(0);
const loading = ref(false);
// 查询方法
const handleSearch = async (isResetting?: boolean | undefined) => {
  if (loading.value) {
    return;
  }
  loading.value = true;
  if (isResetting) {
    queryForm.page = 1;
  }
  const querydata: any = {
    ...queryForm,
  };
  Object.keys(querydata).forEach(key => {
    if (querydata[key] === '' || querydata[key]?.length === 0) {
      delete querydata[key];
    }
  });
  const res = await userManage.getUserList(querydata);
  tableData.value = res.data;
  total.value = res.total;
  loading.value = false;
};
// 重置查询
const handleReset = () => {
  queryForm.username = '';
  queryForm.status = '';
  // queryForm.phone = '';
  handleSearch(true);
};
// 新增用户
const handleAdd = () => {
  editAccountRef.value.open();
};
// 编辑用户
const handleEdit = (row: any) => {
  editAccountRef.value.open(row);
};
// 删除用户
const handleDelete = async (row: any) => {
  const isdel = await ElMessageBox.confirm('确定要删除该用户吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      return true;
    })
    .catch(() => {
      return false;
    });
  if (!isdel) {
    return;
  }
  try {
    const data = {
      id: row.id,
    };
    await userManage.deleteUser(data);
    ElMessage.success('删除成功');
    handleSearch();
  } catch (error) {
    console.error('请求失败:', error);
  }
};
// 分页方法
const handleSizeChange = (val: number) => {
  queryForm.pageSize = val;
  handleSearch();
};
const handleCurrentChange = (val: number) => {
  queryForm.page = val;
  handleSearch();
};

const handleVerificationStatusChange = async (type: string, row: any) => {
  console.log(row.fa2);
  if (type == 'switch') {
    try {
      const params = {
        id: row.id,
        fa2: row.fa2,
      };
      await userManage.updateUserInfo(params);
      ElMessage.success('更新验证状态成功');
      handleSearch();
    } catch (error) {
      row.fa2 = row.fa2 === true ? false : true;
      ElMessage.error('更新验证状态失败');
    }
  } else if (type == 'open') {
    const isdel = await ElMessageBox.confirm('确定要开启二次验证吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
      .then(() => {
        return true;
      })
      .catch(() => {
        return false;
      });
    if (!isdel) {
      return;
    }
    try {
      const params = {
        id: row.id,
        fa2: true,
      };
      await userManage.updateUserInfo(params);
      ElMessage.success('开启成功');
      handleSearch();
    } catch (error) {
      console.error('请求失败:', error);
    }
  }
};

// 启用禁用账户
const handleAdminChangeswitch = async (type: string, row: any) => {
  try {
    const isCancel = type === 'cancel';
    const confirmResult = await ElMessageBox.confirm(`确定要${isCancel ? '禁用' : '启用'}账户吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    if (!confirmResult) return;
    const params = {
      id: row.id,
      status: isCancel ? 0 : 1,
    };
    await userManage.updateUserInfo(params);
    ElMessage.success(`${isCancel ? '禁用' : '启用'}成功`);
    handleSearch();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('操作失败:', error);
      ElMessage.error(`${type === 'cancel' ? '禁用' : '启用'}失败`);
    }
  }
};
// 创建用户回调
const getCloseCallBack = () => {
  handleSearch();
};
onMounted(async () => {
  await handleSearch();
});
</script>
<style scoped lang="scss">
.user-management {
  // padding: 20px;
  // .search-form {
  //   margin-bottom: 20px;
  // }
  .table-toolbar {
    margin-bottom: 20px;
  }
  :deep(.el-pagination) {
    margin-top: 20px;
    justify-content: flex-end;
  }
}
.but-operation {
  padding: 5px;
}
.status-indicator {
  display: flex;
  align-items: center;
  gap: 8px;

  &.status-enabled {
    color: #03bf8a;
  }

  &.status-disabled {
    color: #f5414f;
  }
}
</style>
