<template>
  <div class="security-group-selector">
    <el-select v-model="selectedValue" placeholder="请选择策略安全组" multiple>
      <el-option v-for="item in securityGroupsList" :key="item.id" :label="item.group_name || item.group_id" :value="item.id">
      </el-option>
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import {  security } from '@/api'

// 定义props和emits
interface Props {
  modelValue?: any[]
  aws_account_id?: string
}

interface Emits {
  (e: 'update:modelValue', value: any[]): void
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: () => []
})

const emit = defineEmits<Emits>()

// 响应式数据
const securityGroupsList = ref<any[]>([])

// 计算属性实现v-model
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: any[]) => emit('update:modelValue', value)
})

watch(()=>props.aws_account_id,()=>{
  getSecurityGroupsList()
})
/**
 * 获取安全组列表
 */
const getSecurityGroupsList = async () => {
  try {
    securityGroupsList.value = (await security.getList({
      aws_account_id: props.aws_account_id!
    })).list || []
  } catch (error) {
    console.error('获取安全组列表失败:', error)
  }
}

// 组件挂载时获取数据
onMounted(() => {
  getSecurityGroupsList()
})
</script>

<style scoped>
.security-group-selector {
  width: 100%;
}

.security-group-option {
  padding: 4px 0;
}

.security-group-name {
  font-weight: 500;
  color: #303133;
  margin-bottom: 2px;
}

.security-group-desc {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}
</style>
