<template>
  <div class="system-warp">
    <div class="system-type-list" v-if="!disabled">

      <div class="system-type" v-for="item in systemTypeList" :key="item.value"
        :class="item.value === checkedType ? 'active' : ''" @click="!disabled && (checkedType = item.value)">
        <span>{{ item.name }}</span>
        <div class="icon-box">
          <component :is="item.icon" class="icon" />
        </div>
      </div>
    </div>
    <el-select v-model="selectedValue" fit-input-width popper-class="system-image-option" filterable remote
      reserve-keyword placeholder="请选择或输入系统镜像" :remote-method="remoteMethod" v-loading="loading"
      loading-text="正在加载系统镜像..." no-data-text="暂无匹配的系统镜像" allow-create default-first-option
      :disabled="disabled"
      @visible-change="handleDropdownVisibleChange" style="width: 100%;">
      <!-- 正常选项 -->
      <el-option v-for="item in displayOptions" :key="item.ImageId" :label="item.Description" :value="item.ImageId"
        :class="{ 'custom-image-option': item.isCustom, 'empty-placeholder-option': item.isEmpty }"
        :disabled="item.isEmpty">
        <template #default v-if="!item.isEmpty">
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
        <template #default v-else>
          <el-empty :description="`当前${getSystemTypeName()}类型下暂无可用的系统镜像`" />
        </template>
      </el-option>

      <!-- 加载中状态 -->
      <el-option
        v-if="isLoadingMore"
        :value="'loading'"
        disabled
        class="loading-option"
      >
        <div class="loading-indicator">
          <i class="el-icon-loading"></i>
          <span>加载中...</span>
        </div>
      </el-option>
    </el-select>

    <!-- 选中系统镜像信息显示 -->
    <div v-if="selectedImageInfo" class="selected-image-info">
      <!-- <div class="info-title">选中的系统镜像信息</div> -->
      <div class="info-content">
        <div class="info-item">
          <span class="info-label">镜像ID:</span>
          <span class="info-value">{{ selectedImageInfo.ImageId }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">镜像名称:</span>
          <span class="info-value">{{ selectedImageInfo.Name || '未知' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">平台类型:</span>
          <span class="info-value">{{ selectedImageInfo.PlatformDetails || '未知' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">镜像类型:</span>
          <span class="info-value">{{ selectedImageInfo.ImageType || '未知' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">架构:</span>
          <span class="info-value">{{ selectedImageInfo.Architecture || '未知' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">状态:</span>
          <span class="info-value">{{ selectedImageInfo.State || '未知' }}</span>
        </div>
        <div class="info-item" v-if="selectedImageInfo.isCustom">
          <span class="info-label">类型:</span>
          <span class="info-value custom-tag">自定义镜像</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, defineAsyncComponent, watch } from 'vue'
import { searchAmiList } from '@/api'
import { ElMessage } from 'element-plus'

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
  disabled?: boolean
}
interface Emits {
  (e: 'update:modelValue', value: any): void
  (e: 'system-change', imageInfo: any): void
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: null,
  disabled: false
})

const emit = defineEmits<Emits>()

// 响应式数据
const systemOption = ref<any[]>([])
const allSystemImages = ref<any[]>([])
const loading = ref(false)

// 分页相关状态
const pageSize = 30
const currentPage = ref(1)
const hasMore = ref(true)
const isLoadingMore = ref(false)

// 预分类数据缓存
const categorizedImages = ref<Record<string, any[]>>({})
const isDataCategorized = ref(false)

// 计算属性实现v-model
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: any) => {
    emit('update:modelValue', value)
    // 当选择系统时，发出system-change事件，传递选中的镜像信息
    if (value) {
      const selectedImage = allSystemImages.value.find(img => img.ImageId === value)
      if (selectedImage) {
        emit('system-change', selectedImage)
      }
    } else {
      emit('system-change', null)
    }
  }
})

// 计算属性：获取选中的镜像信息
const selectedImageInfo = computed(() => {
  if (!props.modelValue || !allSystemImages.value.length) {
    return null
  }

  // 从所有镜像中查找选中的镜像
  const selectedImage = allSystemImages.value.find(img => img.ImageId === props.modelValue)

  // 如果没找到，可能是自定义镜像，从当前显示选项中查找
  if (!selectedImage && systemOption.value.length) {
    const customImage = systemOption.value.find(img => img.ImageId === props.modelValue)
    if (customImage) {
      return customImage
    }
  }

  return selectedImage || null
})

/**
 * 显示选项的计算属性，当没有真实选项时添加空状态占位符
 * 同时将选中的项移到第一位显示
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

  // 如果有选中的值，将选中的项移到第一位
  if (selectedValue.value && systemOption.value.length > 0) {
    const options = [...systemOption.value]
    const selectedIndex = options.findIndex(item => item.ImageId === selectedValue.value)

    if (selectedIndex > 0) {
      // 将选中的项移到第一位
      const selectedItem = options.splice(selectedIndex, 1)[0]
      options.unshift(selectedItem)
      return options
    }
  }

  return systemOption.value
})

/**
 * 分类系统镜像数据
 */
const categorizeImages = (images: any[]) => {
  const categories: Record<string, any[]> = {
    amazon: [],
    macos: [],
    ubuntu: [],
    windows: [],
    redhat: [],
    suse: [],
    debian: []
  }

  images.forEach(item => {
    const description = item.Description?.toLowerCase() || ''

    if (description.includes('amazon') || description.includes('amzn')) {
      categories.amazon.push(item)
    }
    if (description.includes('macos') || description.includes('mac')) {
      categories.macos.push(item)
    }
    if (description.includes('ubuntu')) {
      categories.ubuntu.push(item)
    }
    if (description.includes('windows') || description.includes('win')) {
      categories.windows.push(item)
    }
    if (description.includes('red hat') || description.includes('redhat') || description.includes('rhel')) {
      categories.redhat.push(item)
    }
    if (description.includes('suse') || description.includes('opensuse')) {
      categories.suse.push(item)
    }
    if (description.includes('debian')) {
      categories.debian.push(item)
    }
  })

  return categories
}

/**
 * 获取当前类型的分页数据
 */
const getCurrentTypeImages = computed(() => {
  if (!isDataCategorized.value || !categorizedImages.value[checkedType.value]) {
    return []
  }

  const typeImages = categorizedImages.value[checkedType.value]
  const endIndex = currentPage.value * pageSize
  let result = typeImages.slice(0, endIndex)

  // 如果有选中的值，确保选中的项包含在当前显示的数据中
  if (selectedValue.value) {
    const selectedItem = typeImages.find(item => item.ImageId === selectedValue.value)
    if (selectedItem && !result.some(item => item.ImageId === selectedValue.value)) {
      // 如果选中的项不在当前页面中，将其添加到结果中
      result.unshift(selectedItem)
      // 保持页面大小，移除最后一项
      if (result.length > endIndex) {
        result = result.slice(0, endIndex)
      }
    }
  }

  return result
})

/**
 * 检查是否还有更多数据
 */
const checkHasMore = computed(() => {
  if (!isDataCategorized.value || !categorizedImages.value[checkedType.value]) {
    return false
  }

  const typeImages = categorizedImages.value[checkedType.value]
  return currentPage.value * pageSize < typeImages.length
})
// watch(()=>props.aws_account_id,()=>{
//   getSystemOption()
// })
/**
 * 获取系统镜像列表
 */
const getSystemOption = async () => {
  try {
    loading.value = true
    const data = await searchAmiList()
    allSystemImages.value = data

    // 数据获取后立即进行分类，避免每次切换都重新计算
    categorizedImages.value = categorizeImages(data)
    isDataCategorized.value = true

    // 重置分页状态
    currentPage.value = 1
    hasMore.value = checkHasMore.value

    // 设置初始显示数据
    systemOption.value = getCurrentTypeImages.value
  } catch (error) {
    console.error('获取系统镜像列表失败:', error)
    ElMessage.error('获取系统镜像列表失败')
  } finally {
    loading.value = false
  }
}

/**
 * 加载更多数据
 */
const loadMoreData = () => {
  if (isLoadingMore.value || !hasMore.value) {
    return
  }

  isLoadingMore.value = true

  // 模拟异步加载延迟
  setTimeout(() => {
    currentPage.value++
    systemOption.value = getCurrentTypeImages.value
    hasMore.value = checkHasMore.value
    isLoadingMore.value = false
  }, 100)
}

/**
 * 获取当前系统类型名称
 */
const getSystemTypeName = () => {
  const currentType = systemTypeList.find(item => item.value === checkedType.value)
  return currentType ? currentType.name : '未知'
}

/**
 * 处理下拉框显示状态变化
 */
const handleDropdownVisibleChange = (visible: boolean) => {
  if (visible) {
    // 下拉框打开时，添加滚动监听
    // 使用更长的延迟确保DOM完全渲染
    setTimeout(() => {
      addScrollListener()
      // 展开时立即检查是否需要加载更多数据
      checkInitialScrollPosition()
    }, 200)
  } else {
    // 下拉框关闭时，移除滚动监听
    removeScrollListener()
  }
}

/**
 * 添加滚动监听器
 */
const addScrollListener = () => {
  // 尝试多种选择器来找到正确的滚动容器
  const selectors = [
    '.system-image-option .el-select-dropdown__wrap',
    '.el-select-dropdown__wrap',
    '.el-select-dropdown .el-select-dropdown__wrap',
    '.el-popper .el-select-dropdown__wrap',
    '[class*="el-select-dropdown"] .el-select-dropdown__wrap'
  ]

  console.log('开始查找滚动容器...')

  for (const selector of selectors) {
    const element = document.querySelector(selector)
    console.log(`尝试选择器 ${selector}:`, element)

    if (element) {
      // 检查元素是否可滚动
      const { scrollHeight, clientHeight } = element
      console.log(`找到元素，scrollHeight: ${scrollHeight}, clientHeight: ${clientHeight}`)

      if (scrollHeight > clientHeight) {
        element.addEventListener('scroll', handleScroll)
        console.log('滚动监听器已添加到:', selector)
        return
      }
    }
  }

  console.log('未找到合适的滚动容器')
}

/**
 * 移除滚动监听器
 */
const removeScrollListener = () => {
  const selectors = [
    '.system-image-option .el-select-dropdown__wrap',
    '.el-select-dropdown__wrap',
    '.el-select-dropdown .el-select-dropdown__wrap',
    '.el-popper .el-select-dropdown__wrap',
    '[class*="el-select-dropdown"] .el-select-dropdown__wrap'
  ]

  for (const selector of selectors) {
    const element = document.querySelector(selector)
    if (element) {
      element.removeEventListener('scroll', handleScroll)
    }
  }
}

/**
 * 检查初始滚动位置，如果在底部则加载更多数据
 */
const checkInitialScrollPosition = () => {
  const selectors = [
    '.system-image-option .el-select-dropdown__wrap',
    '.el-select-dropdown__wrap',
    '.el-select-dropdown .el-select-dropdown__wrap',
    '.el-popper .el-select-dropdown__wrap',
    '[class*="el-select-dropdown"] .el-select-dropdown__wrap'
  ]

  console.log('检查初始滚动位置...')

  for (const selector of selectors) {
    const element = document.querySelector(selector)
    if (element) {
      const { scrollTop, scrollHeight, clientHeight } = element
      const distanceToBottom = scrollHeight - scrollTop - clientHeight

      console.log(`初始位置检查 - scrollTop: ${scrollTop}, scrollHeight: ${scrollHeight}, clientHeight: ${clientHeight}, distanceToBottom: ${distanceToBottom}`)

      // 如果滚动容器高度小于等于可视高度，或者距离底部很近，则加载更多
      if ((scrollHeight <= clientHeight || distanceToBottom < 20) && hasMore.value && !isLoadingMore.value) {
        console.log('初始位置在底部，触发加载更多')
        loadMoreData()
      }
      break
    }
  }
}

/**
 * 处理滚动事件
 */
const handleScroll = (event: Event) => {
  const target = event.target as HTMLElement
  const { scrollTop, scrollHeight, clientHeight } = target
  const distanceToBottom = scrollHeight - scrollTop - clientHeight

  console.log('滚动事件触发:', {
    scrollTop,
    scrollHeight,
    clientHeight,
    distanceToBottom,
    hasMore: hasMore.value,
    isLoadingMore: isLoadingMore.value
  })

  // 当滚动到接近底部时（距离底部20px以内）自动加载更多
  if (distanceToBottom < 20 && hasMore.value && !isLoadingMore.value) {
    console.log('触发加载更多')
    loadMoreData()
  }
}

/**
 * 远程搜索方法（本地搜索）
 * @param query 搜索关键词
 */
const remoteMethod = (query: string) => {
  if (query) {
    const searchText = query.toLowerCase()
    const currentTypeImages = categorizedImages.value[checkedType.value] || []
    const filteredOptions = currentTypeImages.filter(item => {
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
      // 搜索时也应用分页逻辑，只显示前50条结果
      systemOption.value = filteredOptions.slice(0, pageSize)
    }
  } else {
    // 重置为当前分页数据
    systemOption.value = getCurrentTypeImages.value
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
  if (isDataCategorized.value) {
    // 重置分页状态
    currentPage.value = 1
    hasMore.value = checkHasMore.value

    // 使用预分类数据，避免重新计算
    systemOption.value = getCurrentTypeImages.value
  }
})

// 监听分页数据变化
watch([getCurrentTypeImages, checkHasMore], ([newImages, newHasMore]) => {
  if (isDataCategorized.value) {
    hasMore.value = newHasMore
  }
})

// 组件挂载时获取数据
onMounted(() => {
  getSystemOption()
})

// 组件卸载时清理滚动监听器
onUnmounted(() => {
  removeScrollListener()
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
  width: 100%;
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

// 加载中选项样式
 .system-image-option {
   .el-select-dropdown__item.loading-option {
     text-align: center;
     color: #909399;
     font-size: 12px;
     padding: 8px;
     cursor: default;

     .loading-indicator {
       display: flex;
       align-items: center;
       justify-content: center;
       gap: 4px;

       i {
         animation: rotating 2s linear infinite;
       }
     }
   }
 }

@keyframes rotating {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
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

// 选中镜像信息显示样式
.selected-image-info {
  margin-top: 6px;
  padding: 6px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e9ecef;

  .info-title {
    font-size: 12px;
    font-weight: 600;
    color: #333;
    border-bottom: 1px solid #dee2e6;
    line-height: 16px;
  }

  .info-content {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 8px;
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
      max-width: 170px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      &.custom-tag {
        color: #67c23a;
        font-weight: 600;
      }
    }
  }
}
</style>
<style>
.el-select-dropdown__wrap {
  max-height: 400px;
}
</style>
