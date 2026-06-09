<template>
  <div class="section-block">
    <div class="section-header">
      <span class="section-title">Amplify 应用</span>
    </div>

    <div class="amplify-toolbar">
      <AwsRegionTemplateSelector
        v-model:aws-account-id="ctx.aws_account_id"
        v-model:region="ctx.region"
        @change="emit('aws-region-change', $event)"
      />
    </div>

    <div class="amplify-apps-grid fixed-two-apps">
      <div v-for="slot in appSlots" :key="slot.key" class="amplify-app-card">
        <div class="app-card-header">
          <div class="app-card-main">
            <div class="app-card-slot-title">{{ slot.title }}</div>
            <div class="app-card-title" :class="{ 'is-empty': !slot.app }">{{ slot.app?.name || '未选择应用' }}</div>
          </div>
          <div class="app-card-actions">
            <el-button
              size="small"
              :disabled="!ctx.aws_account_id || !ctx.region"
              @click="emit('open-picker', slot.key)"
              >选择应用</el-button
            >
            <el-button
              size="small"
              type="primary"
              :loading="slot.creating"
              :disabled="!ctx.aws_account_id || !ctx.region || isAnyAppCreating"
              @click="emit('open-create', slot.key)"
            >
              {{ slot.creating ? '创建中' : '新建' }}
            </el-button>
            <el-button v-if="slot.app" size="small" @click="emit('open-update', slot.key, slot.app)">更新</el-button>
            <el-button v-if="slot.app" size="small" type="danger" text @click="emit('clear-slot', slot.key)"
              >删除</el-button
            >
          </div>
        </div>

        <div v-if="slot.app" class="app-card-meta">
          <div class="app-meta-item">
            <span>App ID</span>
            <strong>{{ slot.app.appId || '—' }}</strong>
          </div>
          <div class="app-meta-item">
            <span>默认域名</span>
            <strong>{{ slot.app.defaultDomain || '—' }}</strong>
          </div>
        </div>

        <div v-if="slot.operation.visible" class="slot-operation" :class="`is-${slot.operation.status}`">
          <div class="slot-operation-head">
            <div>
              <div class="slot-operation-title">{{ slot.operation.title }}</div>
              <div class="slot-operation-stage">{{ slot.operation.stage }}</div>
            </div>
            <el-tag size="small" :type="slotOperationTagType(slot.operation.status)">{{
              slotOperationTagText(slot.operation.status)
            }}</el-tag>
          </div>
          <el-progress
            :percentage="slot.operation.progress"
            :status="slotOperationProgressStatus(slot.operation.status)"
            :stroke-width="6"
          />
          <div class="slot-operation-detail">{{ slot.operation.detail }}</div>
          <div
            v-if="slot.operation.messages.length > 1"
            class="slot-operation-events"
            :class="{ 'is-expanded': isOperationLogExpanded(slot.key) }"
          >
            <div class="slot-operation-events-head">
              <span>运行日志（{{ slot.operation.messages.length }}）</span>
              <el-button size="small" type="primary" link @click="toggleOperationLog(slot.key)">
                {{ isOperationLogExpanded(slot.key) ? '收起' : '展开' }}
              </el-button>
            </div>
            <div class="slot-operation-events-list">
              <span
                v-for="(message, index) in displayedOperationMessages(slot)"
                :key="`${slot.key}-${index}-${message}`"
                >{{ message }}</span
              >
            </div>
          </div>
        </div>

        <div v-if="slot.app" class="slot-footer">
          <el-button size="small" type="primary" plain @click="emit('create-custom-domain', slot.key, slot.app)"
            >添加自定义域</el-button
          >
        </div>
        <div v-else class="app-empty-hint">选择已有应用，或新建一个 Amplify 应用</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { AmplifyAppSnapshot } from '@/types/market-publish';
import type { AppSlotKey, AppSlotView, SlotOperationStatus } from '../types';
import AwsRegionTemplateSelector from './AwsRegionTemplateSelector.vue';

defineProps<{
  ctx: { aws_account_id: string; region: string };
  appSlots: AppSlotView[];
  isAnyAppCreating: boolean;
}>();

const emit = defineEmits<{
  (event: 'aws-region-change', value: { awsAccountId: string; region: string }): void;
  (event: 'open-picker', slot: AppSlotKey): void;
  (event: 'open-create', slot: AppSlotKey): void;
  (event: 'open-update', slot: AppSlotKey, app: AmplifyAppSnapshot): void;
  (event: 'clear-slot', slot: AppSlotKey): void;
  (event: 'create-custom-domain', slot: AppSlotKey, app: AmplifyAppSnapshot): void;
}>();

const slotOperationTagType = (status: SlotOperationStatus): 'info' | 'primary' | 'success' | 'warning' | 'danger' => {
  if (status === 'running') return 'primary';
  if (status === 'success') return 'success';
  if (status === 'warning') return 'warning';
  if (status === 'error') return 'danger';
  return 'info';
};

const slotOperationTagText = (status: SlotOperationStatus) => {
  if (status === 'running') return '进行中';
  if (status === 'success') return '成功';
  if (status === 'warning') return '待确认';
  if (status === 'error') return '失败';
  return '待开始';
};

const slotOperationProgressStatus = (status: SlotOperationStatus): '' | 'success' | 'warning' | 'exception' => {
  if (status === 'success') return 'success';
  if (status === 'warning') return 'warning';
  if (status === 'error') return 'exception';
  return '';
};

const expandedOperationLogs = ref<Record<AppSlotKey, boolean>>({
  frontend_app: false,
  backend_app: false,
});

const isOperationLogExpanded = (slot: AppSlotKey) => expandedOperationLogs.value[slot];

const toggleOperationLog = (slot: AppSlotKey) => {
  expandedOperationLogs.value[slot] = !expandedOperationLogs.value[slot];
};

const displayedOperationMessages = (slot: AppSlotView) => {
  if (isOperationLogExpanded(slot.key)) return slot.operation.messages;
  return slot.operation.messages.slice(-3);
};
</script>

<style scoped lang="scss">
.section-block {
  margin-bottom: 8px;

  .section-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;

    .section-title {
      font-size: 16px;
      font-weight: 600;
    }
  }
}

.amplify-toolbar {
  margin-bottom: 12px;
  padding: 10px 12px;
  background: #f8f9fa;
  border-radius: 6px;
}

.amplify-apps-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  width: 100%;
  min-width: 0;

  .amplify-app-card {
    min-width: 0;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    padding: 10px;
    background: #fff;

    .app-card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
      min-width: 0;

      .app-card-main {
        min-width: 0;
        flex: 1;
      }

      .app-card-slot-title {
        font-size: 12px;
        color: #909399;
        line-height: 18px;
      }

      .app-card-title {
        margin-top: 2px;
        font-weight: 600;
        font-size: 14px;
        color: #303133;
        line-height: 20px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;

        &.is-empty {
          color: #909399;
          font-weight: 500;
        }
      }
    }

    .app-card-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 6px;
      flex: 0 0 auto;
    }

    .app-card-meta {
      display: grid;
      grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
      gap: 8px;
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px solid #f0f2f5;
    }

    .app-meta-item {
      min-width: 0;
      font-size: 12px;
      line-height: 18px;

      span {
        display: block;
        color: #909399;
      }

      strong {
        display: block;
        color: #303133;
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    .app-empty-hint {
      margin-top: 10px;
      padding: 8px 10px;
      border-radius: 6px;
      background: #f8f9fa;
      color: #909399;
      font-size: 12px;
      line-height: 18px;
    }

    .slot-footer {
      display: flex;
      justify-content: flex-end;
      margin-top: 10px;
    }

    .slot-operation {
      min-width: 0;
      margin-top: 10px;
      padding: 10px;
      border: 1px solid #d9ecff;
      border-radius: 6px;
      background: #f5faff;

      &.is-success {
        border-color: #e1f3d8;
        background: #f7fbf4;
      }

      &.is-warning {
        border-color: #faecd8;
        background: #fffaf2;
      }

      &.is-error {
        border-color: #fde2e2;
        background: #fff7f7;
      }
    }

    .slot-operation-head {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }

    .slot-operation-title {
      font-size: 13px;
      font-weight: 600;
      color: #303133;
      line-height: 18px;
    }

    .slot-operation-stage,
    .slot-operation-detail,
    .slot-operation-events {
      font-size: 12px;
      line-height: 18px;
      color: #606266;
    }

    .slot-operation-detail {
      margin-top: 6px;
      max-height: 72px;
      overflow: auto;
      overflow-wrap: anywhere;
      word-break: break-word;
    }

    .slot-operation-events {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-top: 6px;
      color: #909399;

      &.is-expanded {
        .slot-operation-events-list {
          max-height: 180px;
        }
      }

      .slot-operation-events-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        color: #606266;
      }

      .slot-operation-events-list {
        display: flex;
        flex-direction: column;
        gap: 2px;
        max-height: 58px;
        overflow: auto;
        padding-right: 4px;
      }

      span {
        max-width: 100%;
        overflow-wrap: anywhere;
        word-break: break-word;
      }
    }
  }
}
</style>
