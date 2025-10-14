<template>
  <VueDraggable
    v-model="scriptList"
    :animation="150"
    ghostClass="ghost"
    class="container"
    @update:modelValue="handleModelUpdate"
    item-key="index_id"
  >
    <div class="script-item" v-for="(item, index) in scriptList" :key="item.index_id || index">
      <div
        class="script-item-content"
        :class="{ selected: selectedIndex === index, task: item.task_id }"
        @click="emit('selectScript', index)"
      >
        <img :src="index === selectedIndex ? moveIconActive : moveIcon" class="move-icon" alt="" />
        <span class="step-number">第{{ index + 1 }}步</span>
        <SelectScript
          class="script-select"
          v-model="item.script_id"
          style="min-width: 100px"
          @change="value => emit('handleScriptChange', index, value)"
          placeholder="选择脚本"
        />
        <div class="action-buttons">
          <el-button type="primary" size="small" @click.stop="handleEditScript(item)" text>
            <el-icon color="#03bf8a" size="14" style="margin-right: 4px"> <Edit /> </el-icon
            ><span style="transform: translateY(1px)">编辑</span></el-button
          >
          <el-button style="margin-left: 0;" type="danger" size="small" @click="emit('removeScript', index)" text>
            <el-icon color="#ff4949" size="14" style="margin-right: 4px"> <Delete /> </el-icon
            ><span style="transform: translateY(1px)">删除</span></el-button
          >
        </div>
      </div>
    </div>
  </VueDraggable>
</template>
<script setup lang="ts">
import { VueDraggable } from 'vue-draggable-plus';
import moveIcon from '@/assets/icon/move/move.png';
import moveIconActive from '@/assets/icon/move/move-active.png';
import SelectScript from '@/components/selectScript/index.vue';
import { nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import { useWindowManagerStore } from '@/stores/windowManager';

const handleModelUpdate = async (newValue: any[]) => {
  // 确保数据同步更新
  // scriptList.value = newValue、
  await nextTick();
  // 触发父组件的changeIndex事件
  emit('changeIndex', { newValue });
};
const emit = defineEmits(['selectScript', 'handleScriptChange', 'editScript', 'removeScript', 'changeIndex']);
const scriptList = defineModel('scriptList', {
  type: Array,
  default: () => [] as any[],
});
const selectedIndex = defineModel('selectedIndex', {
  type: Number,
  default: -1,
});

const windowManagerStore = useWindowManagerStore();

const handleEditScript = async (item): Promise<void> => {
  try {
    console.log(item);
    const result = await windowManagerStore.openDetailWindow({
      windowId: `script-edit-${item.script_id}`,
      title: `编辑脚本 - ${item.script_name}`,
      component: 'script-edit',
      params: {
        id: item.script_id,
      },
    });

    if (result.success) {
      console.log('脚本编辑窗口打开成功');
    } else {
      console.error('脚本编辑窗口打开失败:', result.error);
      ElMessage.error('打开脚本编辑窗口失败');
    }
  } catch (error) {}
};
</script>

<style scoped lang="scss">
.script-item {
  margin-top: 12px;

  .script-item-content {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 12px 16px;
    background: #f8f9fa;
    border: 1px solid #e9ecef;
    border-radius: 8px;
    transition: all 0.2s ease;
    cursor: pointer;
    &.task {
      background: rgba(255, 193, 7, 0.1) !important;
      // border-color: #ffc107;
      // color:#ffc107;
    }
    &:hover {
      background: #f1f3f4;
      border-color: #d0d7de;
    }

    &.selected {
      background: rgba(3, 191, 138, 0.1);
      border-color: #03bf8a;
      box-shadow: 0 0 0 2px rgba(3, 191, 138, 0.1);

      .step-number {
        color: #03bf8a;
        font-weight: 600;
      }
    }

    .move-icon {
      cursor: move;
      color: #6c757d;
      font-size: 16px;
      width: 16px;
      height: 16px;
      &:hover {
        color: #495057;
      }
    }

    .step-number {
      font-weight: 500;
      color: #495057;
      min-width: 60px;
      font-size: 14px;
    }

    .script-select {
      flex: 1;
      // max-width: 300px;
    }

    .action-buttons {
      display: flex;
      gap: 8px;
      margin-left: auto;
    }
  }
}
</style>
