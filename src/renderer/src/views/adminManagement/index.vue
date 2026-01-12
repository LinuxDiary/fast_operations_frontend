<template>
  <div class="user-management">
    <!-- 搜索栏 -->
    <el-form :inline="true" :model="queryForm" class="search-form">
      <el-form-item label="管理员名称">
        <el-input style="width: 200px" v-model="queryForm.username" placeholder="请输入用户名称" clearable />
      </el-form-item>
      <el-form-item label="状态">
        <el-select style="width: 200px" v-model="queryForm.status" placeholder="请选择用户状态" clearable>
          <el-option label="启用" value="1" />
          <el-option label="禁用" value="0" />
        </el-select>
      </el-form-item>
      <el-form-item label="是否超级管理员">
        <el-radio-group v-model="queryForm.is_super">
          <el-radio value="">全部</el-radio>
          <el-radio :value="true">是</el-radio>
          <el-radio :value="false">否</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch(true)">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>
    <!-- 表格工具栏 -->
    <div class="table-toolbar">
      <el-button type="primary" @click="handleAdd">新建管理员</el-button>
    </div>
    <!-- 用户表格 -->
    <el-table style="height: calc(100vh - 300px); overflow: auto" :data="tableData" v-loading="loading">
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
      <el-table-column prop="is_super" label="超级管理员">
        <template #default="{ row }">
          <el-tag :type="row.is_super ? 'success' : 'danger'">
            {{ row.is_super ? '是' : '否' }}
          </el-tag>
          <!-- <el-switch
            v-model="row.is_super"
            :active-value="true"
            :inactive-value="false"
            @click="handleAdminChange('switch', row)"
          /> -->
        </template>
      </el-table-column>
      <el-table-column prop="role_name" label="绑定角色" min-width="150">
        <template #default="{ row }">
          <div style="display: flex; flex-wrap: wrap; gap: 5px">
            <el-tag v-if="row.role_name">
              {{ row.role_name }}
            </el-tag>
          </div>
        </template>
      </el-table-column>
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
      <el-table-column prop="create_time" label="创建时间" sortable>
        <template #default="{ row }">
          {{ formatDate(row.create_time) }}
        </template>
      </el-table-column>
      <el-table-column prop="update_time" label="更新时间" sortable>
        <template #default="{ row }">
          <!-- {{ new Date(Number(row.updatedAt)).toLocaleString() }} -->
          {{ formatDate(row.update_time) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="550" fixed="right">
        <template #default="{ row }">
          <el-button type="danger" link @click="handleDelete(row)" class="but-operation" style="border-color: #f5414f"
            >删除</el-button
          >
          <el-button type="primary" link class="but-operation" style="border-color: #03bf8a" @click="openSetRole(row)"
            >设置角色</el-button
          >
          <el-button type="primary" link @click="handleEdit(row)" class="but-operation" style="border-color: #03bf8a"
            >修改密码</el-button
          >

          <el-button
            v-if="!row.fa2"
            link
            class="but-operation"
            @click="handleVerificationStatusChange('open', row)"
            style="border-color: #6a6a6a"
            >启用二次验证</el-button
          >
          <el-button
            v-if="row.fa2"
            link
            class="but-operation"
            @click="handleVerificationStatusChange('close', row)"
            style="border-color: #6a6a6a"
            >关闭二次验证</el-button
          >
          <el-button
            link
            class="but-operation"
            v-if="row.username !== 'admin'"
            @click="handleAdminChangeswitch(row.status ? 'cancel' : 'open', row)"
            :type="row.status ? 'danger' : 'primary'"
            :style="{ 'border-color': row.status ? '#f5414f' : '#03bf8a' }"
          >
            {{ row.status ? '禁用账户' : '启用账户' }}
          </el-button>
          <el-button
            link
            class="but-operation"
            v-if="row.username !== 'admin'"
            @click="handleAdminChange(row.is_super ? 'cancel' : 'open', row)"
            style="border-color: #6a6a6a"
          >
            {{ row.is_super ? '取消超级管理员' : '设为超级管理员' }}
          </el-button>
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

  <!-- TOTP二次验证设置弹窗 -->
  <el-dialog v-model="showTotpDialog" title="设置二次验证" width="500px" :before-close="handleCloseTotpDialog">
    <div class="totp-dialog-content">
      <!-- 验证码输入区域 -->
      <div class="verify-section">
        <el-form :inline="true">
          <el-form-item label="验证码">
            <el-input v-model="totpCode" placeholder="请输入6位验证码" maxlength="6" style="width: 200px" />
          </el-form-item>
        </el-form>
      </div>

      <!-- 二维码显示区域 -->
      <div class="qrcode-section">
        <div class="qrcode-title">请使用身份验证器扫描二维码</div>
        <div class="qrcode-container">
          <img v-if="qrCodeUrl" :src="qrCodeUrl" alt="TOTP二维码" class="qrcode-image" />
          <div v-else class="qrcode-placeholder">二维码加载中...</div>
        </div>
        <div class="qrcode-tips">
          <p>1. 下载并安装身份验证器应用（如Google Authenticator、Microsoft Authenticator等）</p>
          <p>2. 使用应用扫描上方二维码</p>
          <p>3. 输入应用生成的6位验证码进行校验</p>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleCloseTotpDialog">取消</el-button>
        <el-button type="primary" @click="handleConfirmTotp">确认开启</el-button>
      </div>
    </template>
  </el-dialog>

  <el-dialog v-model="showRoleDialog" title="设置管理员角色" width="520px">
    <RoleSelect v-model="selectedRoleId" :options="roleOptions" />
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleCloseRoleDialog">取消</el-button>
        <el-button type="primary" @click="handleConfirmSetRole">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import { formatDate } from '@/utils/date';
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { administrator } from '@/api/internal';
import { roleApi } from '@/api/permission';
import RoleSelect from '../userManagement/comps/RoleSelect.vue';
import type { RoleItem } from '@/types/permission';
import editAccount from './edit.vue';
import type { AdminInfo, AdminQueryParams } from '@/types/typeTeam/admin-management';
const editAccountRef = ref();
// 查询表单
const queryForm = reactive({
  username: '',
  status: undefined,
  is_super: undefined,
  page: 1,
  pageSize: 10,
});
// 表格数据
const tableData = ref<AdminInfo[]>([]);
const total = ref(0);
const loading = ref(false);

// TOTP二次验证相关变量
const showTotpDialog = ref(false);
const currentUser = ref<AdminInfo | null>(null);
const totpCode = ref('');
const qrCodeUrl = ref('');
const showRoleDialog = ref(false);
const roleOptions = ref<UI.Option[]>([]);
const selectedRoleId = ref<number | undefined>(undefined);
const currentAdminForRole = ref<AdminInfo | null>(null);
// 查询方法
const handleSearch = async (isResetting?: boolean | undefined) => {
  if (loading.value) {
    return;
  }
  loading.value = true;
  if (isResetting) {
    queryForm.page = 1;
  }
  const querydata: AdminQueryParams = {
    ...queryForm,
  };
  Object.keys(querydata).forEach(key => {
    if (querydata[key] === '' || querydata[key]?.length === 0) {
      delete querydata[key];
    }
  });
  const res = await administrator.getAListOfAdmins(querydata);
  tableData.value = res.data;
  total.value = res.total;
  loading.value = false;
};
// 重置查询
const handleReset = () => {
  queryForm.username = '';
  queryForm.status = undefined;
  queryForm.is_super = undefined;
  handleSearch(true);
};
// 新增用户
const handleAdd = () => {
  editAccountRef.value.open();
};
// 编辑用户
const handleEdit = (row: AdminInfo) => {
  editAccountRef.value.open(row);
};

const loadRoleOptions = async () => {
  const res = (await roleApi.getRoleList({ page: 1, pageSize: 1000 })) as unknown as {
    data: RoleItem[];
    total: number;
  };
  roleOptions.value = res.data.map(r => ({ label: r.role_name, value: r.role_id, role_description: r.role_description }));
};

const openSetRole = async (row: AdminInfo) => {
  currentAdminForRole.value = row;
  // const roles = (row as unknown as { roles?: Array<{ id?: number; role_id?: number }> }).roles || [];
  // const ids = roles
  //   .map(r => {
  //     const rid = (r as { role_id?: number }).role_id;
  //     const id = (r as { id?: number }).id;
  //     return typeof rid === 'number' ? rid : typeof id === 'number' ? id : NaN;
  //   })
  //   .filter(n => !Number.isNaN(n));
  selectedRoleId.value = row.role_id===0?undefined:row.role_id;
  await loadRoleOptions();
  showRoleDialog.value = true;
};

const handleConfirmSetRole = async () => {
  if (!currentAdminForRole.value?.id) return;
  await administrator.setAdminRole({
    admin_id: currentAdminForRole.value.id as number,
    role_id: selectedRoleId.value,
  });
  ElMessage.success('设置角色成功');
  showRoleDialog.value = false;
  currentAdminForRole.value = null;
  selectedRoleId.value = undefined;
  await handleSearch();
};

const handleCloseRoleDialog = () => {
  showRoleDialog.value = false;
  currentAdminForRole.value = null;
  selectedRoleId.value = undefined;
};
// 删除用户
const handleDelete = async (row: AdminInfo) => {
  const isdel = await ElMessageBox.confirm('确定要删除该管理员吗？', '提示', {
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
    await administrator.deleteAdministrator({ id: row.id! as number });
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
const isCancel = () => {};
const handleVerificationStatusChange = async (type: string, row: AdminInfo) => {
  // console.log(row.fa2);
  if (type == 'switch') {
    // 如果是开启二次验证，显示TOTP设置弹窗
    if (row.fa2 === true) {
      showTotpDialog.value = true;
      currentUser.value = row;
      // 调用接口获取TOTP二维码
      try {
        const result = await administrator.getTotpQrcode({ admin_id: row.id! });
        if (result && result.qr) {
          qrCodeUrl.value = result.qr;
        }
      } catch (error) {
        console.error('获取二维码失败:', error);
        ElMessage.error('获取二维码失败');
      }
      return;
    }
    const isdel = await ElMessageBox.confirm('确定要关闭该管理员的二次验证吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
      .then(() => {
        return true;
      })
      .catch(() => {
        row.fa2 = row.fa2 === true ? false : true;
        return false;
      });
    if (!isdel) {
      return;
    }
    // 关闭二次验证的逻辑
    try {
      const params: {
        id: number;
        fa2: false | undefined;
      } = {
        id: row.id! as number,
        fa2: row.fa2,
      };
      await administrator.updateAdministrator(params);

      ElMessage.success('更新验证状态成功');
      handleSearch();
    } catch (error) {
      row.fa2 = row.fa2 === true ? false : true;
      ElMessage.error('更新验证状态失败');
    }
  } else if (type == 'open') {
    // 显示二次验证设置弹窗
    showTotpDialog.value = true;
    currentUser.value = row;
    // 调用接口获取TOTP二维码
    try {
      const result = await administrator.getTotpQrcode({ admin_id: row.id! });
      if (result && result.qr) {
        qrCodeUrl.value = result.qr;
      }
    } catch (error) {
      console.error('获取二维码失败:', error);
      ElMessage.error('获取二维码失败');
    }
  } else if (type == 'close') {
    const isdel = await ElMessageBox.confirm('确定要关闭该管理员的二次验证吗？', '提示', {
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
        id: row.id! as number,
        fa2: false,
      };
      await administrator.updateAdministrator(params);
      ElMessage.success('更新验证状态成功');
      handleSearch();
    } catch (error) {
      row.fa2 = row.fa2 === true ? false : true;
      ElMessage.error('更新验证状态失败');
    }
  }
};
// 启用禁用账户
const handleAdminChangeswitch = async (type: string, row: AdminInfo) => {
  try {
    const isCancel = type === 'cancel';
    const confirmResult = await ElMessageBox.confirm(`确定要${isCancel ? '禁用' : '启用'}账户吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    if (!confirmResult) return;
    const params = {
      id: row.id! as number,
      status: isCancel ? 0 : 1,
    };
    await administrator.updateAdministrator(params);
    ElMessage.success(`${isCancel ? '禁用' : '启用'}成功`);
    handleSearch();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('操作失败:', error);
      ElMessage.error(`${type === 'cancel' ? '禁用' : '启用'}失败`);
    }
  }
};
// 设为超级管理员
const handleAdminChange = async (type: string, row: AdminInfo) => {
  try {
    const isCancel = type === 'cancel';
    const confirmResult = await ElMessageBox.confirm(`确定要${isCancel ? '取消' : '设为'}超级管理员吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
    if (!confirmResult) return;
    const params = {
      id: row.id! as number,
      is_super: !isCancel,
    };
    await administrator.updateAdministrator(params);
    ElMessage.success(`${isCancel ? '取消' : '设置'}成功`);
    handleSearch();
  } catch (error) {
    if (error !== 'cancel') {
      console.error('操作失败:', error);
      ElMessage.error(`${type === 'cancel' ? '取消' : '设置'}失败`);
    }
  }
};

// 确认开启二次验证
const handleConfirmTotp = async () => {
  if (!totpCode.value) {
    ElMessage.warning('请输入验证码');
    return;
  }
  if (totpCode.value.length !== 6) {
    ElMessage.warning('验证码必须是6位数字');
    return;
  }

  try {
    // 先验证TOTP令牌
    await administrator.verifyTotpToken({
      admin_id: currentUser.value!.id!,
      code: totpCode.value,
    });

    // 验证成功后开启二次验证
    const params = {
      id: currentUser.value!.id! as number,
      fa2: true,
    };
    await administrator.updateAdministrator(params);
    ElMessage.success('二次验证开启成功');
    showTotpDialog.value = false;
    totpCode.value = '';
    currentUser.value = null;
    handleSearch();
  } catch (error) {
    console.error('开启二次验证失败:', error);
    ElMessage.error('验证码校验失败或开启二次验证失败');
  }
};

// 关闭TOTP弹窗
const handleCloseTotpDialog = () => {
  // 回退switch状态
  if (currentUser.value) {
    currentUser.value.fa2 = false;
  }
  showTotpDialog.value = false;
  totpCode.value = '';
  currentUser.value = null;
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

// TOTP弹窗样式
.totp-dialog-content {
  .verify-section {
    margin-bottom: 30px;
    padding-bottom: 20px;
    border-bottom: 1px solid #ebeef5;
  }

  .qrcode-section {
    text-align: center;

    .qrcode-title {
      font-size: 16px;
      font-weight: 500;
      margin-bottom: 20px;
      color: #303133;
    }

    .qrcode-container {
      display: flex;
      justify-content: center;
      align-items: center;
      margin-bottom: 20px;

      .qrcode-image {
        width: 200px;
        height: 200px;
        border: 1px solid #dcdfe6;
        border-radius: 8px;
      }

      .qrcode-placeholder {
        width: 200px;
        height: 200px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 1px dashed #dcdfe6;
        border-radius: 8px;
        color: #909399;
        background-color: #f5f7fa;
      }
    }

    .qrcode-tips {
      text-align: left;
      background-color: #f0f9ff;
      border: 1px solid #b3d8ff;
      border-radius: 6px;
      padding: 15px;

      p {
        margin: 5px 0;
        font-size: 14px;
        color: #606266;
        line-height: 1.5;
      }
    }
  }
}

.dialog-footer {
  text-align: right;
}
</style>
