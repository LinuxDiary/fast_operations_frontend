<template>
  <el-container style="height: 100%">
    <el-header style="padding:0;">
      <div class="action-header template-action-header">
        <span class="template-action-title">分组</span>
        <el-button size="small" style="margin-left: 10px;" type="primary" @click="handleAddScript()"
          class="template-add-action-btn">添加</el-button>
      </div>
    </el-header>
    <el-container style="height: 100%">
      <el-aside width="300px">
        <el-menu class="template-menu template-action-menu" :default-active="currentGroupIndex"
          active-text-color="#000">
          <el-menu-item @click="handleMenuSelect(item, index)" v-for="(item, index) in groupList" :key="index"
            :index="index">
            <div class="menu-item">
              <div class="menu-item-title" :title="item.name">{{ item.name }}</div>
              <div class="menu-item-tools">
                <el-icon class="menu-item-tools-delete" color="#ff0505" size="16"
                  @click="handleDeleteMenu(item, index)">
                  <Delete />
                </el-icon>
                <el-icon @click="handleEditAction(item, index)" color="#03bf8a" size="16">
                  <Edit />
                </el-icon>
              </div>
            </div>
          </el-menu-item>
        </el-menu>
      </el-aside>
      <el-main style="padding: 16px;border-left: 1px solid #eee;">
        <template v-if="rightScript.name">
          <div class="script-right-title template-script-header">
            <el-button type="primary" style="" size="" @click="handleAddScriptChildren"
              class="template-add-script-btn">添加脚本</el-button>
          </div>
          <template v-if="scriptList.length">
            <VueDraggable v-model="scriptList" :animation="150" ghostClass="ghost" class="container">
              <div class="script-item" v-for="(item, index) in scriptList" :key="item.index_id || index">
                <div class="script-item-content" :class="{ 'selected': selectedIndex === index }"
                  @click="emit('selectScript', index)">
                  <el-icon class="move-icon">
                    <DCaret />
                  </el-icon>
                  <span class="step-number">第{{ index + 1 }}步</span>
                  <SelectScript class="script-select" v-model="item.script_id" style="width: 200px"
                    @change="(value) => emit('handleScriptChange', index, value)" placeholder="选择脚本" />
                  <div class="action-buttons">
                    <el-button type="primary" size="small" @click="emit('editScript', index)" text>编辑</el-button>
                    <el-button type="danger" size="small" @click="emit('removeScript', index)" text>删除</el-button>
                  </div>
                </div>
              </div>
            </VueDraggable>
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
        <el-input v-model="actionForm.name" placeholder="请输入" clearable style="width: 20rem;" />
      </el-form-item>
      <el-form-item label="服务器" prop="hosts">
        <!-- <el-input v-model="actionForm.description" placeholder="请输入描述" clearable style="width: 20rem;" /> -->
        <selectHost v-model="actionForm.hosts" placeholder="请选择服务器" style="width: 20rem;"  />
      </el-form-item>
      <!-- <el-form-item label="描述" prop="description">
        <el-input v-model="actionForm.description" placeholder="请输入描述" clearable style="width: 20rem;" />
      </el-form-item> -->
    </el-form>
    <template #footer>
      <el-button @click="addActionDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleAddActionConfirm">确定</el-button>
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { VueDraggable } from 'vue-draggable-plus';

import SelectScript from '@/components/selectScript/index.vue'
import { deepClone } from '@/utils'
import { ElMessageBox } from 'element-plus'
import selectHost from '@/components/selectHost/index.vue'
const currentGroupIndex = defineModel('currentGroupIndex', {
  default: -1
})
const actionForm = ref<any>()
const rightScript = defineModel('rightScript', {
  default: () => ({})
})
const isEditAction = ref(false)
const addActionDialogVisible = ref(false)
const actionFormRef = ref()

const defaultActionRow = {
  name: '',
  // description: ''
}
const actionRules = {
  name: [{ required: true, message: '请输入名称' }],
  script_type: [{ required: true, message: '请输入脚本类型' }]
}
const handleAddScript = () => {
  isEditAction.value = false
  addActionDialogVisible.value = true
  actionForm.value = deepClone(defaultActionRow)
}
const handleMenuSelect = (row: any, index: number) => {
  if (row) {
    currentGroupIndex.value = index
    console.log(row)
    rightScript.value = row
    scriptList.value = row.scripts
  }
}
const groupList = defineModel('groupList', {
  default: () => [] as any[]
})
const scriptList = defineModel('scriptList', {
  default: () => [] as any[]
})
const selectedIndex = defineModel('selectedIndex', {
  default:-1
})
const handleDeleteMenu = (item: any, index: number) => {
  ElMessageBox.confirm('确认删除吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    groupList.value.splice(index, 1)
    if (currentGroupIndex.value === index) {
      currentGroupIndex.value = -1
      rightScript.value = {}
      scriptList.value = []
    }
  })
}
const currentActionRow = ref<any>()
const currentEditIndex = ref(0)
const handleEditAction = (row: any, index: number) => {
  actionForm.value = { ...row }
  isEditAction.value = true
  currentActionRow.value = row
  currentEditIndex.value = index
  addActionDialogVisible.value = true
}
const handleAddActionConfirm = async () => {
  const valid = await actionFormRef.value.validate((valid: any) => valid)
  if (!valid) {
    return
  }
  if (isEditAction.value) {
    groupList.value[currentEditIndex.value].name=actionForm.value.name
    groupList.value[currentEditIndex.value].hosts=actionForm.value.hosts
  } else {
    groupList.value.push({
      name: actionForm.value.name,
      // description: actionForm.value.description,
      hosts: actionForm.value.hosts,
      scripts: [{
        script_id: '',
        form_str: '',
        index_id: Math.random().toString(36).substr(2, 9)
      }]
    })
    currentGroupIndex.value = groupList.value.length - 1
    scriptList.value = groupList.value[currentGroupIndex.value].scripts
    rightScript.value = groupList.value[currentGroupIndex.value]
    addActionDialogVisible.value = false
  }
}
const emit = defineEmits(['selectScript', 'handleScriptChange', 'editScript', 'removeScript'])
const handleAddScriptChildren = () => {
  scriptList.value.push({
    script_id: '',
    form_str: '',
    index_id: Math.random().toString(36).substr(2, 9)
  })
}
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
      color: #FF4D4F;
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
