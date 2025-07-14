<template>
  <div class="system-warp">
    <div class="system-type-list">

      <div class="system-type" v-for="item in systemTypeList" :key="item.value"
        :class="item.value === checkedType ? 'active' : ''" @click="checkedType = item.value">
        <span>{{ item.name }}</span>
        <div class="icon-box">
          <component :is="item.icon" class="icon" />
        </div>
      </div>
    </div>
    <el-select v-model="selectedValue" fit-input-width popper-class="system-image-option" filterable remote
      reserve-keyword placeholder="请选择或输入系统镜像" :remote-method="remoteMethod" :loading="loading"
      loading-text="正在加载系统镜像..." no-data-text="暂无匹配的系统镜像" allow-create default-first-option>
      <!-- 正常选项 -->
      <el-option v-for="item in displayOptions" :key="item.ImageId" :label="item.Description" :value="item.ImageId"
        :class="{ 'custom-image-option': item.isCustom, 'empty-placeholder-option': item.isEmpty }"
        :disabled="item.isEmpty">
        <template #default="scoped" v-if="!item.isEmpty">
          <div class="system-option-description">
            <el-popover placement="left" :width="300" trigger="hover">
              <template #reference>
                <div class="system-option-title" :class="{ 'custom-title': item.isCustom }">
                  {{ item.Name || item.ImageId }}
                  <el-tag v-if="item.isCustom" type="success" size="small" style="margin-left: 8px;">自定义</el-tag>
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
        <!-- 空状态显示 -->
        <template #default="scoped" v-else>
          <el-empty :description="`当前${getSystemTypeName()}类型下暂无可用的系统镜像`" />
        </template>
      </el-option>
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, defineAsyncComponent, watch } from 'vue'
import { searchAmiList } from '@/api'
import { ElMessage } from 'element-plus'
import amazon from "@/components/svgIcon/amazon.vue"
const checkedType = ref('amazon')
const systemTypeList = [
  {
    name: "Amazon Linux",
    value: "amazon",
    icon: defineAsyncComponent(() => import("@/components/svgIcon/amazon.vue"))
  },
  {
    name: "MacOs",
    value: "macos",
    icon: defineAsyncComponent(() => import("@/components/svgIcon/macos.vue"))
  },
  {
    name: "Ubuntu",
    value: "ubuntu",
    icon: defineAsyncComponent(() => import("@/components/svgIcon/ubuntu.vue"))
  },
  {
    name: "Windows",
    value: "windows",
    icon: defineAsyncComponent(() => import("@/components/svgIcon/windows.vue"))
  },
  {
    name: "Red Hat",
    value: "redhat",
    icon: defineAsyncComponent(() => import("@/components/svgIcon/redhat.vue"))
  },
  {
    name: "SUSE Linux",
    value: "suse",
    icon: defineAsyncComponent(() => import("@/components/svgIcon/suse linux.vue"))
  },
  {
    name: "Debian",
    value: "debian",
    icon: defineAsyncComponent(() => import("@/components/svgIcon/debian.vue"))
  },
]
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
const allSystemImages = ref<any[]>([])
const loading = ref(false)

// 计算属性实现v-model
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: any) => {
    emit('update:modelValue', value)
  }
})

/**
 * 显示选项的计算属性，当没有真实选项时添加空状态占位符
 */
const displayOptions = computed(() => {
  if (!loading.value && systemOption.value.length === 0) {
    // 当没有选项且不在加载状态时，添加空状态占位选项
    return [{
      ImageId: '__empty_placeholder__',
      Name: '',
      Description: '',
      isEmpty: true,
      isCustom: false
    }]
  }
  return systemOption.value
})

/**
 * 过滤系统选项的计算属性
 */
const filteredSystemOptions = computed(() => {
  if (!checkedType.value || !allSystemImages.value.length) {
    return allSystemImages.value
  }

  return allSystemImages.value.filter(item => {
    const description = item.Description?.toLowerCase() || ''
    const selectedType = checkedType.value

    switch (selectedType) {
      case 'amazon':
        return description.includes('amazon') || description.includes('amzn')
      case 'macos':
        return description.includes('macos') || description.includes('mac')
      case 'ubuntu':
        return description.includes('ubuntu')
      case 'windows':
        return description.includes('windows') || description.includes('win')
      case 'redhat':
        return description.includes('red hat') || description.includes('redhat') || description.includes('rhel')
      case 'suse':
        return description.includes('suse') || description.includes('opensuse')
      case 'debian':
        return description.includes('debian')
      default:
        return true
    }
  })
})

/**
 * 获取系统镜像列表
 */
const getSystemOption = async () => {
  try {
    loading.value = true
    const data = await searchAmiList()
    allSystemImages.value = data
    systemOption.value = filteredSystemOptions.value
  } catch (error) {
    console.error('获取系统镜像列表失败:', error)
    ElMessage.error('获取系统镜像列表失败')
  } finally {
    loading.value = false
  }
}

/**
 * 获取当前系统类型名称
 */
const getSystemTypeName = () => {
  const currentType = systemTypeList.find(item => item.value === checkedType.value)
  return currentType ? currentType.name : '未知'
}

/**
 * 远程搜索方法（本地搜索）
 * @param query 搜索关键词
 */
const remoteMethod = (query: string) => {
  if (query) {
    const searchText = query.toLowerCase()
    const filteredOptions = filteredSystemOptions.value.filter(item => {
      return (
        item.ImageId?.toLowerCase().includes(searchText) ||
        item.Name?.toLowerCase().includes(searchText) ||
        item.Description?.toLowerCase().includes(searchText) ||
        getCompactDescription(item).toLowerCase().includes(searchText)
      )
    })

    // 如果没有匹配的选项且输入不为空，添加自定义选项
    if (filteredOptions.length === 0 && query.trim()) {
      systemOption.value = [{
        ImageId: query.trim(),
        Name: query.trim(),
        Description: '自定义系统镜像',
        isCustom: true,
        Architecture: '自定义',
        State: 'available',
        Public: false,
        ImageType: 'machine',
        PlatformDetails: '自定义',
        CreationDate: new Date().toISOString()
      }]
    } else {
      systemOption.value = filteredOptions
    }
  } else {
    systemOption.value = filteredSystemOptions.value
  }
}

/**
 * 生成紧凑的镜像描述
 * @param item 镜像信息对象
 * @returns 格式化的紧凑描述字符串
 */
const getCompactDescription = (item: any) => {
  // 如果是自定义镜像
  if (item.isCustom) {
    return '自定义系统镜像 - 点击创建'
  }

  const imageId = item.ImageId || ''
  const architecture = item.Architecture || ''
  const platform = item.PlatformDetails || ''
  const state = item.State || ''
  const isPublic = item.Public ? '公共镜像' : '私有镜像'
  const imageType = item.ImageType || ''
  const virtualization = item.VirtualizationType || ''
  const hypervisor = item.Hypervisor || ''
  const bootMode = item.BootMode || ''
  const rootDevice = item.RootDeviceType || ''
  const enaSupport = item.EnaSupport ? '支持ENA' : ''
  const sriovSupport = item.SriovNetSupport || ''

  const parts = [
    `镜像ID: ${imageId}`,
    `架构: ${architecture}`,
    `平台: ${platform}`,
    `状态: ${state}`,
    `类型: ${isPublic}`,
    `镜像类型: ${imageType}`,
    virtualization && `虚拟化: ${virtualization}`,
    hypervisor && `Hypervisor: ${hypervisor}`,
    bootMode && `启动模式: ${bootMode}`,
    rootDevice && `根设备: ${rootDevice}`,
    enaSupport,
    sriovSupport && `SRIOV: ${sriovSupport}`
  ].filter(Boolean)

  return parts.join(' ')
}

/**
 * 生成详细信息列表
 * @param item 镜像信息对象
 * @returns 详细信息数组
 */
const getDetailsList = (item: any) => {
  // 如果是自定义镜像
  if (item.isCustom) {
    return [
      { label: '镜像ID', value: item.ImageId },
      { label: '类型', value: '自定义系统镜像' },
      { label: '说明', value: '这是一个自定义的系统镜像，具体配置请参考云服务商文档' }
    ]
  }

  const details = [
    { label: '镜像ID', value: item.ImageId },
    { label: '镜像名称', value: item.Name },
    { label: '描述', value: item.Description },
    { label: '架构', value: item.Architecture },
    { label: '平台详情', value: item.PlatformDetails },
    { label: '状态', value: item.State },
    { label: '镜像类型', value: item.ImageType },
    { label: '可见性', value: item.Public ? '公共镜像' : '私有镜像' },
    { label: '拥有者ID', value: item.OwnerId },
    { label: '创建日期', value: new Date(item.CreationDate).toLocaleString() }
  ]

  if (item.VirtualizationType) {
    details.push({ label: '虚拟化类型', value: item.VirtualizationType })
  }

  if (item.Hypervisor) {
    details.push({ label: 'Hypervisor', value: item.Hypervisor })
  }

  if (item.BootMode) {
    details.push({ label: '启动模式', value: item.BootMode })
  }

  if (item.RootDeviceType) {
    details.push({ label: '根设备类型', value: item.RootDeviceType })
  }

  if (item.RootDeviceName) {
    details.push({ label: '根设备名称', value: item.RootDeviceName })
  }

  if (item.EnaSupport !== undefined) {
    details.push({ label: 'ENA支持', value: item.EnaSupport ? '支持' : '不支持' })
  }

  if (item.SriovNetSupport) {
    details.push({ label: 'SRIOV网络支持', value: item.SriovNetSupport })
  }

  if (item.DeprecationTime) {
    details.push({ label: '弃用时间', value: new Date(item.DeprecationTime).toLocaleString() })
  }

  if (item.BlockDeviceMappings && item.BlockDeviceMappings.length > 0) {
    const blockDevices = item.BlockDeviceMappings.map((device: any) => {
      if (device.Ebs) {
        return `${device.DeviceName}: ${device.Ebs.VolumeSize}GB ${device.Ebs.VolumeType}`
      } else if (device.VirtualName) {
        return `${device.DeviceName}: ${device.VirtualName}`
      }
      return device.DeviceName
    }).join(', ')
    details.push({ label: '块设备映射', value: blockDevices })
  }

  return details
}

// 监听系统类型变化，清空当前选中的镜像并更新选项
watch(checkedType, () => {
  emit('update:modelValue', null)
  systemOption.value = filteredSystemOptions.value
})

// 监听过滤选项变化，更新下拉选项
watch(filteredSystemOptions, (newOptions) => {
  systemOption.value = newOptions
}, { immediate: true })

// 组件挂载时获取数据
onMounted(() => {
  getSystemOption()
})
</script>

<style lang="scss" scoped>
// .system-selector {
//   width: 100%;
// }

// .system-option {
//   padding: 4px 0;
// }

// .system-option-title {
//   font-weight: 500;
//   color: #303133;
//   margin-bottom: 2px;
// }

// .system-option-desc {
//   font-size: 12px;
//   color: #909399;
//   // line-height: 1.4;
// }
.system-warp {
  cursor: pointer;

  .system-type-list {
    display: flex;
    gap: 20px;
  }

  .system-type {
    height: 130px;
    margin-bottom: 20px;
    border-radius: 4px 4px 4px 4px;
    border: 1px solid #00000033;
    padding: 18px 10px;
    width: 97px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;

    &.active {

      border: 1px solid #03BF8A;
      background-image: url('@/assets/cloud/system-bg.png');
      background-size: 48px 52px;
      background-position: bottom right;
      background-repeat: no-repeat;
    }

    span {
      line-height: 1.4;
      display: inline-block;
    }

    .icon-box {
      width: 48px;
      height: 48px;
      // margin: 0 auto 12px auto;
      display: flex;
      align-items: center;
      justify-content: center;

      .icon {
        max-width: 100%;
        max-height: 100%;
        width: auto;
        height: auto;
        object-fit: contain;
      }
    }
  }

  .system-list {
    margin-bottom: 20px;
    // width: 180px;
    height: 76px;
    border-radius: 4px 4px 4px 4px;
    border: 1px solid #00000033;
    padding: 20px;
    display: flex;
    align-items: center;
    font-weight: 500;
    font-size: 14px;
    color: #000000;

    span {

      overflow: hidden;
      text-overflow: ellipsis;
      //文字溢出两行省略
      display: -webkit-box;
      -webkit-line-clamp: 2;
      line-clamp: 2;
      -webkit-box-orient: vertical;
      word-break: break-all;
    }

    line-height: 1.4;

    &.active {

      border: 1px solid #03BF8A;
      background-image: url('@/assets/cloud/system-bg.png');
      background-size: 48px 52px;
      background-position: bottom right;
      background-repeat: no-repeat;
    }
  }
}

.system-image-option {
  max-width: 100%;

  .el-select-dropdown__item {
    &.is-selected {
      color: #000;
      background: rgba(3, 191, 138, 0.1);
      border-radius: 4px 4px 4px 4px;
      border: 1px solid #03BF8A;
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

    &.custom-image-option {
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

// 空状态样式
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30px 20px;
  text-align: center;

  .empty-icon {
    margin-bottom: 12px;
    opacity: 0.6;
  }

  .empty-text {
    .empty-title {
      font-size: 14px;
      font-weight: 500;
      color: #303133;
      margin: 0 0 6px 0;
    }

    .empty-description {
      font-size: 12px;
      color: #909399;
      margin: 0;
      line-height: 1.4;
    }
  }
}

// 空状态占位选项样式
.system-image-option {
  .el-select-dropdown__item.empty-placeholder-option {
    cursor: default;
    padding: 0;
    height: auto;

    &:hover {
      background-color: transparent;
    }

    &.is-disabled {
      color: inherit;
      cursor: default;
    }
  }
}
</style>
<style>
.el-select-dropdown__wrap {
  max-height: 400px;
}
</style>