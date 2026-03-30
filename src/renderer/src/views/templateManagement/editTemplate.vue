<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, useTemplateRef, computed, watch } from 'vue';
import { getCloudFuncs, project, template, script } from '@/api';
import type { Param } from '@/types/indexApi';

import ScriptDetail from '@/views/templateManagement/components/scriptDetail/index.vue';
import GroupList from '@/views/templateManagement/components/groupList/index.vue';
// ProjectWorkflowEditorPanel 已被新的 WorkflowCanvasLF 布局替代，保留以备运行时模板模式参考
import selectHost from '@/components/selectHost/index.vue';
import selectCloudHost from '@/components/selectCloudHost/index.vue';
import selectUserList from '@/components/selectUserList/index.vue';
import type {
  ProjectDiffData,
  EditChangeItem,
  ProjectUpdateParams,
  ProjectUpdateScriptItem,
  ScriptGroupData,
  ScriptData,
  ResourceMappingItem,
  ConfigParamItem,
  ProjectValidationResult,
  UnresolvedItem,
  UnresolvedDisplayItem,
} from '@renderer/types/diff-model';
import fieldGruop from '@renderer/views/project/components/fieldGruop.vue';
import DataEditor from '@/components/DataEditor/index.vue';
import { CaretBottom, CaretRight } from '@element-plus/icons-vue';
import scriptItem from '@/views/templateManagement/components/scriptItem.vue';
import { Handle } from 'fast-form';
import {
  createDefaultWorkflowDefinition,
  ProjectWorkflowNodeType,
  type ProjectWorkflowDefinition,
} from '@/types/project-workflow';

// 兼容外部窗口/容器通过 attrs 透传的参数，避免 “Extraneous non-props attributes ... at <EditTemplate>” 警告
const props = withDefaults(
  defineProps<{
    projectId?: string | number;
    scriptId?: string | number;
    windowId?: string | number;
    useDialog?: boolean;
  }>(),
  {
    useDialog: false,
  }
);

type KeyDiffItem = {
  label: string;
  oldValue: string | number | boolean;
  newValue: string | number | boolean;
  // 配置参数专用：用于差异展示时渲染表单结构/描述
  formStr?: string;
  oldDescription?: string;
  newDescription?: string;
};

const isProject = ref(false);
const rulesDataRules = {
  name: { required: true, message: `请输入${isProject.value ? '项目' : '模板'}名称` },
};

// 项目模板的值
const formData = ref<any>({
  action_script: [],
  // artifact: [{ artifact_path: '', scp_remote_path: '' }],
});

// form表单实例
const formRef = ref();
//
const isEdit = ref(false);
const fileList = ref<any>([]);
const confirmDialogVisible = ref(false);
const editDiffList = ref<EditChangeItem[]>([]);
const originalProjectParams = ref<ProjectDiffData | null>(null);
const pendingUpdateParams = ref<ProjectUpdateParams | null>(null);
// 开启
const loading = ref(false);

const fieldGroupRef = useTemplateRef('FieldGroupRef');

// 以 getDefault 的结构为准，只从 params 里取同名字段（多余字段丢弃）
const buildParamsByDefaultShape = (formStr: string, params: any) => {
  const defaults = (Handle.getDefault(Handle.parse(formStr)) || {}) as any;
  const source = params || {};

  const kind = (v: any): 'array' | 'object' | 'null' | 'other' => {
    if (v === null) return 'null';
    if (Array.isArray(v)) return 'array';
    if (Object.prototype.toString.call(v) === '[object Object]') return 'object';
    return 'other';
  };

  const pick = (shape: any, src: any): any => {
    const sk = kind(shape);
    const vk = kind(src);

    // shape 为数组：优先使用 src 数组，否则用默认
    if (sk === 'array') return vk === 'array' ? src : shape;

    // shape 为对象：递归挑选 key
    if (sk === 'object') {
      const out: Record<string, any> = {};
      for (const key in shape) {
        if (src && Object.prototype.hasOwnProperty.call(src, key)) out[key] = pick(shape[key], src[key]);
        else out[key] = shape[key];
      }
      return out;
    }

    // 其他：src 有值就用 src，否则用默认
    return src === undefined ? shape : src;
  };

  return pick(defaults, source);
};

const getTemplateDetail = async (id: number) => {
  const res = await template.detail(id);
  if (isProject.value) {
    // rulesDataRules.name.message = `请输入项目名称`
    // formData.value.config = convertToPageFormat(res.config[0].params);
  } else {
    formData.value = {
      name: res.name,
      id: res.id,
      // config: convertToPageFormat(res.config[0].params),
      description: res.description,
      tags: res.tags,
      hosts: res.hosts,
    };
  }
  fieldGroupRef.value?.initFieldGroups(res.params);

  groupList.value = res.script_groups.map((item: any) => {
    return {
      name: item.name,
      hosts: item.hosts,
      scripts: item.scripts.map((script: any) => {
        return {
          script_name: script.script_entity?.name,
          parameters: buildParamsByDefaultShape(script.script_entity?.form_str, script.params),
          form_str: script.script_entity?.form_str,
          script_type: script.script_entity?.script_type,
          description: script.script_entity?.description,
          tags: script.script_entity?.tags,
          script_id: script.script_id,
          remark: script.remark,
          name: script.name,
        };
      }),
      // artifact: res.artifact ? res.artifact : [{ artifact_path: '', scp_remote_path: '' }],
    };
  });
  if (groupList.value.length > 0) {
    currentGroupIndex.value = 0;
    rightScript.value = groupList.value[0];
    console.log(rightScript.value);
    scriptList.value = groupList.value[0].scripts;
  }
};
const getProjectDetail = async (id: number) => {
  const res = await project.detail(id);
  console.log('项目详情数据:', res);
  console.log('资源映射数据:', res.resource_mapping);
  formData.value = {
    name: res.name,
    id: res.id,
    // config: convertToPageFormat(res.config[0].params),
    description: res.description,
    tags: res.tags,
    // template_id: res.template_id,
    hosts: res.hosts,
    cloudHosts: res.cloud_hosts,
    // artifact: res.artifact ? res.artifact : [{ artifact_path: '', scp_remote_path: '' }],
  };
  fieldGroupRef.value?.initFieldGroups(res.params);
  // 优先使用 workflow_definition（富化版），回退到 workflow_definitions（原始列）
  const wfFromApi = res.workflow_definition || res.workflow_definitions;
  const hasValidWf = wfFromApi && Array.isArray((wfFromApi as any).nodes) && (wfFromApi as any).nodes.length > 0;
  console.log('[工作流加载] workflow_definition 节点数:', res.workflow_definition?.nodes?.length,
    '| workflow_definitions 节点数:', (res.workflow_definitions as any)?.nodes?.length,
    '| 最终使用节点数:', hasValidWf ? (wfFromApi as any).nodes.length : '(默认)',
    '| 节点类型:', hasValidWf ? (wfFromApi as any).nodes.map((n: any) => n.type) : '(默认)');
  workflowDefinition.value = hasValidWf ? wfFromApi : createDefaultWorkflowDefinition();

  // const premissionRes =await project.permission({ project_id: id });
  // console.log(premissionRes)
  // formData.value.users = premissionRes.map(item => item.uid);
  // 判断文件类型的工具函数
  const getFileType = (path: string, type?: string): string => {
    if (type) return type;
    // 如果路径以/结尾或者没有扩展名，可能是文件夹
    if (path.endsWith('/') || path.endsWith('\\')) return 'directory';
    // 检查是否有文件扩展名
    const lastDot = path.lastIndexOf('.');
    const lastSlash = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'));
    // 如果没有扩展名或扩展名在路径分隔符之前，可能是文件夹
    if (lastDot === -1 || lastDot < lastSlash) return 'directory';
    return 'file';
  };

  // 回显资源文件 - 使用resource_mapping字段
  if (res.resource_mapping && res.resource_mapping.length > 0) {
    console.log('原始resource_mapping数据:', res.resource_mapping);

    selectedResources.value = res.resource_mapping.map(
      (mapping: { id: string; mapping_path: any; mapping_target: any; auto_sync: any }, index: number) => {
        console.log('处理mapping项:', mapping);

        return {
          id: mapping.id || `resource_${index}`, // 使用真实ID或临时ID
          label: mapping.mapping_path,
          path: mapping.mapping_path,
          type: getFileType(mapping.mapping_path), // 使用工具函数判断类型
          inputValue: mapping.mapping_path,
          mapping_target: mapping.mapping_target || '', // 远程路径
          auto_sync: mapping.auto_sync || false, // 自动同步状态
        };
      }
    );
    console.log('生成的selectedResources:', selectedResources.value);

    // 延迟设置selectedResourceId，确保selectResource组件完全初始化
    setTimeout(async () => {
      // 直接从selectedResources构建TreeNode数据传递给selectResource组件
      if (selectResourceRef.value && selectedResources.value.length > 0) {
        const treeNodeData = selectedResources.value.map((resource: any) => ({
          value: resource.id,
          label: resource.label,
          path: resource.path,
          type: resource.type,
          level: 0,
          expanded: false,
          loading: false,
          children: resource.type === 'directory' ? [] : undefined,
          parent: undefined,
        }));

        await selectResourceRef.value.syncSelectedTags(treeNodeData);
        console.log('直接使用selectedResources数据进行回显:', treeNodeData);
      }

      // 等待组件处理完成
      await nextTick();
      console.log('资源回显处理完成');
    }, 200);
  }

  groupList.value = res.script_groups.map((item: any) => {
    return {
      name: item.name,
      hosts: item.hosts,
      cloudHosts: item.cloud_hosts,
      _uuid: item._uuid,
      scripts: item.scripts.map((script: any) => {
        return {
          script_name: script.script_entity?.name,
          _uuid: script._uuid,
          parameters: buildParamsByDefaultShape(script.script_entity?.form_str, script.params),
          form_str: script.script_entity?.form_str,
          script_type: script.script_entity?.script_type,
          description: script.script_entity?.description,
          tags: script.script_entity?.tags,
          script_id: script.script_id,
          hosts: script.hosts,
          remark: script.remark,
          name: script.name,
          cloudHosts: script.cloud_hosts,
          run_env: script.hosts?.length === 0 && script.cloud_hosts?.length === 0 ? 1 : 2,
        };
      }),
    };
  });
  //这里返回的res.files有id,path,remote_path三个字段，

  if (groupList.value.length > 0) {
    currentGroupIndex.value = 0;
    if (groupId.value && groupId.value !== '') {
      currentGroupIndex.value = groupList.value.findIndex((item: any) => item._uuid === groupId.value);
      if (currentGroupIndex.value > -1) {
        rightScript.value = groupList.value[currentGroupIndex.value];
        scriptList.value = groupList.value[currentGroupIndex.value].scripts;
        if (scriptId.value && scriptId.value !== '') {
          const _index = scriptList.value.findIndex((item: any) => item.script_id == scriptId.value);
          selectedIndex.value = _index;
          await nextTick();
          scriptDetailRef.value.scrollToScript(_index);
        }
      }
    } else {
      rightScript.value = groupList.value[0];
      scriptList.value = groupList.value[0].scripts;
    }
  }
  originalProjectParams.value = buildProjectBaseForDiff();
};
const open = async (row?: any) => {
  rightScript.value = {};
  fileList.value = [];
  isEdit.value = !!row;
  formData.value = {};
  groupList.value = [];
  scriptList.value = [];

  if (row) {
    loading.value = true;
    if (isProject.value) {
      // formData.value.config = {}
      await getProjectDetail(row.id);
    } else {
      await getTemplateDetail(row.id);
    }
    loading.value = false;
  } else {
    try {
      // formData.value = { artifact: [{ artifact_path: '', scp_remote_path: '' }] };
      formRef.value.resetFields();
    } catch {}
  }
};
const groupId = ref('');
const scriptId = ref('');
const route = useRoute();
const initData = () => {
  // 优先使用路由参数；若外部以 props 方式传入，则作为兜底
  const qIsProject = route.query.isProject;
  isProject.value = qIsProject != null ? qIsProject == 'true' : props.projectId !== undefined;

  const id = route.query.id ?? (props.projectId as any);
  groupId.value = (route.query.groupId ?? '') as string;
  scriptId.value = String(route.query.scriptId ?? props.scriptId ?? '');
  if (id) {
    open({ id });
  } else {
    open();
  }
};
// 确定设置模板
const handleConfirm = async () => {
  // groupList.value[currentGroupIndex.value] = scriptList.value
  const sourceGroups = isProject.value ? buildScriptGroupsFromWorkflow() : groupList.value;
  const script_groups = sourceGroups.map((item: any, index: number) => {
    item.hosts = item.hosts?.filter((host: any) => formData.value.hosts.findIndex((i: any) => i === host) > -1) ?? [];
    item.cloudHosts =
      item.cloudHosts?.filter((host: any) => formData.value.cloudHosts.findIndex((i: any) => i === host) > -1) ?? [];
    return {
      ...item,
      index,
      _uuid: item._uuid,
      hosts: item.hosts || [],
      cloud_hosts: item.cloudHosts || [],
      scripts: item.scripts
        .map((script: any, scriptIndex: number) => {
          script.hosts =
            script.hosts?.filter((host: any) => formData.value.hosts.findIndex((i: any) => i === host) > -1) ?? [];
          script.cloudHosts =
            script.cloudHosts?.filter(
              (host: any) => formData.value.cloudHosts.findIndex((i: any) => i === host) > -1
            ) ?? [];
          return script.script_id
            ? ({
                // params:
                //   script.parameters &&
                //   typeof script.parameters === 'object' &&
                //   Object.prototype.toString.call(script.parameters) !== '[object String]'
                //     ? script.parameters
                //     : {},
                params: script.parameters === '' ? {} : script.parameters,
                script_id: script.script_id,
                index: scriptIndex,
                _uuid: script._uuid,
                hosts: script.run_env === 2 ? script.hosts : [],
                cloud_hosts: script.run_env === 2 ? script.cloudHosts : [],
                remark: script.remark,
                name: script.name,
              } as ProjectUpdateScriptItem)
            : undefined;
        })
        .filter((s: ProjectUpdateScriptItem | undefined): s is ProjectUpdateScriptItem => !!s),
    };
  });
  const params = {
    ...formData.value,
    cloud_hosts: formData.value.cloudHosts,
    params: fieldGroupRef.value?.getBackendFormat(),
    script_groups,
    workflow_definition: isProject.value
      ? (canvasRef.value?.getWorkflowData() ?? workflowDefinition.value)
      : undefined,
  };
  console.log('[工作流保存] workflow_definition 节点数:', (params as any).workflow_definition?.nodes?.length, '节点类型:', (params as any).workflow_definition?.nodes?.map((n: any) => n.type));
  try {
    await formRef.value.validate();
    if (isProject.value) {
      // params.config = [{ params: params.config }]
      // 构建resource_mapping字段
      const resource_mapping = selectedResources.value.map(item => ({
        id: item.id,
        mapping_path: String(item.inputValue ?? ''),
        mapping_target: String(item.mapping_target ?? ''),
        auto_sync: Boolean(item.auto_sync),
      }));

      Object.assign(params, {
        resource_mapping: resource_mapping,
      });
      if (isEdit.value) {
        const oldData = originalProjectParams.value;
        const newData = buildProjectDataForDiff(params);
        editDiffList.value = buildEditDiffList(oldData, newData);
        if (editDiffList.value.length > 0) {
          pendingUpdateParams.value = params;
          confirmDialogVisible.value = true;
          return;
        }
        const res = (await project.update(
          params as unknown as Param.updateProjectRequest
        )) as unknown as ProjectValidationResult;
        if (res && res.check === false) {
          ElMessage.warning('脚本参数需完善配置');
          showUnresolvedDialog(res);
          return;
        }
        ElMessage.success('项目更新成功');
      } else {
        const res = (await project.create(
          params as unknown as Param.createProjectRequest
        )) as unknown as ProjectValidationResult;
        if (res && res.check === false) {
          ElMessage.warning('脚本参数需完善配置');
          showUnresolvedDialog(res);
          return;
        }
        formData.value.id = (res as any).data?.id || (res as { id?: string | number }).id;
        ElMessage.success('项目创建成功');
        isEdit.value = true;
      }
      if (formData.value.users) {
        const grantParams: Param.grantProjectReq = {
          project_id: formData.value.id,
          permissions: formData.value.users.map(item => {
            return {
              uid: item,
              role_strategy: 'ADMIN',
              readable_groups: [],
              editable_groups: [],
              editable_param_keys: [],
              can_create_param: true,
              can_delete_param: true,
              allowed_actions: [],
            };
          }),
        };
        await project.grant(grantParams);
      }
      windowCommunication.sendOperationComplete('main', 'project-save', true, {
        operation: isEdit.value ? 'update' : 'create',
      });
      windowCommunication.sendOperationComplete('project-manage', 'project-save', true, {
        operation: isEdit.value ? 'update' : 'create',
      });
      windowCommunication.sendOperationComplete(`project-detail-${formData.value.id}`, 'project-save', true, {});
    } else {
      if (isEdit.value) {
        await template.update(params as unknown as Param.updateProjectRequest);
        ElMessage.success('模板更新成功');
      } else {
        const res = await template.create(params as unknown as Param.createProjectRequest);
        formData.value.id = res.id;
        isEdit.value = true;
        ElMessage.success('模板创建成功');
      }
      windowCommunication.sendOperationComplete('main', 'template-save', true, {
        operation: isEdit.value ? 'update' : 'create',
      });
      // windowCommunication.sendOperationComplete('template-manage', 'template-save', true, {
      //   operation: isEdit.value ? 'update' : 'create',
    }
    // await setClientTemplate(formData.value);
    emit('callback');
  } catch (err: any) {
    console.error('[保存失败]', err);
    if (err?.message) {
      ElMessage.error('保存失败：' + err.message);
    }
  }
};
const handleCancel = () => {
  window.electronAPI.closeCurrentWindow();
};
const emit = defineEmits<{
  (e: 'callback'): void;
  (e: 'sendMessage', payload?: unknown): void;
}>();

const groupList = ref<any>([]);

defineExpose({
  open,
});
onMounted(() => {
  // 初始化类型选项
  getCloudeFuncs();
  initData();
  unsubscribeOperationComplete = windowCommunication.onOperationComplete((operation, success, data) => {
    if (!success) return;
    if (operation === 'project-save' && isProject.value) {
      const id = Number(formData.value?.id ?? (route.query.id as string));
      if (id) {
        getProjectDetail(id);
      }
      return;
    }
    if (operation === 'script-save') {
      const sid = data?.scriptId as string | number | undefined;
      if (sid !== undefined && sid !== null) {
        refreshScriptEntity(sid);
      }
    }
  });
});
let unsubscribeOperationComplete: (() => void) | null = null;
onUnmounted(() => {
  if (unsubscribeOperationComplete) {
    unsubscribeOperationComplete();
  }
});
const rightScript = ref<any>({});

const scriptDetailRef = ref();
const scriptList = ref<any>([]);
const selectScript = (index: number) => {
  selectedIndex.value = index;
  scriptDetailRef.value.scrollToScript(index);
};
const cloudFuncsList = ref<any>([]);
const getCloudeFuncs = async () => {
  const res = await getCloudFuncs();
  cloudFuncsList.value = res;
};
const currentGroupIndex = ref(-1);

const selectedIndex = ref(-1);
const fieldGroups = ref<any>({ config: {} });
const workflowDefinition = ref<ProjectWorkflowDefinition>(createDefaultWorkflowDefinition());

const buildScriptGroupsFromWorkflow = () => {
  return (workflowDefinition.value?.nodes || [])
    .filter(node => node.type === ProjectWorkflowNodeType.TASK_GROUP)
    .map((node, index) => {
      const data = node.data as any;
      return {
        name: data.name || `工作流节点${index + 1}`,
        _uuid: node.id,
        index,
        hosts: [],
        cloudHosts: [],
        scripts: (data.scripts || []).map((script: any, scriptIndex: number) => ({
          _uuid: script._uuid,
          script_id: script.script_id,
          parameters: script.parameters || script.params || {},
          params: script.params || script.parameters || {},
          form_str: script.form_str || script.script_entity?.form_str,
          script_type: script.script_type || script.script_entity?.script_type,
          description: script.description || script.script_entity?.description,
          tags: script.tags || script.script_entity?.tags,
          script_name: script.script_name || script.script_entity?.name,
          remark: script.remark,
          name: script.name,
          hosts: script.hosts || [],
          cloudHosts: script.cloud_hosts || [],
          run_env: script.hosts?.length === 0 && script.cloud_hosts?.length === 0 ? 1 : 2,
          index: scriptIndex,
        })),
      };
    });
};

watch(
  workflowDefinition,
  () => {
    if (!isProject.value) return;
    groupList.value = buildScriptGroupsFromWorkflow();
  },
  { deep: true },
);

const handleScriptChange = (index: number, value: any) => {
  scriptList.value[index].form_str = value.form_str;
  scriptList.value[index].parameters = Handle.getDefault(Handle.parse(value.form_str)) || {};
  scriptList.value[index].script_name = value.name;
  scriptList.value[index].script_id = value.id;
  scriptList.value[index].script_type = value.script_type;
  scriptList.value[index].description = value.description;
  scriptList.value[index].tags = value.tags;
};

const refreshScriptEntity = async (sid: string | number): Promise<void> => {
  try {
    const res = await script.detail(String(sid));
    const updated: API.ScriptInfo = res;
    const newForm = String(updated.form_str || '');
    const newDefaults = Handle.getDefault(Handle.parse(newForm)) || {};

    // 更新当前分组脚本列表中的匹配项
    for (let i = 0; i < scriptList.value.length; i++) {
      const item = scriptList.value[i];
      if (String(item.script_id) === String(updated.id)) {
        const mergedParams = Object.assign({}, newDefaults, item.parameters || {});
        scriptList.value[i] = {
          ...item,
          script_name: updated.name || item.script_name,
          form_str: newForm,
          script_type: updated.script_type || item.script_type,
          description: updated.description || item.description,
          tags: updated.tags || item.tags,
          parameters: mergedParams,
        };
      }
    }

    // 同步到分组数据结构
    for (let g = 0; g < groupList.value.length; g++) {
      const grp = groupList.value[g];
      const scripts = (grp.scripts || []).map((s: any) => {
        if (String(s.script_id) === String(updated.id)) {
          const mergedParams = Object.assign({}, newDefaults, s.parameters || {});
          return {
            ...s,
            script_name: updated.name || s.script_name,
            form_str: newForm,
            script_type: updated.script_type || s.script_type,
            description: updated.description || s.description,
            tags: updated.tags || s.tags,
            parameters: mergedParams,
          };
        }
        return s;
      });
      groupList.value[g] = { ...grp, scripts };
    }
  } catch (error) {
    console.error('刷新脚本数据失败:', error);
  }
};
const removeScript = (index: number) => {
  scriptList.value.splice(index, 1);
};
const editScript = (index: number) => {
  selectScript(index);
};
// const drawerTitle = computed(() => {
//   console.log(formData.value.name);
//   return (
//     formData.value.name ||
//     (isEdit.value ? (isProject.value ? '编辑项目' : '编辑模板') : isProject.value ? '创建项目' : '创建模板')
//   );
// });

import selectResource from '@/components/selectResource/index.vue';
import ResourceConfig from './components/resourceConfig/index.vue';
import WorkflowCanvasLF from '@/components/projectWorkflow/WorkflowCanvasLF.vue';
import WorkflowNodePalette from '@/components/projectWorkflow/WorkflowNodePalette.vue';
import WorkflowNodeEditor from '@/components/projectWorkflow/WorkflowNodeEditor.vue';
import { Setting } from '@element-plus/icons-vue';
import { useRoute } from 'vue-router';
import { windowCommunication } from '@renderer/utils/windowCommunication';
import type { ResourceConfigItem } from '@/types/typeTeam/resource-config';
import type { SelectResourceTagNode } from '@/types/typeTeam/select-resource';
import { ElMessage } from 'element-plus';

const selectedResourceId = ref<Array<string | number>>([]);
const selectedResources = ref<ResourceConfigItem[]>([]);
const selectResourceRef = ref<{ syncSelectedTags: (nodes: SelectResourceTagNode[]) => void }>();

// ── 项目工作流画布新状态 ─────────────────────────────────────────────────
const canvasRef = ref<InstanceType<typeof WorkflowCanvasLF> | null>(null);
const nodeDrawerVisible = ref(false);
const selectedNodeForDrawer = ref<any>(null);
const selectedEdgeForDrawer = ref<any>(null);

const handleNodeSelect = (node: any) => {
  selectedNodeForDrawer.value = node;
  selectedEdgeForDrawer.value = null;
  nodeDrawerVisible.value = true;
};
const handleEdgeSelect = (_edge: any) => {
  // 连线点击不弹抽屉
};
const handleDeselect = () => {
  // 点空白时不关闭抽屉，让用户可以继续编辑
};
const handleWorkflowUpdate = (newDef: ProjectWorkflowDefinition) => {
  workflowDefinition.value = newDef;
  // 同步更新画布中选中节点的显示文本
  if (selectedNodeForDrawer.value) {
    const updated = newDef.nodes.find(n => n.id === selectedNodeForDrawer.value?.id);
    if (updated) {
      selectedNodeForDrawer.value = updated;
      canvasRef.value?.updateNodeData(updated.id, (updated.data as any));
    }
  }
};
const handleAddNodeFromPalette = (type: any) => {
  canvasRef.value?.addNode(type);
};
const handleDragStartFromPalette = (type: any) => {
  canvasRef.value?.startDrag(type);
};

const unresolvedDialogVisible = ref(false);
const unresolvedDisplayItems = ref<ReadonlyArray<UnresolvedDisplayItem>>([]);

const parseUnresolvedItem = (line: string): UnresolvedItem | null => {
  const m = line.match(/^(\s*\d+)\s*>>\s*(\d+)\s*>>\s*(.+)$/);
  if (!m) return null;
  const gi = Number(m[1].trim());
  const si = Number(m[2].trim());
  if (Number.isNaN(gi) || Number.isNaN(si)) return null;
  const fields = m[3]
    .split(',')
    .map(s => s.trim())
    .filter(s => s.length > 0);
  return { groupIndex: gi, scriptIndex: si, fields };
};

const buildUnresolvedDisplay = (items: ReadonlyArray<string>): ReadonlyArray<UnresolvedDisplayItem> => {
  const out: UnresolvedDisplayItem[] = [];
  for (const line of items) {
    const it = parseUnresolvedItem(line);
    if (!it) continue;
    const group = (groupList.value || [])[it.groupIndex];
    const script = group && (group.scripts || [])[it.scriptIndex];
    const groupName = group ? String(group.name || '') : `分组#${it.groupIndex + 1}`;
    const scriptTitle = script ? String(script.script_name || script.name || '') : `脚本#${it.scriptIndex + 1}`;
    out.push({
      groupIndex: it.groupIndex,
      scriptIndex: it.scriptIndex,
      groupName,
      scriptTitle,
      fields: it.fields,
    });
  }
  return out;
};

const showUnresolvedDialog = (res: ProjectValidationResult): void => {
  unresolvedDisplayItems.value = buildUnresolvedDisplay(res.unresolved || []);
  unresolvedDialogVisible.value = true;
};
const navigateToGroup = async (groupIndex: number): Promise<void> => {
  unresolvedDialogVisible.value = false;
  const group = (groupList.value || [])[groupIndex];
  if (!group) return;
  currentGroupIndex.value = groupIndex;
  rightScript.value = group;
  scriptList.value = group.scripts || [];
  await nextTick();
};
const navigateToScript = async (groupIndex: number, scriptIndex: number): Promise<void> => {
  unresolvedDialogVisible.value = false;
  await navigateToGroup(groupIndex);
  selectedIndex.value = scriptIndex;
  await nextTick();
  scriptDetailRef.value?.scrollToScript(scriptIndex);
};
const navigateToField = async (groupIndex: number, scriptIndex: number, key: string): Promise<void> => {
  unresolvedDialogVisible.value = false;
  await navigateToScript(groupIndex, scriptIndex);
  await nextTick();
  scriptDetailRef.value?.focusField(scriptIndex, key);
};

const buildScriptGroupsForDiffFromUI = (): ScriptGroupData[] => {
  return (groupList.value || []).map((group, gIndex) => {
    const scripts: ScriptData[] = (group.scripts || []).map((script, sIndex) => {
      const hosts = script.run_env === 2 ? script.hosts || [] : [];
      const cloudHosts = script.run_env === 2 ? script.cloudHosts || [] : [];
      const entity = {
        id: script.script_id,
        name: script.script_name || script.name || '',
        script_type: script.script_type || '',
        description: script.description || '',
        form_str: script.form_str || '',
        tags: script.tags || [],
        version: 0,
      };
      return {
        _uuid: script._uuid,
        hosts,
        index: sIndex,
        // params:
        //   script.parameters &&
        //   typeof script.parameters === 'object' &&
        //   Object.prototype.toString.call(script.parameters) !== '[object String]'
        //     ? script.parameters
        //     : {},
        params: script.parameters === '' ? {} : script.parameters || {},
        script_id: script.script_id,
        cloud_hosts: cloudHosts,
        script_entity: entity,
        name: script.name || '',
        remark: script.remark || '',
      };
    });
    return {
      name: group.name,
      _uuid: group._uuid,
      hosts: group.hosts || [],
      index: gIndex,
      scripts,
      cloud_hosts: group.cloudHosts || [],
    };
  });
};

const buildProjectDataForDiff = (params: ProjectUpdateParams): ProjectDiffData => {
  return {
    id: formData.value.id,
    name: formData.value.name,
    description: formData.value.description,
    tags: formData.value.tags || [],
    hosts: formData.value.hosts || [],
    cloud_hosts: formData.value.cloudHosts || [],
    users: formData.value.users || [],
    params: (params.params as ReadonlyArray<ConfigParamItem>) || [],
    script_groups: buildScriptGroupsForDiffFromUI(),
    resource_mapping: ((params.resource_mapping || []) as ReadonlyArray<ResourceMappingItem>).map(r => ({
      id: r.id,
      mapping_path: r.mapping_path,
      mapping_target: r.mapping_target,
      auto_sync: r.auto_sync,
    })),
  };
};

const buildProjectBaseForDiff = (): ProjectDiffData => {
  const baseParams: { resource_mapping: ReadonlyArray<ResourceMappingItem> } = {
    resource_mapping: selectedResources.value.map(item => ({
      id: item.id,
      mapping_path: String(item.inputValue ?? ''),
      mapping_target: String(item.mapping_target ?? ''),
      auto_sync: Boolean(item.auto_sync),
    })),
  };
  return buildProjectDataForDiff({
    ...baseParams,
    params: (fieldGroupRef.value?.getBackendFormat() || []) as ReadonlyArray<ConfigParamItem>,
    script_groups: buildScriptGroupsForDiffFromUI(),
  });
};

const toNumberArray = (arr: ReadonlyArray<unknown>): number[] => {
  return (arr || []).map(x => Number(x)).filter(n => !Number.isNaN(n));
};
const tryParseJson = (s: unknown): unknown => {
  const str = String(s ?? '').trim();
  if (!str) return '';
  try {
    return JSON.parse(str);
  } catch {
    return str;
  }
};
// const buildEditorModel = (
//   keyList: ReadonlyArray<{ label: string; oldValue: string | number | boolean; newValue: string | number | boolean }>,
//   side: 'old' | 'new'
// ): Record<string, { type: 'constant'; content: unknown; description?: string }> => {
//   const out: Record<string, { type: 'constant'; content: unknown; description?: string }> = {};
//   for (const k of keyList) {
//     const content = side === 'old' ? tryParseJson(k.oldValue) : tryParseJson(k.newValue);
//     out[k.label] = { type: 'constant', content };
//   }
//   return out;
// };

const buildConfigParamEditorModel = (param: KeyDiffItem, side: 'old' | 'new'): Record<string, unknown> => {
  const val = side === 'old' ? param.oldValue : param.newValue;
  let content = val;
  try {
    content = JSON.parse(String(val));
  } catch {
    // ignore
  }
  return {
    form_str: param.formStr || '',
    content,
    description: side === 'old' ? param.oldDescription || '' : param.newDescription || '',
  };
};

const buildEditorModelSubset = (
  keyList: ReadonlyArray<{ label: string; oldValue: string | number | boolean; newValue: string | number | boolean }>,
  side: 'old' | 'new',
  substrings: ReadonlyArray<string>
): Record<string, { type: 'constant'; content: unknown; description?: string }> => {
  const out: Record<string, { type: 'constant'; content: unknown; description?: string }> = {};
  for (const k of keyList) {
    if (!substrings.some(sub => k.label.includes(sub))) continue;
    const content = side === 'old' ? tryParseJson(k.oldValue) : tryParseJson(k.newValue);
    out[k.label] = { type: 'constant', content };
  }
  return out;
};

const parseCSVNumberArray = (v: unknown): number[] => {
  return String(v ?? '')
    .split(',')
    .map(s => Number(s.trim()))
    .filter(n => !Number.isNaN(n));
};

const arrayEqual = (a: ReadonlyArray<unknown>, b: ReadonlyArray<unknown>): boolean => {
  const aa = [...a].map(x => String(x)).sort();
  const bb = [...b].map(x => String(x)).sort();
  if (aa.length !== bb.length) return false;
  for (let i = 0; i < aa.length; i++) if (aa[i] !== bb[i]) return false;
  return true;
};

const buildEditDiffList = (oldData: ProjectDiffData | null, newData: ProjectDiffData): EditChangeItem[] => {
  const list: EditChangeItem[] = [];
  if (oldData) {
    const basicKeyList: { label: string; oldValue: string | number | boolean; newValue: string | number | boolean }[] =
      [];
    if ((oldData.name || '') !== (newData.name || ''))
      basicKeyList.push({ label: '项目名称', oldValue: oldData.name, newValue: newData.name });
    if ((oldData.description || '') !== (newData.description || ''))
      basicKeyList.push({
        label: '项目描述',
        oldValue: oldData.description || '',
        newValue: newData.description || '',
      });
    const oldTags = oldData.tags || [];
    const newTags = newData.tags || [];
    if (!arrayEqual(oldTags, newTags))
      basicKeyList.push({ label: '标签', oldValue: oldTags.join(','), newValue: newTags.join(',') });
    if (basicKeyList.length > 0) list.push({ name: '基础信息', keyList: basicKeyList });

    const oldHosts = oldData.hosts || [];
    const newHosts = newData.hosts || [];
    if (!arrayEqual(oldHosts, newHosts))
      list.push({ name: '服务器', oldList: oldHosts.map(x => String(x)), newList: newHosts.map(x => String(x)) });

    const oldCloud = oldData.cloud_hosts || [];
    const newCloud = newData.cloud_hosts || [];
    if (!arrayEqual(oldCloud, newCloud))
      list.push({ name: '云主机', oldList: oldCloud.map(x => String(x)), newList: newCloud.map(x => String(x)) });

    const oldUsers = oldData.users || [];
    const newUsers = newData.users || [];
    if (!arrayEqual(oldUsers, newUsers))
      list.push({ name: '用户权限', oldList: oldUsers.map(x => String(x)), newList: newUsers.map(x => String(x)) });

    const oldCfgArr: ReadonlyArray<ConfigParamItem> = oldData.params || [];
    const newCfgArr: ReadonlyArray<ConfigParamItem> = newData.params || [];
    const oldMap = new Map<string, ConfigParamItem>((oldCfgArr || []).map(x => [x.param_key, x]));
    const newMap = new Map<string, ConfigParamItem>((newCfgArr || []).map(x => [x.param_key, x]));
    const cfgKeys = new Set<string>([...oldMap.keys(), ...newMap.keys()]);
    const cfgKeyList: KeyDiffItem[] = [];
    for (const k of cfgKeys) {
      const ov = oldMap.get(k)?.param_value as unknown;
      const nv = newMap.get(k)?.param_value as unknown;
      const os =
        ov === undefined
          ? ''
          : typeof ov === 'string' || typeof ov === 'number' || typeof ov === 'boolean'
            ? (ov as string | number | boolean)
            : JSON.stringify(ov);
      const ns =
        nv === undefined
          ? ''
          : typeof nv === 'string' || typeof nv === 'number' || typeof nv === 'boolean'
            ? (nv as string | number | boolean)
            : JSON.stringify(nv);

      const formStr = (newMap.get(k) || oldMap.get(k))?.form_str;
      const description = oldMap.get(k)?.description; // 使用旧值的 description 作为基准，或者分别获取
      const newDescription = newMap.get(k)?.description;

      if (String(os) !== String(ns))
        cfgKeyList.push({
          label: k,
          oldValue: os as string,
          newValue: ns as string,
          formStr,
          oldDescription: description,
          newDescription: newDescription,
        });
    }
    if (cfgKeyList.length > 0) list.push({ name: '配置参数', keyList: cfgKeyList });

    const oldResMap = new Map((oldData.resource_mapping || []).map(r => [r.mapping_path, r]));
    const newResMap = new Map((newData.resource_mapping || []).map(r => [r.mapping_path, r]));
    const resKeys = Array.from(new Set<string>([...oldResMap.keys(), ...newResMap.keys()]));
    const resKeyList: { label: string; oldValue: string | number | boolean; newValue: string | number | boolean }[] =
      [];
    for (const path of resKeys) {
      const o = oldResMap.get(path);
      const n = newResMap.get(path);
      const oTarget = o ? o.mapping_target : '';
      const nTarget = n ? n.mapping_target : '';
      const oSync = o ? (o.auto_sync ? '是' : '否') : '';
      const nSync = n ? (n.auto_sync ? '是' : '否') : '';
      if (String(oTarget) !== String(nTarget))
        resKeyList.push({ label: `${path} 目标`, oldValue: oTarget, newValue: nTarget });
      if (String(oSync) !== String(nSync))
        resKeyList.push({ label: `${path} 自动同步`, oldValue: oSync, newValue: nSync });
    }
    if (resKeyList.length > 0) list.push({ name: '资源映射', keyList: resKeyList });

    const groupDiffs = buildGroupScriptDiff(oldData.script_groups || [], newData.script_groups || []);
    if (groupDiffs.length > 0) {
      for (const d of groupDiffs) list.push(d);
    }
  }
  return list;
};

const scriptKeyId = (s: ScriptData): string => {
  if (s._uuid) return `uuid:${s._uuid}`;
  if (s.script_entity?.name) return `name:${s.script_entity.name}`;
  if (typeof s.script_id === 'number') return `id:${s.script_id}`;
  return `idx:${s.index}`;
};

const groupKeyId = (g: ScriptGroupData): string => {
  return g._uuid ? `uuid:${g._uuid}` : `name:${g.name}`;
};

const joinArr = (a: ReadonlyArray<number>): string => {
  return (a || [])
    .map(x => String(x))
    .sort()
    .join(',');
};

const scriptDisplayName = (s: ScriptData): string => {
  return s.script_entity?.name || '';
};

const buildGroupScriptDiff = (
  oldGroups: ReadonlyArray<ScriptGroupData>,
  newGroups: ReadonlyArray<ScriptGroupData>
): EditChangeItem[] => {
  const result: EditChangeItem[] = [];
  const oldMap = new Map<string, ScriptGroupData>(oldGroups.map(g => [groupKeyId(g), g]));
  const newMap = new Map<string, ScriptGroupData>(newGroups.map(g => [groupKeyId(g), g]));
  const keys = new Set<string>([...oldMap.keys(), ...newMap.keys()]);

  for (const k of keys) {
    const og = oldMap.get(k);
    const ng = newMap.get(k);
    if (og && !ng) {
      result.push({ name: '删除分组', oldList: [og.name], newList: [] });
      continue;
    }
    if (!og && ng) {
      result.push({ name: '新增分组', oldList: [], newList: [ng.name] });
      continue;
    }
    if (!og || !ng) continue;

    const groupKeyList: { label: string; oldValue: string | number | boolean; newValue: string | number | boolean }[] =
      [];
    const oldGroupName = og.name || '';
    const newGroupName = ng.name || '';
    if (String(oldGroupName) !== String(newGroupName)) {
      groupKeyList.push({ label: `分组名称`, oldValue: oldGroupName, newValue: newGroupName });
    }
    if (!arrayEqual(og.hosts || [], ng.hosts || [])) {
      groupKeyList.push({
        label: `分组服务器(${newGroupName})`,
        oldValue: joinArr(og.hosts || []),
        newValue: joinArr(ng.hosts || []),
      });
    }
    if (!arrayEqual(og.cloud_hosts || [], ng.cloud_hosts || [])) {
      groupKeyList.push({
        label: `分组云主机(${newGroupName})`,
        oldValue: joinArr(og.cloud_hosts || []),
        newValue: joinArr(ng.cloud_hosts || []),
      });
    }
    if (groupKeyList.length > 0) result.push({ name: '分组修改', keyList: groupKeyList });

    const oScriptMap = new Map<string, ScriptData>((og.scripts || []).map(s => [scriptKeyId(s), s]));
    const nScriptMap = new Map<string, ScriptData>((ng.scripts || []).map(s => [scriptKeyId(s), s]));
    const skeys = new Set<string>([...oScriptMap.keys(), ...nScriptMap.keys()]);

    for (const sk of skeys) {
      const os = oScriptMap.get(sk);
      const ns = nScriptMap.get(sk);
      if (os && !ns) {
        result.push({ name: `删除脚本(${og.name})`, oldList: [scriptDisplayName(os)], newList: [] });
        continue;
      }
      if (!os && ns) {
        result.push({ name: `新增脚本(${ng.name})`, oldList: [], newList: [scriptDisplayName(ns)] });
        continue;
      }
      if (!os || !ns) continue;
      const scriptKeyList: {
        label: string;
        oldValue: string | number | boolean;
        newValue: string | number | boolean;
      }[] = [];
      const oldTitle = os.script_entity?.name || '';
      const newTitle = ns.script_entity?.name || '';
      if (String(oldTitle) !== String(newTitle)) {
        scriptKeyList.push({ label: `脚本名称(${og.name})`, oldValue: oldTitle, newValue: newTitle });
      }
      if (String(os.script_id ?? '') !== String(ns.script_id ?? '')) {
        scriptKeyList.push({
          label: `脚本ID(${newTitle || oldTitle})`,
          oldValue: String(os.script_id ?? ''),
          newValue: String(ns.script_id ?? ''),
        });
      }
      const oldParams = JSON.stringify(os.params || {});
      const newParams = JSON.stringify(ns.params || {});
      if (oldParams !== newParams) {
        scriptKeyList.push({
          label: `脚本参数(${newTitle || scriptDisplayName(ns)})`,
          oldValue: oldParams,
          newValue: newParams,
        });
      }
      const oldForm = String(os.script_entity?.form_str || '');
      const newForm = String(ns.script_entity?.form_str || '');
      if (oldForm !== newForm) {
        scriptKeyList.push({
          label: `脚本表单结构(${newTitle || scriptDisplayName(ns)})`,
          oldValue: oldForm,
          newValue: newForm,
        });
      }
      if (!arrayEqual(os.hosts || [], ns.hosts || [])) {
        scriptKeyList.push({
          label: `脚本服务器(${newTitle || scriptDisplayName(ns)})`,
          oldValue: joinArr(os.hosts || []),
          newValue: joinArr(ns.hosts || []),
        });
      }
      if (!arrayEqual(os.cloud_hosts || [], ns.cloud_hosts || [])) {
        scriptKeyList.push({
          label: `脚本云主机(${newTitle || scriptDisplayName(ns)})`,
          oldValue: joinArr(os.cloud_hosts || []),
          newValue: joinArr(ns.cloud_hosts || []),
        });
      }
      if (scriptKeyList.length > 0) result.push({ name: '脚本修改', keyList: scriptKeyList });
    }
  }
  return result;
};

const confirmUpdate = async () => {
  const params = pendingUpdateParams.value;
  if (!params) return;
  confirmDialogVisible.value = false;
  pendingUpdateParams.value = null;
  const res = (await project.update(
    params as unknown as Param.updateProjectRequest
  )) as unknown as ProjectValidationResult;
  if (res && res.check === false) {
    ElMessage.warning('脚本参数需完善配置');
    showUnresolvedDialog(res);
    return;
  }
  windowCommunication.sendOperationComplete('main', 'project-save', true, { operation: 'update' });
  windowCommunication.sendOperationComplete('project-manage', 'project-save', true, { operation: 'update' });
  windowCommunication.sendOperationComplete(`project-detail-${formData.value.id}`, 'project-save', true, {});
  ElMessage.success('项目更新成功');
};

// 确认弹窗中的“分组与脚本”详细对比视图数据
const newProjectForDiff = computed<ProjectDiffData | null>(() => {
  const p = pendingUpdateParams.value;
  if (!p) return null;
  return buildProjectDataForDiff(p);
});

const groupPairsForConfirm = computed<
  ReadonlyArray<{
    id: string;
    left?: ScriptGroupData;
    right?: ScriptGroupData;
    children: ReadonlyArray<{ id: string; left?: ScriptData; right?: ScriptData }>;
  }>
>(() => {
  const oldGroups = (originalProjectParams.value?.script_groups || []) as ReadonlyArray<ScriptGroupData>;
  const newGroups = (newProjectForDiff.value?.script_groups || []) as ReadonlyArray<ScriptGroupData>;
  const oldMap = new Map<string, ScriptGroupData>(oldGroups.map(g => [groupKeyId(g), g]));
  const newMap = new Map<string, ScriptGroupData>(newGroups.map(g => [groupKeyId(g), g]));
  const keys = Array.from(new Set<string>([...oldMap.keys(), ...newMap.keys()]));
  const equalString = (a?: string, b?: string): boolean => String(a ?? '') === String(b ?? '');
  const tagsEqual = (a?: ReadonlyArray<string>, b?: ReadonlyArray<string>): boolean => {
    const aa = [...(a || [])].sort().join(',');
    const bb = [...(b || [])].sort().join(',');
    return aa === bb;
  };
  const paramsEqual = (a?: Record<string, unknown>, b?: Record<string, unknown>): boolean => {
    const sa = JSON.stringify(a || {});
    const sb = JSON.stringify(b || {});
    return sa === sb;
  };
  const scriptEqual = (l?: ScriptData, r?: ScriptData): boolean => {
    if (!l && !r) return true;
    if (!l || !r) return false;
    if (String(l.script_id ?? '') !== String(r.script_id ?? '')) return false;
    if (!equalString(l.script_entity?.name, r.script_entity?.name)) return false;
    if (!equalString(l.script_entity?.form_str, r.script_entity?.form_str)) return false;
    if (!equalString(l.script_entity?.script_type, r.script_entity?.script_type)) return false;
    if (!equalString(l.script_entity?.description, r.script_entity?.description)) return false;
    if (!tagsEqual(l.script_entity?.tags, r.script_entity?.tags)) return false;
    if (!paramsEqual(l.params, r.params)) return false;
    if (!arrayEqual(l.hosts || [], r.hosts || [])) return false;
    if (!arrayEqual(l.cloud_hosts || [], r.cloud_hosts || [])) return false;
    if (!equalString(l.name, r.name)) return false;
    if (!equalString(l.remark, r.remark)) return false;
    return true;
  };

  const out = keys.map(k => {
    const left = oldMap.get(k);
    const right = newMap.get(k);
    const oScriptMap = new Map<string, ScriptData>((left?.scripts || []).map(s => [scriptKeyId(s), s]));
    const nScriptMap = new Map<string, ScriptData>((right?.scripts || []).map(s => [scriptKeyId(s), s]));
    const skeys = Array.from(new Set<string>([...oScriptMap.keys(), ...nScriptMap.keys()]));
    const children = skeys
      .map(sk => ({ id: sk, left: oScriptMap.get(sk), right: nScriptMap.get(sk) }))
      .filter(c => !scriptEqual(c.left, c.right));
    return { id: k, left, right, children };
  });
  return out.filter(it => it.children.length > 0);
});

const collapsedSectionsConfirm = ref<{ groups: boolean }>({ groups: false });
const toggleConfirmSection = (key: 'groups'): void => {
  collapsedSectionsConfirm.value[key] = !collapsedSectionsConfirm.value[key];
};
const collapsedGroupsConfirm = ref<Record<string, boolean>>({});
const isGroupCollapsedConfirm = (id: string): boolean => !!collapsedGroupsConfirm.value[id];
const toggleGroupCollapseConfirm = (id: string): void => {
  collapsedGroupsConfirm.value[id] = !collapsedGroupsConfirm.value[id];
};
const collapsedScriptsConfirm = ref<Record<string, boolean>>({});
const isScriptCollapsedConfirm = (id: string): boolean => !!collapsedScriptsConfirm.value[id];
const toggleScriptCollapseConfirm = (id: string): void => {
  collapsedScriptsConfirm.value[id] = !collapsedScriptsConfirm.value[id];
};

const scriptTitleConfirm = (s?: ScriptData): string => {
  if (!s) return '';
  return s.script_entity?.name || '';
};

// 过滤掉分组/脚本类的条目，使用树形视图展示
const diffItemsForList = computed<ReadonlyArray<EditChangeItem>>(() => {
  const prefixesToSkip: ReadonlyArray<string> = [
    '分组修改',
    '新增分组',
    '删除分组',
    '新增脚本',
    '删除脚本',
    '脚本修改',
  ];
  return (editDiffList.value || []).filter(it => !prefixesToSkip.some(p => it.name.startsWith(p)));
});

// 处理资源配置变化事件
const handleResourceConfigChange = (resources: ReadonlyArray<ResourceConfigItem>): void => {
  console.log('资源配置变化事件:', resources);

  // 更新selectedResourceId以同步selectResource组件的选中状态
  selectedResourceId.value = resources.map(resource => resource.id);

  // 直接从resources构建TreeNode数据传递给selectResource组件，避免API请求
  if (selectResourceRef.value && resources.length > 0) {
    const treeNodeData: SelectResourceTagNode[] = resources.map(resource => ({
      value: String(resource.id),
      label: resource.label,
      path: resource.path,
      type: resource.type,
      level: 0,
      expanded: false,
      loading: false,
      children: resource.type === 'directory' ? ([] as SelectResourceTagNode[]) : undefined,
      parent: undefined,
    }));

    // 直接更新selectResource组件的selectedTags，避免API请求
    selectResourceRef.value.syncSelectedTags(treeNodeData);
    console.log('直接使用ResourceConfig数据更新selectResource:', treeNodeData);
  }
};
</script>
<template>
  <!-- ══ 项目模式：流程图为主的新布局 ══ -->
  <template v-if="isProject">
    <div class="project-workflow-page" v-loading="loading">
      <!-- 顶部配置栏 -->
      <div class="wf-config-bar">
        <el-form
          :model="formData"
          ref="formRef"
          :rules="rulesDataRules"
          class="wf-name-form"
          @submit.prevent
        >
          <el-form-item prop="name" style="margin: 0; flex: 1; min-width: 200px; max-width: 320px;">
            <el-input
              v-model="formData.name"
              placeholder="请输入项目名称"
              clearable
              size="default"
            />
          </el-form-item>
        </el-form>

        <!-- 项目配置气泡 -->
        <el-popover
          trigger="click"
          placement="bottom-start"
          :width="760"
          popper-class="wf-config-popover"
        >
          <template #reference>
            <el-button plain>
              <el-icon style="margin-right: 4px"><Setting /></el-icon>项目配置
            </el-button>
          </template>
          <div class="wf-config-popover-body">
            <el-scrollbar max-height="520px">
              <el-form :model="formData" label-width="90px" style="padding: 4px 8px;">
                <el-row :gutter="16">
                  <el-col :span="12">
                    <el-form-item label="标签">
                      <TagSelector v-model="formData.tags" style="width: 100%" type="template" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="描述">
                      <el-input v-model="formData.description" placeholder="请输入描述" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="服务器">
                      <selectHost v-model="formData.hosts" placeholder="请选择服务器" style="width: 100%" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="云主机">
                      <selectCloudHost v-model="formData.cloudHosts" placeholder="请选择云主机" style="width: 100%" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="24">
                    <el-form-item label="资源配置">
                      <ResourceConfig
                        v-model="selectedResources"
                        :host-ids="formData.hosts || []"
                        :cloud-host-ids="formData.cloudHosts || []"
                        @change="handleResourceConfigChange"
                      />
                    </el-form-item>
                  </el-col>
                  <el-col :span="24" v-if="selectedResources.length > 0">
                    <el-form-item label="选择资源">
                      <selectResource
                        ref="selectResourceRef"
                        style="width: 100%"
                        multiple
                        v-model="selectedResources"
                        placeholder="请选择资源文件夹"
                        :onlyDirectory="true"
                        rootPath="/"
                      />
                    </el-form-item>
                  </el-col>
                  <el-col :span="24">
                    <el-form-item label="自定义字段">
                      <fieldGruop ref="FieldGroupRef" v-model="fieldGroups" />
                    </el-form-item>
                  </el-col>
                </el-row>
              </el-form>
            </el-scrollbar>
          </div>
        </el-popover>

        <div class="wf-config-bar__spacer" />

        <el-button @click="handleCancel">关闭</el-button>
        <el-button type="primary" @click="handleConfirm">保存</el-button>
      </div>

      <!-- 画布主区域：左侧节点面板 + 中间 LogicFlow 画布 -->
      <div class="wf-main-area">
        <WorkflowNodePalette
          @add-node="handleAddNodeFromPalette"
          @drag-start="handleDragStartFromPalette"
        />
        <WorkflowCanvasLF
          ref="canvasRef"
          v-model="workflowDefinition"
          @select-node="handleNodeSelect"
          @select-edge="handleEdgeSelect"
          @deselect="handleDeselect"
        />
      </div>
    </div>

    <!-- 节点配置抽屉（右侧） -->
    <el-drawer
      v-model="nodeDrawerVisible"
      :title="selectedNodeForDrawer ? '节点配置' : '连线配置'"
      direction="rtl"
      size="680px"
      :close-on-click-modal="true"
      destroy-on-close
    >
      <WorkflowNodeEditor
        :workflow="workflowDefinition"
        :selected-node="selectedNodeForDrawer"
        :selected-edge="selectedEdgeForDrawer"
        :field-groups="fieldGroups.config"
        @update:workflow="handleWorkflowUpdate"
      />
    </el-drawer>
  </template>

  <!-- ══ 模板模式：保留原有布局 ══ -->
  <template v-else>
  <el-row class="row-box" v-loading="loading">
    <el-col :span="12" class="tmp-drawer-left">
      <div class="templat-left-top">
        <el-form
          :model="formData"
          ref="formRef"
          label-width="auto"
          require-asterisk-position="right"
          :rules="rulesDataRules"
        >
          <div style="margin-bottom: 20px">
            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="模板名称" prop="name" class="template-name-field">
                  <el-input v-model="formData.name" placeholder="请输入模板名称" style="width: 100%" clearable />
                </el-form-item>
              </el-col>
              <!-- <el-col :span="12" v-if="isProject">
                <el-form-item label="选择模板" prop="template" class="template-name-field">
                  <selectTemplate
                    v-model="formData.template_id"
                    @change="handleTemplateChange"
                    placeholder="请选择模板"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col> -->
              <el-col :span="12">
                <el-form-item label="标签">
                  <TagSelector v-model="formData.tags" style="width: 100%" type="template" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="描述" prop="description">
                  <el-input v-model="formData.description" placeholder="请输入描述" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item v-if="isProject" label="请选择服务器" prop="hosts" class="template-name-field">
                  <selectHost v-model="formData.hosts" placeholder="请选择服务器" style="width: 100%" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item v-if="isProject" label="请选择云主机" prop="hosts" class="template-name-field">
                  <selectCloudHost v-model="formData.cloudHosts" placeholder="请选择云主机" style="width: 100%" />
                </el-form-item>
              </el-col>
              <!-- <el-col :span="12" v-if="isProject">
                <el-form-item label="用户权限" prop="users" class="template-name-field">
                  <selectUserList v-model="formData.users" placeholder="请选择用户" style="width: 100%" />
                </el-form-item>
              </el-col> -->
              <!-- <el-col :span="12">
                <el-form-item label="产物配置" prop="artifact" class="template-name-field">
                  <div class="artifact-config-container">
                    <div v-for="(item, index) in formData.artifact" :key="index" class="artifact-item">
                      <el-row :gutter="10">
                        <el-col :span="10">
                          <el-input v-model="item.artifact_path" placeholder="请输入产物地址" clearable />
                        </el-col>
                        <el-col :span="10">
                          <el-input v-model="item.scp_remote_path" placeholder="请输入远程地址" clearable />
                        </el-col>
                        <el-col :span="4">
                          <el-button type="danger" icon="Delete" @click="removeArtifactItem(index)" size="small" />
                        </el-col>
                      </el-row>
                    </div>
                    <el-button type="primary" icon="Plus" @click="addArtifactItem" size="small" />
                  </div>
                </el-form-item>
              </el-col> -->

              <!-- v-if="selectedResources.length > 0" -->
              <el-col :span="24" v-if="isProject">
                <el-form-item label="资源配置">
                  <ResourceConfig
                    v-model="selectedResources"
                    :host-ids="formData.hosts || []"
                    :cloud-host-ids="formData.cloudHosts || []"
                    @change="handleResourceConfigChange"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="24" v-if="selectedResources.length > 0">
                <el-form-item label="选择资源">
                  <selectResource
                    ref="selectResourceRef"
                    style="width: 100%"
                    multiple
                    v-model="selectedResources"
                    placeholder="请选择资源文件夹"
                    :onlyDirectory="true"
                    rootPath="/"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="24">
                <el-form-item label="自定义字段">
                  <fieldGruop ref="FieldGroupRef" v-model="fieldGroups" />
                </el-form-item>
              </el-col>
            </el-row>
          </div>
        </el-form>
      </div>
      <div class="templat-left-bottom">
        <GroupList
          v-model:groupList="groupList"
          v-model:scriptList="scriptList"
          v-model:rightScript="rightScript"
          v-model:currentGroupIndex="currentGroupIndex"
          v-model:selectedIndex="selectedIndex"
          :hosts="formData.hosts"
          :cloudHosts="formData.cloudHosts"
          @selectScript="selectScript"
          :isProject="isProject"
          @handleScriptChange="handleScriptChange"
          @editScript="editScript"
          @removeScript="removeScript"
        />
      </div>
    </el-col>
    <el-col :span="12" style="height: 100%">
      <div class="templat-right">
        <div class="templat-right-bottom">
          <ScriptDetail
            v-model="scriptList"
            :isProject="isProject"
            v-model:selectedIndex="selectedIndex"
            ref="scriptDetailRef"
            :hosts="formData.hosts"
            :cloudHosts="formData.cloudHosts"
            :fieldGroups="fieldGroups.config"
          />
        </div>
      </div>
    </el-col>
  </el-row>
  <span class="dialog-footer template-footer-actions">
    <el-button @click="handleCancel">关闭</el-button>
    <el-button type="primary" @click="handleConfirm">保存</el-button>
  </span>
  </template><!-- 模板模式结束 -->
  <el-dialog v-model="confirmDialogVisible" title="确认修改内容" width="70%" align-center>
    <el-scrollbar max-height="75vh">
      <el-row :gutter="24" style="width: 98%; margin: 0 auto">
        <el-col :span="24" class="edit-list-bg" v-for="(item, index) in diffItemsForList" :key="index">
          <el-card :header="item.name">
            <template v-if="item.keyList && item.keyList.length > 0">
              <!-- 配置参数与脚本参数等：左/右并列 DataEditor 展示 -->
              <el-row :gutter="24" v-if="item.name === '配置参数'">
                <!-- <el-col :span="12">
                  <div style="text-align: center; font-weight: bold; margin-bottom: 5px">修改前</div>
                  <DataEditor displayModel :model-value="buildEditorModel(item.keyList, 'old')" />
                </el-col>
                <el-col :span="12">
                  <div style="text-align: center; font-weight: bold; margin-bottom: 5px">修改后</div>
                  <DataEditor displayModel :model-value="buildEditorModel(item.keyList, 'new')" />
                </el-col> -->
                <el-col :span="24" v-for="(param, idx) in item.keyList" :key="idx" style="margin-bottom: 15px">
                  <div style="margin-bottom: 5px; font-weight: bold">{{ param.label }}</div>
                  <el-row :gutter="12">
                    <el-col :span="12">
                      <div style="font-size: 12px; color: #909399; margin-bottom: 2px">修改前</div>
                      <DataEditor
                        displayModel
                        :showFormConfig="false"
                        :model-value="buildConfigParamEditorModel(param, 'old')"
                      />
                    </el-col>
                    <el-col :span="12">
                      <div style="font-size: 12px; color: #67c23a; margin-bottom: 2px">修改后</div>
                      <DataEditor
                        displayModel
                        :showFormConfig="false"
                        :model-value="buildConfigParamEditorModel(param, 'new')"
                      />
                    </el-col>
                  </el-row>
                </el-col>
              </el-row>

              <!-- 脚本修改：参数与表单结构结构化展示，服务器/云主机专用控件展示，其余键值对标签展示 -->
              <template v-else-if="item.name === '脚本修改'">
                <el-row :gutter="24">
                  <el-col :span="12">
                    <div style="text-align: center; font-weight: bold; margin-bottom: 5px">脚本参数/表单(修改前)</div>
                    <DataEditor
                      displayModel
                      :model-value="buildEditorModelSubset(item.keyList, 'old', ['脚本参数', '脚本表单结构'])"
                    />
                  </el-col>
                  <el-col :span="12">
                    <div style="text-align: center; font-weight: bold; margin-bottom: 5px">脚本参数/表单(修改后)</div>
                    <DataEditor
                      displayModel
                      :model-value="buildEditorModelSubset(item.keyList, 'new', ['脚本参数', '脚本表单结构'])"
                    />
                  </el-col>
                </el-row>

                <el-row :gutter="24" style="margin-top: 10px">
                  <el-col :span="12">
                    <div style="text-align: center; font-weight: bold; margin-bottom: 5px">脚本服务器(修改前)</div>
                    <selectHost
                      disabled
                      :model-value="
                        parseCSVNumberArray(item.keyList.find(k => k.label.includes('脚本服务器'))?.oldValue).map(n =>
                          String(n)
                        )
                      "
                      style="width: 100%"
                    />
                  </el-col>
                  <el-col :span="12">
                    <div style="text-align: center; font-weight: bold; margin-bottom: 5px">脚本服务器(修改后)</div>
                    <selectHost
                      disabled
                      :model-value="
                        parseCSVNumberArray(item.keyList.find(k => k.label.includes('脚本服务器'))?.newValue).map(n =>
                          String(n)
                        )
                      "
                      style="width: 100%"
                    />
                  </el-col>
                </el-row>
                <el-row :gutter="24" style="margin-top: 10px">
                  <el-col :span="12">
                    <div style="text-align: center; font-weight: bold; margin-bottom: 5px">脚本云主机(修改前)</div>
                    <selectCloudHost
                      disabled
                      :model-value="
                        parseCSVNumberArray(item.keyList.find(k => k.label.includes('脚本云主机'))?.oldValue).map(n =>
                          String(n)
                        )
                      "
                      style="width: 100%"
                    />
                  </el-col>
                  <el-col :span="12">
                    <div style="text-align: center; font-weight: bold; margin-bottom: 5px">脚本云主机(修改后)</div>
                    <selectCloudHost
                      disabled
                      :model-value="
                        parseCSVNumberArray(item.keyList.find(k => k.label.includes('脚本云主机'))?.newValue).map(n =>
                          String(n)
                        )
                      "
                      style="width: 100%"
                    />
                  </el-col>
                </el-row>

                <el-row :gutter="24" style="margin-top: 10px">
                  <el-col
                    :span="12"
                    v-for="(arr, i) in item.keyList.filter(
                      k =>
                        !k.label.includes('脚本参数') &&
                        !k.label.includes('脚本表单结构') &&
                        !k.label.includes('脚本服务器') &&
                        !k.label.includes('脚本云主机')
                    )"
                    :key="i"
                  >
                    {{ arr.label }}:
                    <el-tag type="info">{{ arr.oldValue }}</el-tag>
                    →
                    <el-tag type="success">{{ arr.newValue }}</el-tag>
                  </el-col>
                </el-row>
              </template>

              <!-- 默认键值对展示 -->
              <el-row :gutter="24" v-else>
                <el-col :span="12" v-for="(arr, i) in item.keyList" :key="i">
                  {{ arr.label }}:
                  <el-tag type="info">{{ arr.oldValue }}</el-tag>
                  →
                  <el-tag type="success">{{ arr.newValue }}</el-tag>
                </el-col>
              </el-row>
            </template>

            <!-- 旧/新列表类：服务器/云主机采用只读选择器展示 -->
            <template v-if="item.oldList && item.newList">
              <el-row :gutter="24" v-if="item.name === '服务器'">
                <el-col :span="12">
                  <div style="text-align: center; font-weight: bold; margin-bottom: 5px">修改前</div>
                  <selectHost
                    disabled
                    :objValue="toNumberArray(item.oldList).map(n => String(n))"
                    style="width: 100%"
                  />
                </el-col>
                <el-col :span="12">
                  <div style="text-align: center; font-weight: bold; margin-bottom: 5px">修改后</div>
                  <selectHost
                    disabled
                    :objValue="toNumberArray(item.newList).map(n => String(n))"
                    style="width: 100%"
                  />
                </el-col>
              </el-row>

              <el-row :gutter="24" v-else-if="item.name === '云主机'">
                <el-col :span="12">
                  <div style="text-align: center; font-weight: bold; margin-bottom: 5px">修改前</div>
                  <selectCloudHost
                    disabled
                    :objValue="toNumberArray(item.oldList).map(n => String(n))"
                    style="width: 100%"
                  />
                </el-col>
                <el-col :span="12">
                  <div style="text-align: center; font-weight: bold; margin-bottom: 5px">修改后</div>
                  <selectCloudHost
                    disabled
                    :objValue="toNumberArray(item.newList).map(n => String(n))"
                    style="width: 100%"
                  />
                </el-col>
              </el-row>

              <el-row :gutter="24" v-else-if="item.name === '用户权限'">
                <el-col :span="12">
                  <div style="text-align: center; font-weight: bold; margin-bottom: 5px">修改前</div>
                  <selectUserList disabled :model-value="toNumberArray(item.oldList)" style="width: 100%" />
                </el-col>
                <el-col :span="12">
                  <div style="text-align: center; font-weight: bold; margin-bottom: 5px">修改后</div>
                  <selectUserList disabled :model-value="toNumberArray(item.newList)" style="width: 100%" />
                </el-col>
              </el-row>

              <!-- 分组新增/删除/脚本新增/删除采用列表文本提示 -->
              <el-row
                :gutter="24"
                v-else-if="
                  item.name.startsWith('新增分组') ||
                  item.name.startsWith('删除分组') ||
                  item.name.startsWith('新增脚本') ||
                  item.name.startsWith('删除脚本')
                "
              >
                <el-col :span="12">
                  <div style="text-align: center; font-weight: bold; margin-bottom: 5px">修改前</div>
                  <el-input
                    type="textarea"
                    :model-value="(item.oldList || []).join('\n')"
                    disabled
                    :autosize="{ minRows: 3 }"
                  />
                </el-col>
                <el-col :span="12">
                  <div style="text-align: center; font-weight: bold; margin-bottom: 5px">修改后</div>
                  <el-input
                    type="textarea"
                    :model-value="(item.newList || []).join('\n')"
                    disabled
                    :autosize="{ minRows: 3 }"
                  />
                </el-col>
              </el-row>

              <!-- 默认文本对比展示 -->
              <el-row :gutter="24" v-else>
                <el-col :span="12">
                  <div style="text-align: center; font-weight: bold; margin-bottom: 5px">修改前</div>
                  <el-input
                    type="textarea"
                    :model-value="item.oldList.join('\n')"
                    disabled
                    :autosize="{ minRows: 5 }"
                  />
                </el-col>
                <el-col :span="12">
                  <div style="text-align: center; font-weight: bold; margin-bottom: 5px">修改后</div>
                  <el-input
                    type="textarea"
                    :model-value="item.newList.join('\n')"
                    disabled
                    :autosize="{ minRows: 5 }"
                  />
                </el-col>
              </el-row>
            </template>
          </el-card>
        </el-col>

        <!-- 分组与脚本详细对比（仅在存在变更时显示） -->
        <el-col :span="24" class="edit-list-bg" v-if="groupPairsForConfirm.length > 0">
          <el-card header="分组与脚本">
            <div class="section-title section-groups" @click="toggleConfirmSection('groups')">
              <el-icon class="collapse-arrow">
                <CaretBottom v-if="!collapsedSectionsConfirm.groups" />
                <CaretRight v-else />
              </el-icon>
              <span>分组与脚本</span>
            </div>
            <div v-show="!collapsedSectionsConfirm.groups">
              <div class="pair-row group" style="background-color: white; margin-bottom: 5px">
                <div class="cell left">
                  <div style="text-align: center; font-weight: bold; width: 100%">修改前</div>
                </div>
                <div class="cell right">
                  <div style="text-align: center; font-weight: bold; width: 100%">修改后</div>
                </div>
              </div>
              <div v-for="group in groupPairsForConfirm" :key="group.id" class="group-block">
                <div class="pair-row group">
                  <div class="cell left">
                    <span class="collapse-toggle" @click.stop="toggleGroupCollapseConfirm(group.id)">
                      <el-icon class="collapse-arrow small">
                        <CaretBottom v-if="!isGroupCollapsedConfirm(group.id)" />
                        <CaretRight v-else />
                      </el-icon>
                    </span>
                    <span class="label">分组名称：{{ group.left ? group.left.name : '' }}</span>
                  </div>
                  <div class="cell right">
                    <span class="collapse-toggle" @click.stop="toggleGroupCollapseConfirm(group.id)">
                      <el-icon class="collapse-arrow small">
                        <CaretBottom v-if="!isGroupCollapsedConfirm(group.id)" />
                        <CaretRight v-else />
                      </el-icon>
                    </span>
                    <span class="label">分组名称：{{ group.right ? group.right.name : '' }}</span>
                  </div>
                </div>

                <!-- 脚本列表 -->
                <div
                  v-for="script in group.children"
                  :key="script.id"
                  class="pair-row script"
                  v-show="!isGroupCollapsedConfirm(group.id)"
                >
                  <div class="cell left start">
                    <span class="collapse-toggle" @click.stop="toggleScriptCollapseConfirm(script.id)">
                      <el-icon class="collapse-arrow small">
                        <CaretBottom v-if="!isScriptCollapsedConfirm(script.id)" />
                        <CaretRight v-else />
                      </el-icon>
                    </span>
                    <template v-if="script.left">
                      <span class="label" v-if="isScriptCollapsedConfirm(script.id)"
                        >脚本：{{ scriptTitleConfirm(script.left) }}</span
                      >
                      <scriptItem v-else :script="script.left as unknown as Record<string, unknown>" />
                    </template>
                  </div>
                  <div class="cell right start">
                    <span class="collapse-toggle" @click.stop="toggleScriptCollapseConfirm(script.id)">
                      <el-icon class="collapse-arrow small">
                        <CaretBottom v-if="!isScriptCollapsedConfirm(script.id)" />
                        <CaretRight v-else />
                      </el-icon>
                    </span>
                    <template v-if="script.right">
                      <span class="label" v-if="isScriptCollapsedConfirm(script.id)"
                        >脚本：{{ scriptTitleConfirm(script.right) }}</span
                      >
                      <scriptItem v-else :script="script.right as unknown as Record<string, unknown>" />
                    </template>
                  </div>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </el-scrollbar>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="confirmDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmUpdate">确认</el-button>
      </div>
    </template>
  </el-dialog>
  <el-dialog v-model="unresolvedDialogVisible" title="脚本参数校验未通过" width="60%" align-center>
    <el-scrollbar max-height="60vh">
      <el-row :gutter="24" style="width: 98%; margin: 0 auto">
        <el-col :span="24" class="edit-list-bg">
          <el-card header="未通过项">
            <el-row :gutter="12">
              <el-col :span="24" v-for="(item, idx) in unresolvedDisplayItems" :key="idx" style="margin-bottom: 10px">
                <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap">
                  <el-tag type="info" class="clickable-tag" @click="navigateToGroup(item.groupIndex)"
                    >分组：{{ item.groupName }}</el-tag
                  >
                  <el-tag
                    type="warning"
                    class="clickable-tag"
                    @click="navigateToScript(item.groupIndex, item.scriptIndex)"
                    >步骤：{{ item.scriptTitle }}</el-tag
                  >
                  <span>字段：</span>
                  <span>
                    <el-tag
                      v-for="f in item.fields"
                      :key="f"
                      style="margin-right: 6px"
                      type="danger"
                      class="clickable-tag"
                      @click="navigateToField(item.groupIndex, item.scriptIndex, f)"
                      >{{ f }}</el-tag
                    >
                  </span>
                </div>
              </el-col>
            </el-row>
          </el-card>
        </el-col>
      </el-row>
    </el-scrollbar>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="unresolvedDialogVisible = false">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>
<style lang="scss">
.row-box {
  height: calc(100% - 60px);
}

/* ── 项目工作流新布局 ── */
.project-workflow-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #f0f2f5;
  overflow: hidden;
}

.wf-config-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  flex-shrink: 0;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);

  .el-form-item {
    margin-bottom: 0 !important;
  }
}

.wf-name-form {
  display: flex;
  align-items: center;
}

.wf-config-bar__spacer {
  flex: 1;
}

.wf-main-area {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.wf-config-popover-body {
  padding: 0;
}

.wf-config-popover {
  padding: 0 !important;
}
.dialog-footer {
  display: flex;
  justify-content: end;
}
.clickable-tag {
  cursor: pointer;
}
.tmp-drawer {
  .el-drawer__header {
    padding-bottom: 20px;
    margin-bottom: 0;
    border-bottom: 1px solid transparent;
  }

  .el-drawer__body {
    background: #f6f9fa;

    .tmp-drawer-left {
      border-radius: 8px;
    }
  }
}
</style>
<style lang="scss" scoped>
.custom-field-label {
  display: flex;
  align-items: center;
  flex-direction: column;
}

.el-form-item .el-form-item {
  margin-bottom: 18px;
}

.tmp-drawer-left {
  height: 100%;

  .templat-left-top {
    height: calc(60% - 20px);
    overflow: auto;
    background-color: #fff;
    border-radius: 8px;
    padding: 10px;
  }

  .fields-container {
    width: 100%;

    .custom-fields-groups {
      .group-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 16px;
        // padding: 12px;
        padding-left: 12px;
        background-color: #f8f9fa;
        border-radius: 6px;

        .group-title {
          font-weight: 500;
          color: #303133;
        }
      }

      .field-groups-list {
        .field-group-item {
          margin-bottom: 20px;
          border: 1px solid #e4e7ed;
          border-radius: 8px;
          overflow: hidden;

          .field-group-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 12px 16px;
            background-color: #f5f7fa;
            border-bottom: 1px solid #e4e7ed;

            .collapse-group-icon {
              flex-shrink: 0;
              cursor: pointer;
              color: #606266;
              font-size: 16px;
              margin-right: 8px;
              transition: all 0.3s;

              &:hover {
                color: #409eff;
                transform: scale(1.1);
              }
            }

            .group-name-display {
              display: flex;
              align-items: center;
              flex: 1;
              margin-right: 12px;

              .group-name-text {
                font-weight: 500;
                color: #303133;
                margin-right: 7px;
                // min-width: 60px;
              }

              .edit-group-icon {
                flex-shrink: 0;
                cursor: pointer;
                color: #1abf8a;
                font-size: 16px;
                transition: color 0.3s;

                &:hover {
                  color: #66b1ff;
                }
              }
            }

            .group-name-edit {
              display: flex;
              align-items: center;
              flex: 1;
              margin-right: 12px;
              gap: 8px;

              .group-name-input {
                flex: 1;
              }

              .confirm-group-btn,
              .cancel-group-btn {
                flex-shrink: 0;
              }
            }

            .remove-group-btn {
              flex-shrink: 0;
            }
          }

          .field-group-content {
            padding: 16px;
            background-color: #ffffff;
            transition: all 0.3s ease;
            overflow: hidden;
          }
        }
      }

      .empty-groups {
        text-align: center;
        padding: 40px 20px;
      }
    }
  }

  .templat-left-bottom {
    overflow: auto;
    margin-top: 20px;
    // height: calc(40% - 20px);
    height: 40%;

    background-color: #fff;
    border-radius: 8px;
  }

  .action-header {
    padding-left: 20px;
    height: 60px;
    display: flex;
    align-items: center;
    border-bottom: 1px solid #eee;
  }
}

.templat-right {
  height: 100%;
  // border-left: 1px solid #eee;
  padding: 0 20px;

  &-top {
    height: calc(50% - 20px);
    overflow: auto;
    background-color: #fff;
    border-radius: 8px;
  }

  &-bottom {
    overflow: auto;
    // margin-top: 20px;
    background-color: #fff;
    border-radius: 8px;
    height: 100%;
    overflow: auto;
  }

  .upload-warp {
    padding: 10px;
    height: calc(100% - 40px);
  }

  .action-header {
    padding-left: 20px;
    height: 60px;
    display: flex;
    align-items: center;
    border-bottom: 1px solid #eee;
  }
}

.template-menu {
  margin-top: 10px;

  .el-menu-item {
    border-left: 2px solid transparent;

    &.is-active {
      background-color: rgba(3, 191, 138, 0.1);
      border-left: 2px solid #03bf8a;
    }
  }
}

.menu-item {
  display: flex;
  // flex-direction: column;
  justify-content: space-between;
  // line-height: 20px;
  width: 100%;

  .menu-item-title {
    font-size: 16px;
    width: 230px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    // color: #000000;
  }

  .menu-item-tools {
    color: var(--el-color-primary);

    &-delete {
      color: #ff4d4f;
    }
  }
}

.template-name-field {
  width: 100%;
}
.edit-list-bg {
  margin-bottom: 20px;
}
.artifact-config-container {
  width: 100%;
  flex: 1;
  .artifact-item {
    flex: 1;
    width: 100%;

    margin-bottom: 12px;

    &:last-child {
      margin-bottom: 0;
    }

    .el-row {
      align-items: center;
    }

    .el-button {
      margin-left: 4px;
    }
  }
}

.script-right-title {
  font-size: 24px;
  margin-bottom: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;

  .right-card {
    box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
    padding: 10px;
    border-radius: 4px;
  }

  .el-icon {
    cursor: pointer;
    margin-left: 10px;
  }
}

// 拖拽相关样式
.field-groups-list {
  .field-group-item {
    transition: all 0.2s ease;
    cursor: move;

    &:hover {
      background: rgba(0, 0, 0, 0.02);
    }

    .field-group-header {
      position: relative;

      &::before {
        content: '⋮⋮';
        position: absolute;
        left: -20px;
        top: 50%;
        transform: translateY(-50%);
        color: #c0c4cc;
        font-size: 12px;
        line-height: 1;
        cursor: move;
        opacity: 0;
        transition: opacity 0.2s ease;
      }

      &:hover::before {
        opacity: 1;
      }
    }
  }

  .ghost {
    opacity: 0.5;
    background: rgba(3, 191, 138, 0.1);
    border: 2px dashed #03bf8a;
    transform: rotate(2deg);
  }
}

/* 确认弹窗分组与脚本对比样式 */
.section-title {
  font-weight: 600;
  margin: 12px 0 4px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 6px;
  cursor: pointer;
}
.section-title .collapse-arrow {
  color: var(--el-text-color-regular);
}
.section-groups {
  background: #f5f3ff;
}
.group-block {
  margin-bottom: 12px;
}
.pair-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: 12px;
  padding: 6px 0;
}
.pair-row.group {
  background-color: var(--el-fill-color-light);
  padding: 8px 6px;
}
.pair-row.script .label {
  padding-left: 16px;
}
.collapse-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 14px;
  border-radius: 4px;
  cursor: pointer;
}
.collapse-arrow.small {
  font-size: 14px;
}
.cell {
  display: flex;
  align-items: center;
}
.cell.start {
  align-items: start;
}
.label {
  margin-left: 6px;
  word-break: break-all;
}
</style>
