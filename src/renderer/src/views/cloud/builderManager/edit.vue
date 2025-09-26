<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, watch, computed } from 'vue';
import { deepClone } from '@/utils';
import { ElMessage } from 'element-plus';

import ObjectInput from '@/views/templateManagement/components/ObjectInput.vue';
import { builder, execTask, getTaskFile, getTaskInfo } from '@/api';
import { useTaskLogStore } from '@/stores/tasklog';
import { SourceType, useDownloadStore } from '@/stores/download';
import selectField from '@/views/cloud/build/components/selectField.vue';

const drawer = ref(false);
const isEdit = ref(false);
const taskLogStore = useTaskLogStore();
const downloadStore = useDownloadStore(); // 下载管理
const currentTaskId = ref<string>('');
const logContainer = ref<HTMLElement>();

// 计算属性：当前任务的日志数据
const currentTaskLog = computed(() => {
  if (!currentTaskId.value) return null;
  const log = taskLogStore.getTaskLogById(currentTaskId.value);
  return log;
});

const title = ref('修改');
// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  await nextTick();
  if (row) {
    // const res = await getTaskInfo(row.task_id);
    serverData.value = { ...deepClone(row) };
  } else {
    serverData.value = row
      ? {
          ...deepClone(row),
          // ...{
          //   workDir: row.work_dir,
          //   targetFullPath: row.target_full_path,
          //   status: undefined,
          //   local_target_path: undefined,
          // },
        }
      : { env: [] };
  }
  isEdit.value = !!row.task_id;
  switchToTask(row.task_id);
  title.value = row ? '修改' : '创建';
};

const serverData = ref<any>({
  config_template: [],
  env: {},
});

// 确认提交
const handleConfirm = async () => {
  try {
    // const valid = await serverRef.value.validate((valid: any) => valid)
    // if (!valid) return
    if (!isEdit.value) {
      const params = {
        builder_id: serverData.value.id,
        task_type: 'build',
        task_params: {
          env: serverData.value.env,
          script: serverData.value.script,
          workDir: serverData.value.workDir,
          targetFullPath: serverData.value.targetFullPath,
        }
      };
      const {task_id}= await builder.addTask(params);
      // const { taskId } = await execTask(serverData.value.clientId, params);

      isEdit.value = true;
      if (task_id) {
        // 保存当前任务ID
        currentTaskId.value = task_id;

        // 发送addlog命令开始监听任务日志（连接检查在addTaskLog内部处理）
        const success = await taskLogStore.addTaskLog(task_id, '打包任务');

        if (success) {
          console.log(`开始监听任务日志: ${task_id}`);
        } else {
          console.error(`监听任务日志失败: ${task_id}`);
        }
      }
    } else {
      emit('close');
      drawer.value = false;
    }
  } catch (error) {
    console.log(error);
  }
};

// 自动滚动到底部
const scrollToBottom = () => {
  nextTick(() => {
    if (logContainer.value) {
      logContainer.value.scrollTop = logContainer.value.scrollHeight;
    }
  });
};

// 滚动事件取消函数
let unsubscribeScroll: (() => void) | null = null;

// 监听任务完成状态，自动更新任务数据
watch(
  () => currentTaskLog.value?.finished,
  async (isFinished, wasFinished) => {
    // 当任务从未完成变为完成状态时
    if (isFinished && !wasFinished && currentTaskId.value) {
      try {
        console.log(`任务 ${currentTaskId.value} 已完成，正在更新任务数据...`);
        const res = await getTaskInfo(currentTaskId.value);
        serverData.value = { ...deepClone(res), ...{ workDir: res.work_dir, targetFullPath: res.target_full_path } };
        console.log('任务数据更新成功');
      } catch (error) {
        console.error('任务完成后更新数据失败:', error);
      }
    }
  }
);
onMounted(() => {
  // 初始化时加载本地存储的任务日志
  taskLogStore.loadFromLocalStorage();

  // 注册滚动事件监听
  unsubscribeScroll = taskLogStore.scrollEventManager.onScroll((taskId: string) => {
    if (taskId === currentTaskId.value) {
      scrollToBottom();
    }
  });
});

onUnmounted(() => {
  // 组件卸载时断开WebSocket连接
  taskLogStore.disconnect();

  // 取消滚动事件监听
  if (unsubscribeScroll) {
    unsubscribeScroll();
  }
});

// 监听当前任务ID变化，切换到新任务时也要滚动到底部
const switchToTask = (taskId: string) => {
  currentTaskId.value = taskId;
  taskLogStore.switchToTaskLog(taskId);
  scrollToBottom();
};

const emit = defineEmits(['close']);
defineExpose({
  open,
});
/**
 * 格式化内存显示
 * @param memory 内存值
 * @returns 格式化后的内存字符串
 */
const formatMemory = (memory: any) => {
  if (!memory && memory !== 0) return '-';

  const memoryNum = parseFloat(memory);
  if (isNaN(memoryNum)) return memory;

  // 如果数值大于等于1024，显示为GB，否则显示为MB
  if (memoryNum >= 1024) {
    return `${(memoryNum / 1024).toFixed(1)}GB`;
  } else {
    return `${memoryNum}MB`;
  }
};
const downloadLoading = ref(false);
const handleDownloadFile = async () => {
  try {
    downloadLoading.value = true;
    // 从服务器数据中获取文件名，如果没有则使用默认名称
    const filename = serverData.value.local_target_path
      ? serverData.value.local_target_path.split('\\').pop() || 'download_file.apk'
      : 'download_file.apk';

    // 使用WebSocket下载功能
    const downloadId = `build_${serverData.value.task_id}_${Date.now()}`;
    if (window.electronAPI) {
      window.electronAPI.sendDetailWindowMessage({
        targetWindowId: 'main',
        message: {
          type: 'download',
          data: {
            downloadId,
            type: SourceType.TASK,
            id: serverData.value.task_id.toString(),
            name: serverData.value.name || `构建任务${serverData.value.task_id}`,
            filename,
          },
        },
      });
      ElMessage.success('已添加到下载队列');
    }
  } catch (error) {
    console.error('下载文件失败:', error);
  } finally {
    downloadLoading.value = false;
  }
};
const handleGetFile = async () => {
  try {
    downloadLoading.value = true;
    await getTaskFile(serverData.value.task_id);
    const res = await getTaskInfo(serverData.value.task_id);
    serverData.value = { ...deepClone(res), ...{ workDir: res.work_dir, targetFullPath: res.target_full_path } };
  } catch (error) {
    console.error('获取文件失败:', error);
  } finally {
    downloadLoading.value = false;
  }
};
const handleFieldConfirm = (data: any) => {
  serverData.value.env = data;
};
</script>

<template>
  <div>
    <el-drawer v-model="drawer" title="打包任务" size="900px" destroy-on-close class="custom-drawer">
      <div class="detil-warp">
        <span class="detil-title"> 详细信息 </span>
        <div class="detil-box">
          <div class="detil-item">
            <span class="detil-label">IP：</span>
            <span class="detil-value">{{ serverData.ip }}</span>
          </div>
          <div class="detil-item">
            <span class="detil-label">系统：</span>
            <span class="detil-value">{{ serverData.os }}</span>
          </div>
          <div class="detil-item">
            <span class="detil-label">CPU：</span>
            <span class="detil-value">{{ serverData.cpu }}%</span>
          </div>
          <div class="detil-item">
            <span class="detil-label">内存：</span>
            <span class="detil-value">{{ formatMemory(serverData.memory) }}</span>
          </div>
          <div class="detil-item">
            <span class="detil-label">核心数：</span>
            <span class="detil-value">{{ serverData.cpuCores }}</span>
          </div>
          <div class="detil-item">
            <span class="detil-label">磁盘：</span>
            <span class="detil-value">{{ formatMemory(serverData.disk) }}</span>
          </div>
        </div>
      </div>
      <div class="detil-warp">
        <span class="detil-title"> 工作路径 </span>
        <div class="detil-box">
          <el-input v-model="serverData.workDir" placeholder="请输入工作路径" resize="none" class="script-textarea" />
        </div>
      </div>
      <div class="detil-warp">
        <span class="detil-title"> 打包存放路径 </span>
        <div class="detil-box">
          <el-input
            v-model="serverData.targetFullPath"
            placeholder="请输入打包存放路径"
            resize="none"
            class="script-textarea"
          />
        </div>
      </div>
      <!-- <div class="detil-warp">
        <span class="detil-title">
          选择参数模板
        </span>
        <div class="detil-box">
        </div>
      </div> -->
      <div class="detil-warp">
        <span class="detil-title"> 参数 </span>
        <selectField ref="selectFieldRef" @confirm="handleFieldConfirm" />
        <div class="detil-box">
          <ObjectInput
            :model-value="serverData.env"
            @update:modelValue="
              (val: object) => {
                serverData.env = val;
              }
            "
          />
        </div>
      </div>
      <div class="detil-warp">
        <span class="detil-title"> 脚本 </span>
        <div class="detil-script">
          <el-input
            v-model="serverData.script"
            type="textarea"
            placeholder="请输入脚本内容"
            :rows="12"
            resize="none"
            class="script-textarea"
          />
        </div>
      </div>
      <div class="detil-warp">
        <span class="detil-title"> 日志 </span>
        <div class="detil-log">
          <div v-if="currentTaskId && currentTaskLog" class="log-content">
            <!-- <div class="log-header">
              <span class="log-task-id">任务ID: {{ currentTaskId }}</span>
              <span class="log-status" :class="{
                'running': !currentTaskLog?.finished,
                'completed': currentTaskLog?.finished
              }">
                {{ !currentTaskLog?.finished ? '运行中' : '已完成' }}
              </span>
            </div> -->
            <div class="log-output" ref="logContainer">
              <pre>{{ currentTaskLog.log }}</pre>
            </div>
          </div>
          <div v-else class="log-placeholder">[mceempov@dany1~]$ 等待任务开始... (当前任务ID: {{ currentTaskId }})</div>
        </div>
      </div>
      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" v-if="!isEdit" @click="handleConfirm">运行</el-button>
        <el-button
          type="primary"
          v-if="serverData.local_target_path"
          :loading="downloadLoading"
          @click="handleDownloadFile"
          >下载文件</el-button
        >
        <el-button type="primary" v-else-if="serverData.status === 3" @click="handleGetFile">获取文件</el-button>
      </template>
    </el-drawer>
  </div>
</template>

<style lang="scss" scoped>
:deep(.el-drawer__body) {
  border-top: 1px solid #dedede;
}

.detil-warp {
  margin-bottom: 40px;

  .detil-title {
    font-weight: 800;
    font-size: 16px;
    color: #000000;
    display: inline-block;
    padding-left: 10px;
    position: relative;

    &::before {
      content: ' ';
      width: 3px;
      height: 14px;
      background: #03bf8a;
      position: absolute;
      top: 4px;
      left: 0;
    }
  }

  .detil-box {
    display: flex;
    flex-wrap: wrap;
    margin-top: 16px;

    .detil-item {
      // width: 50%;
      margin-right: 20px;

      .detil-value {
        color: rgba($color: #000000, $alpha: 0.3);
      }
    }
  }

  .detil-script {
    height: 90px;
    margin-top: 20px;
    background: #f6f9fa;
    border-radius: 4px 4px 4px 4px;
    padding: 12px;

    .script-textarea {
      height: 100%;

      :deep(.el-textarea__inner) {
        height: 100%;
        background: #f6f9fa;
        border: none;
        resize: none;
        font-family: 'Courier New', monospace;
        font-size: 14px;
        line-height: 1.5;
      }

      :deep(.el-textarea__inner:focus) {
        box-shadow: none;
        background: #f6f9fa;
      }
    }
  }

  .detil-log {
    height: 300px;
    background: #1e1e1e;
    color: #d4d4d4;
    padding: 12px;
    font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
    font-size: 14px;
    line-height: 1.5;
    border-radius: 4px;
    overflow-y: auto;
    border: 1px solid #333;
    margin-top: 20px;

    .log-content {
      height: 100%;
      display: flex;
      flex-direction: column;

      .log-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-bottom: 8px;
        border-bottom: 1px solid #333;
        margin-bottom: 8px;

        .log-task-id {
          color: #00bfff;
          font-size: 14px;
        }

        .log-status {
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: bold;

          &.running {
            background: #ff6b35;
            color: #fff;
          }

          &.completed {
            background: #28a745;
            color: #fff;
          }
        }
      }

      .log-output {
        flex: 1;
        overflow-y: auto;

        pre {
          margin: 0;
          padding: 0;
          white-space: pre-wrap;
          word-wrap: break-word;
          color: #d4d4d4;
          font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', 'Monaco', 'Courier New', monospace;
          font-size: 13px;
          line-height: 1.6;
          letter-spacing: 0.5px;
        }
      }
    }

    .log-placeholder {
      color: #888;
      font-style: italic;
    }

    /* 自定义滚动条样式 */
    &::-webkit-scrollbar {
      width: 6px;
    }

    &::-webkit-scrollbar-track {
      background: #2d2d2d;
      border-radius: 3px;
    }

    &::-webkit-scrollbar-thumb {
      background: #555;
      border-radius: 3px;

      &:hover {
        background: #777;
      }
    }
  }
}
</style>
