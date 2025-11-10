<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue';
import { getCloudFuncs, project, template } from '@/api';
import DataEditor from '@/components/DataEditor/index.vue';
import ScriptDetail from '@/views/templateManagement/components/scriptDetail/index.vue';
import GroupList from '@/views/templateManagement/components/groupList/index.vue';
import selectHost from '@/components/selectHost/index.vue';
import selectCloudHost from '@/components/selectCloudHost/index.vue';
import { Edit, ArrowDown, ArrowRight } from '@element-plus/icons-vue';
import { VueDraggable } from 'vue-draggable-plus';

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
// 开启
const loading = ref(false);
const getTemplateDetail = async (id: number) => {
  const res = await template.detail(id);
  console.log('模板详情数据:', res);
  console.log('文件数据:', res.files);
  if (isProject.value) {
    // rulesDataRules.name.message = `请输入项目名称`
    formData.value.config = convertToPageFormat(res.config[0].params);
  } else {
    formData.value = {
      name: res.name,
      id: res.id,
      config: convertToPageFormat(res.config[0].params),
      description: res.description,
      tags: res.tags,
      hosts: res.hosts,
    };
  }

  // 初始化字段分组
  initFieldGroups();
  groupList.value = res.script_groups.map((item: any) => {
    return {
      name: item.name,
      hosts: item.hosts,
      scripts: item.scripts.map((script: any) => {
        return {
          script_name: script.script_entity?.name,
          parameters: script.params,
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
    config: convertToPageFormat(res.config[0].params),
    description: res.description,
    tags: res.tags,
    // template_id: res.template_id,
    hosts: res.hosts,
    cloudHosts: res.cloud_hosts,
    // artifact: res.artifact ? res.artifact : [{ artifact_path: '', scp_remote_path: '' }],
  };

  // 初始化字段分组
  initFieldGroups();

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
          parameters: script.params,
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
};
const open = async (row?: any) => {
  rightScript.value = {};
  fileList.value = [];
  isEdit.value = !!row;
  formData.value = {};
  groupList.value = [];
  scriptList.value = [];
  fieldGroups.value = [];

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
  isProject.value = route.query.isProject == 'true';
  const id = route.query.id;
  groupId.value = route.query.groupId as string;
  scriptId.value = route.query.scriptId as string;
  if (id) {
    open({ id });
  } else {
    open();
  }
};
// 确定设置模板
const handleConfirm = async () => {
  console.log(groupList.value);

  // 清理空的分组名
  if (formData.value.config) {
    const validConfig: any = {};
    fieldGroups.value.forEach(group => {
      if (group.name && group.name.trim()) {
        validConfig[group.name] = formData.value.config[group.name] || {};
      }
    });
    formData.value.config = validConfig;
  }

  // groupList.value[currentGroupIndex.value] = scriptList.value
  const script_groups = groupList.value.map((item: any, index: number) => {
    item.hosts = item.hosts?.filter((host: any) => formData.value.hosts.findIndex((i: any) => i === host) > -1) ?? [];
    item.cloudHosts =
      item.cloudHosts?.filter((host: any) => formData.value.cloudHosts.findIndex((i: any) => i === host) > -1) ?? [];
    return {
      ...item,
      index,
      _uuid: item._uuid,
      hosts: item.hosts || [],
      cloud_hosts: item.cloudHosts || [],
      scripts: item.scripts.map((script: any, scriptIndex: number) => {
        script.hosts =
          script.hosts?.filter((host: any) => formData.value.hosts.findIndex((i: any) => i === host) > -1) ?? [];
        script.cloudHosts =
          script.cloudHosts?.filter((host: any) => formData.value.cloudHosts.findIndex((i: any) => i === host) > -1) ??
          [];
        if (script.script_id) {
          return {
            params: script.parameters === '' ? {} : script.parameters,
            script_id: script.script_id,
            index: scriptIndex,
            _uuid: script._uuid,
            hosts: script.run_env === 2 ? script.hosts : [],
            cloud_hosts: script.run_env === 2 ? script.cloudHosts : [],
            remark: script.remark,
            name: script.name,
          };
        }
      }),
    };
  });
  const params = {
    ...formData.value,
    cloud_hosts: formData.value.cloudHosts,
    config: [{ params: convertToBackendFormat(formData.value.config) }],
    script_groups,
  };
  // console.log(params)
  // return
  try {
    await formRef.value.validate();
    if (isProject.value) {
      // params.config = [{ params: params.config }]
      // 构建resource_mapping字段
      const resource_mapping = selectedResources.value.map(
        (item: { id: any; inputValue: any; mapping_target: any; auto_sync: any }) => {
          return {
            id: item.id,
            mapping_path: item.inputValue,
            mapping_target: item.mapping_target,
            auto_sync: item.auto_sync,
          };
        }
      );

      Object.assign(params, {
        resource_mapping: resource_mapping,
      });
      if (isEdit.value) {
        await project.update(params);
      } else {
        await project.create(params);
      }
      // project-save
      windowCommunication.sendOperationComplete('main', 'project-save', true, {
        operation: isEdit.value ? 'update' : 'create',
      });
      windowCommunication.sendOperationComplete('project-manage', 'project-save', true, {
        operation: isEdit.value ? 'update' : 'create',
      });
      windowCommunication.sendOperationComplete(`project-detail-${formData.value.id}`, 'project-save', true, {});
      setTimeout(() => {
        if (window.electronAPI) {
          window.electronAPI.closeCurrentWindow();
        }
      }, 500);
    } else {
      if (isEdit.value) {
        await template.update(params);
      } else {
        await template.create(params);
      }
      windowCommunication.sendOperationComplete('main', 'template-save', true, {
        operation: isEdit.value ? 'update' : 'create',
      });
      // windowCommunication.sendOperationComplete('template-manage', 'template-save', true, {
      //   operation: isEdit.value ? 'update' : 'create',
      // });
      setTimeout(() => {
        if (window.electronAPI) {
          window.electronAPI.closeCurrentWindow();
        }
      }, 500);
    }
    // await setClientTemplate(formData.value);
    emit('callback');
  } catch (err) {
    console.log(err);
  }
};

const emit = defineEmits(['callback']);

const groupList = ref<any>([]);

defineExpose({
  open,
});
onMounted(() => {
  // 初始化类型选项
  getCloudeFuncs();
  initData();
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

import TypeParser from '@/components/fast-form/utils/analysis';
const handleScriptChange = (index: number, value: any) => {
  scriptList.value[index].form_str = value.form_str;
  scriptList.value[index].parameters = TypeParser.typeChange(TypeParser.parseType(value.form_str));
  scriptList.value[index].script_name = value.name;
  scriptList.value[index].script_id = value.id;
  scriptList.value[index].script_type = value.script_type;
  scriptList.value[index].description = value.description;
  scriptList.value[index].tags = value.tags;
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

const handleTemplateChange = async (val: any) => {
  await getTemplateDetail(val.id);
  // 重新初始化字段分组以反映模板的配置结构
  initFieldGroups();
};

import selectResource from '@/components/selectResource/index.vue';
import FileNameDisplay from '@/components/FileNameDisplay/index.vue';
import ResourceConfig from './components/resourceConfig/index.vue';
import { useRoute } from 'vue-router';
import { windowCommunication } from '@renderer/utils/windowCommunication';

const selectedResourceId = ref<any>([]);
const selectedResources = ref<any>([]);
const selectResourceRef = ref();
const handleResourceChange = (val: any) => {
  console.log('资源变化事件:', val);

  // val是selectedTags数组，包含所有选中的资源
  selectedResourceId.value = val.map((item: { value: any }) => item.value);

  // 保留已存在资源的完整信息，包括mapping_target和auto_sync
  const existingResourcesMap = new Map(selectedResources.value.map((res: any) => [res.id, res]));

  // 更新selectedResources，保持已有资源的配置信息
  selectedResources.value = val.map((item: { value: unknown; label: any; path: any; type?: any }) => {
    const existingResource = existingResourcesMap.get(item.value);

    if (existingResource) {
      // 保留已存在资源的所有配置
      return {
        ...existingResource,
        label: item.path,
        path: item.path,
        type: item.type,
      };
    } else {
      // 新增资源使用默认配置
      return {
        id: item.value,
        label: item.path,
        inputValue: item.path,
        path: item.path,
        type: item.type,
        mapping_target: '',
        auto_sync: false,
      };
    }
  });

  console.log('更新后的selectedResources:', selectedResources.value);
};

// 处理资源配置变化事件
const handleResourceConfigChange = (resources: any[]) => {
  console.log('资源配置变化事件:', resources);

  // 更新selectedResourceId以同步selectResource组件的选中状态
  selectedResourceId.value = resources.map(resource => resource.id);

  // 直接从resources构建TreeNode数据传递给selectResource组件，避免API请求
  if (selectResourceRef.value && resources.length > 0) {
    const treeNodeData = resources.map((resource: any) => ({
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

    // 直接更新selectResource组件的selectedTags，避免API请求
    selectResourceRef.value.syncSelectedTags(treeNodeData);
    console.log('直接使用ResourceConfig数据更新selectResource:', treeNodeData);
  }
};

// 字段分组相关
const fieldGroups = ref<any>([]);

// 保存原始分组名，用于处理分组名变化时的数据迁移
const originalGroupNames = ref<Map<number, string>>(new Map());

// 添加字段分组
const handleAddFieldGroup = () => {
  const groupName = '';
  const newIndex = fieldGroups.value.length;
  const groupId = `group_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  fieldGroups.value.push({
    id: groupId,
    name: groupName,
    isEditing: true, // 新添加的分组默认为编辑状态
    isCollapsed: false, // 新添加的分组默认展开
  });
  // 记录原始分组名
  originalGroupNames.value.set(newIndex, groupName);
  // 同步到formData.config
  if (!formData.value.config) {
    formData.value.config = {};
  }
  formData.value.config[groupName] = {};
};

// 删除字段分组
const handleRemoveFieldGroup = (index: number) => {
  const groupName = fieldGroups.value[index].name;
  fieldGroups.value.splice(index, 1);
  // 清理原始分组名记录
  originalGroupNames.value.delete(index);
  // 重新调整后续索引的映射
  const newMap = new Map();
  originalGroupNames.value.forEach((value, key) => {
    if (key > index) {
      newMap.set(key - 1, value);
    } else if (key < index) {
      newMap.set(key, value);
    }
  });
  originalGroupNames.value = newMap;
  // 从formData.config中删除对应的分组
  if (formData.value.config && formData.value.config[groupName]) {
    delete formData.value.config[groupName];
  }
};

// 开始编辑分组名
const handleEditGroupName = (index: number) => {
  fieldGroups.value[index].isEditing = true;
  // 保存当前名称作为临时备份
  fieldGroups.value[index].tempName = fieldGroups.value[index].name;
};

// 确认保存分组名修改
const handleConfirmGroupNameChange = (index: number) => {
  const group = fieldGroups.value[index];
  // 如果名称为空，恢复原名称
  if (!group.name || !group.name.trim()) {
    group.name = group.tempName || '';
  }

  // 执行名称变化处理逻辑
  handleGroupNameChange(index);

  // 退出编辑状态
  group.isEditing = false;
  delete group.tempName;
};

// 取消编辑分组名
const handleCancelGroupNameChange = (index: number) => {
  const group = fieldGroups.value[index];
  // 恢复原名称
  group.name = group.tempName || group.name;
  // 退出编辑状态
  group.isEditing = false;
  delete group.tempName;
};

// 切换分组折叠状态
const toggleGroupCollapse = (index: number) => {
  fieldGroups.value[index].isCollapsed = !fieldGroups.value[index].isCollapsed;
};

// 处理分组名称变化
const handleGroupNameChange = (index: number) => {
  const group = fieldGroups.value[index];
  const newGroupName = group.name;
  const originalGroupName = originalGroupNames.value.get(index);

  // 确保formData.config存在
  if (!formData.value.config) {
    formData.value.config = {};
  }

  // 如果分组名发生了变化且原分组名存在
  if (originalGroupName !== undefined && originalGroupName !== newGroupName) {
    // 保存原分组的内容
    const originalContent = formData.value.config[originalGroupName] || {};

    // 如果新分组名不为空
    if (newGroupName && newGroupName.trim()) {
      // 将原分组内容迁移到新分组名下
      formData.value.config[newGroupName] = originalContent;

      // 删除原分组（如果原分组名不为空）
      if (originalGroupName && originalGroupName.trim()) {
        delete formData.value.config[originalGroupName];
      }

      // 更新原始分组名记录
      originalGroupNames.value.set(index, newGroupName);
    } else {
      // 如果新分组名为空，保持原有内容但不创建新键
      if (!formData.value.config['']) {
        formData.value.config[''] = originalContent;
      }
      // 删除原分组（如果原分组名不为空）
      if (originalGroupName && originalGroupName.trim()) {
        delete formData.value.config[originalGroupName];
      }
      // 更新原始分组名记录
      originalGroupNames.value.set(index, '');
    }

    // 强制触发响应式更新
    nextTick(() => {
      // 触发config对象的深度更新
      formData.value.config = { ...formData.value.config };
    });
  } else {
    // 如果是首次设置分组名或分组名没有变化，确保config中有对应的键
    if (!formData.value.config[newGroupName]) {
      formData.value.config[newGroupName] = {};
    }
    // 更新原始分组名记录
    originalGroupNames.value.set(index, newGroupName);
  }
};

// 处理分组拖拽排序
const handleGroupDragUpdate = async (newValue: any[]) => {
  // 确保数据同步更新
  await nextTick();

  // 更新原始分组名映射，保持索引与分组的对应关系
  const newMap = new Map<number, string>();
  newValue.forEach((group, index) => {
    newMap.set(index, group.name);
  });
  originalGroupNames.value = newMap;

  console.log(
    '分组拖拽排序完成:',
    newValue.map(g => g.name)
  );
};

// 初始化字段分组
const initFieldGroups = () => {
  fieldGroups.value = [];
  originalGroupNames.value.clear();
  if (formData.value.config && typeof formData.value.config === 'object') {
    // Object.keys会保持convertToPageFormat中已经排序的分组顺序
    Object.keys(formData.value.config).forEach((key, index) => {
      const groupId = `group_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}`;
      fieldGroups.value.push({
        id: groupId,
        name: key,
        isEditing: false, // 已存在的分组默认不处于编辑状态
        isCollapsed: false, // 已存在的分组默认展开
      });
      // 初始化原始分组名记录
      originalGroupNames.value.set(index, key);
    });
  }
};

// 添加产物配置项
// const addArtifactItem = () => {
//   formData.value.artifact.push({ artifact_path: '', scp_remote_path: '' });
// };

// 删除产物配置项
// const removeArtifactItem = (index: number) => {
//   formData.value.artifact.splice(index, 1);
// };

// 将页面格式转换为后端接口格式
const convertToBackendFormat = (pageConfig: any) => {
  const backendConfig: any = {};

  if (!pageConfig || typeof pageConfig !== 'object') {
    return backendConfig;
  }

  // 创建分组名到索引的映射
  const groupOrderMap = new Map<string, number>();
  fieldGroups.value.forEach((group: any, index: number) => {
    groupOrderMap.set(group.name, index);
  });

  // 遍历每个分组
  Object.keys(pageConfig).forEach(groupName => {
    const groupFields = pageConfig[groupName];
    if (groupFields && typeof groupFields === 'object') {
      // 获取当前分组的order
      const groupOrder = groupOrderMap.get(groupName) ?? 0;

      // 遍历分组中的每个字段
      Object.keys(groupFields).forEach(fieldName => {
        const fieldData = groupFields[fieldName];
        if (fieldData && typeof fieldData === 'object') {
          // 添加group字段和groupOrder字段到每个字段数据中
          backendConfig[fieldName] = {
            ...fieldData,
            group: groupName,
            groupOrder: groupOrder,
          };
        }
      });
    }
  });

  return backendConfig;
};

// 将后端格式转换为页面格式
const convertToPageFormat = (backendConfig: any) => {
  if (!backendConfig || typeof backendConfig !== 'object') {
    return {};
  }

  const groupOrderMap = new Map<string, number>();
  const groupFieldsMap = new Map<string, any>();

  // 收集分组信息和字段
  Object.keys(backendConfig).forEach(fieldName => {
    const fieldData = backendConfig[fieldName];
    if (fieldData && typeof fieldData === 'object') {
      const groupName = fieldData.group || '默认分组';
      const order = fieldData.groupOrder;

      // 记录分组顺序
      if (order !== undefined && !groupOrderMap.has(groupName)) {
        groupOrderMap.set(groupName, order);
      }

      // 收集字段到对应分组
      if (!groupFieldsMap.has(groupName)) {
        groupFieldsMap.set(groupName, {});
      }

      // 复制字段数据，排除group和groupOrder
      const { group, groupOrder, ...fieldDataWithoutGroup } = fieldData;
      groupFieldsMap.get(groupName)![fieldName] = fieldDataWithoutGroup;
    }
  });

  // 按groupOrder排序分组
  const sortedGroups = Array.from(groupOrderMap.entries())
    .sort((a, b) => a[1] - b[1])
    .map(entry => entry[0]);

  // 添加没有groupOrder的分组
  groupFieldsMap.forEach((fields, groupName) => {
    if (!groupOrderMap.has(groupName)) {
      sortedGroups.push(groupName);
    }
  });

  // 构建pageConfig - 手动构建以保持顺序
  const pageConfig: any = {};
  sortedGroups.forEach(groupName => {
    pageConfig[groupName] = groupFieldsMap.get(groupName) || {};
  });

  return pageConfig;
};
</script>
<template>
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
              <el-col :span="12" v-if="!isProject">
                <el-form-item label="模板名称" prop="name" class="template-name-field">
                  <el-input v-model="formData.name" placeholder="请输入模板名称" style="width: 100%" clearable />
                </el-form-item>
              </el-col>
              <el-col :span="12" v-if="isProject">
                <el-form-item label="项目名称" prop="name" class="template-name-field">
                  <el-input v-model="formData.name" placeholder="请输入项目名称" style="width: 100%" clearable />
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
                  <div class="fields-container">
                    <div class="custom-fields-groups">
                      <div class="group-header">
                        <span class="group-title">字段分组</span>
                      </div>
                      <VueDraggable
                        v-if="fieldGroups.length > 0"
                        v-model="fieldGroups"
                        :animation="150"
                        ghostClass="ghost"
                        class="field-groups-list"
                        handle=".field-group-header"
                        @update:modelValue="handleGroupDragUpdate"
                        item-key="id"
                      >
                        <div v-for="(group, index) in fieldGroups" :key="group.id" class="field-group-item">
                          <div class="field-group-header">
                            <!-- 折叠/展开图标 -->
                            <el-icon @click="toggleGroupCollapse(index)" class="collapse-group-icon">
                              <ArrowDown v-if="!group.isCollapsed" />
                              <ArrowRight v-else />
                            </el-icon>
                            <!-- 非编辑状态：显示分组名和编辑图标 -->
                            <div v-if="!group.isEditing" class="group-name-display">
                              <span class="group-name-text">{{ group.name || '未命名分组' }}</span>
                              <el-icon @click="handleEditGroupName(index)" class="edit-group-icon">
                                <Edit />
                              </el-icon>
                            </div>
                            <!-- 编辑状态：显示输入框和确认/取消按钮 -->
                            <div v-else class="group-name-edit">
                              <el-input
                                v-model="group.name"
                                placeholder="请输入分组名"
                                class="group-name-input"
                                @keyup.enter="handleConfirmGroupNameChange(index)"
                                @keyup.esc="handleCancelGroupNameChange(index)"
                                @blur="handleConfirmGroupNameChange(index)"
                                clearable
                              />
                              <el-button
                                size="small"
                                type="success"
                                @click="handleConfirmGroupNameChange(index)"
                                class="confirm-group-btn"
                              >
                                确认
                              </el-button>
                              <!-- <el-button
                                size="small"
                                @click="handleCancelGroupNameChange(index)"
                                class="cancel-group-btn"
                              >
                                取消
                              </el-button> -->
                            </div>
                            <el-button
                              size="small"
                              type="danger"
                              @click="handleRemoveFieldGroup(index)"
                              class="remove-group-btn"
                            >
                              <el-icon size="12" style="margin-right: 4px; transform: translateY(-1px)">
                                <Delete /> </el-icon
                              >删除
                            </el-button>
                          </div>
                          <div v-if="!group.isCollapsed" class="field-group-content">
                            <DataEditor v-model="formData.config[group.name]" />
                          </div>
                        </div>
                      </VueDraggable>

                      <div v-else class="empty-groups">
                        <!-- <el-empty description="暂无字段分组，点击添加分组按钮添加" :image-size="80" /> -->

                        <span style="color: #f39c12"> 暂无字段分组，点击添加分组按钮添加!!!</span>
                      </div>
                      <el-button size="small" type="primary" @click="handleAddFieldGroup">添加分组</el-button>
                    </div>
                  </div>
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
          />
        </div>
      </div>
    </el-col>
  </el-row>
  <span class="dialog-footer template-footer-actions">
    <el-button type="primary" @click="handleConfirm">确定</el-button>
  </span>
</template>
<style lang="scss">
.row-box {
  height: calc(100% - 60px);
}
.dialog-footer {
  display: flex;
  justify-content: end;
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
</style>
