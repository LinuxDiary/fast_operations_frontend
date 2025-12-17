<template>
  <el-container style="height: calc(100% - 60px)">
    <el-header style="padding: 0">
      <div class="action-header template-action-header">
        <span class="template-action-title">分组</span>
        <el-button
          size="small"
          style="margin-left: 10px"
          type="primary"
          @click="handleAddScript()"
          class="template-add-action-btn"
          >添加</el-button
        >
        <el-button
          v-if="rightScript.name"
          style="margin-left: auto"
          type="primary"
          size="small"
          @click="handleAddScriptChildren"
          class="template-add-script-btn"
          >添加脚本</el-button
        >
        <el-button
          v-if="rightScript.name"
          style="color: #03bf8a; border-color: #03bf8a"
          size="small"
          @click="handleAddTask"
          class="template-add-script-btn"
          >添加任务</el-button
        >
      </div>
    </el-header>
    <el-container style="height: 100%">
      <el-aside width="300px">
        <el-menu
          class="template-menu template-action-menu"
          :default-active="currentGroupIndex"
          active-text-color="#000"
        >
          <el-menu-item
            @click="handleMenuSelect(item, index)"
            v-for="(item, index) in groupList"
            :key="index"
            :index="index"
          >
            <div class="menu-item">
              <div class="menu-item-title" :title="item.name">{{ item.name }}</div>
              <div class="menu-item-tools">
                <!-- <hostCheckBox
                  v-if="isProject"
                  :hosts="hosts"
                  displayMode
                  :cloudHosts="cloudHosts"
                  v-model:checkedHosts="item.hosts"
                  v-model:checkedCloudHosts="item.cloudHosts"
                  @modeClick="handleEditAction(item, index)"
                /> -->
                <el-icon
                  class="menu-item-tools-delete"
                  color="#ff0505"
                  size="16"
                  @click.stop="handleDeleteMenu(item, index)"
                >
                  <Delete />
                </el-icon>
                <el-icon
                  class="menu-item-tools-edit"
                  @click.stop="handleEditAction(item, index)"
                  color="#03bf8a"
                  size="16"
                >
                  <Edit />
                </el-icon>
              </div>
            </div>
          </el-menu-item>
        </el-menu>
      </el-aside>
      <el-main style="padding: 4px 16px; border-left: 1px solid #eee">
        <template v-if="rightScript.name">
          <!-- <div class="script-left-title template-script-header">
            <el-button type="primary" style="" size="" @click="handleAddScriptChildren" class="template-add-script-btn"
              >添加脚本</el-button
            >
            <el-button type="warning" style="" size="" @click="handleAddTask" class="template-add-script-btn"
              >添加任务</el-button
            >
          </div> -->
          <div>
            <!-- <hostCheckBox :hosts="hosts" :cloudHosts="cloudHosts"
              v-model:checkedHosts="groupList[currentGroupIndex].hosts"
              v-model:checkedCloudHosts="groupList[currentGroupIndex].cloudHosts" /> -->
          </div>
          <template v-if="scriptList.length">
            <ScriptDraggable
              v-model:scriptList="scriptList"
              v-model:selectedIndex="selectedIndex"
              @selectScript="e => emit('selectScript', e)"
              @handleScriptChange="(...arg) => emit('handleScriptChange', ...arg)"
              @changeIndex="handleChangeIndex"
              @editScript="e => emit('editScript', e)"
              @removeScript="e => emit('removeScript', e)"
            />
          </template>
          <template v-else>
            <el-empty description="暂无脚本"></el-empty>
          </template>
        </template>
        <template v-else>
          <el-empty description="请选择分组"></el-empty>
        </template>
      </el-main>
    </el-container>
  </el-container>
  <el-dialog v-model="addActionDialogVisible" :title="isEditAction ? '编辑脚本' : '添加脚本'" width="500px">
    <el-form ref="actionFormRef" :model="actionForm" :rules="actionRules" label-width="100px" class="demo-form">
      <el-form-item label="名称" prop="name">
        <el-input v-model="actionForm.name" placeholder="请输入" clearable style="width: 20rem" />
      </el-form-item>
      <!-- <el-form-item label="运行环境" prop="run_env" v-if="isProject">
        <el-radio-group v-model="actionForm.run_env">
          <el-radio :label="1">本地执行</el-radio>
          <el-radio :label="2">线上执行</el-radio>
        </el-radio-group>
      </el-form-item> -->
      <!-- <hostCheckBox
        v-if="actionForm.run_env == 2"
        :hosts="hosts"
        :cloudHosts="cloudHosts"
        v-model:checkedHosts="actionForm.hosts"
        v-model:checkedCloudHosts="actionForm.cloudHosts"
      /> -->
      <!-- <el-form-item label="服务器" prop="hosts">
        <selectHost v-model="actionForm.hosts" placeholder="请选择服务器" style="width: 20rem;" />
      </el-form-item> -->
      <!-- <el-form-item label="描述" prop="description">
        <el-input v-model="actionForm.description" placeholder="请输入描述" clearable style="width: 20rem;" />
      </el-form-item> -->
    </el-form>
    <template #footer>
      <el-button @click="addActionDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleAddActionConfirm">确定</el-button>
    </template>
  </el-dialog>
  <el-dialog v-model="selectTaskDialogVisible" title="添加任务" width="500px">
    <el-form ref="taskFormRef" :model="taskForm" :rules="taskRules" label-width="100px" class="demo-form">
      <el-form-item label="名称" prop="name">
        <SelectTask
          v-model="taskForm.task_id"
          placeholder="请选择任务"
          style="width: 20rem"
          @change="handleTaskChange"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="selectTaskDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleAddTaskConfirm" :loading="addTaskLoading">确定</el-button>
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import { nextTick, ref } from 'vue';
import SelectTask from '@/components/selectTask/index.vue';
import { ElMessageBox } from 'element-plus';
import selectHost from '@/components/selectHost/index.vue';
import { task } from '@/api';
import ScriptDraggable from '@/components/scriptDraggable/index.vue';
import hostCheckBox from '@/views/templateManagement/components/hostCheckBox/index.vue';
import { deepClone } from '@/utils';
const currentGroupIndex = defineModel('currentGroupIndex', {
  default: -1,
});
const handleChangeIndex = ({ newValue }: any) => {
  console.log('newValue', newValue);
  console.log('scriptList.value', scriptList.value);
  groupList.value[currentGroupIndex.value].scripts = scriptList.value;
  console.log('groupList.value', groupList.value);
};
defineProps({
  hosts: {
    type: Array,
    default: () => [],
  },
  cloudHosts: {
    type: Array,
    default: () => [],
  },
  isProject: {
    type: Boolean,
    default: false,
  },
});
const actionForm = ref<any>();
const rightScript = defineModel('rightScript', {
  default: () => ({}) as any,
});

const handleAddTask = () => {
  selectTaskDialogVisible.value = true;
};
const taskForm = ref<any>({});
const taskRules = {
  task_id: [{ required: true, message: '请选择任务' }],
};
const handleTaskChange = (val: any) => {
  taskForm.value.task = val;
};
const selectTaskDialogVisible = ref(false);
const addTaskLoading = ref(false);
const handleAddTaskConfirm = async () => {
  const valid = await taskFormRef.value.validate((valid: any) => valid);
  if (!valid) {
    return;
  }
  try {
    addTaskLoading.value = true;
    const res = await task.detail({ task_id: taskForm.value.task_id });
    const script = res.scripts.map((script: any) => {
      return {
        index_id: script.index_id || Math.random().toString(36).slice(2, 11),
        name: script.name,
        script_name: script.scriptEntity.name,
        parameters: script.params,
        form_str: script.scriptEntity.form_str,
        script_type: script.scriptEntity.script_type,
        description: script.scriptEntity.description,
        tags: script.scriptEntity.tags,
        script_id: script.script_id,
        task_id: taskForm.value.task_id,
      };
    });
    groupList.value[currentGroupIndex.value].scripts = groupList.value[currentGroupIndex.value].scripts.concat(script);
    scriptList.value = groupList.value[currentGroupIndex.value].scripts;
    selectTaskDialogVisible.value = false;
  } catch {
  } finally {
    addTaskLoading.value = false;
  }
};
const taskFormRef = ref();

const isEditAction = ref(false);
const addActionDialogVisible = ref(false);
const actionFormRef = ref();

const actionRules = {
  name: [{ required: true, message: '请输入名称' }],
  script_type: [{ required: true, message: '请输入脚本类型' }],
  run_env: [{ required: true, message: '请选择运行环境' }],
  // hosts: [{ required: true, message: '请选择服务器' }],
  // cloudHosts: [{ required: true, message: '请选择云主机' }],
};
const defaultActionRow = {
  name: '',
  hosts: [],
  cloudHosts: [],
  run_env: 1,
};
const handleAddScript = () => {
  isEditAction.value = false;
  addActionDialogVisible.value = true;
  actionForm.value = deepClone(defaultActionRow);
  // groupList.value.push({
  //   name: `分组${groupList.value.length + 1}`,
  //   // description: actionForm.value.description,
  //   hosts: [],
  //   cloudHosts: [],
  //   scripts: [{
  //     script_id: '',
  //     form_str: '',
  //     index_id: Math.random().toString(36).slice(2, 11),
  //     hosts: [],
  //     cloudHosts: []
  //   }]
  // })
  // const index = groupList.value.length - 1
  // currentGroupIndex.value = index
  // scriptList.value = groupList.value[index].scripts
  // rightScript.value = groupList.value[index]
  // addActionDialogVisible.value = false
};
const handleMenuSelect = (row: any, index: number) => {
  if (row) {
    currentGroupIndex.value = index;
    console.log(row);
    rightScript.value = row;
    scriptList.value = row.scripts;
  }
};
const groupList = defineModel('groupList', {
  default: () => [] as any[],
});
const scriptList = defineModel('scriptList', {
  default: () => [] as any[],
});
const selectedIndex = defineModel('selectedIndex', {
  default: -1,
});
const handleDeleteMenu = (item: any, index: number) => {
  ElMessageBox.confirm('确认删除吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    groupList.value.splice(index, 1);
    if (currentGroupIndex.value === index) {
      currentGroupIndex.value = -1;
      rightScript.value = {};
      scriptList.value = [];
    }
  });
};
const currentActionRow = ref<any>();
const currentEditIndex = ref(0);
const handleEditAction = (row: any, index: number) => {
  actionForm.value = { ...row, run_env: row.hosts?.length == 0 && row.cloudHosts?.length === 0 ? 1 : 2 };
  isEditAction.value = true;
  currentActionRow.value = row;
  currentEditIndex.value = index;
  addActionDialogVisible.value = true;
};
const handleAddActionConfirm = async () => {
  const valid = await actionFormRef.value.validate((valid: any) => valid);
  if (!valid) {
    return;
  }
  addActionDialogVisible.value = false;
  Promise.resolve().then(() => {
    if (isEditAction.value) {
      groupList.value[currentEditIndex.value].name = actionForm.value.name;
      groupList.value[currentEditIndex.value].hosts = actionForm.value.run_env === 2 ? actionForm.value.hosts : [];
      groupList.value[currentEditIndex.value].cloudHosts =
        actionForm.value.run_env === 2 ? actionForm.value.cloudHosts : [];
    } else {
      groupList.value.push({
        name: actionForm.value.name,
        // description: actionForm.value.description,
        hosts: actionForm.value.run_env === 2 ? actionForm.value.hosts : [],
        cloudHosts: actionForm.value.run_env === 2 ? actionForm.value.cloudHosts : [],
        scripts: [
          {
            script_id: '',
            form_str: '',
            index_id: Math.random().toString(36).slice(2, 11),
          },
        ],
      });
      const index = groupList.value.length - 1;
      currentGroupIndex.value = index;
      scriptList.value = groupList.value[index].scripts;
      rightScript.value = groupList.value[index];
      addActionDialogVisible.value = false;
    }
  });
  addActionDialogVisible.value = false;
};
const emit = defineEmits(['selectScript', 'handleScriptChange', 'editScript', 'removeScript']);
const handleAddScriptChildren = () => {
  scriptList.value.push({
    script_id: '',
    form_str: '',
    index_id: Math.random().toString(36).slice(2, 11),
    hosts: [],
    cloudHosts: [],
  });
};
</script>
<style scoped lang="scss">
.action-header {
  padding-left: 20px;
  height: 60px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid #eee;
}

.template-menu {
  margin-top: 10px;

  .el-menu-item {
    border-left: 2px solid transparent;

    &.is-active {
      background-color: rgba(3, 191, 138, 0.1);
      border-left: 4px solid #03bf8a;
      border-radius: 4px 0 0 4px;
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
    display: flex;
    align-items: center;
    &-delete {
      color: #ff4d4f;
    }
  }
}

.script-item {
  margin-top: 12px;

  .script-item-content {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    background: #f8f9fa;
    border: 1px solid #e9ecef;
    border-radius: 8px;
    transition: all 0.2s ease;
    cursor: pointer;

    &:hover {
      background: #f1f3f4;
      border-color: #d0d7de;
    }

    &.selected {
      background: rgba(3, 191, 138, 0.1);
      border-color: #03bf8a;
      box-shadow: 0 0 0 2px rgba(3, 191, 138, 0.1);

      .step-number {
        color: #03bf8a;
        font-weight: 600;
      }
    }

    .move-icon {
      cursor: move;
      color: #6c757d;
      font-size: 16px;
      width: 16px;
      height: 16px;

      &:hover {
        color: #495057;
      }
    }

    .step-number {
      font-weight: 500;
      color: #495057;
      min-width: 60px;
      font-size: 14px;
    }

    .script-select {
      flex: 1;
      max-width: 300px;
    }

    .action-buttons {
      display: flex;
      gap: 8px;
      margin-left: auto;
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
