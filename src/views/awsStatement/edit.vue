<template>
  <div>
    <el-drawer v-model="drawer" :title="title + 'AWS账单'" size="900px" class="aws-statement-edit-drawer">
      <div class="form-warp">
        <span class="form-title">账户信息</span>
        <div class="detail">
          <el-form-item class="half-width">
            <div>账户名称</div>
            <el-input v-model="statementData.accountName" placeholder="请输入账户名称" />
          </el-form-item>
          <el-form-item class="half-width">
            <div>账户ID</div>
            <el-input v-model="statementData.accountId" placeholder="请输入AWS账户ID" />
          </el-form-item>
        </div>
      </div>
      <div class="form-warp">
        <span class="form-title">账单信息</span>
        <div class="detail">
          <el-form-item class="half-width">
            <div>账单月份</div>
            <el-date-picker
              v-model="statementData.billMonth"
              type="month"
              placeholder="请选择账单月份"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item class="half-width">
            <div>总金额($)</div>
            <el-input v-model="statementData.totalAmount" placeholder="请输入总金额" />
          </el-form-item>
        </div>
        <div class="detail">
          <el-form-item class="half-width">
            <div>服务费用($)</div>
            <el-input v-model="statementData.serviceFee" placeholder="请输入服务费用" />
          </el-form-item>
          <el-form-item class="half-width">
            <div>存储费用($)</div>
            <el-input v-model="statementData.storageFee" placeholder="请输入存储费用" />
          </el-form-item>
        </div>
        <div class="detail">
          <el-form-item class="full-width">
            <div>账单描述</div>
            <el-input
              v-model="statementData.description"
              type="textarea"
              :rows="3"
              placeholder="请输入账单描述"
            />
          </el-form-item>
        </div>
      </div>
      <div class="form-warp">
        <span class="form-title">账单状态</span>
        <el-form-item>
          <el-switch v-model="statementData.status" active-text="已生成" inactive-text="未生成" />
        </el-form-item>
      </div>
      <template #footer>
        <el-button @click="drawer = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
// import { createAwsStatement, updateAwsStatement } from '@/api'
import { deepClone } from '@/utils';

const drawer = ref(false);
const title = ref('修改');
const isEdit = ref(false);

// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  statementData.value = row ? { ...deepClone(row) } : {
    accountName: '',
    accountId: '',
    billMonth: '',
    totalAmount: '',
    serviceFee: '',
    storageFee: '',
    description: '',
    status: false
  };
  isEdit.value = row ? true : false;
  title.value = row ? '修改' : '新增';
};

const statementData = ref<any>({});

/**
 * 检测数据完整性
 * @returns {boolean} 数据是否完整
 */
const validateFormData = () => {
  const requiredFields = [
    { key: 'accountName', label: '账户名称' },
    { key: 'accountId', label: '账户ID' },
    { key: 'billMonth', label: '账单月份' },
    { key: 'totalAmount', label: '总金额' },
  ];

  for (const field of requiredFields) {
    const value = statementData.value[field.key];
    if (!value || (Array.isArray(value) && value.length === 0)) {
      ElMessage.warning(`请输入${field.label}`);
      return false;
    }
  }
  
  // 验证金额格式
  const amountRegex = /^\d+(\.\d{1,2})?$/;
  if (statementData.value.totalAmount && !amountRegex.test(statementData.value.totalAmount)) {
    ElMessage.warning('总金额格式不正确');
    return false;
  }
  
  if (statementData.value.serviceFee && !amountRegex.test(statementData.value.serviceFee)) {
    ElMessage.warning('服务费用格式不正确');
    return false;
  }
  
  if (statementData.value.storageFee && !amountRegex.test(statementData.value.storageFee)) {
    ElMessage.warning('存储费用格式不正确');
    return false;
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

    const data = {
      ...statementData.value,
      status: statementData.value.status ? '1' : '0',
    };
    
    if (statementData.value.id) {
      // await updateAwsStatement(data)
      ElMessage.success('修改成功');
    } else {
      // await createAwsStatement(data)
      ElMessage.success('创建成功');
    }
    emit('close');
    drawer.value = false;
  } catch (error) {
    console.log(error);
    ElMessage.error('操作失败');
  }
};

const emit = defineEmits(['close']);
defineExpose({
  open,
});
</script>

<style lang="scss" scoped>
.form-warp {
  margin-bottom: 40px;
}

.detail {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  
  .half-width {
    flex: 1;
  }
  
  .full-width {
    width: 100%;
  }
}

.form-title {
  display: inline-block;
  margin-bottom: 10px;
  height: 16px;
  font-weight: 800;
  font-size: 16px;
  color: rgba(0, 0, 0, 0.8);
  line-height: 16px;
  margin-left: 10px;
  position: relative;

  &.required::before {
    content: ' * ';
    color: var(--el-color-danger);
  }

  &::after {
    content: ' ';
    height: 16px;
    width: 3px;
    background: var(--el-color-primary);
    position: absolute;
    top: 0;
    left: -10px;
  }
}
</style>