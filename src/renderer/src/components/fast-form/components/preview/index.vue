<template>
  <el-drawer v-model="visible" title="表单预览" size="800px" direction="rtl" class="preview-drawer">
    <div class="preview-container">
      <div class="preview-content">
        <div v-if="!configString" class="empty-state">
          <el-empty description="暂无配置，请先配置表单字段" />
        </div>
        <div v-else class="form-preview">
          <div class="preview-form">
            <AnalysisComponent v-model="formData" :typeObj="typeObj" :disabled="false" />
          </div>
        </div>
      </div>

      <!-- 表单数据预览 -->
      <div class="data-preview">
        <div class="data-header">
          <h4>表单数据</h4>
          <el-button size="small" @click="clearFormData">清空数据</el-button>
        </div>
        <div class="data-content">
          <pre class="data-json">{{ JSON.stringify(formData, null, 2) }}</pre>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="close" size="large">
          <el-icon>
            <Close />
          </el-icon>
          关闭
        </el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue';
import { Close } from '@element-plus/icons-vue';
import AnalysisComponent from '../../renderer/analysis/index.vue';
import TypeParser from '../../utils/analysis';

// 响应式数据
const visible = ref(false);
const configString = ref('');
const formData = ref<any>({});
const typeObj = ref<any>({});

// 方法
const open = async (config?: string) => {
  // 先重置所有数据，确保没有缓存
  configString.value = '';
  typeObj.value = {};
  formData.value = {};

  // 显示弹窗
  visible.value = true;
  await nextTick();
  configString.value = config || '';

  if (config && config.trim()) {
    try {
      const parsedTypeObj = TypeParser.parseType(config);
      const initialFormData = TypeParser.typeChange(parsedTypeObj);
      console.log('parsedTypeObj', parsedTypeObj,initialFormData);
      typeObj.value = parsedTypeObj;
      formData.value = initialFormData;
    } catch (error) {
      console.error('解析配置失败:', error);
      typeObj.value = {};
      formData.value = {};
    }
  } else {
    typeObj.value = {};
    formData.value = {};
  }
};

const close = () => {
  visible.value = false;
  // 立即重置数据，避免下次打开时显示旧数据
  configString.value = '';
  typeObj.value = {};
  formData.value = {};
};

const clearFormData = () => {
  if (configString.value) {
    try {
      const parsedTypeObj = TypeParser.parseType(configString.value);
      formData.value = TypeParser.typeChange(parsedTypeObj);
    } catch (error) {
      formData.value = {};
    }
  } else {
    formData.value = {};
  }
};

// 暴露方法
defineExpose({
  open,
});
</script>

<style scoped>
/* 预览抽屉样式 */
.preview-drawer {
  :deep(.el-drawer__header) {
    padding: 20px 24px 16px;
    border-bottom: 1px solid #ebeef5;
    background: linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%);
  }

  :deep(.el-drawer__title) {
    font-size: 18px;
    font-weight: 600;
    color: #303133;
  }

  :deep(.el-drawer__body) {
    padding: 20px 24px;
    overflow: hidden;
    background: #fafbfc;
  }

  :deep(.el-drawer__footer) {
    padding: 16px 24px 20px;
    border-top: 1px solid #ebeef5;
    background: linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%);
  }

  .dialog-footer {
    display: flex;
    justify-content: center;
    gap: 12px;
  }

  .dialog-footer .el-button {
    min-width: 100px;
    font-weight: 500;
    border-radius: 6px;
    transition: all 0.3s ease;
  }

  .dialog-footer .el-button:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }

  .dialog-footer .el-button .el-icon {
    margin-right: 6px;
  }
}

/* 预览容器 */
.preview-container {
  display: flex;
  gap: 24px;
  height: 100%;
}

.preview-content {
  flex: 1;
  overflow-y: auto;
  padding-right: 12px;
}

.data-preview {
  width: 300px;
  flex-shrink: 0;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%);
  display: flex;
  flex-direction: column;
}

.data-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #ebeef5;
  background: linear-gradient(135deg, #f0f2f5 0%, #e8eaed 100%);
  border-radius: 8px 8px 0 0;
}

.data-header h4 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.data-content {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
}

.data-json {
  font-family: 'Courier New', 'Monaco', 'Menlo', monospace;
  font-size: 12px;
  line-height: 1.5;
  color: #606266;
  background: rgba(255, 255, 255, 0.8);
  padding: 12px;
  border-radius: 6px;
  border: 1px solid #e4e7ed;
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
}

/* 表单预览 */
.form-preview {
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: white;
  padding: 20px;
}

.empty-state {
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.form-field {
  margin-bottom: 16px;
}

.form-field:last-child {
  margin-bottom: 0;
}

.field-wrapper {
  width: 100%;
}

.field-label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #606266;
  font-size: 14px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .preview-drawer {
    :deep(.el-drawer) {
      width: 95% !important;
    }
  }

  .preview-drawer :deep(.el-drawer__body) {
    padding: 16px;
  }

  .preview-container {
    flex-direction: column;
    gap: 16px;
  }

  .data-preview {
    width: 100%;
  }

  .data-header {
    flex-direction: column;
    gap: 8px;
    align-items: stretch;
  }

  .object-property {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }

  .property-label {
    min-width: auto;
  }

  .array-item {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }

  .array-item-content {
    justify-content: center;
  }
}
</style>
