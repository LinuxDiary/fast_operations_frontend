<template>
  <div class="key-pair-selector">
    <el-select
      v-model="selectedValue"
      placeholder="请选择密钥"
      :loading="loading"
      @visible-change="handleVisibleChange"
      clearable
    >
      <template #header>
        <el-button type="primary" size="small" @click="createKeyPair">创建</el-button>
      </template>
      <el-option v-for="item in keyPairsList" :key="item.key_id" :label="item.name" :value="item.key_id">
        {{ item.name }}
      </el-option>
    </el-select>

    <!-- 创建密钥弹窗 -->
    <el-dialog v-model="createKeyPairDialog" title="创建密钥" width="400px" :close-on-click-modal="false">
      <el-form ref="keyPairFormRef" :model="keyPairForm" :rules="keyPairRules" label-width="80px">
        <el-form-item label="密钥名称" prop="name">
          <el-input v-model="keyPairForm.name" placeholder="请输入密钥名称" clearable maxlength="50" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="cancelCreateKeyPair" :disabled="createKeyPairLoading">取消</el-button>
        <el-button type="primary" @click="handleCreateKeyPair" :loading="createKeyPairLoading"> 确认创建 </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { createKeyPairs, getKeyPairs } from '@/api';

// 定义props和emits
interface Props {
  modelValue?: string;
  aws_account_id?: number | string;
  region?: string;
  hasSecret?: boolean;
}

interface Emits {
  (e: 'update:modelValue', value: string): void;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  region: '',
  hasSecret: false,
});

const emit = defineEmits<Emits>();

// 响应式数据
const keyPairsList = ref<any>([]);
const loading = ref(false);
const createKeyPairDialog = ref(false);
const keyPairForm = ref({ name: '' });
const keyPairFormRef = ref();
const createKeyPairLoading = ref(false);

// 计算属性实现v-model
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: string) => emit('update:modelValue', value),
});

/**
 * 获取密钥列表
 */
const getKeyPairsList = async () => {
  if (!props.aws_account_id) return;
  try {
    loading.value = true;
    const res = await getKeyPairs({ account_id: props.aws_account_id!, page: 1, pageSize: 999, region: props.region, has_secret: props.hasSecret });
    keyPairsList.value = res.list;
  } catch (error) {
    console.error('获取密钥列表失败:', error);
  } finally {
    loading.value = false;
  }
};
watch(
  () => props.region,
  () => {
    getKeyPairsList();
  }
);
watch(
  () => props.aws_account_id,
  () => {
    getKeyPairsList();
  }
);
const handleVisibleChange = async (visible: boolean) => {
  if (visible && keyPairsList.value.length === 0 && props.aws_account_id) {
    await getKeyPairsList();
  }
};
/**
 * 打开创建密钥弹窗
 */
const createKeyPair = () => {
  createKeyPairDialog.value = true;
  keyPairForm.value.name = '';
};

/**
 * 确认创建密钥
 */
const handleCreateKeyPair = async () => {
  try {
    const valid = await keyPairFormRef.value.validate();
    if (!valid) return;

    createKeyPairLoading.value = true;
    const res = await createKeyPairs({
      name: keyPairForm.value.name,
      aws_account_id: props.aws_account_id!,
      region: props.region,
    });
    keyPairForm.value.name = res.name;
    ElMessage.success('密钥创建成功');
    createKeyPairDialog.value = false;

    // 刷新密钥列表
    await getKeyPairsList();

    // 默认选中刚创建的密钥
    selectedValue.value = res.id;
  } catch (error) {
    console.error('创建密钥失败:', error);
    ElMessage.error('创建密钥失败');
  } finally {
    createKeyPairLoading.value = false;
  }
};

/**
 * 取消创建密钥
 */
const cancelCreateKeyPair = () => {
  createKeyPairDialog.value = false;
  keyPairForm.value.name = '';
};

// 表单验证规则
const keyPairRules = {
  name: [
    { required: true, message: '请输入密钥名称', trigger: 'blur' },
    { min: 1, max: 50, message: '密钥名称长度在 1 到 50 个字符', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_-]+$/, message: '密钥名称只能包含字母、数字、下划线和连字符', trigger: 'blur' },
  ],
};

// 组件挂载时获取数据
onMounted(() => {
  getKeyPairsList();
});
</script>

<style scoped>
.key-pair-selector {
  width: 100%;
}
</style>
