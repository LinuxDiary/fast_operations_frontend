<template>
  <!-- <div class="instance-type-selector"> -->
  <el-select
    v-model="selectedValue"
    fit-input-width
    popper-class="instance-type-option"
    filterable
    remote
    reserve-keyword
    placeholder="请选择或输入实例类型"
    :remote-method="remoteMethod"
    :loading="loading"
    loading-text="正在加载实例类型..."
    no-data-text="暂无匹配的实例类型"
    allow-create
    default-first-option
    :disabled="disabled"
    style="width: 100%"
  >
    <el-option
      v-for="item in systemOption"
      :key="item.InstanceType"
      :value="item.InstanceType"
      :class="{ 'custom-instance-option': item.isCustom }"
    >
      <template #default>
        <div class="system-option-description">
          <el-popover placement="left" :width="300" trigger="hover">
            <template #reference>
              <div class="system-option-title" :class="{ 'custom-title': item.isCustom }">
                {{ item.InstanceType }}
                <el-tag v-if="item.isCustom" type="success" size="small" style="margin-left: 8px">自定义</el-tag>
                <div class="instance-details-compact" :class="{ 'custom-description': item.isCustom }">
                  {{ getCompactDescription(item) }}
                </div>
              </div>
            </template>
            <div class="instance-details-full">
              <div class="detail-row" v-for="detail in getDetailsList(item)" :key="detail.label">
                <span class="detail-label">{{ detail.label }}:</span>
                <span class="detail-value">{{ detail.value }}</span>
              </div>
            </div>
          </el-popover>
        </div>
      </template>
    </el-option>
  </el-select>

  <!-- 选中实例类型信息显示 -->
  <div v-if="selectedInstanceInfo" class="selected-instance-info">
    <!-- <div class="info-title">选中的实例类型信息</div> -->
    <div class="info-content">
      <div class="info-item">
        <span class="info-label">实例类型:</span>
        <span class="info-value">{{ selectedInstanceInfo.InstanceType }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">CPU:</span>
        <span class="info-value">{{ selectedInstanceInfo.VCpuInfo?.DefaultVCpus || 0 }}vCPU</span>
      </div>
      <div class="info-item">
        <span class="info-label">内存:</span>
        <span class="info-value">{{ Math.round((selectedInstanceInfo.MemoryInfo?.SizeInMiB || 0) / 1024) }}GB</span>
      </div>
      <div class="info-item">
        <span class="info-label">处理器:</span>
        <span class="info-value">{{ selectedInstanceInfo.ProcessorInfo?.Manufacturer || '未知' }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">架构:</span>
        <span class="info-value">{{
          selectedInstanceInfo.ProcessorInfo?.SupportedArchitectures?.join(', ') || '未知'
        }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">网络性能:</span>
        <span class="info-value">{{ selectedInstanceInfo.NetworkInfo?.NetworkPerformance || '未知' }}</span>
      </div>
      <div class="info-item">
        <span class="info-label">存储类型:</span>
        <span class="info-value">{{
          selectedInstanceInfo.InstanceStorageSupported
            ? `${selectedInstanceInfo.InstanceStorageInfo?.TotalSizeInGB || 0}GB SSD`
            : 'EBS存储'
        }}</span>
      </div>
      <div class="info-item" v-if="selectedInstanceInfo.isCustom">
        <span class="info-label">类型:</span>
        <span class="info-value custom-tag">自定义实例</span>
      </div>
    </div>
  </div>
  <!-- </div> -->
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { getInstanceType } from '@/api';

// 定义props和emits
interface Props {
  modelValue?: any;
  disabled?: boolean;
  architectureFilter?: string;
}

interface Emits {
  (e: 'update:modelValue', value: any): void;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: null,
  disabled: false,
  architectureFilter: '',
});

const emit = defineEmits<Emits>();

// 响应式数据
const systemOption = ref<any[]>([]);
const allInstanceTypes = ref<any[]>([]);
const loading = ref(false);

// 计算属性实现v-model
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: any) => emit('update:modelValue', value),
});

// 计算属性：获取选中的实例类型信息
const selectedInstanceInfo = computed(() => {
  if (!props.modelValue || !allInstanceTypes.value.length) {
    return null;
  }

  // 从所有实例类型中查找选中的实例
  const selectedInstance = allInstanceTypes.value.find(instance => instance.InstanceType === props.modelValue);

  // 如果没找到，可能是自定义实例，从当前显示选项中查找
  if (!selectedInstance && systemOption.value.length) {
    const customInstance = systemOption.value.find(instance => instance.InstanceType === props.modelValue);
    if (customInstance) {
      return customInstance;
    }
  }

  return selectedInstance || null;
});

// 根据架构过滤实例类型
const filteredInstanceTypes = computed(() => {
  if (!props.architectureFilter || !allInstanceTypes.value.length) {
    return allInstanceTypes.value;
  }

  return allInstanceTypes.value.filter(instance => {
    const supportedArchitectures = instance.ProcessorInfo?.SupportedArchitectures || [];
    return supportedArchitectures.includes(props.architectureFilter);
  });
});

// watch(()=>props.aws_account_id,()=>{
//   getInstanceTypeList()
// })

// 监听架构过滤变化，更新显示的实例类型
watch([filteredInstanceTypes, () => props.architectureFilter], () => {
  systemOption.value = filteredInstanceTypes.value;
  // 如果当前选中的实例类型不支持新的架构，清空选择
  if (props.modelValue && props.architectureFilter) {
    const currentInstance = allInstanceTypes.value.find(instance => instance.InstanceType === props.modelValue);
    if (currentInstance) {
      const supportedArchitectures = currentInstance.ProcessorInfo?.SupportedArchitectures || [];
      if (!supportedArchitectures.includes(props.architectureFilter)) {
        emit('update:modelValue', null);
      }
    }
  }
});
/**
 * 获取实例类型列表
 */
const getInstanceTypeList = async () => {
  try {
    loading.value = true;
    const data = await getInstanceType();
    allInstanceTypes.value = data;
    systemOption.value = filteredInstanceTypes.value;
  } catch (error) {
    console.error('获取实例类型列表失败:', error);
  } finally {
    loading.value = false;
  }
};

/**
 * 远程搜索方法（本地搜索）
 * @param query 搜索关键词
 */
const remoteMethod = (query: string) => {
  if (query) {
    const searchText = query.toLowerCase();
    const filteredOptions = filteredInstanceTypes.value.filter(item => {
      return (
        item.InstanceType?.toLowerCase().includes(searchText) ||
        getCompactDescription(item).toLowerCase().includes(searchText)
      );
    });

    // 如果没有匹配的选项且输入不为空，添加自定义选项
    if (filteredOptions.length === 0 && query.trim()) {
      systemOption.value = [
        {
          InstanceType: query.trim(),
          isCustom: true,
          VCpuInfo: { DefaultVCpus: 0 },
          MemoryInfo: { SizeInMiB: 0 },
          ProcessorInfo: { SupportedArchitectures: [props.architectureFilter || '自定义'] },
          CurrentGeneration: true,
          InstanceStorageSupported: false,
          NetworkInfo: { NetworkPerformance: '自定义' },
        },
      ];
    } else {
      systemOption.value = filteredOptions;
    }
  } else {
    systemOption.value = filteredInstanceTypes.value;
  }
};

/**
 * 生成紧凑的实例描述
 * @param item 实例信息对象
 * @returns 格式化的紧凑描述字符串
 */
const getCompactDescription = (item: any) => {
  // 如果是自定义实例类型
  if (item.isCustom) {
    return '自定义实例类型 - 点击创建';
  }

  const cpu = item.VCpuInfo?.DefaultVCpus || 0;
  const memory = Math.round(item.MemoryInfo?.SizeInMiB / 1024) || 0;
  const arch = item.ProcessorInfo?.SupportedArchitectures?.[0] || '';
  const currentGen = item.CurrentGeneration ? '最新一代' : '上一代';
  const freeTier = item.FreeTierEligible ? '免费套餐' : '';
  const storage = item.InstanceStorageSupported ? `${item.InstanceStorageInfo?.TotalSizeInGB}GB SSD` : 'EBS存储';
  const networkPerf = item.NetworkInfo?.NetworkPerformance || '';
  const processor = item.ProcessorInfo?.Manufacturer || '';
  const clockSpeed = item.ProcessorInfo?.SustainedClockSpeedInGhz || '';
  const virtualization = item.SupportedVirtualizationTypes?.[0] || '';
  const hypervisor = item.Hypervisor || '';
  const usageClass = item.SupportedUsageClasses?.[0] || '';
  const rootDevice = item.SupportedRootDeviceTypes?.[0] || '';
  const hibernation = item.HibernationSupported ? '支持休眠' : '';
  const dedicatedHost = item.DedicatedHostsSupported ? '支持专用主机' : '';

  const parts = [
    `实例类型: ${item.InstanceType}`,
    `CPU: ${cpu}vCPU`,
    `内存: ${memory}GiB`,
    `架构: ${arch}`,
    `代次: ${currentGen}`,
    `存储: ${storage}`,
    `网络性能: ${networkPerf}`,
    processor && `处理器: ${processor}`,
    clockSpeed && `主频: ${clockSpeed}GHz`,
    `虚拟化: ${virtualization}`,
    `Hypervisor: ${hypervisor}`,
    usageClass && `使用类别: ${usageClass}`,
    rootDevice && `根设备: ${rootDevice}`,
    freeTier && `套餐: ${freeTier}`,
    hibernation,
    dedicatedHost,
  ].filter(Boolean);

  return parts.join(' ');
};

/**
 * 生成详细信息列表
 * @param item 实例信息对象
 * @returns 详细信息数组
 */
const getDetailsList = (item: any) => {
  // 如果是自定义实例类型
  if (item.isCustom) {
    return [
      { label: '实例类型', value: item.InstanceType },
      { label: '类型', value: '自定义实例类型' },
      { label: '说明', value: '这是一个自定义的实例类型，具体配置请参考云服务商文档' },
    ];
  }

  const details = [
    { label: '实例类型', value: item.InstanceType },
    { label: 'CPU', value: `${item.VCpuInfo?.DefaultVCpus}核 ${item.VCpuInfo?.DefaultCores}物理核心` },
    { label: '内存', value: `${Math.round(item.MemoryInfo?.SizeInMiB / 1024)}GB` },
    {
      label: '处理器',
      value: `${item.ProcessorInfo?.Manufacturer} ${item.ProcessorInfo?.SustainedClockSpeedInGhz}GHz`,
    },
    { label: '架构', value: item.ProcessorInfo?.SupportedArchitectures?.join(', ') },
    { label: '网络性能', value: item.NetworkInfo?.NetworkPerformance },
    { label: '虚拟化类型', value: item.SupportedVirtualizationTypes?.join(', ') },
    { label: '使用类别', value: item.SupportedUsageClasses?.join(', ') },
    { label: '根设备类型', value: item.SupportedRootDeviceTypes?.join(', ') },
    { label: 'Hypervisor', value: item.Hypervisor },
    { label: '当前代', value: item.CurrentGeneration ? '是' : '否' },
    { label: '免费套餐', value: item.FreeTierEligible ? '符合条件' : '不符合' },
    { label: '休眠支持', value: item.HibernationSupported ? '支持' : '不支持' },
    { label: '专用主机支持', value: item.DedicatedHostsSupported ? '支持' : '不支持' },
  ];

  if (item.InstanceStorageSupported) {
    details.splice(4, 0, {
      label: '本地存储',
      value: `${item.InstanceStorageInfo?.TotalSizeInGB}GB ${item.InstanceStorageInfo?.Disks?.[0]?.Type?.toUpperCase()}`,
    });
  }

  if (item.EbsInfo) {
    details.push({ label: 'EBS优化', value: item.EbsInfo.EbsOptimizedSupport });
    details.push({ label: 'EBS加密', value: item.EbsInfo.EncryptionSupport });
  }

  return details;
};
// 组件挂载时获取数据
onMounted(() => {
  getInstanceTypeList();
});
</script>

<style lang="scss">
.instance-type-option {
  max-width: 100%;

  .el-select-dropdown__item {
    &.is-selected {
      // height: 100px;
      color: #000;
      background: rgba(3, 191, 138, 0.1);
      border-radius: 4px 4px 4px 4px;
      border: 1px solid #03bf8a;
    }

    height: 100px;
    padding: 8px;

    .system-option-title {
      font-size: 14px;
      font-weight: 500;
      margin-bottom: 4px;
      line-height: 1.4;

      &.custom-title {
        color: #67c23a;
        font-weight: 600;
      }
    }

    &.custom-instance-option {
      background-color: #f0f9ff;
      border-left: 3px solid #67c23a;

      &:hover {
        background-color: #e6f7ff;
      }

      &.is-selected {
        background: rgba(103, 194, 58, 0.1);
        border: 1px solid #67c23a;
      }
    }
  }
}
.system-option-title {
  height: 16px;
}

.instance-details-compact {
  margin-top: 4px;
  font-size: 12px;
  color: #00000080;
  height: 51px;
  overflow: hidden;
  cursor: pointer;
  margin: 8px 0;
  line-height: 1.4;
  word-wrap: break-word;
  white-space: normal;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  text-overflow: ellipsis;

  &:hover {
    // color: #409eff;
  }

  &.custom-description {
    color: #67c23a;
    font-weight: 500;
    font-style: italic;
  }
}

.instance-details-full {
  .detail-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    padding: 4px 0;
    border-bottom: 1px solid #f0f0f0;

    &:last-child {
      margin-bottom: 0;
      border-bottom: none;
    }

    .detail-label {
      font-weight: 500;
      color: #333;
      min-width: 80px;
      flex-shrink: 0;
      font-size: 12px;
    }

    .detail-value {
      color: #666;
      text-align: right;
      font-size: 12px;
      word-break: break-all;

      &.eligible {
        color: #67c23a;
        font-weight: 500;
      }
    }
  }
}

// 选中实例类型信息显示样式
.selected-instance-info {
  width: 100%;
  margin-top: 6px;
  padding: 6px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e9ecef;

  .info-title {
    font-size: 14px;
    font-weight: 600;
    color: #333;
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid #dee2e6;
  }

  .info-content {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 4px;
  }

  .info-item {
    display: flex;
    align-items: center;
    font-size: 13px;
    line-height: 14px;
    .info-label {
      font-weight: 500;
      color: #666;
      min-width: 80px;
      flex-shrink: 0;
    }

    .info-value {
      color: #333;
      word-break: break-all;

      &.custom-tag {
        color: #67c23a;
        font-weight: 600;
      }
    }
  }
}
</style>
