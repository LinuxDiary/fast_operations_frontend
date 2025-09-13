<template>
  <el-dialog v-model="visible" title="批量发送命令" width="600px" @close="handleClose">
    <el-form ref="commandFormRef" label-width="100px">
      <el-form-item label="选中服务器">
        <div class="selected-servers">
          <el-tag v-for="server in selectedServers" :key="server.id" type="info" class="server-tag">
            {{ server.name }} ({{ server.ip }})
          </el-tag>
        </div>
      </el-form-item>
      <el-form-item label="命令内容" prop="command">
        <el-input
          v-model="commandContent"
          type="textarea"
          :rows="6"
          placeholder="请输入要执行的命令，支持多行命令"
          maxlength="1000"
          show-word-limit
          resize="none"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="handleCancel">取消</el-button>
      <el-button type="primary" @click="handleSendCommand" :loading="sendingCommand">发送命令</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { ElMessage } from 'element-plus';

// 定义组件属性
interface Props {
  modelValue: boolean;
  selectedServers: API.ServerInfo[];
}

// 定义事件
interface Emits {
  (e: 'update:modelValue', value: boolean): void;
  (e: 'send-command', data: { servers: API.ServerInfo[]; command: string }): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 响应式数据
const visible = ref(false);
const commandContent = ref('');
const sendingCommand = ref(false);
const commandFormRef = ref();

/**
 * 监听modelValue变化，同步visible状态
 */
watch(
  () => props.modelValue,
  newValue => {
    visible.value = newValue;
    if (newValue) {
      // 打开弹窗时重置命令内容
      commandContent.value = '';
    }
  },
  { immediate: true }
);

/**
 * 监听visible变化，同步modelValue
 */
watch(visible, newValue => {
  emit('update:modelValue', newValue);
});

/**
 * 处理弹窗关闭
 */
const handleClose = (): void => {
  visible.value = false;
  commandContent.value = '';
  sendingCommand.value = false;
};

/**
 * 处理取消按钮点击
 */
const handleCancel = (): void => {
  handleClose();
};

/**
 * 发送命令到选中的服务器
 */
const handleSendCommand = async (): Promise<void> => {
  if (!commandContent.value.trim()) {
    ElMessage.warning('请输入要执行的命令');
    return;
  }

  if (props.selectedServers.length === 0) {
    ElMessage.warning('请先选择要发送命令的服务器');
    return;
  }

  try {
    sendingCommand.value = true;

    // 触发父组件的发送命令事件
    emit('send-command', {
      servers: props.selectedServers,
      command: commandContent.value,
    });

    // ElMessage.success(`命令已发送到 ${props.selectedServers.length} 台服务器`)
    handleClose();
  } catch (error) {
    console.error('发送命令失败:', error);
    ElMessage.error('发送命令失败，请重试');
  } finally {
    sendingCommand.value = false;
  }
};

/**
 * 暴露给父组件的方法
 */
defineExpose({
  handleClose,
});
</script>

<style lang="scss" scoped>
// 批量命令弹窗样式
.selected-servers {
  max-height: 120px;
  overflow-y: auto;
  padding: 8px;
  background-color: #f5f7fa;
  border-radius: 4px;

  .server-tag {
    margin: 4px 8px 4px 0;
  }
}
</style>
