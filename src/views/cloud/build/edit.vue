<script setup lang="ts">
import { ref, onMounted, computed, nextTick } from "vue";
import { deepClone } from "@/utils";
import { ElForm, ElMessage, } from "element-plus";


const drawer = ref(false);

const title = ref('修改');


// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  serverData.value = row ? { ...deepClone(row), ...{ id: row.id, secret_filename: row.secret_path } } : { type: 0,authType:0 };
  title.value = row ? '修改' : '创建';
};
const serverData=ref<any>()

const serverRef = ref()
// 确认提交
const handleConfirm = async () => {
  try {

    const valid = await serverRef.value.validate((valid: any) => valid)
    if (!valid) return
    if (serverData.value.id) {
      // await updateServer()
      ElMessage.success("修改成功");
    } else {
      // await createServer(params)
      ElMessage.success("创建成功");
    }
    emit('close')
    drawer.value = false;
  } catch (error) {
    console.log(error);
  }
};

onMounted(() => {
});

const emit = defineEmits(["close"]);
defineExpose({
  open,
});


</script>

<template>
  <div>
    <el-drawer v-model="drawer" :title="title+ '主机'" size="40%">
111

      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </template>
    </el-drawer>

  </div>

</template>

<style lang="scss" scoped>
</style>
