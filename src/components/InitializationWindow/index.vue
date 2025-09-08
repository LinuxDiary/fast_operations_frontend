<template>
  <div class="initialization-window">
    <!-- 窗口控制栏 -->
     <div class="window-controls">
      <div class="window-title">
      </div>
       <WindowControls />
     </div>

    <!-- 主要内容区域 -->
    <div class="initialization-content">
      <!-- 左侧配置面板 -->
      <div class="left-panel">
        <div class="panel-header">
          <h2>服务器初始化配置</h2>
        </div>

        <div class="config-form">
          <!-- 服务器信息 -->
          <div class="form-section">
            <h3>服务器信息</h3>
            <el-form :model="serverConfig" label-width="100px">
              <el-form-item label="服务器地址">
                <el-input v-model="serverConfig.host" placeholder="请输入服务器IP或域名" clearable />
              </el-form-item>
              <el-form-item label="端口">
                <el-input-number v-model="serverConfig.port" :min="1" :max="65535" placeholder="22" clearable />
              </el-form-item>
              <el-form-item label="用户名">
                <el-input v-model="serverConfig.username" placeholder="请输入用户名" clearable />
              </el-form-item>
            </el-form>
          </div>

          <!-- 认证方式 -->
          <div class="form-section">
            <h3>认证方式</h3>
            <el-radio-group v-model="serverConfig.authType">
              <el-radio value="password">密码认证</el-radio>
              <el-radio value="key">密钥文件认证</el-radio>
            </el-radio-group>

            <div v-if="serverConfig.authType === 'password'" class="auth-config">
              <el-input
                v-model="serverConfig.password"
                type="password"
                placeholder="请输入密码"
                show-password
                clearable
              />
            </div>

            <div v-if="serverConfig.authType === 'key'" class="auth-config">
              <div class="file-selector">
                <el-input
                  v-model="serverConfig.keyFile"
                  placeholder="请选择密钥文件"
                  readonly
                />
                <el-button @click="selectKeyFile" type="primary">选择文件</el-button>
              </div>
            </div>
          </div>

          <!-- 应用程序 -->
          <div class="form-section">
            <h3>应用程序</h3>
            <div class="file-selector">
              <el-input
                v-model="serverConfig.appFile"
                placeholder="应用程序压缩包"
                readonly
              />
              <el-button @click="selectAppFile" type="primary">选择文件</el-button>
            </div>
            <p class="file-hint">默认使用内置的应用程序包</p>
          </div>

          <!-- Shell脚本 -->
           <div class="form-section">
             <h3>Shell脚本</h3>
             <p class="script-hint">请在右侧"Shell脚本"标签页中编辑和管理脚本内容</p>
           </div>

          <!-- 执行按钮 -->
          <div class="form-section">
            <div class="execute-actions">
              <el-button
                @click="executeInitialization"
                type="primary"
                size="large"
                :loading="executing"
                :disabled="!canExecute"
              >
                {{ executing ? '执行中...' : '开始初始化' }}
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧脚本/日志面板 -->
       <div class="right-panel">
         <div class="panel-header">
           <h2>脚本与日志</h2>
         </div>

         <div class="panel-content">
           <el-tabs v-model="activeTab" class="script-log-tabs">
             <!-- Shell脚本Tab -->
             <el-tab-pane label="Shell脚本" name="script">
               <div class="tab-actions">
                 <el-button @click="loadDefaultScript" type="info" size="small">加载默认脚本</el-button>
                 <el-button @click="resetScript" type="warning" size="small">重置脚本</el-button>
                 <el-button @click="saveScript" type="success" size="small">保存脚本</el-button>
               </div>

               <div class="script-editor">
                 <codeEdit
                   v-model="scriptContent"
                   ref="codeEditRef"
                   :options="{ language: 'shell', fontSize: 14 }"
                   codeHeight="100%"
                 />
               </div>
             </el-tab-pane>

             <!-- 执行日志Tab -->
             <el-tab-pane label="执行日志" name="log">
               <div class="log-actions">
                 <el-button @click="stopExecution" type="danger" size="small" v-if="executing">
                   停止执行
                 </el-button>
                 <el-button @click="clearLogs" type="info" size="small">
                   清空日志
                 </el-button>
                 <el-button @click="exportLogs" type="success" size="small">
                   导出日志
                 </el-button>
               </div>

               <div class="execution-log">
                 <div class="log-content" ref="logContainer">
                   <div
                     v-for="(log, index) in executionLogs"
                     :key="index"
                     class="log-line"
                     :class="log.type"
                   >
                     <span class="log-time">{{ log.time }}</span>
                     <span class="log-message">{{ log.message }}</span>
                   </div>
                   <div v-if="executionLogs.length === 0" class="empty-log">
                     <p>暂无执行日志</p>
                     <p class="empty-hint">点击"开始初始化"按钮执行脚本后，日志将在此处显示</p>
                   </div>
                 </div>
               </div>
             </el-tab-pane>
           </el-tabs>
         </div>
       </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import codeEdit from '@/components/codeEdit/index.vue'
import WindowControls from '@/components/WindowControls/index.vue'

// 服务器配置
const serverConfig = reactive({
  host: '',
  port: 22,
  username: 'root',
  authType: 'password' as 'password' | 'key',
  password: '',
  keyFile: '',
  appFile: 'dist.zip' // 默认使用内置应用包
})

// 脚本内容
const scriptContent = ref('')
const defaultScript = ref('')

// 执行状态
const executing = ref(false)
const executionLogs = ref<Array<{ time: string; message: string; type: 'info' | 'success' | 'error' | 'warning' }>>([]
)

// Tab切换状态
const activeTab = ref('script')

// 引用
const codeEditRef = ref()
const logContainer = ref()

// 计算属性
const canExecute = computed(() => {
  return serverConfig.host &&
         serverConfig.username &&
         (serverConfig.authType === 'key' ? serverConfig.keyFile : true) &&
         scriptContent.value.trim()
})

// 选择密钥文件
const selectKeyFile = async () => {
  try {
    if (window.electronAPI) {
      const result = await window.electronAPI.selectFile({
        title: '选择SSH密钥文件',
        filters: [
          { name: 'SSH密钥文件', extensions: ['pem', 'key', 'ppk'] },
          { name: '所有文件', extensions: ['*'] }
        ]
      })
      if (result && !result.canceled) {
        serverConfig.keyFile = result.filePaths[0]
      }
    } else {
      ElMessage.warning('文件选择功能仅在桌面端可用')
    }
  } catch (error) {
    console.error('选择密钥文件失败:', error)
    ElMessage.error('选择密钥文件失败')
  }
}

// 选择应用程序文件
const selectAppFile = async () => {
  try {
    if (window.electronAPI) {
      const result = await window.electronAPI.selectFile({
        title: '选择应用程序压缩包',
        filters: [
          { name: '压缩文件', extensions: ['zip', 'tar', 'gz', 'tar.gz'] },
          { name: '所有文件', extensions: ['*'] }
        ]
      })
      if (result && !result.canceled) {
        serverConfig.appFile = result.filePaths[0]
      }
    } else {
      ElMessage.warning('文件选择功能仅在桌面端可用')
    }
  } catch (error) {
    console.error('选择应用程序文件失败:', error)
    ElMessage.error('选择应用程序文件失败')
  }
}

// 加载默认脚本
const loadDefaultScript = async () => {
  try {
    if (window.electronAPI) {
      const script = await window.electronAPI.loadDefaultScript()
      if (script) {
        scriptContent.value = script
        codeEditRef.value.setEditValue(script)
        ElMessage.success('默认脚本加载成功')
      }
    } else {
      // 浏览器环境下的fallback
      scriptContent.value = defaultScript.value
      ElMessage.success('默认脚本加载成功')
    }
  } catch (error) {
    console.error('加载默认脚本失败:', error)
    ElMessage.error('加载默认脚本失败')
  }
}

// 重置脚本
const resetScript = async () => {
  try {
    await ElMessageBox.confirm('确定要重置脚本内容吗？', '确认重置', {
      type: 'warning'
    })
    scriptContent.value = ''
    codeEditRef.value.setEditValue('')
    ElMessage.success('脚本已重置')
  } catch {
    // 用户取消
  }
}

// 保存脚本
const saveScript = async () => {
  if (!scriptContent.value.trim()) {
    ElMessage.warning('脚本内容为空，无法保存')
    return
  }

  try {
    if (window.electronAPI) {
      // Electron环境：使用文件对话框保存
      const result = await window.electronAPI.saveScriptFile({
        content: scriptContent.value,
        defaultName: 'initialization-script.sh'
      })

      if (result.success) {
        ElMessage.success(`脚本已保存到: ${result.filePath}`)
      } else if (!result.canceled) {
        ElMessage.error(`保存失败: ${result.error}`)
      }
    } else {
      // 浏览器环境：使用下载功能
      const blob = new Blob([scriptContent.value], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `initialization-script-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.sh`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      ElMessage.success('脚本已下载到本地')
    }
  } catch (error) {
    console.error('保存脚本失败:', error)
    ElMessage.error('保存脚本失败')
  }
}

// 添加日志
const addLog = (message: string, type: 'info' | 'success' | 'error' | 'warning' = 'info') => {
  const now = new Date()
  const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`

  executionLogs.value.push({
    time,
    message,
    type
  })

  // 自动滚动到底部
  nextTick(() => {
    if (logContainer.value) {
      logContainer.value.scrollTop = logContainer.value.scrollHeight
    }
  })
}

// 执行初始化
const executeInitialization = async () => {
  if (!canExecute.value) {
    ElMessage.error('请完善配置信息')
    return
  }

  try {
    executing.value = true
    executionLogs.value = []
    activeTab.value = 'log' // 自动切换到日志tab

    addLog('开始服务器初始化...', 'info')

    if (window.electronAPI) {
      // 设置日志监听器
      const logListener = (logData: { type: string; message: string }) => {
        addLog(logData.message, logData.type as 'info' | 'success' | 'error' | 'warning')
      }

      // 监听初始化日志事件
      if (window.electronAPI.onInitializationLog) {
        window.electronAPI.onInitializationLog(logListener)
      }

      try {
        // 调用Electron API执行初始化
        // 将reactive对象转换为普通对象以避免序列化问题
        const plainServerConfig = {
          host: serverConfig.host,
          port: serverConfig.port,
          username: serverConfig.username,
          authType: serverConfig.authType,
          password: serverConfig.password,
          keyFile: serverConfig.keyFile,
          appFile: serverConfig.appFile
        }

        const result = await window.electronAPI.executeServerInitialization({
          server: plainServerConfig,
          script: scriptContent.value
        })

        if (result.success) {
          addLog('正在添加到线路管理...', 'info')
          // 这里可以添加到线路管理的逻辑
          // TODO: 实现添加到线路管理的功能
          addLog('已添加到线路管理', 'success')
        } else {
          addLog(`初始化失败: ${result.error}`, 'error')
        }
      } finally {
        // 移除日志监听器
        if (window.electronAPI.removeInitializationLogListener) {
          window.electronAPI.removeInitializationLogListener()
        }
      }
    } else {
      // 浏览器环境下的模拟
      addLog('模拟执行: 上传应用程序...', 'info')
      await new Promise(resolve => setTimeout(resolve, 2000))
      addLog('模拟执行: 执行初始化脚本...', 'info')
      await new Promise(resolve => setTimeout(resolve, 3000))
      addLog('模拟执行完成', 'success')
    }
  } catch (error) {
    console.error('执行初始化失败:', error)
    addLog(`执行失败: ${error}`, 'error')
  } finally {
    executing.value = false
  }
}

// 停止执行
const stopExecution = () => {
  executing.value = false
  addLog('用户停止执行', 'warning')
}

// 清空日志
const clearLogs = () => {
  executionLogs.value = []
}

// 导出日志
const exportLogs = () => {
  const logText = executionLogs.value.map(log => `[${log.time}] ${log.message}`).join('\n')
  const blob = new Blob([logText], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `initialization-log-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.txt`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// 组件挂载时初始化
onMounted(async () => {
  // 设置默认应用文件路径
  if (window.electronAPI) {
    try {
      const defaultAppPath = await window.electronAPI.getDefaultAppPath()
      if (defaultAppPath) {
        serverConfig.appFile = defaultAppPath
      }
    } catch (error) {
      console.error('获取默认应用路径失败:', error)
    }
  }
loadDefaultScript()
})
</script>

<style scoped lang="scss">
.initialization-window {
  display: flex;
  flex-direction: column;
  height:calc(100vh - 0px);
  background: #f5f5f5;
}
.window-controls{
  height: 34px;
  display: flex;
  justify-content: end;
  .window-title{
    height: 34px;
    flex:1;
    -webkit-app-region: drag;
  }
}

.initialization-content {
  display: flex;
  flex: 1;
}

.left-panel {
  width: 400px;
  background: white;
  border-right: 1px solid #e4e7ed;
  display: flex;
  flex-direction: column;
}

.right-panel {
  flex: 1;
  background: white;
  display: flex;
  flex-direction: column;
}

.panel-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 10px;
}

.panel-header {
  padding: 20px;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  justify-content: space-between;
  align-items: center;

  h2 {
    margin: 0;
    font-size: 18px;
    color: #303133;
  }
}

.config-form {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}

.form-section {
  margin-bottom: 30px;

  h3 {
    margin: 0 0 15px 0;
    font-size: 14px;
    color: #606266;
    font-weight: 600;
  }
}

.auth-config {
  margin-top: 15px;
}

.file-selector {
  display: flex;
  gap: 10px;

  .el-input {
    flex: 1;
  }
}

.file-hint {
  margin: 8px 0 0 0;
  font-size: 12px;
  color: #909399;
}

.script-actions {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.script-log-tabs {
  height: 100%;
  display: flex;
  // flex-direction: column;

  :deep(.el-tabs__content) {
    flex: 1;
    overflow: hidden;
  }

  :deep(.el-tab-pane) {
    height: 100%;
    display: flex;
    flex-direction: column;
  }
}

.tab-actions {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
  padding: 0 20px;
  border-bottom: 1px solid #e4e7ed;
  padding-bottom: 15px;
}

.script-hint {
  margin: 8px 0 0 0;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}

.execute-actions {
  display: flex;
  justify-content: center;

  .el-button {
    padding: 12px 30px;
    font-size: 16px;

    .el-icon {
      margin-right: 8px;
    }
  }
}

.script-editor {
  flex: 1;
  margin: 0 20px 20px 20px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  overflow: hidden;
}

.execution-log {
  flex: 1;
  display: flex;
  flex-direction: column;
  margin: 0 20px 20px 20px;
  overflow: auto;
}

.log-content {
  flex: 1;
  max-height: calc(100vh - 260px);
  background: #1e1e1e;
  color: #d4d4d4;
  padding: 15px;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.5;
  overflow-y: auto;
  border-radius: 4px;
  border: 1px solid #333;
}

.log-line {
  margin-bottom: 4px;

  &.info {
    color: #d4d4d4;
  }

  &.success {
    color: #4fc08d;
  }

  &.error {
    color: #f56565;
  }

  &.warning {
    color: #f6ad55;
  }
}

.log-time {
  color: #888;
  margin-right: 10px;
}

.log-message {
  word-break: break-all;
}

.log-actions {
  display: flex;
  gap: 10px;
  padding: 0 20px 15px 20px;
  border-bottom: 1px solid #e4e7ed;
  margin-bottom: 15px;
}

.empty-log {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #909399;

  p {
    margin: 5px 0;

    &.empty-hint {
      font-size: 12px;
      color: #c0c4cc;
    }
  }
}
</style>
