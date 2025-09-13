<template>
  <div>
    <el-drawer v-model="drawer" :title="'工单' + title" size="900px" class="cloud-host-edit-drawer">
      <div class="form-warp">
        <span class="form-title">工单状态</span>
        <div class="status-indicator" :class="[`status-${serverData.ao_status.toLowerCase()}`]">
          {{ getStatusText(serverData.ao_status) }}
        </div>
      </div>
      <div>
        <div class="detail">
          <el-form-item class="half-width">
            <div>工单标题</div>
            <el-input :disabled="!isEdit" v-model="serverData.ao_title" placeholder="工单标题" clearable />
          </el-form-item>
          <el-form-item class="half-width">
            <div>工单描述</div>
            <el-input disabled="false" v-model="serverData.ao_description" placeholder="工单描述" clearable />
          </el-form-item>
        </div>
        <div class="detail">
          <el-form-item class="half-width">
            <div v-if="!isEdit">
              <div>优先级</div>
              <div>
                <el-tag :type="getOrderType(serverData.ao_priority)">
                  {{ getOrderText(serverData.ao_priority) }}
                </el-tag>
              </div>
            </div>
            <div v-else style="width: 100%">
              <div>优先级</div>
              <el-select v-model="serverData.ao_priority" placeholder="优先级">
                <el-option label="低优先级" value="low" />
                <el-option label="中优先级" value="medium" />
                <el-option label="高优先级" value="high" />
                <el-option label="紧急" value="urgent" />
              </el-select>
            </div>
          </el-form-item>
          <el-form-item class="half-width">
            <div>负责人</div>
            <el-input disabled="false" v-model="serverData.ao_assignee_name" placeholder="负责人" clearable />
          </el-form-item>
        </div>
        <div class="detail">
          <el-form-item class="half-width">
            <div>分类</div>
            <el-input disabled="false" v-model="serverData.ao_category" placeholder="分类" />
          </el-form-item>
          <el-form-item class="half-width">
            <div>创建人</div>
            <el-input disabled="false" v-model="serverData.ao_creator_name" placeholder="创建人" clearable />
          </el-form-item>
        </div>
        <div class="detail">
          <el-form-item class="half-width">
            <div>
              <div>标签</div>

              <div
                v-if="serverData.ao_tags && serverData.ao_tags?.length"
                style="display: flex; flex-wrap: wrap; gap: 5px"
              >
                <el-tag v-for="item in serverData.ao_tags" :key="item">
                  {{ item }}
                </el-tag>
              </div>
              <div v-else>暂无标签</div>
            </div>
          </el-form-item>
          <el-form-item class="half-width"> </el-form-item>
        </div>
      </div>

      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm" :disabled="!isEdit">确定</el-button>
      </template>
    </el-drawer>
  </div>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
// import { userManage } from '@/api/internal';
import { deepClone } from '@/utils';
import { getStatusText, getOrderType, getOrderText } from './type';
import { workOrder } from '@/api/internal';

const drawer = ref(false);

const title = ref('修改');

const isEdit = ref(false);

// 开启弹框方法
const open = async (type: string, row: any) => {
  drawer.value = true;
  serverData.value = row ? { ...deepClone(row) } : {};
  isEdit.value = type == 'edit' ? true : false;
  title.value = type == 'edit' ? '修改' : '详情';
};
const serverData = ref<any>();

/**
 * 检测数据完整性
 * @returns {boolean} 数据是否完整
 */
const validateFormData = () => {
  const requiredFields = [
    { key: 'ao_title', label: '工单标题' },
    { key: 'ao_priority', label: '优先级' },
  ];

  for (const field of requiredFields) {
    const value = serverData.value[field.key];
    if (!value || (Array.isArray(value) && value.length === 0)) {
      ElMessage.warning(`请输入${field.label}`);
      return false;
    }
  }
  return true;
};

// 确认提交
const handleConfirm = async () => {
  try {
    // 检测数据完整性
    if (!validateFormData()) {
      return;
    }

    // const data = {
    //   ...serverData.value,
    // };
    if (isEdit.value) {
      const params = {
        ao_title: serverData.value.ao_title,
        ao_priority: serverData.value.ao_priority,
      };

      await workOrder.updateWorkOrder(serverData.value.ao_id, params);
      ElMessage.success('修改成功');
    } else {
      // await userManage.createUser(data);
      ElMessage.success('创建成功');
    }
    emit('close');
    drawer.value = false;
  } catch (error) {
    console.log(error);
  }
};

const emit = defineEmits(['close']);
defineExpose({
  open,
});
</script>

<style lang="scss" scoped>
// :deep(.el-drawer__body) {
//   // border-top: 1px solid #dedede;
// }

.form-warp {
  margin-bottom: 20px;
}
.detail {
  display: flex;
  gap: 20px;
  .half-width {
    flex: 1;
  }
}
.form-title {
  display: inline-block;
  margin-bottom: 20px;
  height: 16px;
  font-weight: 800;
  font-size: 16px;
  color: rgba(0, 0, 0, 0.8);
  line-height: 16px;
  margin-left: 10px;
  position: relative;

  &::before {
    content: ' ';
    height: 16px;
    width: 3px;
    background: var(--el-color-primary);
    position: absolute;
    top: 0;
    left: -10px;
  }
}
.status-indicator {
  font-weight: 600;
  &.status-pending {
    color: #4f9cee;
  }

  &.status-processing {
    color: #034ebf;
  }

  &.status-resolved {
    color: #03bf8a;
  }
  &.status-closed {
    color: gray;
  }
}
</style>
