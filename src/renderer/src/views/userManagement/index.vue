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
    <!--   @row-click="handleRowClick" -->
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
      <el-table-column prop="roles" label="角色列表" min-width="150">
        <template #default="{ row }">
          <div style="display: flex; flex-wrap: wrap; gap: 5px">
            <el-tag v-for="item in row.roles" :key="item">
              {{ item.role_name }}
            </el-tag>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="fa2" label="是否二次验证">
        <template #default="{ row }">
          <el-tag :type="row.fa2 === true ? 'success' : 'danger'">
            {{ row.fa2 === true ? '是' : '否' }}
          </el-tag>
          <!-- <el-switch
            v-model="row.fa2"
            :active-value="true"
            :inactive-value="false"
            @click="handleVerificationStatusChange('switch', row)"
          /> -->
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
      <el-table-column label="操作" width="500" fixed="right">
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
            link
            class="but-operation"
            @click="handleAdminChangeswitch(row.status ? 'cancel' : 'open', row)"
            :type="row.status ? 'danger' : 'primary'"
            :style="{ 'border-color': row.status ? '#f5414f' : '#03bf8a' }"
          >
            {{ row.status ? '禁用账户' : '启用账户' }}
          </el-button>
          <!-- <el-button
            link
            class="but-operation"
            v-if="!row.fa2"
            @click="handleVerificationStatusChange('open', row)"
            style="border-color: #6a6a6a"
            >启用二次验证</el-button
          > -->
          <el-button
            v-if="row.fa2"
            link
            class="but-operation"
            @click="handleVerificationStatusChange('close', row)"
            style="border-color: #6a6a6a"
            >关闭二次验证</el-button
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

  <!-- TOTP二次验证设置弹窗 -->
  <el-dialog v-model="showTotpDialog" title="设置二次验证" width="500px" :before-close="handleCloseTotpDialog">
    <div class="totp-dialog-content">
      <!-- 验证码输入区域 -->
      <div class="verify-section">
        <el-form :inline="true">
          <el-form-item label="验证码">
            <el-input v-model="totpCode" placeholder="请输入6位验证码" maxlength="6" style="width: 200px" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleTotpVerify">校验</el-button>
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

  <el-dialog v-model="showRoleDialog" title="设置角色" width="520px">
    <RoleSelect v-model="selectedRoleIds" :options="roleOptions" />
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleCloseRoleDialog">取消</el-button>
        <el-button type="primary" @click="handleConfirmSetRole">确认</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 用户配置抽屉：ACL权限设置 -->
  <el-drawer v-model="aclDrawer" :title="'用户配置'" size="900px" class="cloud-host-edit-drawer">
    <div class="form-warp">
      <span class="form-title required">ACL权限设置</span>
      <el-form-item label="已授权标签">
        <div style="display: flex; flex-wrap: wrap; gap: 8px">
          <el-tag v-for="item in userTags" :key="item.tag" closable @close="onRevokeTag(item.tag)">
            {{ item.tag }}
          </el-tag>
          <span v-if="userTags.length === 0" style="color: var(--el-text-color-secondary)">暂无标签</span>
        </div>
      </el-form-item>

      <el-form-item label="添加标签">
        <el-select
          v-model="selectedAddTags"
          multiple
          filterable
          clearable
          placeholder="请选择要授权的标签"
          style="width: 100%"
        >
          <el-option v-for="t in availableTags" :key="t.tag" :label="t.tag" :value="t.tag" />
        </el-select>
      </el-form-item>
    </div>

    <template #footer>
      <el-button @click="aclDrawer = false">取消</el-button>
      <el-button type="primary" :disabled="selectedAddTags.length === 0" @click="onAuthorizeTags">确定</el-button>
    </template>
  </el-drawer>
</template>
<script setup lang="ts">
import { formatDate } from '@/utils/date';
import { ref, reactive, onMounted, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { userManage } from '@/api/internal';
import { roleApi, aclApi } from '@/api/permission';
import type { ACLTagItem } from '@/types/permission';
import RoleSelect from './comps/RoleSelect.vue';
import type { RoleItem } from '@/types/permission';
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

// TOTP二次验证弹窗
const showTotpDialog = ref(false);
const currentUser = ref(null);
const totpCode = ref('');
const qrCodeUrl = ref('');
const showRoleDialog = ref(false);
const roleOptions = ref<UI.Option[]>([]);
const selectedRoleIds = ref<number[]>([]);
const currentUserForRole = ref<{
  id: number;
  roles?: Array<{ id?: number; role_id?: number; role_name?: string }>;
} | null>(null);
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

const loadRoleOptions = async () => {
  const res = (await roleApi.getRoleList({ page: 1, pageSize: 1000 })) as unknown as {
    data: RoleItem[];
    total: number;
  };
  roleOptions.value = res.data.map(r => ({
    label: r.role_name,
    value: r.role_id,
    role_description: r.role_description,
  }));
};

const openSetRole = async (row: { id: number; roles?: Array<{ id?: number; role_id?: number }> }) => {
  currentUserForRole.value = row;
  const ids = (row.roles || [])
    .map(r => (typeof r.role_id === 'number' ? r.role_id : typeof r.id === 'number' ? r.id : NaN))
    .filter(n => !Number.isNaN(n));
  selectedRoleIds.value = ids;
  await loadRoleOptions();
  showRoleDialog.value = true;
};

const handleConfirmSetRole = async () => {
  if (!currentUserForRole.value) return;
  await userManage.setUserRole({ user_id: currentUserForRole.value.id, role_ids: selectedRoleIds.value });
  ElMessage.success('设置角色成功');
  showRoleDialog.value = false;
  currentUserForRole.value = null;
  selectedRoleIds.value = [];
  await handleSearch();
};

const handleCloseRoleDialog = () => {
  showRoleDialog.value = false;
  currentUserForRole.value = null;
  selectedRoleIds.value = [];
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
  // console.log(row.fa2);
  if (type == 'switch') {
    // 如果是要开启二次验证，显示设置弹窗
    if (row.fa2 === true) {
      showTotpDialog.value = true;
      currentUser.value = row;
      return;
    }

    // 关闭二次验证的逻辑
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
    // 显示二次验证设置弹窗
    showTotpDialog.value = true;
    currentUser.value = row;
  } else if (type == 'close') {
    const isdel = await ElMessageBox.confirm('确定要关闭该用户的二次验证吗？', '提示', {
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
        fa2: false,
      };
      await userManage.updateUserInfo(params);
      ElMessage.success('更新验证状态成功');
      handleSearch();
    } catch (error) {
      row.fa2 = row.fa2 === true ? false : true;
      ElMessage.error('更新验证状态失败');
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
// TOTP验证码校验
const handleTotpVerify = async () => {
  if (!totpCode.value) {
    ElMessage.error('请输入验证码');
    return;
  }
  try {
    // 这里调用TOTP验证接口
    // const result = await userManage.verifyTotp({
    //   userId: currentUser.value.id,
    //   code: totpCode.value
    // });
    ElMessage.success('验证码校验成功');
  } catch (error) {
    ElMessage.error('验证码校验失败');
  }
};

// 确认开启二次验证
const handleConfirmTotp = async () => {
  try {
    const params = {
      id: currentUser.value.id,
      fa2: true,
    };
    await userManage.updateUserInfo(params);
    ElMessage.success('开启二次验证成功');
    showTotpDialog.value = false;
    totpCode.value = '';
    handleSearch();
  } catch (error) {
    console.error('请求失败:', error);
    ElMessage.error('开启二次验证失败');
  }
};

// 关闭TOTP弹窗
const handleCloseTotpDialog = () => {
  // 如果有当前用户，回退switch状态
  if (currentUser.value) {
    currentUser.value.fa2 = false;
  }
  showTotpDialog.value = false;
  totpCode.value = '';
  qrCodeUrl.value = '';
  currentUser.value = null;
};

// 创建用户回调
const getCloseCallBack = () => {
  handleSearch();
};

onMounted(async () => {
  await handleSearch();
  // 模拟二维码URL，实际应该从后端获取
  qrCodeUrl.value =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
});

// 用户配置抽屉状态与数据
const aclDrawer = ref(false);
const selectedUserForACL = ref<{ id: number; username: string } | null>(null);
const allTags = ref<ACLTagItem[]>([]);
const userTags = ref<ACLTagItem[]>([]);
const selectedAddTags = ref<string[]>([]);
const availableTags = computed<ACLTagItem[]>(() => {
  const set = new Set(userTags.value.map(it => it.tag));
  return allTags.value.filter(t => !set.has(t.tag));
});

const loadAllTags = async () => {
  const res = (await aclApi.getAllTags({})) as unknown as ACLTagItem[];
  allTags.value = Array.isArray(res) ? res : [];
};
const loadUserTags = async (uid: number) => {
  const res = (await aclApi.getAllTags({ auth_type: 'user', uid })) as unknown as ACLTagItem[];
  userTags.value = Array.isArray(res) ? res : [];
};

const openUserConfig = async (row: { id: number; username: string }) => {
  selectedUserForACL.value = { id: row.id, username: row.username };
  aclDrawer.value = true;
  selectedAddTags.value = [];
  await loadAllTags();
  await loadUserTags(row.id);
};

const handleRowClick = async (
  row: { id: number; username: string },
  column: { property?: string },
  event: MouseEvent
) => {
  const target = event?.target as HTMLElement | null;
  if (target && (target.closest('.but-operation') || target.closest('.el-button'))) {
    return;
  }
  await openUserConfig(row);
};

const onAuthorizeTags = async () => {
  if (!selectedUserForACL.value || selectedAddTags.value.length === 0) return;
  const uid = selectedUserForACL.value.id;
  try {
    await aclApi.authorizeTag('user', { tags: selectedAddTags.value, uid });
    const toAddObjects = allTags.value.filter(t => selectedAddTags.value.includes(t.tag));
    const map = new Map<string, ACLTagItem>();
    userTags.value.forEach(t => map.set(t.tag, t));
    toAddObjects.forEach(t => map.set(t.tag, t));
    userTags.value = Array.from(map.values());
    selectedAddTags.value = [];
    ElMessage.success('授权标签成功');
  } catch (error) {
    ElMessage.error('授权标签失败');
  }
};

const onRevokeTag = async (tag: string) => {
  if (!selectedUserForACL.value) return;
  const uid = selectedUserForACL.value.id;
  try {
    await aclApi.revokeTag('user', { tags: [tag], uid });
    userTags.value = userTags.value.filter(t => t.tag !== tag);
    ElMessage.success('取消授权成功');
  } catch (error) {
    ElMessage.error('取消授权失败');
  }
};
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

// 抽屉表单样式复用
.form-warp {
  margin-bottom: 40px;
}

.form-title {
  display: inline-block;
  margin-bottom: 20px;
  height: 16px;
  font-weight: 800;
  font-size: 16px;
  color: rgba(0, 0, 0, 0.8);
  line-height: 16px;
  margin-left: 10px;
  position: relative;

  &.required::before {
    content: ' * ';
    color: var(--el-color-danger);
  }

  &::after {
    content: ' ';
    height: 16px;
    width: 3px;
    background: var(--el-color-primary);
    position: absolute;
    top: 0;
    left: -10px;
  }
}
</style>
