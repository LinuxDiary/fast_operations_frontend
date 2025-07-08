<template>
  <div class="system-selector">
    <el-select v-model="selectedValue" placeholder="请选择系统">
      <el-option v-for="item in systemOption" :key="item.ImageId" :label="item.ImageName" :value="item">
        <div class="system-option">
          <div class="system-option-title">{{ item.ImageName }}</div>
          <div class="system-option-desc">{{ item.ImageDescription }}</div>
        </div>
      </el-option>
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { searchAmiList } from '@/api'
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
const systemOption = ref<any[]>([])

// 计算属性实现v-model
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: any) => emit('update:modelValue', value)
})

/**
 * 获取系统镜像列表
 */
const getSystemOption = async () => {
  try {
    systemOption.value = await searchAmiList()
  } catch (error) {
    console.error('获取系统镜像列表失败:', error)
    ElMessage.error('获取系统镜像列表失败')
  }
}

// 组件挂载时获取数据
onMounted(() => {
  getSystemOption()
})
</script>

<style scoped>
.system-selector {
  width: 100%;
}

.system-option {
  padding: 4px 0;
}

.system-option-title {
  font-weight: 500;
  color: #303133;
  margin-bottom: 2px;
}

.system-option-desc {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}
</style>