<template>
    <el-dialog v-model="visible" title="类型解析" width="1000px" append-to-body :close-on-click-modal="false" class="analysis-dialog">
        <div class="analysis-container">
            <div class="left-panel">
                <div class="input-section">
                    <div class="section-header">
                        <h3>输入数据</h3>
                        <el-button size="small" @click="clearInput">清空</el-button>
                    </div>
                    <div class="input-content">
                        <el-input v-model="inputData" type="textarea" :rows="15" placeholder="请输入JSON数据或其他格式数据" class="input-textarea" />
                    </div>
                </div>
            </div>

            <div class="right-panel">
                <div class="output-section">
                    <div class="section-header">
                        <h3>解析结果</h3>
                        <div class="header-actions">
                            <el-button size="small" @click="analyzeData" type="primary" :loading="analyzing"> 解析 </el-button>
                            <el-button size="small" @click="copyResult" :disabled="!analysisResult"> 复制 </el-button>
                        </div>
                    </div>
                    <div class="output-content">
                        <div v-if="!analysisResult" class="empty-result">
                            <el-empty description="暂无解析结果，请输入数据并点击解析" />
                        </div>
                        <div v-else class="result-content">
                            <div class="result-text">{{ analysisResult }}</div>
                        </div>
                    </div>
                </div>

                <!-- 预览区域 -->
                <div class="preview-section">
                    <div class="section-header">
                        <h3>表单预览</h3>
                    </div>
                    <div class="preview-content">
                        <div v-if="!analysisResult" class="empty-preview">
                            <div class="empty-text">暂无预览</div>
                        </div>
                        <div v-else class="form-preview">
                            <AnalysisComponent v-model="previewData" :typeObj="parsedType" :disabled="false" />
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
                <el-button type="primary" @click="confirm" size="large" :disabled="!analysisResult">
                    <el-icon>
                        <Check />
                    </el-icon>
                    确认使用
                </el-button>
            </div>
        </template>
    </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { Close, Check } from '@element-plus/icons-vue';
import AnalysisComponent from '../../renderer/analysis/index.vue';
import { analyzeDataType } from '../../utils/analysis';

// 响应式数据
const visible = ref(false);
const inputData = ref('');
const analysisResult = ref('');
const analyzing = ref(false);
const previewData = ref<any>({});
const parsedType = ref<any>({});

// 方法
const open = () => {
    visible.value = true;
    inputData.value = '';
    analysisResult.value = '';
    previewData.value = {};
    parsedType.value = {};
};

const close = () => {
    visible.value = false;
    inputData.value = '';
    analysisResult.value = '';
    previewData.value = {};
    parsedType.value = {};
};

const confirm = () => {
    if (analysisResult.value) {
        emit('close', analysisResult.value);
        close();
    }
};

const clearInput = () => {
    inputData.value = '';
};

const copyResult = async () => {
    if (analysisResult.value) {
        try {
            // 优先使用现代 Clipboard API
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(analysisResult.value);
                ElMessage.success('复制成功');
            } else {
                // 降级方案：使用传统方法
                fallbackCopyTextToClipboard(analysisResult.value);
            }
        } catch (error) {
            // 如果现代 API 失败，尝试降级方案
            try {
                fallbackCopyTextToClipboard(analysisResult.value);
            } catch (fallbackError) {
                ElMessage.error('复制失败，请手动复制');
            }
        }
    }
};

// 降级复制方案
const fallbackCopyTextToClipboard = (text: string) => {
    const textArea = document.createElement('textarea');
    textArea.value = text;

    // 避免滚动到底部
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';

    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    try {
        const successful = document.execCommand('copy');
        if (successful) {
            ElMessage.success('复制成功');
        } else {
            throw new Error('execCommand failed');
        }
    } catch (err) {
        throw new Error('Fallback copy failed');
    } finally {
        document.body.removeChild(textArea);
    }
};

const analyzeData = () => {
    if (!inputData.value.trim()) {
        ElMessage.warning('请输入要解析的数据');
        return;
    }

    analyzing.value = true;

    try {
        const result = analyzeDataType(inputData.value);
        analysisResult.value = result.configString;
        parsedType.value = result.typeObj;
        previewData.value = result.sampleData;
        ElMessage.success('解析成功');
    } catch (error) {
        console.error('解析失败:', error);
        ElMessage.error('解析失败，请检查输入数据格式');
    } finally {
        analyzing.value = false;
    }
};

// Emits
interface Emits {
    close: [config?: string];
}

const emit = defineEmits<Emits>();

// 暴露方法
defineExpose({
    open,
});
</script>

<style scoped>
/* 类型解析弹窗样式 */
.analysis-dialog {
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

/* 分析容器 */
.analysis-container {
    display: flex;
    gap: 24px;
    height: 100%;
    max-height: calc(73vh - 40px);
}

.left-panel {
    width: 400px;
    flex-shrink: 0;
}

.right-panel {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

/* 输入区域 */
.input-section {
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
    content: '📝';
    font-size: 18px;
}

.header-actions {
    display: flex;
    gap: 8px;
}

.input-content {
    flex: 1;
    padding: 20px;
    overflow: hidden;
}

.input-textarea {
    height: 100%;
}

.input-textarea :deep(.el-textarea__inner) {
    height: 100%;
    border-radius: 6px;
    font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
    font-size: 13px;
    line-height: 1.5;
    resize: none;
}

/* 输出区域 */
.output-section {
    flex: 1;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    background: linear-gradient(135deg, #fafbfc 0%, #f5f7fa 100%);
    display: flex;
    flex-direction: column;
}

.output-content {
    flex: 1;
    padding: 20px;
    overflow-y: auto;
}

.empty-result {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
}

.result-content {
    height: 100%;
}

.result-text {
    font-family: 'Courier New', 'Monaco', 'Menlo', monospace;
    font-size: 13px;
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

/* 预览区域 */
.preview-section {
    flex: 1;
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

.empty-preview {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
}

.empty-text {
    color: #909399;
    font-size: 14px;
}

.form-preview {
    border: 1px solid #ebeef5;
    border-radius: 6px;
    padding: 16px;
    background: rgba(255, 255, 255, 0.8);
}

/* 响应式设计 */
@media (max-width: 768px) {
    .analysis-dialog {
        width: 95% !important;
        margin: 0 auto;
    }

    .analysis-dialog :deep(.el-dialog__body) {
        padding: 16px;
        max-height: 60vh;
    }

    .analysis-container {
        flex-direction: column;
        gap: 16px;
    }

    .left-panel {
        width: 100%;
    }

    .right-panel {
        gap: 12px;
    }

    .section-header {
        flex-direction: column;
        gap: 8px;
        align-items: stretch;
    }

    .header-actions {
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
