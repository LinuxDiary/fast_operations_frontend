<template>
  <div class="ai-assistant" :class="{ 'is-open': store.visible }">
    <button
      v-show="!store.visible"
      class="ai-fab"
      :style="fabStyle"
      type="button"
      @mousedown="startDrag"
    >
      <span class="ai-orb">
        <span class="sparkle-glow" />
        <span class="sparkle-main" />
      </span>
    </button>

    <aside v-if="store.visible" class="ai-panel" :style="{ width: `${store.panelWidth}px` }">
      <div class="panel-header">
        <div class="title-row">
          <div class="title-brand">
            <span class="mini-sparkle" />
            <span>AI 助手</span>
          </div>
          <div class="header-actions">
            <el-button size="small" text @click="store.close()">关闭</el-button>
          </div>
        </div>
        <div class="conversation-tabs">
          <div class="tab-list">
            <button
              v-for="conversation in store.conversations"
              :key="conversation.id"
              class="conversation-tab"
              :class="{ active: conversation.id === store.activeConversationId }"
              type="button"
              @click="store.switchConversation(conversation.id)"
            >
              <span class="tab-title">{{ conversation.title }}</span>
              <span class="tab-close" @click.stop="store.deleteConversation(conversation.id)">×</span>
            </button>
          </div>
          <button class="tab-add" type="button" @click="store.newConversation()">+</button>
        </div>
      </div>

      <div class="assistant-body">
        <div ref="messageListRef" class="message-list">
          <el-empty v-if="visibleMessages.length === 0" description="可以询问系统操作，或让 AI 生成执行计划" />
          <div
            v-for="message in visibleMessages"
            :key="message.id || message.content"
            class="message-item"
            :class="[message.role, message.status]"
          >
            <div class="message-role">
              <span>{{ roleText(message.role) }}</span>
              <el-tag v-if="message.status && message.status !== 'done'" size="small" :type="statusTagType(message.status)">
                {{ statusText(message.status) }}
              </el-tag>
            </div>
            <div class="message-content">{{ message.content }}</div>

            <div v-if="message.plan" class="plan-card">
              <div class="plan-title">{{ message.plan.title }}</div>
              <div class="plan-desc">{{ message.plan.description }}</div>
              <el-tag size="small" :type="riskTagType(message.plan.risk_level)">
                {{ riskText(message.plan.risk_level) }}
              </el-tag>
              <pre v-if="store.debugMode" class="plan-input">{{ JSON.stringify(message.plan.input, null, 2) }}</pre>
              <el-button
                v-if="!(message.blocks || []).length && message.plan.confirm_required"
                type="primary"
                size="small"
                :loading="store.executing"
                :disabled="planExecuted(message.plan)"
                @click="confirmPlan(message.plan)"
              >
                {{ planExecuted(message.plan) ? '已执行' : '确认执行' }}
              </el-button>
            </div>

            <div v-for="block in visibleBlocks(message)" :key="block.id" class="interaction-card">
              <div class="plan-title">{{ block.title }}</div>
              <div v-if="block.description" class="plan-desc">{{ block.description }}</div>
              <div v-if="taskTrace(block).length" class="agent-trace">
                <div class="agent-trace-title">执行轨迹</div>
                <div v-for="step in taskTrace(block)" :key="step.id" class="agent-trace-step" :class="step.status">
                  <span class="trace-dot"></span>
                  <span class="trace-main">{{ step.title }}</span>
                  <span v-if="step.tool_name" class="trace-tool">{{ step.tool_name }}</span>
                  <span v-if="step.summary" class="trace-summary">{{ step.summary }}</span>
                </div>
              </div>
              <div v-if="block.payload?.result_message" class="interaction-result">
                {{ block.payload.result_message }}
              </div>
              <template v-if="block.type === 'confirm'">
                <el-button type="primary" size="small" :loading="store.executing" :disabled="blockExecuted(block)" @click="executeBlock(block)">
                  {{ blockExecuted(block) ? '已执行' : '确认执行' }}
                </el-button>
              </template>
              <template v-else-if="block.type === 'choice' && ensureChoiceState(block)">
                <label v-if="block.multiple && block.payload?.allow_select_all" class="choice-option select-all" :class="{ disabled: blockSubmitted(block) }">
                  <input
                    type="checkbox"
                    :checked="isAllSelected(block)"
                    :disabled="blockSubmitted(block)"
                    @change="toggleSelectAll(block, ($event.target as HTMLInputElement).checked)"
                  />
                  <span>全选</span>
                </label>
                <div class="choice-options">
                  <label
                    v-for="(option, index) in block.options || []"
                    :key="String(option.value)"
                    class="choice-option"
                    :class="{ active: isChoiceActive(block, option.value), disabled: blockSubmitted(block) }"
                  >
                    <input
                      v-if="block.multiple"
                      v-model="blockState[block.id]"
                      type="checkbox"
                      :value="option.value"
                      :disabled="blockSubmitted(block)"
                    />
                    <input v-else v-model="blockState[block.id]" type="radio" :value="option.value" :disabled="blockSubmitted(block)" />
                    <span class="choice-code">{{ option.code || String.fromCharCode(65 + index) }}</span>
                    <span>{{ option.label }}</span>
                  </label>
                </div>
                <el-input
                  v-if="block.payload?.allow_custom"
                  v-model="customChoiceState[block.id]"
                  size="small"
                  placeholder="也可以手动输入"
                  :disabled="blockSubmitted(block)"
                />
                <el-button size="small" type="primary" :loading="store.loading" :disabled="blockSubmitted(block)" @click="submitBlock(block)">
                  {{ blockSubmitted(block) ? '已提交' : block.multiple ? '确认删除' : '提交选择' }}
                </el-button>
              </template>
              <template v-else-if="block.type === 'input'">
                <el-input
                  v-model="blockState[block.id]"
                  size="small"
                  :type="block.fields?.[0]?.type === 'textarea' ? 'textarea' : block.fields?.[0]?.type === 'password' ? 'password' : 'text'"
                  :placeholder="block.fields?.[0]?.placeholder || '请输入'"
                  show-password
                  :disabled="blockSubmitted(block)"
                />
                <el-button size="small" type="primary" :loading="store.loading" :disabled="blockSubmitted(block)" @click="submitBlock(block)">
                  {{ blockSubmitted(block) ? '已提交' : '提交' }}
                </el-button>
              </template>
              <template v-else-if="block.type === 'form' && ensureBlockForm(block)">
                <el-form label-width="86px" class="block-form">
                  <el-form-item v-for="field in block.fields || []" :key="field.key" :label="field.label">
                    <el-input
                      v-model="formState[block.id][field.key]"
                      :type="field.type === 'password' ? 'password' : field.type === 'textarea' ? 'textarea' : 'text'"
                      :placeholder="field.placeholder"
                      show-password
                      :disabled="blockSubmitted(block)"
                    />
                  </el-form-item>
                </el-form>
                <el-button size="small" type="primary" :loading="store.loading" :disabled="blockSubmitted(block)" @click="submitBlock(block)">
                  {{ blockSubmitted(block) ? '已提交' : '提交信息' }}
                </el-button>
              </template>
              <template v-else-if="block.type === 'tool_result'">
                <pre class="tool-result">{{ JSON.stringify(block.payload?.result ?? {}, null, 2) }}</pre>
              </template>
            </div>
          </div>
        </div>

        <div class="input-area">
          <el-input
            v-model="store.input"
            type="textarea"
            :rows="3"
            placeholder="请输入要查询或执行的操作"
            @compositionstart="isComposing = true"
            @compositionend="handleCompositionEnd"
            @keydown.enter.exact="handleInputEnter"
          />
          <div class="input-actions">
            <el-popover placement="top-start" trigger="click" width="220">
              <template #reference>
                <el-button>设置</el-button>
              </template>
              <div class="settings-menu">
                <span>调试模式</span>
                <el-switch
                  :model-value="store.debugMode"
                  @update:model-value="store.setDebugMode(Boolean($event))"
                />
              </div>
            </el-popover>
            <div class="action-buttons">
              <el-button v-if="store.executing" type="danger" plain @click="store.cancelExecution()">
                中止执行
              </el-button>
              <el-button @click="store.input = ''">清空</el-button>
              <el-button type="primary" :loading="store.loading" @click="send">发送</el-button>
            </div>
          </div>
        </div>
      </div>
    </aside>

  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue';
import { ElMessageBox } from 'element-plus';
import { useAiAssistantStore } from '@/stores/aiAssistant';
import type { AiAgent } from '@/types/ai';

type ExecutablePlan = AiAgent.Plan & { executed?: boolean };

const store = useAiAssistantStore();
const blockState = reactive<Record<string, any>>({});
const customChoiceState = reactive<Record<string, string>>({});
const formState = reactive<Record<string, Record<string, any>>>({});
const messageListRef = ref<HTMLElement>();
const isComposing = ref(false);

const fabStyle = computed(() => ({
  right: `${store.fabPosition.x}px`,
  bottom: `${store.fabPosition.y}px`,
}));

const visibleMessages = computed(() => {
  if (store.debugMode) return store.currentMessages;
  return store.currentMessages.filter(message => message.role !== 'tool');
});

const send = () => {
  store.send(store.input);
};

const handleCompositionEnd = () => {
  // 中文等输入法在 Windows/macOS 上结束组词后才允许 Enter 触发发送。
  requestAnimationFrame(() => {
    isComposing.value = false;
  });
};

const handleInputEnter = (event: KeyboardEvent) => {
  if (event.isComposing || isComposing.value || event.keyCode === 229) return;
  event.preventDefault();
  send();
};

const scrollMessagesToBottom = async () => {
  await nextTick();
  const element = messageListRef.value;
  if (!element) return;
  element.scrollTop = element.scrollHeight;
  requestAnimationFrame(() => {
    element.scrollTop = element.scrollHeight;
  });
};

watch(
  () => store.currentMessages.map(message => `${message.id}:${message.content.length}:${message.status || ''}:${message.blocks?.length || 0}`).join('|'),
  () => scrollMessagesToBottom(),
  { flush: 'post' },
);

watch(
  () => store.activeConversationId,
  () => scrollMessagesToBottom(),
  { flush: 'post' },
);

watch(
  () => store.visible,
  (visible) => {
    if (visible) scrollMessagesToBottom();
  },
  { flush: 'post' },
);

const confirmPlan = async (plan: AiAgent.Plan) => {
  if (plan.risk_level === 'high') {
    await ElMessageBox.confirm(
      plan.confirmation_text || '该操作风险较高，请确认是否继续。',
      '高风险操作确认',
      { type: 'warning', confirmButtonText: '确认执行', cancelButtonText: '取消' },
    );
  }
  const success = await store.executePlan(plan);
  if (success) (plan as ExecutablePlan).executed = true;
};

const executeBlock = async (block: AiAgent.InteractionBlock) => {
  const success = await store.executeBlock(block);
  if (success) {
    block.payload = {
      ...block.payload,
      executed: true,
      result_message: block.payload?.result_message || '操作已完成。',
    };
  }
};

const submitBlock = async (block: AiAgent.InteractionBlock) => {
  if (blockSubmitted(block)) return;
  if (block.type === 'form' && !formState[block.id]) initFormState(block);
  if (block.type === 'choice' && block.multiple && !Array.isArray(blockState[block.id])) blockState[block.id] = [];
  const value =
    block.type === 'form'
      ? formState[block.id]
      : block.type === 'choice'
        ? { value: block.multiple ? [...(blockState[block.id] || [])] : blockState[block.id], custom: customChoiceState[block.id] }
        : blockState[block.id];
  await store.respondBlock(block, value);
};

const ensureChoiceState = (block: AiAgent.InteractionBlock) => {
  if (block.multiple && !Array.isArray(blockState[block.id])) blockState[block.id] = [];
  return true;
};

const isChoiceActive = (block: AiAgent.InteractionBlock, value: AiAgent.InteractionOption['value']) => {
  if (block.multiple) return Array.isArray(blockState[block.id]) && blockState[block.id].includes(value);
  return blockState[block.id] === value;
};

const isAllSelected = (block: AiAgent.InteractionBlock) => {
  const values = block.options?.map(option => option.value) || [];
  const selected = Array.isArray(blockState[block.id]) ? blockState[block.id] : [];
  return values.length > 0 && values.every(value => selected.includes(value));
};

const toggleSelectAll = (block: AiAgent.InteractionBlock, checked: boolean) => {
  blockState[block.id] = checked ? (block.options?.map(option => option.value) || []) : [];
};

const initFormState = (block: AiAgent.InteractionBlock) => {
  formState[block.id] = formState[block.id] || {};
  for (const field of block.fields || []) {
    formState[block.id][field.key] = formState[block.id][field.key] ?? field.defaultValue ?? '';
  }
};

const ensureBlockForm = (block: AiAgent.InteractionBlock) => {
  initFormState(block);
  return true;
};

const planExecuted = (plan: AiAgent.Plan) => Boolean((plan as ExecutablePlan).executed);

const blockExecuted = (block: AiAgent.InteractionBlock) => Boolean(block.payload?.executed);

const blockSubmitted = (block: AiAgent.InteractionBlock) => Boolean(block.payload?.submitted || block.payload?.executed);

const visibleBlocks = (message: AiAgent.Message) => {
  const blocks = message.blocks || [];
  if (store.debugMode) return blocks;
  return blocks.filter(block => block.type !== 'tool_result');
};

const taskTrace = (block: AiAgent.InteractionBlock) => {
  return Array.isArray(block.payload?.trace) ? block.payload.trace : [];
};

const startDrag = (event: MouseEvent) => {
  const startX = event.clientX;
  const startY = event.clientY;
  const origin = { ...store.fabPosition };
  let moved = false;

  const onMove = (moveEvent: MouseEvent) => {
    const dx = moveEvent.clientX - startX;
    const dy = moveEvent.clientY - startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    const x = Math.min(Math.max(origin.x - dx, -26), window.innerWidth - 28);
    const y = Math.min(Math.max(origin.y - dy, -26), window.innerHeight - 58 -60);
    store.setFabPosition({ x, y });
  };

  const onUp = () => {
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    if (!moved) store.open();
  };

  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
};

const roleText = (role: AiAgent.Message['role']) => {
  if (role === 'user') return '我';
  if (role === 'tool') return '工具结果';
  return 'AI';
};

const statusText = (status: AiAgent.MessageStatus) => {
  if (status === 'thinking') return '思考中';
  if (status === 'streaming') return '生成中';
  if (status === 'error') return '失败';
  return '完成';
};

const statusTagType = (status: AiAgent.MessageStatus) => {
  if (status === 'error') return 'danger';
  if (status === 'streaming') return 'primary';
  return 'info';
};

const riskText = (risk: AiAgent.RiskLevel) => {
  if (risk === 'high') return '高风险';
  if (risk === 'medium') return '需确认';
  return '低风险';
};

const riskTagType = (risk: AiAgent.RiskLevel) => {
  if (risk === 'high') return 'danger';
  if (risk === 'medium') return 'warning';
  return 'success';
};
</script>

<style scoped lang="scss">
.ai-fab {
  position: fixed;
  width: 58px;
  height: 58px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 25%, #ffffff 0, var(--el-color-primary-light-8) 24%, var(--el-color-primary) 62%, #0b3a75 100%);
  cursor: grab;
  z-index: 3000;
  box-shadow: 0 0 22px rgba(64, 158, 255, 0.42), 0 10px 34px rgba(64, 158, 255, 0.24);
  animation: orbPulse 2.6s ease-in-out infinite;

  &:active {
    cursor: grabbing;
  }
}

.ai-orb {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
}

.sparkle-main,
.mini-sparkle {
  position: absolute;
  inset: 16px;
  background: linear-gradient(135deg, #fff, var(--el-color-primary-light-7) 45%, var(--el-color-primary));
  clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%);
  filter: drop-shadow(0 0 8px rgba(255, 255, 255, 0.9));
}

.sparkle-glow {
  position: absolute;
  inset: 7px;
  border-radius: 50%;
  background: conic-gradient(from 90deg, rgba(64, 158, 255, 0.12), rgba(64, 158, 255, 0.7), rgba(121, 187, 255, 0.22));
  filter: blur(8px);
}

.ai-panel {
  height: 100vh;
  border-left: 1px solid var(--el-border-color-light);
  background: var(--el-bg-color);
  box-shadow: -8px 0 24px rgba(15, 23, 42, 0.08);
  display: flex;
  flex-direction: column;
}

.panel-header {
  padding: 12px;
  border-bottom: 1px solid var(--el-border-color-light);
}

.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.title-row {
  justify-content: space-between;
  margin-bottom: 10px;
}

.title-brand {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
}

.mini-sparkle {
  position: relative;
  inset: auto;
  width: 18px;
  height: 18px;
}

.header-actions {
  display: flex;
  gap: 4px;
}

.conversation-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.tab-list {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  flex: 1;
  overflow-x: auto;
}

.conversation-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 150px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 7px;
  background: var(--el-fill-color-light);
  color: var(--el-text-color-regular);
  cursor: pointer;

  &.active {
    border-color: var(--el-color-primary-light-5);
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
  }
}

.tab-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tab-close {
  line-height: 1;
  color: var(--el-text-color-secondary);

  &:hover {
    color: var(--el-color-danger);
  }
}

.tab-add {
  width: 28px;
  height: 28px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 7px;
  background: var(--el-bg-color);
  color: var(--el-text-color-regular);
  cursor: pointer;

  &:hover {
    color: var(--el-color-primary);
    border-color: var(--el-color-primary-light-5);
  }
}

.assistant-body {
  min-height: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
}

.message-list {
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
}

.message-item {
  margin-bottom: 12px;
  padding: 10px;
  border-radius: 8px;
  background: var(--el-fill-color-light);

  &.user {
    background: var(--el-color-primary-light-9);
  }

  &.tool {
    background: var(--el-color-success-light-9);
  }

  &.system {
    background: linear-gradient(135deg, rgba(124, 58, 237, 0.1), rgba(6, 182, 212, 0.08));
  }

  &.error {
    background: var(--el-color-danger-light-9);
    border: 1px solid var(--el-color-danger-light-5);
  }
}

.message-role {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--el-text-color-secondary);
}

.message-content {
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.6;
}

.plan-card,
.interaction-card {
  margin-top: 10px;
  padding: 10px;
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  background: var(--el-bg-color);
}

.interaction-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.choice-options {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.choice-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 7px;
  cursor: pointer;

  &.active {
    border-color: var(--el-color-primary-light-5);
    background: var(--el-color-primary-light-9);
  }

  &.disabled {
    cursor: not-allowed;
    opacity: 0.72;
  }

  input {
    margin: 0;
  }
}

.select-all {
  margin-bottom: 2px;
  font-weight: 600;
}

.choice-code {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--el-fill-color);
  font-size: 12px;
  font-weight: 700;
}

.block-form {
  :deep(.el-form-item) {
    margin-bottom: 8px;
  }
}

.plan-title {
  font-weight: 600;
  margin-bottom: 4px;
}

.plan-desc {
  color: var(--el-text-color-secondary);
  font-size: 13px;
  margin-bottom: 8px;
}

.interaction-result {
  padding: 7px 9px;
  border-radius: 6px;
  background: var(--el-color-success-light-9);
  color: var(--el-color-success-dark-2);
  font-size: 13px;
  line-height: 1.5;
  white-space: pre-wrap;
}

.agent-trace {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border-radius: 7px;
  background: var(--el-fill-color-lighter);
}

.agent-trace-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--el-text-color-secondary);
}

.agent-trace-step {
  display: grid;
  grid-template-columns: 10px minmax(80px, 1fr) auto;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--el-text-color-regular);

  &.success .trace-dot {
    background: var(--el-color-success);
  }

  &.running .trace-dot {
    background: var(--el-color-primary);
  }

  &.failed .trace-dot {
    background: var(--el-color-danger);
  }
}

.trace-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--el-border-color);
}

.trace-tool {
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--el-fill-color);
  color: var(--el-text-color-secondary);
}

.trace-summary {
  grid-column: 2 / 4;
  color: var(--el-text-color-secondary);
}

.plan-input {
  max-height: 160px;
  overflow: auto;
  padding: 8px;
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
  font-size: 12px;
}

.tool-result {
  max-height: 180px;
  overflow: auto;
  padding: 8px;
  border-radius: 6px;
  background: var(--el-color-success-light-9);
  font-size: 12px;
}

.input-area {
  border-top: 1px solid var(--el-border-color);
  padding-top: 12px;
}

@keyframes orbPulse {
  0%, 100% {
    transform: scale(1);
    box-shadow: 0 0 22px rgba(64, 158, 255, 0.42), 0 10px 34px rgba(64, 158, 255, 0.24);
  }
  50% {
    transform: scale(1.04);
    box-shadow: 0 0 34px rgba(121, 187, 255, 0.52), 0 14px 42px rgba(64, 158, 255, 0.3);
  }
}

.input-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}

.action-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.settings-menu {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
}
</style>
