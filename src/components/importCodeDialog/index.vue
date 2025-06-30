<template>
    <el-dialog title="导入" v-model="dialogVisible" width="50%">
        <codeEdit v-model="importCode" :codeHeight="300" :options="{ language: 'json' }"></codeEdit>
        <template #footer>
            <el-button type="primary" @click="dialogVisible = false">
                取消
            </el-button>
            <el-button type="primary" @click="importCodeSubmit">
                导入
            </el-button>
        </template>
    </el-dialog>
</template>
<script setup lang="ts">
import codeEdit from '@/components/codeEdit/index.vue'
import { ref } from 'vue'
const dialogVisible = ref(false)
const importCode = ref('')
const emit=defineEmits(['submit'])
const importCodeSubmit = () => {
    emit('submit',importCode.value)
}
const open = () => {
    dialogVisible.value=true
}
const close = () => {
    dialogVisible.value=false
}
defineExpose({
    open,
    close
})
</script>
