<template>
  <div class="instance-type-selector">
    <el-select 
      v-model="selectedValue" 
      placeholder="请选择实例类型" 
      filterable
      remote
      :remote-method="remoteMethod"
      :loading="loading"
      loading-text="加载中..."
      no-data-text="暂无数据"
    >
      <el-option 
        v-for="item in systemOption" 
        :key="item.InstanceType" 
        :label="item.InstanceType" 
        :value="item"
        class="instance-type-option"
      >
        <div class="instance-details">
          <div class="instance-type-name">{{ item.InstanceType }}</div>
          <el-popover 
            placement="right" 
            :width="300" 
            trigger="hover"
            :content="getDetailsList(item)"
          >
            <template #reference>
              <div class="instance-details-compact">
                {{ getCompactDescription(item) }}
              </div>
            </template>
            <div class="instance-details-full">
              <div v-for="detail in getDetailsList(item).split('\n')" :key="detail" class="detail-item">
                {{ detail }}
              </div>
            </div>
          </el-popover>
        </div>
      </el-option>
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getInstanceType } from '@/api'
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
const allInstanceTypes = ref<any[]>([])
const loading = ref(false)

// 计算属性实现v-model
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: any) => emit('update:modelValue', value)
})

/**
 * 获取实例类型列表
 */
const getInstanceTypeList = async () => {
  try {
    loading.value = true
    const data = await getInstanceType()
    allInstanceTypes.value = data
    systemOption.value = data
  } catch (error) {
    console.error('获取实例类型列表失败:', error)
    ElMessage.error('获取实例类型列表失败')
  } finally {
    loading.value = false
  }
}

/**
 * 远程搜索方法（本地搜索）
 */
const remoteMethod = (query: string) => {
  if (query) {
    systemOption.value = allInstanceTypes.value.filter(item => {
      const searchText = query.toLowerCase()
      return (
        item.InstanceType?.toLowerCase().includes(searchText) ||
        getCompactDescription(item).toLowerCase().includes(searchText)
      )
    })
  } else {
    systemOption.value = allInstanceTypes.value
  }
}

/**
 * 获取紧凑描述信息
 */
const getCompactDescription = (item: any) => {
  const details = [
    item.CPU ? `CPU: ${item.CPU}核` : '',
    item.Memory ? `内存: ${item.Memory}GB` : '',
    item.NetworkPerformance ? `网络性能: ${item.NetworkPerformance}` : '',
    item.ProcessorType ? `处理器: ${item.ProcessorType}` : '',
    item.Frequency ? `主频: ${item.Frequency}` : '',
    item.VirtualizationType ? `虚拟化: ${item.VirtualizationType}` : '',
    item.Hypervisor ? `Hypervisor: ${item.Hypervisor}` : '',
    item.InstanceCategory ? `使用类别: ${item.InstanceCategory}` : '',
    item.RootDeviceType ? `根设备: ${item.RootDeviceType}` : '',
    item.HibernationSupported ? `休眠支持: ${item.HibernationSupported ? '是' : '否'}` : '',
    item.DedicatedHostsSupported ? `专用主机支持: ${item.DedicatedHostsSupported ? '是' : '否'}` : ''
  ].filter(Boolean)
  
  return details.join(' ')
}

/**
 * 获取详细信息列表
 */
const getDetailsList = (item: any) => {
  const details = [
    `实例类型: ${item.InstanceType || 'N/A'}`,
    `CPU: ${item.CPU || 'N/A'}核`,
    `内存: ${item.Memory || 'N/A'}GB`,
    `网络性能: ${item.NetworkPerformance || 'N/A'}`,
    `处理器类型: ${item.ProcessorType || 'N/A'}`,
    `主频: ${item.Frequency || 'N/A'}`,
    `虚拟化类型: ${item.VirtualizationType || 'N/A'}`,
    `Hypervisor: ${item.Hypervisor || 'N/A'}`,
    `使用类别: ${item.InstanceCategory || 'N/A'}`,
    `根设备类型: ${item.RootDeviceType || 'N/A'}`,
    `休眠支持: ${item.HibernationSupported ? '是' : '否'}`,
    `专用主机支持: ${item.DedicatedHostsSupported ? '是' : '否'}`
  ]
  
  return details.join('\n')
}

// 组件挂载时获取数据
onMounted(() => {
  getInstanceTypeList()
})
</script>

<style scoped>
.instance-type-selector {
  width: 100%;
}

.instance-type-option {
  max-width: 100%;
  height: auto !important;
  min-height: 60px;
  padding: 8px 20px;
  white-space: normal;
  word-wrap: break-word;
}

.instance-details {
  width: 100%;
}

.instance-type-name {
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
}

.instance-details-compact {
  font-size: 12px;
  height: auto;
  min-height: 20px;
  max-height: 60px;
  line-height: 1.4;
  word-wrap: break-word;
  white-space: normal;
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.instance-details-full {
  font-size: 13px;
  line-height: 1.6;
}

.detail-item {
  margin-bottom: 4px;
  padding: 2px 0;
  border-bottom: 1px solid #f0f0f0;
}

.detail-item:last-child {
  border-bottom: none;
  margin-bottom: 0;
}
</style>