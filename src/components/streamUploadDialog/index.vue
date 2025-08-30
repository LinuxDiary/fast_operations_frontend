<template>
  <el-dialog title="导入" v-model="dialogVisible" width="50%">
    <div class="upload-container">
      <el-upload
        ref="uploadRef"
        class="upload-demo"
        drag
        :http-request="handleHttpRequest"
        multiple
        :auto-upload="false"
      >
        <el-icon class="el-icon--upload"><upload-filled /></el-icon>
        <div class="el-upload__text">将文件拖拽到此处，或<em>点击上传</em></div>
        <template #tip>
          <div class="el-upload__tip">
            <!-- 单个文件大小不超过 {{ maxSize }}MB -->
          </div>
        </template>
      </el-upload>
    </div>
    <template #footer>
      <el-button type="primary" @click="handleCancel"> 取消 </el-button>
      <el-button type="primary" @click="importCodeSubmit" :loading="loading"> 导入 </el-button>
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import type { UploadRequestOptions } from 'element-plus';
// import { ElMessage } from 'element-plus';
import { nextTick, ref } from 'vue';

const dialogVisible = ref(false);
const emit = defineEmits(['submit', 'cancel']);
const loading = ref(false);
const uploadRef = ref();
// const fileList = ref<File[]>([]);

// 用于中断上传请求的控制器
const abortController = ref<AbortController | null>(null);

// 提交上传
const importCodeSubmit = () => {
  uploadRef.value?.submit();
};

// 开始加载
const startLoading = () => {
  loading.value = true;
};

// 打开对话框
const open = () => {
  loading.value = false;
  dialogVisible.value = true;
  nextTick(() => {
    uploadRef.value.clearFiles();
  });
};

// 清除文件
const clearFiles = () => {
  loading.value = false;
  uploadRef.value.clearFiles();
};

// 关闭对话框
const close = () => {
  dialogVisible.value = false;
  uploadRef.value.clearFiles();
  // 清理AbortController
  if (abortController.value) {
    abortController.value = null;
  }
};

// 处理取消操作
const handleCancel = () => {
  // 如果正在上传，中断请求
  if (loading.value && abortController.value) {
    abortController.value.abort();
    emit('cancel');
  }
  dialogVisible.value = false;
  loading.value = false;
  uploadRef.value.clearFiles();
  abortController.value = null;
};

// 处理HTTP请求
const handleHttpRequest = (options: UploadRequestOptions) => {
  loading.value = true;
  const { file } = options;
  // console.log(file, 'file');

  // 创建新的AbortController
  abortController.value = new AbortController();

  // 直接使用文件流，无需读取为ArrayBuffer
  emit('submit', {
    stream: file.stream(),
    fileName: file.name,
    fileType: file.type || 'application/octet-stream',
    fileSize: file.size,
    abortController: abortController.value,
  });
};

defineExpose({
  open,
  close,
  clearFiles,
  startLoading,
});
</script>
