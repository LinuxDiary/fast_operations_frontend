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
          <div class="menu-tree">
            <div class="menu-tree__toolbar">
              <el-checkbox
                :model-value="unifiedSelectAllChecked"
                :indeterminate="unifiedSelectAllIndeterminate"
                @change="handleUnifiedToggleSelectAll"
              >
                全选
              </el-checkbox>
            </div>
            <el-tree
              ref="unifiedTreeRef"
              :data="unifiedTree"
              :props="treeProps"
              node-key="id"
              show-checkbox
              check-strictly
              :default-expanded-keys="topLevelIds"
              @check="onUnifiedTreeCheck"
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

// ---- 统一权限树 ----

type MenuTreeNode = {
  label: string;
  value: string;
  children?: MenuTreeNode[];
};

type UnifiedNode = {
  id: string;
  label: string;
  type: 'page' | 'api' | 'group';
  children?: UnifiedNode[];
};

const treeProps = {
  label: 'label',
  children: 'children',
};

const unifiedTreeRef = ref<any>(null);
const unifiedTree = ref<UnifiedNode[]>([]);
const unifiedSelectAllChecked = ref(false);
const unifiedSelectAllIndeterminate = ref(false);

// API 分组 → 菜单页面路径映射
const API_GROUP_TO_PAGE: Record<string, string | null> = {
  'account': '/account',
  'action-script': '/script',
  'assist-order': '/workOrder',
  'audit': '/auditLog',
  'aws-subnet': '/internalNetworkManagement',
  'builder': '/cloudBuild',
  'client-version': null,
  'cloud-template': '/cloudeHostTemplate',
  'command-logs': '/log',
  'dns': '/cloudDns',
  'docker': null,
  'ec2instance': '/cloudHost',
  'git': null,
  'host': '/serverManage',
  'integration': '/integration',
  'key-files': '/key',
  'key-pair': '/key',
  'kubernetes': '/k8sManagement',
  'permission': '/permissionManagement',
  'project': '/project',
  'resource-spaces': '/resource',
  'role': '/roleManagement',
  'schedule-tasks': '/cron-job-management',
  'script-tasks': '/task',
  'security-group': '/security',
  'startup-task': '/startTask',
  'task': '/cloudBuild',
  'third-data': null,
  'workflow': null,
};

// admin 中属于用户管理的权限 key
const ADMIN_USER_KEYS = new Set([
  'admin:change-user-password',
  'admin:get-user-detail',
  'admin:update-user',
  'admin:set-user-roles',
  'admin:delete-user',
  'admin:get-users',
  'admin:create-user',
]);

// 孤儿分组中文标签
const ORPHAN_GROUP_LABELS: Record<string, string> = {
  'client-version': '客户端版本管理',
  'docker': 'Docker容器管理',
  'git': 'Git仓库管理',
  'workflow': '工作流管理',
  'third-data': '第三方数据管理',
};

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
  
  /**
   * [
    {
        "label": "首页",
        "value": "/home"
    },
    {
        "label": "服务器管理",
        "value": "/serverManage"
    },
    {
        "label": "项目管理",
        "value": "/projectManage",
        "children": [
            {
                "label": "项目管理",
                "value": "/project"
            },
            {
                "label": "云打包",
                "value": "/cloudBuild"
            }
        ]
    },
    {
        "label": "云服务管理",
        "value": "/cloudHostManage",
        "children": [
            {
                "label": "云主机管理",
                "value": "/cloudHost"
            },
            {
                "label": "开机模板",
                "value": "/cloudeHostTemplate"
            },
            {
                "label": "安全组管理",
                "value": "/security"
            },
            {
                "label": "域名解析",
                "value": "/cloudDns"
            },
            {
                "label": "WAF模板管理",
                "value": "/cloudDnsTemplate"
            },
            {
                "label": "开机任务管理",
                "value": "/startTask"
            },
            {
                "label": "K8s管理",
                "value": "/k8sManagement"
            }
        ]
    },
    {
        "label": "脚本/任务管理",
        "value": "/taskManage",
        "children": [
            {
                "label": "脚本管理",
                "value": "/script"
            },
            {
                "label": "定时任务管理",
                "value": "/cron-job-management"
            },
            {
                "label": "脚本任务管理",
                "value": "/task"
            }
        ]
    },
    {
        "label": "云平台管理",
        "value": "/cloudPlatform",
        "children": [
            {
                "label": "云平台账号管理",
                "value": "/account"
            },
            {
                "label": "aws密钥管理",
                "value": "/key"
            },
            {
                "label": "内网管理",
                "value": "/internalNetworkManagement"
            },
            {
                "label": "aws账单分析",
                "value": "/awsStatementAnalyze"
            }
        ]
    },
    {
        "label": "系统管理",
        "value": "/system",
        "children": [
            {
                "label": "集成服务管理",
                "value": "/integration"
            },
            {
                "label": "工单模块管理",
                "value": "/workOrder"
            },
            {
                "label": "用户管理",
                "value": "/userManagement"
            },
            {
                "label": "管理员管理",
                "value": "/adminManagement"
            },
            {
                "label": "资源管理",
                "value": "/resource"
            },
            {
                "label": "角色管理",
                "value": "/roleManagement"
            },
            {
                "label": "权限管理",
                "value": "/permissionManagement"
            },
            {
                "label": "审计日志",
                "value": "/auditLog"
            },
            {
                "label": "日志管理",
                "value": "/log"
            }
        ]
    }
]
   */
  return toNodes(roots);
});

// 构建统一权限树：将菜单结构与 API 权限合并
const buildUnifiedTree = (permissions: PermissionItem[]): UnifiedNode[] => {
  // 按页面路径分组存储 API 节点
  const pageApiMap = new Map<string, UnifiedNode[]>();
  // 无归属页面的孤儿分组
  const orphanGroups = new Map<string, UnifiedNode[]>();

  for (const p of permissions) {
    const group = p.permission_group;
    const key = p.permission_key;
    const apiNode: UnifiedNode = {
      id: `a|${p.permission_id}`,
      label: `${p.permission_name} (${key})`,
      type: 'api',
    };

    let pagePath: string | null = null;
    if (group === 'admin') {
      pagePath = ADMIN_USER_KEYS.has(key) ? '/userManagement' : '/adminManagement';
    } else if (group === 'cloudflare') {
      pagePath =
        key.startsWith('cloudflare:waf') || key === 'cloudflare:bulk:setting'
          ? '/cloudDnsTemplate'
          : '/cloudDns';
    } else {
      pagePath = API_GROUP_TO_PAGE[group] ?? null;
    }

    if (pagePath) {
      if (!pageApiMap.has(pagePath)) pageApiMap.set(pagePath, []);
      pageApiMap.get(pagePath)!.push(apiNode);
    } else {
      if (!orphanGroups.has(group)) orphanGroups.set(group, []);
      orphanGroups.get(group)!.push(apiNode);
    }
  }

  // 递归将菜单节点转换为统一树节点，并注入对应的 API 子节点
  const buildNodes = (nodes: MenuTreeNode[]): UnifiedNode[] => {
    return nodes.map(mn => {
      const apiChildren = pageApiMap.get(mn.value) || [];
      const pageChildren = mn.children ? buildNodes(mn.children) : [];
      const children: UnifiedNode[] = [...pageChildren, ...apiChildren];
      return {
        id: `p|${mn.value}`,
        label: mn.label,
        type: 'page',
        ...(children.length ? { children } : {}),
      };
    });
  };

  const result = buildNodes(menuOptions.value);

  // 将所有孤儿分组统一放入"其他接口"父节点
  if (orphanGroups.size > 0) {
    const orphanChildren: UnifiedNode[] = [];
    for (const [group, nodes] of orphanGroups) {
      orphanChildren.push({
        id: `g|${group}`,
        label: ORPHAN_GROUP_LABELS[group] || `[${group}]`,
        type: 'group',
        children: nodes,
      });
    }
    result.push({
      id: 'g|__others__',
      label: '其他接口',
      type: 'group',
      children: orphanChildren,
    });
  }

  return result;
};

// 顶层节点 id（仅展开到页面一级，不展开到接口）
// 只展开含有非 API 子节点（即有子页面/分组）的顶层节点，避免直接展开到接口列表
const topLevelIds = computed<string[]>(() =>
  unifiedTree.value
    .filter(n => (n.children || []).some(c => c.type !== 'api'))
    .map(n => n.id)
);

// 收集树中所有节点 id（用于全选）
const allUnifiedIds = computed<string[]>(() => {
  const ids: string[] = [];
  const walk = (nodes: UnifiedNode[]) => {
    for (const n of nodes) {
      ids.push(n.id);
      if (n.children) walk(n.children);
    }
  };
  walk(unifiedTree.value);
  return ids;
});

const updateUnifiedSelectAllState = () => {
  const all = allUnifiedIds.value;
  const checked = (unifiedTreeRef.value?.getCheckedKeys?.(false) || []) as string[];
  unifiedSelectAllChecked.value = all.length > 0 && checked.length === all.length;
  unifiedSelectAllIndeterminate.value = !unifiedSelectAllChecked.value && checked.length > 0;
};

// 收集一个节点的所有后代 id
const collectDescendantIds = (node: UnifiedNode): string[] => {
  const ids: string[] = [];
  if (node.children) {
    for (const c of node.children) {
      ids.push(c.id);
      ids.push(...collectDescendantIds(c));
    }
  }
  return ids;
};

// check-strictly 模式下仅向下传播：选页面/分组 → 联动子节点；选接口 → 只影响自身
const onUnifiedTreeCheck = (node: UnifiedNode, state: { checkedKeys: string[] }) => {
  if (node.type !== 'api') {
    const checked = new Set<string>(state.checkedKeys);
    const isChecked = checked.has(node.id);
    const descendants = collectDescendantIds(node);
    if (isChecked) {
      descendants.forEach(id => checked.add(id));
    } else {
      descendants.forEach(id => checked.delete(id));
    }
    unifiedTreeRef.value?.setCheckedKeys?.([...checked]);
  }
  updateUnifiedSelectAllState();
};

const handleUnifiedToggleSelectAll = async (val: boolean) => {
  const keys = val ? allUnifiedIds.value : [];
  await nextTick();
  unifiedTreeRef.value?.setCheckedKeys?.(keys);
  updateUnifiedSelectAllState();
};


const open = async (row?: RoleEditData) => {
  drawer.value = true;
  formData.value = row ? { ...deepClone(row) } : {};
  if (!Array.isArray(formData.value.pages)) formData.value.pages = [];
  if (!Array.isArray(formData.value.permission_ids)) formData.value.permission_ids = [];
  isEdit.value = !!row;
  title.value = row ? '编辑角色' : '新建角色';
  // 先加载权限数据并构建统一树
  await loadPermissions();
  if (row?.role_id) {
    await loadRoleDetail(row.role_id);
  }
  // 回显：直接设置已选页面和接口的 key（check-strictly 模式下无自动传播）
  await nextTick();
  const pages = Array.isArray(formData.value.pages) ? formData.value.pages : [];
  const permIds = Array.isArray(formData.value.permission_ids) ? formData.value.permission_ids : [];
  const initialKeys = [
    ...pages.map(p => `p|${p}`),
    ...permIds.map(id => `a|${id}`),
  ];
  unifiedTreeRef.value?.setCheckedKeys?.(initialKeys);
  updateUnifiedSelectAllState();
};

const loadPermissions = async () => {
  const res = (await permissionApi.getAllPermissions()) as unknown as PermissionItem[];
  unifiedTree.value = buildUnifiedTree(res);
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
    const { role_name, role_description, param_security_level } = formData.value;

    // 从统一权限树中提取 permission_ids 和 pages（check-strictly 模式下无半勾选）
    const checkedIds = (unifiedTreeRef.value?.getCheckedKeys?.(false) || []) as string[];

    const permission_ids = checkedIds
      .filter(id => id.startsWith('a|'))
      .map(id => Number(id.slice(2)));

    const pages = checkedIds
      .filter(id => id.startsWith('p|'))
      .map(id => id.slice(2));

    if (isEdit.value) {
      const params: Param.UpdateRoleParam = {
        role_id: formData.value.role_id!,
        role_name: role_name!,
        role_description,
        param_security_level,
        permission_ids,
        pages,
      };
      await roleApi.updateRole(params);
      ElMessage.success('修改成功');
    } else {
      const params: Param.CreateRoleParam = {
        role_name: role_name!,
        role_description,
        param_security_level,
        permission_ids,
        pages,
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
