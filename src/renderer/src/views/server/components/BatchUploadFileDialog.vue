<template>
  <el-dialog v-model="dialogVisible" title="文件上传" width="600px" :before-close="handleClose">
    <div class="upload-container">
      <el-form-item label="目标路径">
        <el-input v-model="remotePath" placeholder="请输入目标路径" :disabled="uploading"></el-input>
      </el-form-item>
      <el-upload
        v-model:file-list="fileList"
        ref="uploadRef"
        class="upload-demo"
        drag
        :on-error="handleError"
        :on-progress="handleProgress"
        multiple
        :auto-upload="false"
        :disabled="uploading"
      >
        <el-icon class="el-icon--upload"><upload-filled /></el-icon>
        <div class="el-upload__text" v-if="!uploading">将文件拖拽到此处，或<em>点击上传</em></div>
        <div class="el-upload__text" v-else>
          <el-icon class="is-loading"><Loading /></el-icon>
          <span>正在处理文件...</span>
        </div>
        <template #tip>
          <div class="el-upload__tip">
            <!-- 单个文件大小不超过 {{ maxSize }}MB -->
          </div>
        </template>
      </el-upload>
    </div>

    <!-- 上传进度 -->
    <div v-if="uploading" class="upload-progress">
      <el-progress :percentage="uploadProgress" :status="progressStatus" />
      <p class="progress-text">{{ progressText }}</p>
    </div>

    <template #footer>
      <span class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" @click="handleConfirm" :loading="uploading"> 确认上传 </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { UploadFilled, Loading } from '@element-plus/icons-vue';
import type { UploadProps, UploadUserFile, UploadFile, UploadRawFile, UploadRequestOptions } from 'element-plus';
import { batchUploadFile, uploadSecretKey } from '@/api';

/**
 * 上传弹窗组件的属性接口
 */
interface Props {
  /** 弹窗显示状态 */
  modelValue: boolean;
  /** 关联的ID */
  relatedId?: any[];
}

/**
 * 组件事件接口
 */
interface Emits {
  /** 更新弹窗显示状态 */
  (e: 'update:modelValue', value: boolean): void;
  /** 上传成功回调 */
  (e: 'success'): void;
  /** 上传失败回调 */
  (e: 'error', error: any): void;
}

const props = withDefaults(defineProps<Props>(), {
  uploadUrl: '/api/upload',
  headers: () => ({}),
  data: () => ({}),
  limit: 5,
  maxSize: 10,
  acceptTypes: () => ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx', 'xls', 'xlsx'],
  relatedId: () => [] as any[],
});

const emit = defineEmits<Emits>();

// 弹窗显示状态
const dialogVisible = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value),
});

// 上传组件引用
const uploadRef = ref();

// 文件列表
const fileList = ref<UploadUserFile[]>([]);

// 上传状态
const uploading = ref(false);
const uploadProgress = ref(0);
const progressStatus = ref<'success' | 'exception' | 'warning' | ''>('');
const progressText = ref('');

/**
 * 上传失败处理
 */
const handleError: UploadProps['onError'] = (error, uploadFile, uploadFiles) => {
  console.error('上传失败:', error);
  ElMessage.error('文件上传失败，请重试');
  progressStatus.value = 'exception';
  progressText.value = '上传失败';
  uploading.value = false;
  uploadProgress.value = 0;

  emit('error', error);
};

/**
 * 上传进度处理
 */
const handleProgress: UploadProps['onProgress'] = (evt, uploadFile, uploadFiles) => {
  uploading.value = true;
  uploadProgress.value = Math.round(evt.percent || 0);
  progressText.value = `正在上传... ${uploadProgress.value}%`;
};

/**
 * 关闭弹窗处理
 */
const handleClose = () => {
  if (uploading.value) {
    ElMessageBox.confirm('正在上传文件，确定要关闭吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }).then(() => {
      dialogVisible.value = false;
      resetUpload();
    });
  } else {
    dialogVisible.value = false;
    resetUpload();
  }
};

/**
 * 确认上传处理
 */
const handleConfirm = async () => {
  if (fileList.value.length === 0) {
    ElMessage.warning('请选择要上传的文件');
    return;
  }

  try {
    // 设置上传状态
    uploading.value = true;
    uploadProgress.value = 0;
    progressStatus.value = '';
    progressText.value = '准备上传...';

    const formData = new FormData();
    formData.append('remote_path', remotePath.value);
    formData.append('ids', JSON.stringify(props.relatedId.map(item => item.id)));
    fileList.value.forEach((item, index) => {
      formData.append(`file${index}`, item.raw as File);
    });

    // 模拟上传进度
    progressText.value = '正在上传文件...';
    uploadProgress.value = 10;

    const res = await batchUploadFile(formData);

    // 上传成功
    uploadProgress.value = 100;
    progressStatus.value = 'success';
    progressText.value = '上传完成';

    ElMessage.success('文件上传成功');
    emit('success');

    // 延迟关闭弹窗
    setTimeout(() => {
      dialogVisible.value = false;
      resetUpload();
    }, 1000);
  } catch (error) {
    console.error('上传失败:', error);

    // 上传失败
    progressStatus.value = 'exception';
    progressText.value = '上传失败';
    uploading.value = false;

    emit('error', error);
  }
};
/**
 * 重置上传状态
 */
const resetUpload = () => {
  fileList.value = [];
  uploading.value = false;
  uploadProgress.value = 0;
  progressStatus.value = '';
  progressText.value = '';
  uploadRef.value?.clearFiles();
};

// 监听弹窗关闭，重置状态
watch(dialogVisible, newVal => {
  if (!newVal) {
    resetUpload();
  }
});

const remotePath = ref('');
</script>

<style lang="scss" scoped>
.upload-container {
  margin: 20px 0;

  .upload-demo {
    :deep(.el-upload) {
      width: 100%;
    }

    :deep(.el-upload-dragger) {
      width: 100%;
      height: 180px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;

      &.is-disabled {
        background-color: #f5f7fa;
        border-color: #e4e7ed;
        cursor: not-allowed;

        .el-upload__text {
          color: #c0c4cc;

          .is-loading {
            animation: rotating 2s linear infinite;
            margin-right: 8px;
          }
        }
      }
    }

    @keyframes rotating {
      0% {
        transform: rotate(0deg);
      }
      100% {
        transform: rotate(360deg);
      }
    }
  }
}

.file-list {
  margin: 20px 0;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background-color: #fafafa;

  .file-list-title {
    padding: 12px 16px;
    font-weight: 500;
    color: #303133;
    border-bottom: 1px solid #e4e7ed;
    background-color: #f5f7fa;
    border-radius: 6px 6px 0 0;
  }

  .file-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom: 1px solid #e4e7ed;
    transition: background-color 0.3s;

    &:last-child {
      border-bottom: none;
    }

    &:hover {
      background-color: #f0f2f5;
    }

    .file-info {
      display: flex;
      align-items: center;
      flex: 1;

      .file-icon {
        margin-right: 8px;
        color: #409eff;
        font-size: 16px;
      }

      .file-name {
        color: #303133;
        font-weight: 500;
        margin-right: 8px;
        word-break: break-all;
      }

      .file-size {
        color: #909399;
        font-size: 12px;
      }
    }

    .file-actions {
      display: flex;
      align-items: center;
    }
  }
}

.upload-progress {
  margin: 20px 0;

  .progress-text {
    text-align: center;
    margin-top: 10px;
    color: #606266;
    font-size: 14px;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

:deep(.el-dialog__body) {
  padding: 20px;
}

:deep(.el-upload__tip) {
  color: #909399;
  font-size: 12px;
  margin-top: 8px;
}
</style>
