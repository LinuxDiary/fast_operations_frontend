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
      loading-text="正在加载系统镜像..." no-data-text="暂无匹配的系统镜像" allow-create default-first-option
      @change="handleOptionSelect">
      <!-- 正常选项 -->
      <el-option v-for="item in displayOptions" :key="item.ImageId" :label="item.Description" :value="item.ImageId"
        :class="{ 'custom-image-option': item.isCustom, 'empty-placeholder-option': item.isEmpty, 'scroll-trigger-option': item.isScrollTrigger }"
        :disabled="item.isEmpty || item.isScrollTrigger"
        :data-scroll-trigger="item.isScrollTrigger ? 'true' : undefined">
        <!-- 滚动触发器选项 -->
        <template #default v-if="item.isScrollTrigger">
          <div class="scroll-trigger-content">
            <el-icon class="loading-icon">
              <Loading />
            </el-icon>
            <span>{{ item.Name }}</span>
            <div class="scroll-trigger-description">{{ item.Description }}</div>
          </div>
        </template>
        <!-- 正常选项 -->
        <template #default v-else-if="!item.isEmpty">
          <div class="system-option-description">
            <el-popover placement="left" :width="300" trigger="hover">
              <template #reference>
                <div class="system-option-title" :class="{ 'custom-title': item.isCustom }">
                  {{ item.Name || item.ImageId }}
                  <el-tag v-if="item.isCustom" type="success" size="small" style="margin-left: 8px;">自定义</el-tag>
                  <div class="instance-details-compact" :class="{ 'custom-description': item.isCustom }">
                    {{ item._compactDescription }}
                  </div>
                </div>
              </template>
              <div class="instance-details-full">
                <div class="detail-row" v-for="detail in item._detailsList" :key="detail.label">
                  <span class="detail-label">{{ detail.label }}:</span>
                  <span class="detail-value">{{ detail.value }}</span>
                </div>
              </div>
            </el-popover>
          </div>
        </template>
        <!-- 空状态显示 -->
        <template #default v-else>
          <el-empty :description="`当前${getSystemTypeName()}类型下暂无可用的系统镜像`" />
        </template>
      </el-option>
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, defineAsyncComponent, watch, nextTick, onUnmounted } from 'vue'
import { searchAmiList } from '@/api'
import { ElMessage } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'

// 常量配置
const INITIAL_DISPLAY_LIMIT = 50
const LOAD_MORE_SIZE = 30
const SCROLL_TRIGGER_ID = '__scroll_trigger__'
const EMPTY_PLACEHOLDER_ID = '__empty_placeholder__'
const CUSTOM_IMAGE_DESC = '自定义系统镜像'
const CUSTOM_IMAGE_CREATE_TEXT = '自定义系统镜像 - 点击创建'

const checkedType = ref('amazon')
const systemTypeList = [
  { name: "Amazon Linux", value: "amazon", icon: defineAsyncComponent(() => import("@/components/svgIcon/amazon.vue")) },
  { name: "MacOs", value: "macos", icon: defineAsyncComponent(() => import("@/components/svgIcon/macos.vue")) },
  { name: "Ubuntu", value: "ubuntu", icon: defineAsyncComponent(() => import("@/components/svgIcon/ubuntu.vue")) },
  { name: "Windows", value: "windows", icon: defineAsyncComponent(() => import("@/components/svgIcon/windows.vue")) },
  { name: "Red Hat", value: "redhat", icon: defineAsyncComponent(() => import("@/components/svgIcon/redhat.vue")) },
  { name: "SUSE Linux", value: "suse", icon: defineAsyncComponent(() => import("@/components/svgIcon/suse linux.vue")) },
  { name: "Debian", value: "debian", icon: defineAsyncComponent(() => import("@/components/svgIcon/debian.vue")) }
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
const categorizedSystemImages = ref<Record<string, any[]>>({})
const loading = ref(false)
const currentDisplayLimit = ref(INITIAL_DISPLAY_LIMIT)
const loadMoreObserver = ref<IntersectionObserver | null>(null)
const isLoadingMore = ref(false)

// 计算属性实现v-model
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: any) => {
    emit('update:modelValue', value)
  }
})

/**
 * 显示选项的计算属性，当没有真实选项时添加空状态占位符
 * 同时预计算详细信息以避免渲染时重复计算
 * 限制初始渲染数量以提升性能
 * 将已选择的镜像排在第一位
 */
const displayOptions = computed(() => {
  if (!loading.value && systemOption.value.length === 0) {
    return [{
      ImageId: EMPTY_PLACEHOLDER_ID,
      Name: '',
      Description: '',
      isEmpty: true,
      isCustom: false
    }]
  }

  // 将已选择的镜像排在第一位
  const sortedOptions = [...systemOption.value]
  if (selectedValue.value) {
    const selectedIndex = sortedOptions.findIndex(item => item.ImageId === selectedValue.value)
    if (selectedIndex > 0) {
      const selectedItem = sortedOptions.splice(selectedIndex, 1)[0]
      sortedOptions.unshift(selectedItem)
    }
  }

  // 限制显示数量并预计算详细信息
  const limitedOptions = sortedOptions.slice(0, currentDisplayLimit.value)
  const processedOptions = limitedOptions.map(item => ({
    ...item,
    _compactDescription: getCompactDescription(item),
    _detailsList: getDetailsList(item)
  }))

  // 添加滚动加载触发器
  if (sortedOptions.length > currentDisplayLimit.value) {
    processedOptions.push({
      ImageId: SCROLL_TRIGGER_ID,
      Name: '正在加载更多...',
      Description: `还有 ${sortedOptions.length - currentDisplayLimit.value} 项未显示`,
      isScrollTrigger: true,
      isCustom: false
    })
  }

  return processedOptions
})

/**
 * 过滤系统选项的计算属性
 */
const filteredSystemOptions = computed(() => {
  if (!checkedType.value) {
    return allSystemImages.value
  }

  return categorizedSystemImages.value[checkedType.value] || []
})

/**
 * 根据描述判断系统类型
 */
const getSystemTypeFromDescription = (description: string): string[] => {
  const desc = description.toLowerCase()
  const types: string[] = []

  if (desc.includes('amazon') || desc.includes('amzn')) {
    types.push('amazon')
  }
  if (desc.includes('macos') || desc.includes('mac')) {
    types.push('macos')
  }
  if (desc.includes('ubuntu')) {
    types.push('ubuntu')
  }
  if (desc.includes('windows') || desc.includes('win')) {
    types.push('windows')
  }
  if (desc.includes('red hat') || desc.includes('redhat') || desc.includes('rhel')) {
    types.push('redhat')
  }
  if (desc.includes('suse') || desc.includes('opensuse')) {
    types.push('suse')
  }
  if (desc.includes('debian')) {
    types.push('debian')
  }

  return types.length > 0 ? types : ['other']
}

/**
 * 分类系统镜像数据
 */
const categorizeSystemImages = (images: any[]) => {
  const categorized: Record<string, any[]> = {
    amazon: [],
    macos: [],
    ubuntu: [],
    windows: [],
    redhat: [],
    suse: [],
    debian: [],
    other: []
  }

  images.forEach(item => {
    const types = getSystemTypeFromDescription(item.Description || '')
    types.forEach(type => {
      categorized[type].push(item)
    })
  })

  return categorized
}

/**
 * 获取系统镜像列表
 */
const getSystemOption = async () => {
  try {
    loading.value = true
    const data = await searchAmiList()
    allSystemImages.value = data

    // 在获取数据时就进行分类
    categorizedSystemImages.value = categorizeSystemImages(data)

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
 */
const remoteMethod = (query: string) => {
  currentDisplayLimit.value = INITIAL_DISPLAY_LIMIT

  if (!query) {
    systemOption.value = filteredSystemOptions.value
    return
  }

  const searchText = query.toLowerCase()
  const filteredOptions = filteredSystemOptions.value.filter(item => {
    return (
      item.ImageId?.toLowerCase().includes(searchText) ||
      item.Name?.toLowerCase().includes(searchText) ||
      item.Description?.toLowerCase().includes(searchText) ||
      getCompactDescription(item).toLowerCase().includes(searchText)
    )
  })

  // 如果没有匹配的选项，添加自定义选项
  systemOption.value = filteredOptions.length === 0 && query.trim() ? [{
    ImageId: query.trim(),
    Name: query.trim(),
    Description: CUSTOM_IMAGE_DESC,
    isCustom: true,
    Architecture: '自定义',
    State: 'available',
    Public: false,
    ImageType: 'machine',
    PlatformDetails: '自定义',
    CreationDate: new Date().toISOString()
  }] : filteredOptions
}

/**
 * 生成紧凑的镜像描述
 */
const getCompactDescription = (item: any) => {
  if (item.isCustom) return CUSTOM_IMAGE_CREATE_TEXT

  const parts = [
    item.ImageId && `镜像ID: ${item.ImageId}`,
    item.Architecture && `架构: ${item.Architecture}`,
    item.PlatformDetails && `平台: ${item.PlatformDetails}`,
    item.State && `状态: ${item.State}`,
    `类型: ${item.Public ? '公共镜像' : '私有镜像'}`,
    item.ImageType && `镜像类型: ${item.ImageType}`,
    item.VirtualizationType && `虚拟化: ${item.VirtualizationType}`,
    item.Hypervisor && `Hypervisor: ${item.Hypervisor}`,
    item.BootMode && `启动模式: ${item.BootMode}`,
    item.RootDeviceType && `根设备: ${item.RootDeviceType}`,
    item.EnaSupport && '支持ENA',
    item.SriovNetSupport && `SRIOV: ${item.SriovNetSupport}`
  ].filter(Boolean)

  return parts.join(' ')
}

/**
 * 生成详细信息列表
 */
const getDetailsList = (item: any) => {
  if (item.isCustom) {
    return [
      { label: '镜像ID', value: item.ImageId },
      { label: '类型', value: CUSTOM_IMAGE_DESC },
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

/**
 * 处理加载更多逻辑
 */
const handleLoadMore = () => {
  if (isLoadingMore.value) return

  isLoadingMore.value = true

  // 模拟异步加载延迟，避免过于频繁的加载
  setTimeout(() => {
    currentDisplayLimit.value += LOAD_MORE_SIZE
    isLoadingMore.value = false

    // 重新设置观察器
    nextTick(() => {
      setupIntersectionObserver()
    })
  }, 100)
}

/**
 * 设置无限滚动观察器
 */
const setupIntersectionObserver = () => {
  if (loadMoreObserver.value) {
    loadMoreObserver.value.disconnect()
  }

  // 查找滚动触发器元素
  const triggerElement = document.querySelector('[data-scroll-trigger="true"]')
  if (!triggerElement) return

  loadMoreObserver.value = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !isLoadingMore.value) {
          handleLoadMore()
        }
      })
    },
    {
      root: null,
      rootMargin: '50px',
      threshold: 0.1
    }
  )

  loadMoreObserver.value.observe(triggerElement)
}

/**
 * 处理选项选择
 */
const handleOptionSelect = (value: string) => {
  if (value === SCROLL_TRIGGER_ID) {
    nextTick(() => {
      selectedValue.value = props.modelValue
    })
  }
}

// 监听系统类型变化
watch(checkedType, () => {
  emit('update:modelValue', null)
  currentDisplayLimit.value = INITIAL_DISPLAY_LIMIT
  systemOption.value = filteredSystemOptions.value
  nextTick(setupIntersectionObserver)
})

// 监听显示选项变化，重新设置观察器
watch(displayOptions, () => nextTick(setupIntersectionObserver), { flush: 'post' })

// 组件挂载时获取数据
onMounted(() => {
  getSystemOption()
})

// 组件卸载时清理观察器
onUnmounted(() => {
  if (loadMoreObserver.value) {
    loadMoreObserver.value.disconnect()
  }
})
</script>

<style lang="scss" scoped>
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

  // 滚动触发器选项样式
  .el-select-dropdown__item.scroll-trigger-option {
    background-color: #f8f9fa;
    border-top: 1px solid #e9ecef;
    cursor: default;
    pointer-events: none;

    .scroll-trigger-content {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 0;

      .el-icon.loading-icon {
        color: #409eff;
        animation: rotate 1s linear infinite;
      }

      span {
        font-weight: 500;
        color: #666;
      }

      .scroll-trigger-description {
        font-size: 12px;
        color: #909399;
        margin-left: auto;
      }
    }
  }

  // 旋转动画
  @keyframes rotate {
    from {
      transform: rotate(0deg);
    }

    to {
      transform: rotate(360deg);
    }
  }
}
</style>
<style>
.el-select-dropdown__wrap {
  max-height: 400px;
}
</style>
