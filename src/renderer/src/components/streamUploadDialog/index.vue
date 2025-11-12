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
        :disabled="loading || uploadProgress.visible"
      >
        <el-icon class="el-icon--upload" style="color: aquamarine"><upload-filled /></el-icon>
        <div class="el-upload__text">将文件拖拽到此处，或<em>点击上传</em></div>
        <template #tip>
          <div class="el-upload__tip">
            <!-- 单个文件大小不超过 {{ maxSize }}MB -->
          </div>
        </template>
      </el-upload>

      <!-- 上传进度显示 -->
      <div v-if="uploadProgress.visible" class="upload-progress">
        <div class="progress-info">
          <div class="file-name">{{ uploadProgress.fileName }}</div>
          <div class="progress-text">
            {{ formatFileSize(uploadProgress.loaded) }} / {{ formatFileSize(uploadProgress.total) }}
            <span v-if="uploadProgress.speed > 0"> ({{ formatFileSize(uploadProgress.speed) }}/s) </span>
          </div>
          <el-progress :percentage="uploadProgress.progress" :show-text="true" />
        </div>
      </div>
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
const props = defineProps<{
  onProgress?: (loaded: number, total: number, speed: number) => void;
}>();

const emit = defineEmits<{
  submit: [
    fileData: {
      stream: ReadableStream;
      fileName: string;
      fileType: string;
      fileSize: number;
      abortController?: AbortController;
      onProgress?: (loaded: number, total: number, speed: number) => void;
    },
  ];
  cancel: [];
}>();
const loading = ref(false);
const uploadRef = ref();
// const fileList = ref<File[]>([]);

// 用于中断上传请求的控制器
const abortController = ref<AbortController | null>(null);

// 上传进度相关状态
const uploadProgress = ref({
  visible: false,
  fileName: '',
  progress: 0,
  loaded: 0,
  total: 0,
  speed: 0,
});

// 文件大小格式化函数
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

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
  // 重置上传进度
  uploadProgress.value = {
    visible: false,
    fileName: '',
    progress: 0,
    loaded: 0,
    total: 0,
    speed: 0,
  };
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
  // 重置上传进度
  uploadProgress.value = {
    visible: false,
    fileName: '',
    progress: 0,
    loaded: 0,
    total: 0,
    speed: 0,
  };
};

// 更新进度的方法
const updateProgress = (loaded: number, total: number, speed: number) => {
  uploadProgress.value.loaded = loaded;
  uploadProgress.value.total = total;
  uploadProgress.value.progress = Math.round((loaded / total) * 100);
  uploadProgress.value.speed = speed;

  // 如果props中有onProgress回调，也调用它
  if (props.onProgress) {
    props.onProgress(loaded, total, speed);
  }
};

// 处理HTTP请求
const handleHttpRequest = (options: UploadRequestOptions) => {
  loading.value = true;
  const { file } = options;
  // console.log(file, 'file');

  // 创建新的AbortController
  abortController.value = new AbortController();

  // 初始化上传进度
  uploadProgress.value = {
    visible: true,
    fileName: file.name,
    progress: 0,
    loaded: 0,
    total: file.size,
    speed: 0,
  };

  // 直接使用文件流，无需读取为ArrayBuffer
  emit('submit', {
    stream: file.stream(),
    fileName: file.name,
    fileType: file.type || 'application/octet-stream',
    fileSize: file.size,
    abortController: abortController.value,
    onProgress: updateProgress,
  });
};

defineExpose({
  open,
  close,
  clearFiles,
  startLoading,
  updateProgress,
});
</script>

<style lang="scss" scoped>
.upload-container {
  .upload-progress {
    margin-top: 20px;
    padding: 15px;
    background: #f5f7fa;
    border-radius: 4px;
    border: 1px solid #e4e7ed;

    .progress-info {
      .file-name {
        font-weight: 500;
        margin-bottom: 8px;
        color: #303133;
      }

      .progress-text {
        font-size: 12px;
        color: #606266;
        margin-bottom: 8px;
      }
    }
  }
}
</style>
