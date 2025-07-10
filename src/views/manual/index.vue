<template>
  <div class="manual-container">
    <el-tabs v-model="activeTab" type="card" class="manual-tabs" @tab-change="handleTabChange">
      <el-tab-pane 
        v-for="file in pdfFiles" 
        :key="file.key"
        :label="file.title" 
        :name="file.key"
      >
        <div class="pdf-container">
          <div class="pdf-header">
            <h3>{{ file.title }}说明</h3>
            <div class="pdf-controls">
              <el-button-group>
                <el-button 
                  @click="zoomOut"
                  icon="ZoomOut"
                  :disabled="scale <= 0.5"
                >
                  缩小
                </el-button>
                <el-button @click="resetZoom">
                  {{ Math.round(scale * 100) }}%
                </el-button>
                <el-button 
                  @click="zoomIn"
                  icon="ZoomIn"
                  :disabled="scale >= 3"
                >
                  放大
                </el-button>
              </el-button-group>
              <el-button 
                type="primary" 
                @click="downloadPdf(file)"
                icon="Download"
                style="margin-left: 10px;"
              >
                下载PDF
              </el-button>
            </div>
          </div>
          
          <!-- <div class="pdf-info" v-if="pages && pages > 0">
            <span class="page-count">
              共 {{ pages }} 页
            </span>
          </div> -->
          
          <div class="pdf-viewer">
            <div v-if="isLoading" class="pdf-loading">
              <el-icon class="is-loading"><Loading /></el-icon>
              <span>正在加载PDF文件...</span>
            </div>
            <div v-else-if="loadError" class="pdf-error">
              <el-icon><WarningFilled /></el-icon>
              <span>PDF文件加载失败，请稍后重试</span>
              <el-button 
                type="primary" 
                @click="downloadPdf(currentPdfFile)"
                style="margin-top: 10px;"
              >
                直接下载
              </el-button>
            </div>
            <div v-else-if="pdf && pages && pages > 0" class="pdf-content">
              <div class="pdf-wrapper" ref="pdfWrapper">
                <div 
                  v-for="pageNum in pages" 
                  :key="pageNum"
                  class="pdf-page-container"
                >
                  <VuePDF 
                    v-if="!isLoading && !loadError"
                    :pdf="pdf" 
                    :page="pageNum"
                    :scale="scale"
                    text-layer
                    annotation-layer
                    class="pdf-page"
                  />
                  <div class="page-number">第 {{ pageNum }} 页</div>
                </div>
              </div>
            </div>
            <div v-else class="pdf-error">
              <el-icon><WarningFilled /></el-icon>
              <span>暂无PDF内容</span>
            </div>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { VuePDF, usePDF } from '@tato30/vue-pdf'
import { Loading, WarningFilled } from '@element-plus/icons-vue'
import '@tato30/vue-pdf/style.css'

/**
 * 当前激活的标签页
 */
const activeTab = ref('project')

/**
 * 获取PDF文件URL
 * @param fileName PDF文件名
 * @returns PDF文件的完整URL
 */
const getPdfUrl = (fileName: string): string => {
  return new URL(`../../assets/pdf/${fileName}`, import.meta.url).href
}

/**
 * PDF文件配置
 */
const pdfFiles = [
  {
    key: 'project',
    title: '项目使用',
    filename: '项目的使用.pdf',
    path: getPdfUrl('项目的使用.pdf')
  },
  {
    key: 'template',
    title: '模板使用',
    filename: '模板的使用.pdf',
    path: getPdfUrl('模板的使用.pdf')
  },
  {
    key: 'server',
    title: '服务器连接管理',
    filename: '服务器连接管理使用.pdf',
    path: getPdfUrl('服务器连接管理使用.pdf')
  }
]

/**
 * 获取当前激活的PDF文件
 */
const currentPdfFile = computed(() => {
  return pdfFiles.find(file => file.key === activeTab.value)
})

/**
 * PDF加载状态
 */
const isLoading = ref(true)
const loadError = ref(false)

/**
 * 使用PDF.js加载当前PDF文件
 */
const { pdf, pages } = usePDF(
  computed(() => currentPdfFile.value?.path || ''),
  {
    onProgress: (progressData: any) => {
      if (progressData.loaded = progressData.total) {
        console.log('PDF加载成功')
        loadError.value = false
        isLoading.value = false
      }
    },
    onError: (error: any) => {
      console.error('PDF加载错误:', error)
      loadError.value = true
      isLoading.value = false
    }
  }
)

/**
 * 监听PDF加载状态
 */
watch([pdf, pages], ([newPdf, newPages]) => {
  if (newPdf && newPages && newPages > 0) {
    isLoading.value = false
    loadError.value = false
  }
}, { immediate: true })

/**
 * 缩放比例
 */
const scale = ref(2)

/**
 * 放大
 */
const zoomIn = () => {
  if (scale.value < 3) {
    scale.value += 0.2
  }
}

/**
 * 缩小
 */
const zoomOut = () => {
  if (scale.value > 0.5) {
    scale.value -= 0.2
  }
}

/**
 * 重置缩放
 */
const resetZoom = () => {
  scale.value = 1.2
}

/**
 * 下载PDF文件
 * @param file PDF文件配置对象
 */
const downloadPdf = (file: any) => {
  const link = document.createElement('a')
  link.href = file.path
  link.download = file.filename
  link.click()
}

/**
 * 切换标签页时重置状态
 */
const handleTabChange = () => {
  scale.value = 2
  isLoading.value = true
  loadError.value = false
}

/**
 * 监听当前PDF文件变化
 */
watch(currentPdfFile, (newFile) => {
  if (newFile?.path) {
    isLoading.value = true
    loadError.value = false
  }
}, { immediate: true })

/**
 * 组件挂载时初始化
 */
onMounted(() => {
  isLoading.value = true
  loadError.value = false
})
</script>

<style scoped>
.manual-container {
  /* padding: 20px; */
  background-color: #f5f5f5;
  /* min-height: 100vh; */
  height:100%
}

.manual-tabs {
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.pdf-container {
  /* height:calc(100vh - 200px); */
  overflow: auto;
  padding: 0;
}

.pdf-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background-color: #fafafa;
  border-bottom: 1px solid #e4e7ed;
}

.pdf-header h3 {
  margin: 0;
  color: #303133;
  font-size: 18px;
  font-weight: 500;
}

.pdf-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

.pdf-info {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 15px 20px;
  background-color: #f8f9fa;
  border-bottom: 1px solid #e4e7ed;
}

.page-count {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.pdf-viewer {
  position: relative;
  background-color: #f8f9fa;
  border-radius: 0 0 10px 10px;
  /* overflow: hidden;
  
  min-height: calc(100vh - 400px); */
  height: calc(100vh - 260px);
  overflow: auto;
}

.pdf-loading,
.pdf-error {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: calc(100vh - 400px);
  color: #606266;
  font-size: 16px;
  gap: 10px;
}

.pdf-loading .el-icon {
  font-size: 32px;
  color: #409eff;
}

.pdf-error .el-icon {
  font-size: 32px;
  color: #f56c6c;
}

.pdf-content {
  padding: 20px;
  background-color: #e5e5e5;
  min-height: calc(100vh - 400px);
}

.pdf-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.pdf-page-container {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.pdf-page {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  border-radius: 4px;
  background-color: white;
  margin-bottom: 10px;
}

.page-number {
  font-size: 12px;
  color: #909399;
  background-color: rgba(255, 255, 255, 0.9);
  padding: 4px 8px;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .manual-container {
    padding: 10px;
  }
  
  .pdf-header {
    flex-direction: column;
    gap: 15px;
    text-align: center;
  }
  
  .pdf-controls {
    flex-direction: column;
    width: 100%;
  }
  
  .pdf-navigation {
    flex-direction: column;
    gap: 10px;
  }
  
  /* .pdf-viewer,
  .pdf-loading,
  .pdf-error,
  .pdf-content {
    min-height: calc(100vh - 500px);
  } */
}

/* 标签页样式优化 */
:deep(.el-tabs__header) {
  margin: 0;
  background-color: #f5f7fa;
}


</style>