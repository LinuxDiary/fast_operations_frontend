<template>
  <div>
    <el-drawer v-model="drawer" :title="title" size="900px" class="cloud-host-edit-drawer">
      <div class="form-warp">
        <span class="form-title required">角色名称</span>
        <el-form-item>
          <el-input v-model="formData.role_name" placeholder="请输入角色名称" clearable />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">角色描述</span>
        <el-form-item>
          <el-input v-model="formData.role_description" placeholder="请输入角色描述" clearable type="textarea" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title required">最大参数安全等级</span>
        <el-form-item>
          <el-select v-model="formData.param_security_level" placeholder="请选择最大参数安全等级" clearable>
            <el-option v-for="opt in securityOptions" :key="opt.value" :label="opt.label" :value="opt.value">
              <div class="vpc-option">
                <span>{{ opt.label }}</span>
              </div>
            </el-option>
          </el-select>
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">权限</span>
        <el-form-item>
          <PermissionSelect v-model="formData.permission_ids" :options="permissionOptions" />
        </el-form-item>
      </div>
      <div class="form-warp">
        <span class="form-title">菜单权限</span>
        <el-form-item>
          <div class="menu-tree">
            <div class="menu-tree__toolbar">
              <el-checkbox
                :model-value="selectAllChecked"
                :indeterminate="selectAllIndeterminate"
                @change="handleToggleSelectAll"
              >
                全选
              </el-checkbox>
            </div>
            <el-tree
              ref="menuTreeRef"
              :data="menuOptions"
              :props="treeProps"
              node-key="value"
              show-checkbox
              default-expand-all
              :default-checked-keys="checkedMenuPaths"
              @check="syncCheckedMenuPaths"
            />
          </div>
        </el-form-item>
      </div>
      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </template>
    </el-drawer>
  </div>
</template>
<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { roleApi, permissionApi } from '@/api/permission';
import { deepClone } from '@/utils';
import type { Param, PermissionItem, RoleEditData, RoleDetail } from '@/types/permission';
import PermissionSelect from './comps/PermissionSelect.vue';
import { appRoutes } from '@/router/appRoutes';

const drawer = ref(false);
const title = ref('新建角色');
const isEdit = ref(false);

const formData = ref<RoleEditData>({});
const securityOptions: UI.Option[] = [
  { value: 'NORMAL', label: 'NORMAL - 普通开发人员可改' },
  { value: 'SENSITIVE', label: 'SENSITIVE - 运维/TeamLeader可改' },
  { value: 'CRITICAL', label: 'CRITICAL - 只有Admin可改' },
];

const permissionOptions = ref<UI.Option[]>([]);

type MenuTreeNode = {
  label: string;
  value: string; // path
  children?: MenuTreeNode[];
};

const treeProps = {
  label: 'label',
  children: 'children',
};

const menuTreeRef = ref<any>(null);
const checkedMenuPaths = ref<string[]>([]);
const selectAllChecked = ref(false);
const selectAllIndeterminate = ref(false);

const menuOptions = computed<MenuTreeNode[]>(() => {
  const layout = (appRoutes as any[]).find(r => r?.path === '/');
  const roots = Array.isArray(layout?.children) ? layout.children : [];

  const toNodes = (routes: any[]): MenuTreeNode[] => {
    const out: MenuTreeNode[] = [];
    for (const r of routes) {
      const meta = r?.meta || {};
      const path = String(r?.path || '').trim();
      const children = Array.isArray(r?.children) ? r.children : [];

      const childNodes = children.length ? toNodes(children) : [];

      // 仅隐藏 hideInMenu === true；父节点隐藏时提升子节点
      if (meta?.hideInMenu === true) {
        if (childNodes.length) out.push(...childNodes);
        continue;
      }

      const label = String(meta?.title || '').trim();
      if (!label && !childNodes.length) continue;

      out.push({
        label: label || path,
        value: path,
        ...(childNodes.length ? { children: childNodes } : {}),
      });
    }
    return out;
  };

  return toNodes(roots);
});

const allMenuPaths = computed<string[]>(() => {
  const out: string[] = [];
  const walk = (nodes: MenuTreeNode[]) => {
    for (const n of nodes) {
      if (n?.value) out.push(String(n.value));
      if (Array.isArray(n.children) && n.children.length) walk(n.children);
    }
  };
  walk(menuOptions.value);
  return out;
});

const updateSelectAllState = () => {
  const all = allMenuPaths.value;
  const checked = (menuTreeRef.value?.getCheckedKeys?.(false) || []) as string[];
  const half = (menuTreeRef.value?.getHalfCheckedKeys?.() || []) as string[];

  selectAllChecked.value = all.length > 0 && checked.length === all.length;
  selectAllIndeterminate.value = !selectAllChecked.value && (checked.length > 0 || half.length > 0);
};

const syncCheckedMenuPaths = () => {
  const keys = (menuTreeRef.value?.getCheckedKeys?.(false) || []) as string[];
  checkedMenuPaths.value = keys.map(k => String(k));
  formData.value.pages = checkedMenuPaths.value;
  updateSelectAllState();
};

const handleToggleSelectAll = async (val: boolean) => {
  const keys = val ? allMenuPaths.value : [];
  checkedMenuPaths.value = keys;
  formData.value.pages = keys;
  await nextTick();
  menuTreeRef.value?.setCheckedKeys?.(keys);
  updateSelectAllState();
};

const open = async (row?: RoleEditData) => {
  drawer.value = true;
  formData.value = row ? { ...deepClone(row) } : {};
  if (!Array.isArray(formData.value.pages)) formData.value.pages = [];
  isEdit.value = !!row;
  title.value = row ? '编辑角色' : '新建角色';
  await loadPermissions();
  if (row?.role_id) {
    await loadRoleDetail(row.role_id);
  }

  // 回填菜单 pages -> tree checked
  checkedMenuPaths.value = Array.isArray(formData.value.pages) ? formData.value.pages : [];
  await nextTick();
  menuTreeRef.value?.setCheckedKeys?.(checkedMenuPaths.value);
  updateSelectAllState();
};

const loadPermissions = async () => {
  const res = (await permissionApi.getAllPermissions()) as unknown as PermissionItem[];
  permissionOptions.value = res.map(p => ({
    value: p.permission_id,
    label: `[${p.permission_group}] ${p.permission_name} (${p.permission_key})`,
  }));
};

const loadRoleDetail = async (id: number) => {
  const detail = (await roleApi.getRoleDetail(id)) as unknown as RoleDetail;
  if (Array.isArray(detail.role_permissions)) {
    const ids = detail.role_permissions.map(p => (typeof p === 'number' ? p : p.permission_id));
    formData.value.permission_ids = ids;
  }
  if (Array.isArray(detail.pages)) {
    formData.value.pages = detail.pages;
  }
};

const validateFormData = (): boolean => {
  const required: Array<{ key: keyof RoleEditData; label: string }> = [
    { key: 'role_name', label: '角色名称' },
    { key: 'param_security_level', label: '最大参数安全等级' },
  ];
  for (const f of required) {
    const v = formData.value[f.key];
    if (!v || (Array.isArray(v) && v.length === 0)) {
      ElMessage.warning(`请输入${f.label}`);
      return false;
    }
  }
  return true;
};

const handleConfirm = async () => {
  try {
    if (!validateFormData()) return;
    const { role_name, role_description, param_security_level, permission_ids } = formData.value;
    if (isEdit.value) {
      const params: Param.UpdateRoleParam = {
        role_id: formData.value.role_id!,
        role_name: role_name!,
        role_description,
        param_security_level,
        permission_ids,
        pages: formData.value.pages,
      };
      await roleApi.updateRole(params);
      ElMessage.success('修改成功');
    } else {
      const params: Param.CreateRoleParam = {
        role_name: role_name!,
        role_description,
        param_security_level,
        permission_ids,
        pages: formData.value.pages,
      };
      await roleApi.createRole(params);
      ElMessage.success('创建成功');
    }
    emit('close');
    drawer.value = false;
  } catch (error) {
    console.log(error);
  }
};

onMounted(async () => {
  await loadPermissions();
});

const emit = defineEmits(['close']);
defineExpose({ open });
</script>

<style lang="scss" scoped>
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

.menu-tree {
  width: 100%;
}
.menu-tree__toolbar {
  margin-bottom: 8px;
}
</style>
