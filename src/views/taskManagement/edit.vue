<template>
  <el-dialog v-model="dialogVisble" fullscreen :title="isEdit ? '编辑任务' : '新增任务'">
    <el-button type="primary" @click="addScript">添加脚本</el-button>
    <div  class="script-form">
      <el-card title="111" class="script-card" v-for="(item, index) in scriptList" :key="index">
        <template #header>
          <span>脚本：{{item.script_name || "未选择"}}</span>
        </template>
        <el-form-item label="脚本">
          <SelectScript style="width: 200px" v-model="item.script_id"  @change="(value)=>handleScriptChange(index,value)"/>
        </el-form-item>
        <anylysisScript :typeObj="TypeParser.parseType(item.form_str)" v-model="item.parameters"/>
      </el-card>
    </div>
    <!-- <el-row>
      <el-col :span="8 ">
      </el-col>
    </el-row> -->
    <template #footer>
      <el-button @click="dialogVisble = false">取消</el-button>
      <el-button type="primary" @click="handleAddScriptConfirm">确定</el-button>
    </template>
  </el-dialog>

</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { createActionScript, updateScript } from '@/api';
import { ElMessage } from 'element-plus';
import SelectScript from '@/components/selectScript/index.vue'
import anylysisScript from '@/components/fast-form/renderer/analysis/index.vue'
import TypeParser from '@/components/fast-form/utils/analysis'
const dialogVisble = ref(false)
const isEdit = ref(false)
const scriptForm = ref<any>({})
const emit = defineEmits(['close'])
const open = (row?: any) => {
  if (row) {
    scriptForm.value = {
      ...row
    }
  } else {
    scriptForm.value = {}
  }
  isEdit.value = !!row
  dialogVisble.value = true

}

const addScript = () => {
  scriptList.value.push({
    script_id: '',
    form_str: ''
  })
}
const scriptList = ref<any>([])
/**
 * 确认添加/编辑脚本
 */
const handleAddScriptConfirm = async () => {
  // const valid = await scriptFormRef.value.validate((valid: any) => valid)
  // if (!valid) { return }

  if (isEdit.value) {
    try {
      const res = await updateScript({
        ...scriptForm.value,
        // button_id: rightScript.value.id
      })

      // rightScript.value.scripts[currentScriptIndex.value] = res

      // addScriptDialogVisible.value = false
    } catch {

    }
    return
  }
  const params = {
    ...scriptForm.value,
    // button_id: rightScript.value.id
  }
  try {
    await createActionScript(params)
    ElMessage.success('添加成功')
    dialogVisble.value = false
    emit('close')

  } catch {

  }
}

const handleScriptChange=(index:number,value:any)=>{
  scriptList.value[index].form_str = value.form_str
  scriptList.value[index].parameters=TypeParser.typeChange(value.form_str)
  scriptList.value[index].script_name=value.name
  scriptList.value[index].script_id=value.id
}


onMounted(() => {
})
defineExpose({ open })

</script>

<style lang="scss" scoped>
.code-box {
  height: calc(100vh - 200px);
  width: 100%;
}

.script-form {
  height: calc(100vh - 180px);
  .script-card {
    margin-top: 20px;
  }
}
</style>
