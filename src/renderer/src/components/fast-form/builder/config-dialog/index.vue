<template>
  <el-dialog v-model="visible" title="可视化配置" width="1200px" append-to-body :close-on-click-modal="false"
    class="visual-config-dialog">
    <div class="visual-config-container">
      <div class="left-panel">
        <div class="fields-section">
          <div class="section-header">
            <h3>字段列表</h3>
            <el-button type="primary" @click="addField" :icon="Plus">
              添加字段
            </el-button>
          </div>
          <div class="fields-list">
            <div v-if="fields.length === 0" class="empty-state">
              <el-empty description="暂无字段，点击添加字段开始配置" />
            </div>
            <div v-else class="field-items">
              <div v-for="(field, index) in fields" :key="index" class="field-item">
                <div class="field-info">
                  <div class="field-name">{{ field.key || `字段${index + 1}` }}</div>
                  <div class="field-type">{{ getFieldTypeDisplay(field) }}</div>
                </div>
                <div class="field-actions">
                  <el-button size="small" @click="editField(index)" :icon="Edit">
                    编辑
                  </el-button>
                  <el-button size="small" type="danger" @click="deleteField(index)" :icon="Delete">
                    删除
                  </el-button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="right-panel">
        <div class="preview-section">
          <div class="section-header">
            <h3>配置预览</h3>
          </div>
          <div class="preview-content">
            <div class="config-preview">
              <div class="config-label">生成的配置字符串:</div>
              <div class="config-text">{{ previewText }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="close" size="large">
          <el-icon>
            <Close />
          </el-icon>
          取消
        </el-button>
        <el-button type="primary" @click="confirm" size="large">
          <el-icon>
            <Check />
          </el-icon>
          确认配置
        </el-button>
      </div>
    </template>

    <!-- 字段编辑弹窗 -->
    <FieldEditDialog
      v-model="editDialogVisible"
      @save="handleFieldSave"
      ref="fieldEditDialogRef"
    />
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Edit, Delete, Close, Check } from '@element-plus/icons-vue'
import FieldEditDialog from './FieldEditDialog.vue'
import type { FieldConfig } from '../../utils/types'
import { parseConfigString, generateConfigString, getFieldTypeDisplay } from '../../utils'

// 响应式数据
const visible = ref(false)
const editDialogVisible = ref(false)
const fields = ref<FieldConfig[]>([])
const fieldEditDialogRef = ref<InstanceType<typeof FieldEditDialog>>()

// 计算属性
const previewText = computed(() => {
  return generateConfigString(fields.value)
})

// 方法
const open = (config?: string) => {
  visible.value = true
  if (config) {
    fields.value = parseInitialConfig(config)
  } else {
    fields.value = []
  }
}

const close = () => {
  visible.value = false
  fields.value = []
}

const confirm = () => {
  const config = generateConfigString(fields.value)
  emit('close', config)
  close()
}

// 解析初始配置
const parseInitialConfig = (config: string): FieldConfig[] => {
  if (!config || config.trim() === '') {
    return []
  }

  try {
    return parseConfigString(config)
  } catch (error) {
    console.error('解析配置失败:', error)
    ElMessage.error('配置格式错误，请检查配置字符串')
    return []
  }
}

// 添加字段
const addField = () => {
  editDialogVisible.value = true
  fieldEditDialogRef.value?.open()
}

// 编辑字段
const editField = (index: number) => {
  const field = fields.value[index]
  editDialogVisible.value = true
  fieldEditDialogRef.value?.open(field, index)
}

// 删除字段
const deleteField = (index: number) => {
  fields.value.splice(index, 1)
}

// 处理字段保存
const handleFieldSave = (fieldData: { field: FieldConfig; index: number }) => {
  if (fieldData.index >= 0) {
    // 编辑现有字段
    fields.value[fieldData.index] = { ...fieldData.field }
  } else {
    // 添加新字段
    fields.value.push({ ...fieldData.field })
  }
}

// Emits
interface Emits {
  'close': [config?: string]
}

const emit = defineEmits<Emits>()

// 暴露方法
defineExpose({
  open
})
</script>

<style scoped>
/* 可视化配置弹窗样式 */
.visual-config-dialog {
  :deep(.el-dialog__header) {
    padding: 20px 24px 16px;
    border-bottom: 1px solid #ebeef5;
    background: linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%);
  }

  :deep(.el-dialog__title) {
    font-size: 18px;
    font-weight: 600;
    color: #303133;
  }

  :deep(.el-dialog__body) {
    padding: 20px 24px;
    max-height: 75vh;
    overflow: hidden;
    background: #fafbfc;
  }

  :deep(.el-dialog__footer) {
    padding: 16px 24px 20px;
    border-top: 1px solid #ebeef5;
    background: linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%);
  }

  .dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
  }

  .dialog-footer .el-button {
    min-width: 120px;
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

/* 左右布局容器 */
.visual-config-container {
  display: flex;
  gap: 24px;
  height: 100%;
  max-height: calc(73vh - 40px);
}

.left-panel {
  flex: 1;
  overflow-y: auto;
  padding-right: 12px;
}

.right-panel {
  width: 400px;
  flex-shrink: 0;
}

/* 字段列表区域 */
.fields-section {
  height: 100%;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%);
  display: flex;
  flex-direction: column;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #ebeef5;
  background: linear-gradient(135deg, #f0f2f5 0%, #e8eaed 100%);
  border-radius: 8px 8px 0 0;
}

.section-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-header h3::before {
  content: '📋';
  font-size: 18px;
}

.fields-list {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}

.empty-state {
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.field-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.field-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.8);
  transition: all 0.3s ease;
}

.field-item:hover {
  border-color: #c6e2ff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
  transform: translateY(-1px);
}

.field-info {
  flex: 1;
}

.field-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
}

.field-type {
  font-size: 12px;
  color: #909399;
  font-family: 'Courier New', 'Monaco', 'Menlo', monospace;
}

.field-actions {
  display: flex;
  gap: 8px;
}

/* 预览区域 */
.preview-section {
  height: 100%;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  background: linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%);
  display: flex;
  flex-direction: column;
}

.preview-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}

.config-preview .config-label {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.config-preview .config-label::before {
  content: '⚙️';
  font-size: 16px;
}

.config-preview .config-text {
  font-family: 'Courier New', 'Monaco', 'Menlo', monospace;
  font-size: 12px;
  padding: 16px;
  border-radius: 6px;
  white-space: pre-wrap;
  word-break: break-all;
  border: 1px solid #e4e7ed;
  line-height: 1.6;
  background: rgba(255, 255, 255, 0.8);
  color: #606266;
  min-height: 200px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .visual-config-dialog {
    width: 95% !important;
    margin: 0 auto;
  }

  .visual-config-dialog :deep(.el-dialog__body) {
    padding: 16px;
    max-height: 60vh;
  }

  .visual-config-container {
    flex-direction: column;
    gap: 16px;
  }

  .right-panel {
    width: 100%;
  }

  .section-header {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }

  .field-item {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }

  .field-actions {
    justify-content: center;
  }

  .dialog-footer {
    flex-direction: column;
    gap: 8px;
  }

  .dialog-footer .el-button {
    width: 100%;
  }
}
</style>