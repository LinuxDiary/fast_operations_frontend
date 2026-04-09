<template>
  <div class="plugin-upload">
    <div class="page-header">
      <h1>上传插件</h1>
      <p>将你的插件上传到商店，与其他用户分享你的功能</p>
    </div>

    <div class="upload-container">
      <el-row :gutter="24">
        <!-- 上传区域 -->
        <el-col :span="12">
          <el-card class="upload-card">
            <template #header>
              <div class="card-header">
                <span>选择插件包</span>
                <el-tooltip content="支持 .zip 格式的插件包" placement="top">
                  <el-icon><InfoFilled /></el-icon>
                </el-tooltip>
              </div>
            </template>

            <!-- 拖拽上传区域 -->
            <div
              class="upload-area"
              :class="{ 'is-dragging': isDragging }"
              @dragover="handleDragOver"
              @dragleave="handleDragLeave"
              @drop="handleDrop"
            >
              <el-upload
                ref="uploadRef"
                class="upload-dragger"
                drag
                :auto-upload="false"
                :show-file-list="false"
                :accept=".zip"
                :limit="1"
                :on-change="handleFileChange"
                :before-upload="beforeUpload"
              >
                <el-icon class="el-icon--upload"><upload-filled /></el-icon>
                <div class="el-upload__text">
                  将插件文件拖拽到此处，或 <em>点击上传</em>
                </div>
                <template #tip>
                  <div class="upload-tip">
                    <p>• 仅支持 .zip 格式的插件包</p>
                    <p>• 插件包大小不能超过 50MB</p>
                    <p>• 插件必须包含 plugin.json 配置文件</p>
                  </div>
                </template>
              </el-upload>
            </div>

            <!-- 已选择的文件 -->
            <div v-if="selectedFile" class="selected-file">
              <div class="file-info">
                <el-icon><Document /></el-icon>
                <div class="file-details">
                  <div class="file-name">{{ selectedFile.name }}</div>
                  <div class="file-size">{{ formatFileSize(selectedFile.size) }}</div>
                </div>
                <el-button
                  type="danger"
                  plain
                  circle
                  :icon="Delete"
                  @click="removeFile"
                />
              </div>

              <!-- 解析结果 -->
              <div v-if="pluginInfo" class="parse-result">
                <el-alert
                  :title="parseMessage"
                  :type="parseValid ? 'success' : 'error'"
                  :closable="false"
                  show-icon
                >
                  <template #default>
                    <div v-if="pluginInfo" class="plugin-info">
                      <div class="info-row">
                        <span class="label">插件名称：</span>
                        <span class="value">{{ pluginInfo.name }}</span>
                      </div>
                      <div class="info-row">
                        <span class="label">显示名称：</span>
                        <span class="value">{{ pluginInfo.displayName }}</span>
                      </div>
                      <div class="info-row">
                        <span class="label">版本：</span>
                        <span class="value">{{ pluginInfo.version }}</span>
                      </div>
                      <div class="info-row">
                        <span class="label">作者：</span>
                        <span class="value">{{ pluginInfo.author }}</span>
                      </div>
                      <div class="info-row">
                        <span class="label">描述：</span>
                        <span class="value">{{ pluginInfo.description }}</span>
                      </div>
                      <div v-if="pluginInfo.permissions && pluginInfo.permissions.length > 0" class="info-row">
                        <span class="label">权限：</span>
                        <span class="value">
                          <el-tag
                            v-for="permission in pluginInfo.permissions"
                            :key="permission"
                            size="small"
                            style="margin-right: 4px"
                          >
                            {{ permission }}
                          </el-tag>
                        </span>
                      </div>
                    </div>
                  </template>
                </el-alert>
              </div>
            </div>
          </el-card>
        </el-col>

        <!-- 插件信息表单 -->
        <el-col :span="12">
          <el-card v-if="showForm" class="form-card">
            <template #header>
              <div class="card-header">
                <span>插件信息</span>
                <el-button
                  type="primary"
                  :loading="uploading"
                  @click="handleUpload"
                >
                  {{ uploading ? '上传中...' : '提交审核' }}
                </el-button>
              </div>
            </template>

            <el-form
              ref="formRef"
              :model="form"
              :rules="rules"
              label-width="120px"
              size="large"
            >
              <!-- 基本信息 -->
              <el-divider content-position="left">基本信息</el-divider>

              <el-form-item label="插件名称" prop="name">
                <el-input
                  v-model="form.name"
                  placeholder="请输入插件名称"
                  :disabled="!!pluginInfo?.name"
                />
              </el-form-item>

              <el-form-item label="显示名称" prop="displayName">
                <el-input
                  v-model="form.displayName"
                  placeholder="请输入插件在商店中显示的名称"
                />
              </el-form-item>

              <el-form-item label="插件描述" prop="description">
                <el-input
                  v-model="form.description"
                  type="textarea"
                  :rows="4"
                  placeholder="请详细描述插件的功能和用途"
                />
              </el-form-item>

              <el-form-item label="作者" prop="author">
                <el-input
                  v-model="form.author"
                  placeholder="请输入作者名称"
                  :disabled="!!pluginInfo?.author"
                />
              </el-form-item>

              <el-form-item label="作者邮箱" prop="email">
                <el-input
                  v-model="form.email"
                  placeholder="请输入作者邮箱（用于联系）"
                />
              </el-form-item>

              <el-form-item label="主页" prop="homepage">
                <el-input
                  v-model="form.homepage"
                  placeholder="插件官方网站"
                />
              </el-form-item>

              <el-form-item label="仓库" prop="repository">
                <el-input
                  v-model="form.repository"
                  placeholder="插件源码仓库地址"
                />
              </el-form-item>

              <el-form-item label="许可证" prop="license">
                <el-select
                  v-model="form.license"
                  placeholder="请选择许可证"
                  style="width: 100%"
                >
                  <el-option label="MIT" value="MIT" />
                  <el-option label="Apache 2.0" value="Apache-2.0" />
                  <el-option label="GPL v3" value="GPL-3.0" />
                  <el-option label="BSD 3-Clause" value="BSD-3-Clause" />
                  <el-option label="自定义" value="custom" />
                </el-select>
              </el-form-item>

              <!-- 分类和标签 -->
              <el-divider content-position="left">分类和标签</el-divider>

              <el-form-item label="插件分类" prop="categories">
                <el-select
                  v-model="form.categories"
                  multiple
                  placeholder="选择插件分类"
                  style="width: 100%"
                >
                  <el-option
                    v-for="category in categories"
                    :key="category.id"
                    :label="category.name"
                    :value="category.id"
                  />
                </el-select>
              </el-form-item>

              <el-form-item label="自定义标签" prop="tags">
                <el-select
                  v-model="form.tags"
                  multiple
                  filterable
                  allow-create
                  default-first-option
                  placeholder="添加标签（按回车确认）"
                  style="width: 100%"
                >
                  <el-option
                    v-for="tag in commonTags"
                    :key="tag"
                    :label="tag"
                    :value="tag"
                  />
                </el-select>
              </el-form-item>

              <!-- 高级设置 -->
              <el-divider content-position="left">高级设置</el-divider>

              <el-form-item label="关键词" prop="keywords">
                <el-input
                  v-model="form.keywords"
                  type="textarea"
                  :rows="2"
                  placeholder="用逗号分隔，用于搜索优化"
                />
              </el-form-item>

              <el-form-item label="更新日志" prop="changelog">
                <el-input
                  v-model="form.changelog"
                  type="textarea"
                  :rows="3"
                  placeholder="本次更新的内容"
                />
              </el-form-item>

              <el-form-item label="更新说明" prop="updateNotes">
                <el-input
                  v-model="form.updateNotes"
                  type="textarea"
                  :rows="3"
                  placeholder="为什么要用户更新这个版本？"
                />
              </el-form-item>
            </el-form>
          </el-card>

          <!-- 上传进度 -->
          <el-dialog v-model="showProgress" title="上传进度" width="400px" :show-close="false">
            <div class="progress-container">
              <el-progress :percentage="uploadProgress" :status="uploadStatus" />
              <p class="progress-text">{{ uploadProgress }}%</p>
            </div>
          </el-dialog>
        </el-col>
      </el-row>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { ElMessage, ElMessageBox, type FormInstance, type FormRules, type UploadInstance } from 'element-plus';
import { UploadFilled, Document, Delete, InfoFilled } from '@element-plus/icons-vue';
import { pluginApiService } from '@/plugins/services/pluginService';
import type { PluginMetadata } from '@/plugins/types/plugin';

// 响应式数据
const uploadRef = ref<UploadInstance>();
const isDragging = ref(false);
const selectedFile = ref<File | null>(null);
const pluginInfo = ref<PluginMetadata | null>(null);
const showForm = ref(false);
const uploading = ref(false);
const uploadProgress = ref(0);
const uploadStatus = ref('');
const showProgress = ref(false);

const form = ref({
  name: '',
  displayName: '',
  description: '',
  author: '',
  email: '',
  homepage: '',
  repository: '',
  license: 'MIT',
  categories: [],
  tags: [],
  keywords: '',
  changelog: '',
  updateNotes: '',
  icon: '',
});

const rules: FormRules = {
  name: [
    { required: true, message: '请输入插件名称', trigger: 'blur' },
    { pattern: /^[a-z0-9-]+$/, message: '插件名称只能包含小写字母、数字和连字符', trigger: 'blur' }
  ],
  displayName: [
    { required: true, message: '请输入显示名称', trigger: 'blur' }
  ],
  description: [
    { required: true, message: '请输入插件描述', trigger: 'blur' },
    { min: 10, message: '描述至少需要 10 个字符', trigger: 'blur' }
  ],
  author: [
    { required: true, message: '请输入作者名称', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入作者邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入有效的邮箱地址', trigger: 'blur' }
  ],
  categories: [
    { required: true, message: '请选择至少一个分类', trigger: 'change' }
  ],
  changelog: [
    { required: true, message: '请输入更新日志', trigger: 'blur' }
  ],
};

// 模拟的分类和标签数据
const categories = ref([
  { id: 'monitoring', name: '监控' },
  { id: 'backup', name: '备份' },
  { id: 'deploy', name: '部署' },
  { id: 'security', name: '安全' },
  { id: 'network', name: '网络' },
  { id: 'storage', name: '存储' },
  { id: 'database', name: '数据库' },
  { id: 'devops', name: 'DevOps' },
]);

const commonTags = ref([
  '自动化', '性能优化', '安全加固', '数据备份', '负载均衡',
  '容器化', '微服务', '监控告警', '日志分析', 'CI/CD',
  '高可用', '灾备', '缓存', '压缩', '加密', '解密'
]);

// 计算属性
const parseValid = computed(() => {
  return pluginInfo.value?.name && pluginInfo.value?.version && pluginInfo.value?.main;
});

const parseMessage = computed(() => {
  if (!pluginInfo.value) return '请上传插件包';
  if (parseValid.value) {
    return '插件包解析成功，可以继续填写信息';
  }
  return '插件包格式不正确，请确保包含必需字段';
});

// 事件处理
const handleDragOver = (e: DragEvent) => {
  e.preventDefault();
  isDragging.value = true;
};

const handleDragLeave = () => {
  isDragging.value = false;
};

const handleDrop = (e: DragEvent) => {
  e.preventDefault();
  isDragging.value = false;

  const files = e.dataTransfer?.files;
  if (files && files.length > 0) {
    handleFileChange({ file: files[0] });
  }
};

const handleFileChange = async (file: { raw: File }) => {
  selectedFile.value = file.raw;
  await parsePluginFile(file.raw);

  if (parseValid.value && pluginInfo.value) {
    // 填充基础信息
    form.value = {
      ...form.value,
      name: pluginInfo.value.name,
      displayName: pluginInfo.value.displayName,
      description: pluginInfo.value.description,
      author: pluginInfo.value.author,
      categories: pluginInfo.value.categories || [],
      keywords: pluginInfo.value.keywords?.join(', ') || '',
    };
    showForm.value = true;
  }
};

const beforeUpload = () => {
  // 阻止自动上传
  return false;
};

const parsePluginFile = async (file: File) => {
  try {
    // 检查文件类型
    if (file.type !== 'application/zip' && !file.name.endsWith('.zip')) {
      ElMessage.error('仅支持 .zip 格式的插件包');
      return;
    }

    // 检查文件大小
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      ElMessage.error('插件包大小不能超过 50MB');
      return;
    }

    // 解析 ZIP 文件（简化实现）
    // 实际应该使用 JSZip 库来解压
    pluginInfo.value = {
      id: '',
      name: '',
      version: '1.0.0',
      displayName: '',
      description: '',
      author: '',
      icon: '',
      categories: [],
      tags: [],
      platforms: ['win32', 'darwin', 'linux'],
      main: 'index.js',
      dependencies: {},
      permissions: [],
      api: '1.0.0',
      keywords: [],
      publishedAt: '',
      updatedAt: '',
      downloads: 0,
      rating: 0,
      ratingCount: 0,
    };

    // 这里应该实际解析 ZIP 中的 plugin.json
    // 模拟解析成功
    pluginInfo.value = {
      ...pluginInfo.value,
      name: file.name.replace('.zip', ''),
      displayName: file.name.replace('.zip', ''),
      description: '示例插件描述',
      author: 'Unknown Author',
      categories: ['monitoring'],
    };

  } catch (error) {
    console.error('Failed to parse plugin file:', error);
    ElMessage.error('插件包解析失败');
  }
};

const removeFile = () => {
  selectedFile.value = null;
  pluginInfo.value = null;
  showForm.value = false;
  form.value = {
    name: '',
    displayName: '',
    description: '',
    author: '',
    email: '',
    homepage: '',
    repository: '',
    license: 'MIT',
    categories: [],
    tags: [],
    keywords: '',
    changelog: '',
    updateNotes: '',
    icon: '',
  };
  uploadRef.value?.clearFiles();
};

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
};

const handleUpload = async () => {
  if (!selectedFile.value) {
    ElMessage.error('请先选择插件文件');
    return;
  }

  // 表单验证
  const formRef = document.querySelector('.form-card .el-form') as FormInstance;
  if (!formRef) return;

  try {
    await formRef.validate();
  } catch (error) {
    return;
  }

  uploading.value = true;
  uploadProgress.value = 0;
  uploadStatus.value = '';
  showProgress.value = true;

  try {
    // 上传文件
    const formData = new FormData();
    formData.append('file', selectedFile.value);
    formData.append('info', JSON.stringify(form.value));

    const response = await fetch('/api/plugins/upload', {
      method: 'POST',
      body: formData,
      onUploadProgress: (progressEvent) => {
        if (progressEvent.lengthComputable) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          uploadProgress.value = percentCompleted;
          if (percentCompleted === 100) {
            uploadStatus.value = 'success';
          }
        }
      },
    });

    if (!response.ok) {
      throw new Error('上传失败');
    }

    // 保存插件信息
    await savePluginInfo();

    ElMessage.success('插件上传成功！提交审核中...');

    // 重置表单
    removeFile();

    // 关闭进度对话框
    setTimeout(() => {
      showProgress.value = false;
    }, 1000);

    // 跳转到我的插件页面
    setTimeout(() => {
      window.location.href = '/myPlugins';
    }, 1500);

  } catch (error) {
    console.error('Upload failed:', error);
    uploadStatus.value = 'exception';
    ElMessage.error('上传失败：' + (error as Error).message);
  } finally {
    uploading.value = false;
    setTimeout(() => {
      showProgress.value = false;
    }, 2000);
  }
};

const savePluginInfo = async () => {
  try {
    const response = await fetch('/api/plugins', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(form.value),
    });

    if (!response.ok) {
      throw new Error('保存插件信息失败');
    }
  } catch (error) {
    console.error('Failed to save plugin info:', error);
    throw error;
  }
};

// 暴露方法给父组件
defineExpose({
  reset: removeFile,
});
</script>

<style scoped lang="scss">
.plugin-upload {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;

  .page-header {
    margin-bottom: 32px;

    h1 {
      font-size: 32px;
      font-weight: 600;
      margin-bottom: 8px;
      color: var(--el-text-color-primary);
    }

    p {
      color: var(--el-text-color-secondary);
      font-size: 16px;
    }
  }

  .upload-container {
    .upload-card,
    .form-card {
      height: 100%;
    }

    .upload-card {
      .card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .upload-area {
        padding: 40px;
        border: 2px dashed var(--el-border-color);
        border-radius: 8px;
        background-color: var(--el-fill-color-lighter);
        transition: all 0.3s;

        &.is-dragging {
          border-color: var(--el-color-primary);
          background-color: var(--el-color-primary-light-9);
        }
      }

      .upload-tip {
        margin-top: 12px;
        color: var(--el-text-color-secondary);
        font-size: 14px;

        p {
          margin: 4px 0;
        }
      }

      .selected-file {
        margin-top: 20px;

        .file-info {
          display: flex;
          align-items: center;
          padding: 12px;
          background-color: var(--el-fill-color-light);
          border-radius: 6px;

          .el-icon {
            font-size: 24px;
            margin-right: 12px;
            color: var(--el-color-primary);
          }

          .file-details {
            flex: 1;

            .file-name {
              font-weight: 500;
              margin-bottom: 4px;
            }

            .file-size {
              font-size: 14px;
              color: var(--el-text-color-secondary);
            }
          }
        }

        .parse-result {
          margin-top: 12px;

          .plugin-info {
            margin-top: 12px;

            .info-row {
              display: flex;
              margin-bottom: 8px;

              .label {
                width: 100px;
                color: var(--el-text-color-secondary);
              }

              .value {
                flex: 1;
              }
            }
          }
        }
      }
    }

    .form-card {
      .card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .preview-section {
        margin-top: 20px;
        padding: 20px;
        background-color: var(--el-fill-color-lighter);
        border-radius: 8px;

        h4 {
          margin: 0 0 16px 0;
          color: var(--el-text-color-primary);
        }

        .preview-card {
          border: 1px solid var(--el-border-color);
          border-radius: 8px;
          padding: 16px;
          background-color: white;

          .preview-header {
            display: flex;
            align-items: center;
            margin-bottom: 12px;

            .preview-icon {
              width: 48px;
              height: 48px;
              border-radius: 8px;
              margin-right: 12px;
              background-color: var(--el-fill-color-light);
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 24px;
            }

            .preview-title {
              flex: 1;

              h3 {
                margin: 0;
                font-size: 18px;
                color: var(--el-text-color-primary);
              }

              .preview-version {
                margin: 4px 0 0 0;
                font-size: 14px;
                color: var(--el-text-color-secondary);
              }
            }
          }

          .preview-description {
            margin-bottom: 12px;
            color: var(--el-text-color-regular);
            line-height: 1.5;
          }

          .preview-meta {
            display: flex;
            gap: 16px;
            font-size: 14px;
            color: var(--el-text-color-secondary);
          }
        }
      }
    }
  }

  .progress-container {
    text-align: center;

    .progress-text {
      margin-top: 8px;
      font-size: 14px;
      color: var(--el-text-color-secondary);
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .plugin-upload {
    padding: 0 16px;

    .upload-container {
      .upload-area {
        padding: 20px;
      }

      .form-card {
        .preview-section {
          padding: 16px;

          .preview-card {
            .preview-header {
              flex-direction: column;
              align-items: flex-start;

              .preview-icon {
                margin-bottom: 8px;
              }
            }

            .preview-meta {
              flex-direction: column;
              gap: 8px;
            }
          }
        }
      }
    }
  }
}
</style>