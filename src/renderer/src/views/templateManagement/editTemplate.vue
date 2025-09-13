<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { getCloudFuncs, project, template } from '@/api';
import DataEditor from '@/components/DataEditor/index.vue';
import ScriptDetail from '@/views/templateManagement/components/scriptDetail/index.vue';
import GroupList from '@/views/templateManagement/components/groupList/index.vue';
import selectHost from '@/components/selectHost/index.vue';
import selectTemplate from '@/components/selectTemplate/index.vue';
import selectCloudHost from '@/components/selectCloudHost/index.vue';

const props = defineProps({
  isPorject: {
    type: Boolean,
    default: false,
  },
});
const rulesDataRules = {
  name: { required: true, message: `请输入${props.isPorject ? '项目' : '模板'}名称` },
};

const drawer = ref(false);
// 项目模板的值
const formData = ref<any>({
  action_script: [],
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
  if (props.isPorject) {
    // rulesDataRules.name.message = `请输入项目名称`
    formData.value.config = res.config[0].params;
  } else {
    formData.value = {
      name: res.name,
      id: res.id,
      config: res.config[0].params,
      description: res.description,
      tags: res.tags,
      hosts: res.hosts,
    };
  }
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
  formData.value = {
    name: res.name,
    id: res.id,
    config: res.config[0].params,
    description: res.description,
    tags: res.tags,
    template_id: res.template_id,
    hosts: res.hosts,
    cloudHosts: res.cloud_hosts,
  };

  // 回显资源文件
  if (res.files && res.files.length > 0) {
    selectedResourceId.value = res.files.map((file: { id: any }) => file.id);
    selectedResources.value = res.files.map((file: { id: any; path: any; remote_path: any }) => ({
      id: file.id,
      label: file.path,
      path: file.path,
      inputValue: file.remote_path || file.path,
    }));

    // 预加载目录结构以确保正确回显
    const filePaths = res.files.map((file: { path: any }) => file.path);
    if (selectResourceRef.value) {
      await selectResourceRef.value.preloadPathStructure(filePaths);
    }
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

  console.log(groupList.value);
  if (groupList.value.length > 0) {
    currentGroupIndex.value = 0;
    rightScript.value = groupList.value[0];

    scriptList.value = groupList.value[0].scripts;
  }
};
const open = async (row: any) => {
  drawer.value = true;
  rightScript.value = {};
  fileList.value = [];
  isEdit.value = !!row;
  formData.value = {};
  groupList.value = [];
  scriptList.value = [];

  if (row) {
    loading.value = true;
    if (props.isPorject) {
      // formData.value.config = {}
      await getProjectDetail(row.id);
    } else {
      await getTemplateDetail(row.id);
    }
    loading.value = false;
  } else {
    try {
      formData.value = {};
      formRef.value.resetFields();
    } catch {}
  }
};
// 确定设置模板
const handleConfirm = async () => {
  console.log(groupList.value);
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
    config: [{ params: formData.value.config }],
    script_groups,
  };
  // console.log(params)
  // return
  try {
    await formRef.value.validate();
    if (props.isPorject) {
      // params.config = [{ params: params.config }]
      const files = selectedResources.value.map((item: { inputValue: any; id: any; path: any }) => {
        return {
          id: item.id,
          path: item.path,
          remote_path: item.inputValue,
        };
      });
      Object.assign(params, {
        files: files,
      });
      if (isEdit.value) {
        await project.update(params);
      } else {
        await project.create(params);
      }
    } else {
      if (isEdit.value) {
        await template.update(params);
      } else {
        await template.create(params);
      }
    }
    // await setClientTemplate(formData.value);
    drawer.value = false;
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
const drawerTitle = computed(() => {
  console.log(formData.value.name);
  return (
    formData.value.name ||
    (isEdit.value ? (props.isPorject ? '编辑项目' : '编辑模板') : props.isPorject ? '创建项目' : '创建模板')
  );
});

const handleTemplateChange = async (val: any) => {
  await getTemplateDetail(val.id);
};

import selectResource from '@/components/selectResource/index.vue';
import FileNameDisplay from '@/components/FileNameDisplay/index.vue';
const selectedResourceId = ref<any>([]);
const selectedResources = ref<any>([]);
const selectResourceRef = ref();
const handleResourceChange = (val: any) => {
  selectedResourceId.value = val.map((item: { value: any }) => item.value);

  // 保留已存在资源的inputValue，只为新增资源设置空值
  const existingResources = new Map(
    selectedResources.value.map((res: { id: any; inputValue: any }) => [res.id, res.inputValue])
  );

  selectedResources.value = val.map((item: { value: unknown; label: any; path: any }) => ({
    id: item.value,
    label: item.path,
    inputValue: existingResources.get(item.value) || item.label,
    path: item.path,
  }));
};
</script>
<template>
  <div>
    <el-drawer v-model="drawer" :title="drawerTitle" size="100%" class="custom-drawer">
      <el-row style="height: 100%" v-loading="loading">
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
                  <el-col :span="12" v-if="!isPorject">
                    <el-form-item label="模板名称" prop="name" class="template-name-field">
                      <el-input v-model="formData.name" placeholder="请输入模板名称" style="width: 100%" clearable />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12" v-if="isPorject">
                    <el-form-item label="项目名称" prop="name" class="template-name-field">
                      <el-input v-model="formData.name" placeholder="请输入项目名称" style="width: 100%" clearable />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12" v-if="isPorject">
                    <el-form-item label="选择模板" prop="template" class="template-name-field">
                      <selectTemplate
                        v-model="formData.template_id"
                        @change="handleTemplateChange"
                        placeholder="请选择模板"
                        style="width: 100%"
                      />
                    </el-form-item>
                  </el-col>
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
                    <el-form-item v-if="isPorject" label="请选择服务器" prop="hosts" class="template-name-field">
                      <selectHost v-model="formData.hosts" placeholder="请选择服务器" style="width: 100%" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item v-if="isPorject" label="请选择云主机" prop="hosts" class="template-name-field">
                      <selectCloudHost v-model="formData.cloudHosts" placeholder="请选择云主机" style="width: 100%" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="24" v-if="isPorject">
                    <el-form-item label="选择资源">
                      <selectResource
                        ref="selectResourceRef"
                        style="width: 100%"
                        multiple
                        v-model="selectedResourceId"
                        placeholder="请选择资源文件"
                        :onlyDirectory="false"
                        rootPath="/"
                        @change="handleResourceChange"
                      />
                    </el-form-item>
                  </el-col>
                  <el-col :span="24" v-if="selectedResources.length > 0">
                    <el-form-item label="资源配置">
                      <div class="resource-config-container">
                        <div v-for="resource in selectedResources" :key="resource.id" class="resource-config-item">
                          <div class="resource-label">
                            <FileNameDisplay :path="resource.label" :maxWidth="'300px'" />
                          </div>
                          <el-input v-model="resource.inputValue" placeholder="请输入远程路径" class="resource-input" />
                        </div>
                      </div>
                    </el-form-item>
                  </el-col>
                  <el-col :span="24">
                    <el-form-item label="自定义字段">
                      <div class="fields-container">
                        <DataEditor v-model="formData.config" />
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
              :isPorject="isPorject"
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
                :isPorject="isPorject"
                v-model:selectedIndex="selectedIndex"
                ref="scriptDetailRef"
                :hosts="formData.hosts"
                :cloudHosts="formData.cloudHosts"
              />
            </div>
          </div>
        </el-col>
      </el-row>
      <template #footer>
        <span class="dialog-footer template-footer-actions">
          <el-button @click="drawer = false">取消</el-button>
          <el-button type="primary" @click="handleConfirm">确定</el-button>
        </span>
      </template>
    </el-drawer>
  </div>
</template>
<style lang="scss">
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

.resource-config-container {
  max-height: 200px;
  overflow: auto;
  padding-right: 10px;
  width: 100%;

  .resource-config-item {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
    gap: 12px;

    &:last-child {
      margin-bottom: 0;
    }

    .resource-label {
      min-width: 120px;
      font-weight: 500;
      color: #606266;
      flex-shrink: 0;
    }

    .resource-input {
      flex: 1;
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
</style>
