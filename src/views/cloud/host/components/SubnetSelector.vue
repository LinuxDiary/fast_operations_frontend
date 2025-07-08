<template>
  <div class="subnet-selector">
    <el-select v-model="selectedValue" placeholder="请选择子网">
      <el-option v-for="item in subnetsList" :key="item.SubnetId" :label="item.SubnetName" :value="item">
        <div class="subnet-option">
          <div class="subnet-name">{{ item.SubnetName }}</div>
          <div class="subnet-desc">{{ item.CidrBlock }} - {{ item.AvailabilityZone }}</div>
        </div>
      </el-option>
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getSubnets } from '@/api'
import { ElMessage } from 'element-plus'

// 定义props和emits
interface Props {
  modelValue?: any
}

interface Emits {
  (e: 'update:modelValue', value: any): void
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: null
})

const emit = defineEmits<Emits>()

// 响应式数据
const subnetsList = ref<any[]>([])

// 计算属性实现v-model
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: any) => emit('update:modelValue', value)
})

/**
 * 获取子网列表
 */
const getSubnetsList = async () => {
  try {
    subnetsList.value = await getSubnets()
  } catch (error) {
    console.error('获取子网列表失败:', error)
    ElMessage.error('获取子网列表失败')
  }
}

// 组件挂载时获取数据
onMounted(() => {
  getSubnetsList()
})
</script>

<style scoped>
.subnet-selector {
  width: 100%;
}

.subnet-option {
  padding: 4px 0;
}

.subnet-name {
  font-weight: 500;
  color: #303133;
  margin-bottom: 2px;
}

.subnet-desc {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}
</style>