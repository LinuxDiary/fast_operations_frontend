<template>
    <el-dialog title="导入" v-model="dialogVisible" width="50%">
        <!-- <codeEdit v-model="importCode" :codeHeight="300" :options="{ language: 'json' }"></codeEdit> -->
        <div class="upload-container">
            <el-upload ref="uploadRef" class="upload-demo" drag :http-request="handleHttpRequest" multiple :auto-upload="false">
                <el-icon class="el-icon--upload"><upload-filled /></el-icon>
                <div class="el-upload__text">
                    将文件拖拽到此处，或<em>点击上传</em>
                </div>
                <template #tip>
                    <div class="el-upload__tip">
                        <!-- 单个文件大小不超过 {{ maxSize }}MB -->
                    </div>
                </template>
            </el-upload>
        </div>
        <template #footer>
            <el-button type="primary" @click="dialogVisible = false">
                取消
            </el-button>
            <el-button type="primary" @click="importCodeSubmit" :loading="loading">
                导入
            </el-button>
        </template>
    </el-dialog>
</template>
<script setup lang="ts">
import type { UploadRequestOptions } from 'element-plus'
import { nextTick, ref } from 'vue'
const dialogVisible = ref(false)
const emit=defineEmits(['submit'])
const importCodeSubmit = () => {
    // emit('submit',importCode.value)
    uploadRef.value?.submit()
}
const startLoading = () => {
    loading.value = true
}
const open = () => {
    loading.value = false
    dialogVisible.value = true
    nextTick(() => {
        uploadRef.value.clearFiles()
    })
}
const clearFiles = () => {
    loading.value = false
    uploadRef.value.clearFiles()

}
const close = () => {
    dialogVisible.value = false
    uploadRef.value.clearFiles()
}
defineExpose({
    open,
    close, clearFiles,startLoading
})
const loading=ref(false)
const uploadRef=ref()
const handleHttpRequest = (options: UploadRequestOptions) => {
    loading.value=true
    const { file } = options
    const formData=new FormData()
    formData.append('file',file)
    emit('submit', formData)
}
</script>
