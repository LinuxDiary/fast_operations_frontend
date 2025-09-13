<template>
  <el-dialog v-model="visible" title="批量发送命令" width="600px" @close="handleClose">
    <el-form ref="commandFormRef" label-width="100px">
      <el-form-item label="选中服务器">
        <div class="selected-servers">
          <el-tag v-for="server in selectedServers" :key="server.id" type="info" class="server-tag">
            {{ server.name || server.instance_id }} ({{ server.ip || server.private_ip }})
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
      <span class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" @click="handleSendCommand" :loading="sendingCommand">
          {{ sendingCommand ? '发送中...' : '发送命令' }}
        </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { ElMessage } from 'element-plus';

/**
 * 批量命令弹窗组件的属性接口
 */
interface Props {
  /** 弹窗显示状态 */
  modelValue: boolean;
  /** 选中的服务器列表 */
  selectedServers: any[];
}

/**
 * 批量命令弹窗组件的事件接口
 */
interface Emits {
  /** 更新弹窗显示状态 */
  (e: 'update:modelValue', value: boolean): void;
  /** 发送命令事件 */
  (e: 'send-command', data: { servers: any[]; command: string }): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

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
 * 监听visible变化，同步modelValue状态
 */
watch(visible, newValue => {
  emit('update:modelValue', newValue);
});

/**
 * 关闭弹窗
 */
const handleClose = () => {
  visible.value = false;
  commandContent.value = '';
  sendingCommand.value = false;
};

/**
 * 发送命令
 */
const handleSendCommand = async () => {
  if (!commandContent.value.trim()) {
    ElMessage.warning('请输入要执行的命令');
    return;
  }

  if (!props.selectedServers || props.selectedServers.length === 0) {
    ElMessage.warning('请先选择要发送命令的服务器');
    return;
  }

  try {
    sendingCommand.value = true;

    // 发送命令事件给父组件处理
    emit('send-command', {
      servers: props.selectedServers,
      command: commandContent.value.trim(),
    });

    // 发送成功后关闭弹窗
    handleClose();
  } catch (error) {
    console.error('发送命令失败:', error);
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
  border: 1px solid #dcdfe6;
}

.server-tag {
  margin: 2px 4px 2px 0;
  display: inline-block;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

:deep(.el-form-item__label) {
  font-weight: 500;
}

:deep(.el-textarea__inner) {
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
}
</style>
