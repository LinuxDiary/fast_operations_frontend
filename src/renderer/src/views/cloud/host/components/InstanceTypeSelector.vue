<template>
  <div class="instance-type-selector">
    <!-- 选择框 -->
    <el-input
      v-model="displayValue"
      placeholder="请选择实例类型"
      readonly
      @click="openDialog"
      :disabled="disabled"
      class="selector-input"
      clearable
    >
      <template #suffix>
        <el-icon class="cursor-pointer">
          <ArrowDown />
        </el-icon>
      </template>
    </el-input>

    <!-- 选择对话框 -->
    <el-dialog
      v-model="dialogVisible"
      title="选择实例类型"
      width="90%"
      align-center
      :close-on-click-modal="false"
      class="instance-type-dialog"
    >
      <div class="dialog-container">
        <!-- 对话框头部筛选区域 -->
        <div class="dialog-header">
          <!-- 活跃筛选标签 -->
          <div class="active-filters" v-if="activeFilters.length > 0">
            <div class="filter-tags">
              <el-tag
                v-for="filter in activeFilters"
                :key="filter.key"
                closable
                @close="removeFilter(filter.key)"
                class="filter-tag"
              >
                {{ filter.label }}: {{ filter.displayValue }}
              </el-tag>
            </div>
          </div>
        </div>

        <!-- 数据列表 -->
        <div class="dialog-content" v-loading="loading">
          <vxe-toolbar ref="toolbarRef" :refresh="{ queryMethod: getInstanceTypeList }" custom>
            <template #buttons>
              <vxe-button @click="openFilterDialog" icon="vxe-icon-funnel" content="筛选设置"></vxe-button>
            </template>
          </vxe-toolbar>
          <div class="table-container">
            <vxe-table
              ref="tableRef"
              :data="allInstanceTypes"
              :row-config="{ keyField: 'InstanceType', isHover: true }"
              :column-config="{ resizable: true }"
              :sort-config="{ multiple: false, remote: true, trigger: 'cell' }"
              id="instanceTypeSelectorStorage"
              height="100%"
              @cell-click="handleCellClick"
              @sort-change="handleSortChange"
              class="instance-table"
              :custom-config="customConfig"
            >
              <vxe-column type="radio" width="50" fixed="left"></vxe-column>

              <vxe-column field="InstanceType" title="实例类型" width="150" show-overflow="tooltip">
                <template #default="{ row }">
                  <div class="instance-type-cell">
                    <span class="instance-type-name">{{ row.type.InstanceType }}</span>
                    <el-tag v-if="row.isCustom" type="success" size="small" style="margin-left: 8px">自定义</el-tag>
                  </div>
                </template>
              </vxe-column>

              <vxe-column field="cpuCount" title="CPU" sortable width="100">
                <template #default="{ row }"> {{ row.cpuCount }} </template>
              </vxe-column>
              <vxe-column field="cpuCores" title="核心" sortable width="100">
                <template #default="{ row }"> {{ row.cpuCores || 0 }} </template>
              </vxe-column>

              <vxe-column field="sizeInMiB" title="内存" sortable width="100">
                <template #default="{ row }">
                  {{ Math.round((row.type?.MemoryInfo?.SizeInMiB || 0) / 1024) }}GB
                </template>
              </vxe-column>

              <vxe-column field="Manufacturer" title="处理器" width="120" show-overflow="tooltip">
                <template #default="{ row }"> {{ row.type?.ProcessorInfo?.Manufacturer || '未知' }} </template>
              </vxe-column>

              <vxe-column field="type.ProcessorInfo.SupportedArchitectures" title="架构" width="120">
                <template #default="{ row }">
                  {{
                    Array.isArray(row.type?.ProcessorInfo?.SupportedArchitectures)
                      ? row.type?.ProcessorInfo?.SupportedArchitectures.join(', ')
                      : row.type?.ProcessorInfo?.SupportedArchitectures
                  }}
                </template>
              </vxe-column>

              <vxe-column
                field="type.NetworkInfo.NetworkPerformance"
                title="按照SUSE价格"
                width="150"
                show-overflow="tooltip"
              >
                <template #default="{ row }">
                  {{ getInstancePrice(row.type.InstanceType, 'SUSE') }}
                </template>
              </vxe-column>
              <vxe-column
                field="type.NetworkInfo.NetworkPerformance"
                title="按照Linux价格"
                width="150"
                show-overflow="tooltip"
              >
                <template #default="{ row }">
                  {{ getInstancePrice(row.type.InstanceType, 'Linux') }}
                </template>
              </vxe-column>
              <!-- <vxe-column
                field="type.NetworkInfo.NetworkPerformance"
                title="按照Windows价格"
                width="150"
                show-overflow="tooltip"
              >
                <template #default="{ row }">
                  {{ getInstancePrice(row.type.InstanceType, 'Windows') }}
                </template>
              </vxe-column> -->
              <vxe-column
                field="type.NetworkInfo.NetworkPerformance"
                title="按照Ubuntu Pro价格"
                width="150"
                show-overflow="tooltip"
              >
                <template #default="{ row }">
                  {{ getInstancePrice(row.type.InstanceType, 'Ubuntu Pro') }}
                </template>
              </vxe-column>
              <vxe-column
                field="type.NetworkInfo.NetworkPerformance"
                title="网络性能"
                width="150"
                show-overflow="tooltip"
              ></vxe-column>

              <vxe-column field="type.CurrentGeneration" title="代次" width="100">
                <template #default="{ row }">
                  <el-tag :type="row.type.CurrentGeneration ? 'success' : 'info'" size="small">
                    {{ row.type.CurrentGeneration ? '最新一代' : '上一代' }}
                  </el-tag>
                </template>
              </vxe-column>

              <vxe-column field="type.FreeTierEligible" title="免费套餐" width="100">
                <template #default="{ row }">
                  <el-tag v-if="row.type.FreeTierEligible" type="warning" size="small">免费</el-tag>
                  <span v-else class="text-gray-400">-</span>
                </template>
              </vxe-column>

              <vxe-column field="type.InstanceStorageInfo.TotalSizeInGB" title="存储类型" width="150">
                <template #default="{ row }">
                  {{
                    row.type.InstanceStorageSupported
                      ? `${row.type.InstanceStorageInfo?.TotalSizeInGB || 0}GB SSD`
                      : 'EBS存储'
                  }}
                </template>
              </vxe-column>

              <vxe-column field="type.SupportedVirtualizationTypes" title="虚拟化类型" width="120">
                <template #default="{ row }">
                  {{ row.type.SupportedVirtualizationTypes?.join(', ') || '未知' }}
                </template>
              </vxe-column>

              <vxe-column field="type.Hypervisor" title="Hypervisor" width="120"></vxe-column>

              <vxe-column field="type.HibernationSupported" title="休眠支持" width="100">
                <template #default="{ row }">
                  <el-tag :type="row.type.HibernationSupported ? 'success' : 'info'" size="small">
                    {{ row.type.HibernationSupported ? '支持' : '不支持' }}
                  </el-tag>
                </template>
              </vxe-column>

              <vxe-column field="type.DedicatedHostsSupported" title="专用主机" width="100">
                <template #default="{ row }">
                  <el-tag :type="row.type.DedicatedHostsSupported ? 'success' : 'info'" size="small">
                    {{ row.type.DedicatedHostsSupported ? '支持' : '不支持' }}
                  </el-tag>
                </template>
              </vxe-column>
            </vxe-table>
          </div>

          <!-- 分页 -->
          <div class="pagination-wrapper">
            <el-pagination
              v-model:current-page="query.page"
              v-model:page-size="query.pageSize"
              :page-sizes="[10, 20, 50, 100]"
              :total="total"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleSizeChange"
              @current-change="handlePageChange"
            />
          </div>
        </div>
      </div>

      <!-- 对话框底部 -->
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmSelection">确定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 筛选设置弹窗 -->
    <el-dialog v-model="filterDialogVisible" title="筛选设置" width="800px" :before-close="handleFilterDialogClose">
      <el-form :model="filterForm" label-width="100px">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="实例类型">
              <el-input v-model="filterForm.name" placeholder="搜索实例类型" clearable />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="CPU范围">
              <div style="display: flex; gap: 8px; align-items: center; width: 100%">
                <!-- <el-select v-model="filterForm.cpuCountMin" placeholder="最小CPU" clearable style="flex: 1">
                  <el-option v-for="cpu in cpuOptions" :key="cpu" :label="`${cpu}vCPU`" :value="cpu" />
                </el-select> -->
                <el-input-number
                  size="small"
                  v-model="filterForm.cpuCountMin"
                  placeholder="最小CPU"
                  clearable
                  :min="0"
                  style="flex: 1"
                />
                <span>-</span>
                <el-input-number
                  size="small"
                  v-model="filterForm.cpuCountMax"
                  placeholder="最大CPU"
                  clearable
                  :min="0"
                  style="flex: 1"
                />
                <!-- <el-select v-model="filterForm.cpuCountMax" placeholder="最大CPU" clearable style="flex: 1">
                  <el-option v-for="cpu in cpuOptions" :key="cpu" :label="`${cpu}vCPU`" :value="cpu" />
                </el-select> -->
              </div>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="cpu核心数">
              <div style="display: flex; gap: 8px; align-items: center; width: 100%">
                <el-input-number
                  size="small"
                  v-model="filterForm.cpuCoresMin"
                  placeholder="最小cpu核心数"
                  clearable
                  :min="0"
                  style="flex: 1"
                />
                <span>-</span>
                <el-input-number
                  size="small"
                  v-model="filterForm.cpuCoresMax"
                  placeholder="最大cpu核心数"
                  clearable
                  :min="0"
                  style="flex: 1"
                />
              </div>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="内存范围">
              <div style="display: flex; gap: 8px; align-items: center; width: 100%">
                <el-input-number
                  size="small"
                  v-model="filterForm.sizeInMiBMin"
                  placeholder="最小内存"
                  clearable
                  :min="0"
                  style="flex: 1"
                />
                <span>-</span>
                <el-input-number
                  size="small"
                  v-model="filterForm.sizeInMiBMax"
                  placeholder="最大内存"
                  clearable
                  :min="0"
                  style="flex: 1"
                />
              </div>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="代次">
              <el-select v-model="filterForm.currentGeneration" placeholder="选择代次" clearable style="width: 100%">
                <el-option label="全部" value="" />
                <el-option label="最新一代" :value="true" />
                <el-option label="上一代" :value="false" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="免费套餐">
              <el-select v-model="filterForm.freeTierEligible" placeholder="选择免费套餐" clearable style="width: 100%">
                <el-option label="全部" value="" />
                <el-option label="符合条件" :value="true" />
                <el-option label="不符合" :value="false" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="存储类型">
              <el-select
                v-model="filterForm.instanceStorageSupported"
                placeholder="选择存储类型"
                clearable
                style="width: 100%"
              >
                <el-option label="全部" value="" />
                <el-option label="本地存储" :value="true" />
                <el-option label="EBS存储" :value="false" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="虚拟化类型">
              <el-select
                v-model="filterForm.supportedVirtualizationTypes"
                placeholder="选择虚拟化类型"
                clearable
                multiple
                style="width: 100%"
              >
                <el-option
                  v-for="vType in virtualizationTypeOptions"
                  :key="vType.value"
                  :label="vType.label"
                  :value="vType.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="hypervisor">
              <el-select
                v-model="filterForm.hypervisor"
                placeholder="选择Hypervisor"
                clearable
                multiple
                style="width: 100%"
              >
                <el-option
                  v-for="hyper in hypervisorOptions"
                  :key="hyper.value"
                  :label="hyper.label"
                  :value="hyper.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <!-- <el-col :span="12">
            <el-form-item label="休眠支持">
              <el-select v-model="filterForm.hibernation" placeholder="选择休眠支持" clearable style="width: 100%">
                <el-option label="全部" value="" />
                <el-option label="支持" value="true" />
                <el-option label="不支持" value="false" />
              </el-select>
            </el-form-item>
          </el-col> -->
          <el-col :span="12">
            <el-form-item label="专用主机">
              <el-select
                v-model="filterForm.dedicatedHostsSupported"
                placeholder="选择专用主机支持"
                clearable
                style="width: 100%"
              >
                <el-option label="全部" value="" />
                <el-option label="支持" :value="true" />
                <el-option label="不支持" :value="false" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="resetAdvancedFilter">重置</el-button>
          <el-button type="primary" @click="applyFilterAndClose">确定</el-button>
        </div>
      </template>
    </el-dialog>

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
          <span class="info-label">核心:</span>
          <span class="info-value">{{ selectedInstanceInfo.VCpuInfo?.DefaultCores || 0 }}核</span>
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
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch, reactive, nextTick } from 'vue';
import { ArrowDown } from '@element-plus/icons-vue';
import { getInstanceType, ec2instance } from '@/api';
import { VxeTable, VxeColumn, VxeToolbarInstance, VxeTableInstance, VxeTablePropTypes } from 'vxe-table';
import type { DragConfig } from '@/types/table-drag';
import domZIndex from 'dom-zindex';
domZIndex.setCurrent(3000);

import priceManager from '@/utils/priceManager';

// 定义props和emits
interface Props {
  modelValue?: any;
  disabled?: boolean;
  architectureFilter?: string;
}
const getSelectedInstanceTypeDetail = async (instanceType: string) => {
  const instance = await ec2instance.instanceTypeDetail(instanceType);
  selectedInstanceType.value = instanceType;
  selectedInstanceInfo.value = instance;
  return instance;
};
interface Emits {
  (e: 'update:modelValue', value: any): void;
  (e: 'instance-type-change', params: { find: Array<{ key: string; value: any }> }): void;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: null,
  disabled: false,
  architectureFilter: '',
});
watch(
  () => props.architectureFilter,
  val => {
    console.log('props.architectureFilter', val);
    if (val) {
      getInstanceTypeList();
    }
  }
);
const emit = defineEmits<Emits>();

// 价格缓存
const priceCache = ref<Record<string, string>>({});

/**
 * 获取实例价格（同步版本，用于模板）
 * @param instanceType 实例类型
 * @param platform 平台类型
 * @returns 格式化的价格字符串
 */
const getInstancePrice = (instanceType: string, platform: string): string => {
  const cacheKey = `${instanceType}-${platform}`;
  if (priceCache.value[cacheKey]) {
    return priceCache.value[cacheKey];
  }

  // 异步获取价格并缓存
  priceManager.getInstancePrice(instanceType, platform).then(price => {
    priceCache.value[cacheKey] = price;
  });

  return '-'; // 加载中显示
};

/**
 * 预加载价格数据
 */
const preloadPrices = async () => {
  const platforms = ['SUSE', 'Linux', 'Windows', 'Ubuntu Pro'];
  const promises: Promise<void>[] = [];

  allInstanceTypes.value.forEach(instance => {
    platforms.forEach(platform => {
      const cacheKey = `${instance.InstanceType}-${platform}`;
      if (!priceCache.value[cacheKey]) {
        promises.push(
          priceManager.getInstancePrice(instance.InstanceType, platform).then(price => {
            priceCache.value[cacheKey] = price;
          })
        );
      }
    });
  });

  await Promise.all(promises);
};

// 响应式数据
const dialogVisible = ref(false);
const filterDialogVisible = ref(false);
const allInstanceTypes = ref<any[]>([]);
const loading = ref(false);
const selectedInstanceType = ref('');
const currentPage = ref(1);
const toolbarRef = ref<VxeToolbarInstance>();
const tableRef = ref<VxeTableInstance>();
const customConfig = reactive<VxeTablePropTypes.CustomConfig>({
  mode: 'modal',
  storage: true,
  enabled: true,
});
import { systemStore } from '@/stores/system';
import { storeToRefs } from 'pinia';
// 筛选表单
const filterForm = storeToRefs(systemStore()).instancefilterForm;

// 显示值
const displayValue = computed(() => {
  if (props.modelValue) {
    const instance = allInstanceTypes.value.find(item => item.InstanceType === props.modelValue);
    return instance ? instance.InstanceType : props.modelValue;
  }
  return '';
});

const virtualizationTypeOptions = [
  {
    label: '全部',
    value: '',
  },
  {
    label: 'hvm',
    value: 'hvm',
  },
  {
    label: 'paravirtual',
    value: 'paravirtual',
  },
];

const hypervisorOptions = [
  {
    label: '全部',
    value: '',
  },
  {
    label: 'nitro',
    value: 'nitro',
  },
  {
    label: 'xen',
    value: 'xen',
  },
];

// 计算属性：获取选中的实例类型信息
const selectedInstanceInfo = ref<any>(null);

// 活跃筛选标签
const activeFilters = computed(() => {
  const filters: Array<{ key: string; label: string; displayValue: string }> = [];

  if (filterForm.value.name) {
    filters.push({ key: 'name', label: '实例类型', displayValue: filterForm.value.name });
  }
  if (filterForm.value.cpuCountMin !== null || filterForm.value.cpuCountMax !== null) {
    const cpuRange: string[] = [];
    if (filterForm.value.cpuCountMin !== null) cpuRange.push(`≥${filterForm.value.cpuCountMin}vCPU`);
    if (filterForm.value.cpuCountMax !== null) cpuRange.push(`≤${filterForm.value.cpuCountMax}vCPU`);
    filters.push({ key: 'cpuRange', label: 'CPU范围', displayValue: cpuRange.join(' ') });
  }
  if (filterForm.value.sizeInMiBMin !== null || filterForm.value.sizeInMiBMax !== null) {
    const memoryRange: string[] = [];
    if (filterForm.value.sizeInMiBMin !== null) memoryRange.push(`≥${filterForm.value.sizeInMiBMin}GB`);
    if (filterForm.value.sizeInMiBMax !== null) memoryRange.push(`≤${filterForm.value.sizeInMiBMax}GB`);
    filters.push({ key: 'memoryRange', label: '内存范围', displayValue: memoryRange.join(' ') });
  }
  if (filterForm.value.cpuCoresMin !== null || filterForm.value.cpuCoresMax !== null) {
    const cpuCoresRange: string[] = [];
    if (filterForm.value.cpuCoresMin !== null) cpuCoresRange.push(`≥${filterForm.value.cpuCoresMin}核`);
    if (filterForm.value.cpuCoresMax !== null) cpuCoresRange.push(`≤${filterForm.value.cpuCoresMax}核`);
    filters.push({ key: 'cpuCoresRange', label: 'CPU核心范围', displayValue: cpuCoresRange.join(' ') });
  }
  // if (filterForm.value.supportedArchitectures.length > 0) {
  //   filters.push({
  //     key: 'supportedArchitectures',
  //     label: '架构',
  //     displayValue: filterForm.value.supportedArchitectures,
  //   });
  // }
  if (filterForm.value.currentGeneration) {
    const generationMap: Record<string, string> = { true: '最新一代', false: '上一代' };
    filters.push({
      key: 'currentGeneration',
      label: '代次',
      displayValue: generationMap[filterForm.value.currentGeneration],
    });
  }
  if (filterForm.value.freeTierEligible.length > 0) {
    const freeTierMap: Record<string, string> = { true: '符合条件', false: '不符合' };
    filters.push({
      key: 'freeTierEligible',
      label: '免费套餐',
      displayValue: freeTierMap[filterForm.value.freeTierEligible],
    });
  }
  if (filterForm.value.instanceStorageSupported.length > 0) {
    const storageTypeMap: Record<string, string> = { true: '本地存储', false: 'EBS存储' };
    filters.push({
      key: 'instanceStorageSupported',
      label: '存储类型',
      displayValue: storageTypeMap[filterForm.value.instanceStorageSupported],
    });
  }
  if (filterForm.value.supportedVirtualizationTypes.length > 0) {
    filters.push({
      key: 'supportedVirtualizationTypes',
      label: '虚拟化类型',
      displayValue: filterForm.value.supportedVirtualizationTypes,
    });
  }
  if (filterForm.value.hypervisor.length > 0) {
    filters.push({ key: 'hypervisor', label: 'Hypervisor', displayValue: filterForm.value.hypervisor });
  }
  // if (filterForm.value.hibernation) {
  //   const hibernationMap: Record<string, string> = { true: '支持', false: '不支持' };
  //   filters.push({ key: 'hibernation', label: '休眠支持', displayValue: hibernationMap[filterForm.value.hibernation] });
  // }
  if (filterForm.value.dedicatedHostsSupported.length > 0) {
    const dedicatedHostMap: Record<string, string> = { true: '支持', false: '不支持' };
    filters.push({
      key: 'dedicatedHostsSupported',
      label: '专用主机',
      displayValue: dedicatedHostMap[filterForm.value.dedicatedHostsSupported],
    });
  }

  return filters;
});

// watch(()=>props.aws_account_id,()=>{
//   getInstanceTypeList()
// })

const query = ref({
  page: 1,
  pageSize: 20,
});
const total = ref(0);
/**
 * 获取实例类型列表
 */
const getInstanceTypeList = async () => {
  try {
    loading.value = true;
    const filterParams = {
      ...filterForm.value,
      sizeInMiBMin: filterForm.value.sizeInMiBMin !== null ? filterForm.value.sizeInMiBMin * 1024 : undefined,
      sizeInMiBMax: filterForm.value.sizeInMiBMax !== null ? filterForm.value.sizeInMiBMax * 1024 : undefined,
    };
    for (const key in filterParams) {
      if (filterParams[key] === undefined || filterParams[key] === null || filterParams[key] === '') {
        delete filterParams[key];
      }
    }
    const data = await getInstanceType({
      ...query.value,
      sort: sortParams.value,
      ...filterParams,
      supportedArchitectures: props.architectureFilter,
    });
    allInstanceTypes.value = data.items;
    total.value = data.total;

    // 预加载价格数据
    preloadPrices().catch(error => {
      console.warn('预加载价格数据失败:', error);
    });
  } catch (error) {
    console.error('获取实例类型列表失败:', error);
  } finally {
    loading.value = false;
  }
};

// 对话框相关方法
const openDialog = async () => {
  if (!props.disabled) {
    dialogVisible.value = true;
    await nextTick();
    const $table = tableRef.value;
    const $toolbar = toolbarRef.value;
    if ($table && $toolbar) {
      $table.connect($toolbar);
    }
    await getInstanceTypeList();
    // 恢复之前选中的状态
    restoreSelectedState();
    // 初始化表格拖动功能
    initDragWhenTableReady();
  }
};

// 恢复选中状态
const restoreSelectedState = async () => {
  if (props.modelValue && allInstanceTypes.value.length > 0) {
    await nextTick();
    const selectedRow = allInstanceTypes.value.find(item => item.type.InstanceType === props.modelValue);
    if (selectedRow && tableRef.value) {
      selectedInstanceType.value = props.modelValue;
      selectedInstanceInfo.value = selectedRow.type;
      tableRef.value.setRadioRow(selectedRow);
    }
  }
};

const handleCellClick = ({ row }: any) => {
  selectedInstanceType.value = row.type.InstanceType;
  selectedInstanceInfo.value = row.type;
  // 设置单选框选中状态
  if (tableRef.value) {
    tableRef.value.setRadioRow(row);
  }
};

const sortParams = ref<Array<{ key: string; sort: string }>>([]);
// 处理排序变化
const handleSortChange = ({ field, order }: { field: string; order: string | null }) => {
  if (order) {
    // 将vxe-table的排序方向转换为后端需要的格式
    const sortValue = order === 'asc' ? 'ASC' : 'DESC';
    if (field === 'groupName') {
      field = 'Description';
    }
    sortParams.value = [{ key: field, sort: sortValue }];
  } else {
    // 如果取消排序，恢复默认排序
    sortParams.value = [];
  }

  // 重置到第一页并重新加载数据
  currentPage.value = 1;
  getInstanceTypeList();
};
const confirmSelection = () => {
  if (tableRef.value) {
    // console.log(tableRef.value.getRadioRecord(true).type)
    selectedInstanceType.value = tableRef.value.getRadioRecord(true).type.InstanceType;
    selectedInstanceInfo.value = tableRef.value.getRadioRecord(true).type;
  }
  if (selectedInstanceType.value) {
    emit('update:modelValue', selectedInstanceType.value);

    // 构建find参数，将实例类型名称作为Name查询条件
    const find: Array<{ key: string; value: any }> = [{ key: 'Name', value: selectedInstanceType.value }];

    // 如果有筛选条件，也添加到find数组中
    if (filterForm.value.instanceType) {
      find.push({ key: 'Name', value: filterForm.value.instanceType });
    }

    // emit实例类型变化事件，传递find参数
    emit('instance-type-change', { find });

    dialogVisible.value = false;
  }
};

// 分页相关方法
const handleSizeChange = (size: number) => {
  currentPage.value = 1;
  getInstanceTypeList();
};

const handlePageChange = (page: number) => {
  getInstanceTypeList();
};

// 筛选相关方法
const openFilterDialog = () => {
  filterDialogVisible.value = true;
};

const handleFilterDialogClose = () => {
  filterDialogVisible.value = false;
};

const applyFilterAndClose = () => {
  // applyAdvancedFilter();
  query.value.page = 1;
  filterDialogVisible.value = false;
  getInstanceTypeList();
};

const resetAdvancedFilter = () => {
  filterForm.value = {
    name: '',
    cpuCountMin: null as number | null,
    cpuCountMax: null as number | null,
    cpuCoresMin: null as number | null,
    cpuCoresMax: null as number | null,
    sizeInMiBMin: null as number | null,
    sizeInMiBMax: null as number | null,
    supportedArchitectures: '',
    currentGeneration: '',
    freeTierEligible: '',
    instanceStorageSupported: '',
    supportedVirtualizationTypes: '',
    dedicatedHostsSupported: '',
    hypervisor: '',
    architectureOptions: '',
  };
  currentPage.value = 1;
};

const removeFilter = (key: string) => {
  switch (key) {
    case 'name':
      filterForm.value.name = '';
      break;
    case 'cpuRange':
      filterForm.value.cpuCountMin = null;
      filterForm.value.cpuCountMax = null;
      break;
    case 'cpuCoresRange':
      filterForm.value.cpuCoresMin = null;
      filterForm.value.cpuCoresMax = null;
      break;
    case 'memoryRange':
      filterForm.value.sizeInMiBMin = null;
      filterForm.value.sizeInMiBMax = null;
      break;
    case 'currentGeneration':
      filterForm.value.currentGeneration = '';
      break;
    case 'freeTierEligible':
      filterForm.value.freeTierEligible = '';
      break;
    case 'instanceStorageSupported':
      filterForm.value.instanceStorageSupported = '';
      break;
    case 'supportedVirtualizationTypes':
      filterForm.value.supportedVirtualizationTypes = '';
      break;
    case 'hypervisor':
      filterForm.value.hypervisor = '';
      break;
    case 'dedicatedHostsSupported':
      filterForm.value.dedicatedHostsSupported = '';
      break;
  }
  getInstanceTypeList();
};

// 监听modelValue变化，同步选中状态
watch(
  () => props.modelValue,
  (newValue) => {
    if (newValue) {
      selectedInstanceType.value = newValue;
      // 如果对话框是打开状态，需要同步表格选中状态
      if (dialogVisible.value && allInstanceTypes.value.length > 0) {
        restoreSelectedState();
      }
    } else {
      selectedInstanceType.value = '';
      selectedInstanceInfo.value = null;
      if (dialogVisible.value && tableRef.value) {
        tableRef.value.clearRadioRow();
      }
    }
  },
  { immediate: true }
);

// 表格横向拖动功能
const initTableDrag = (config: DragConfig = {}) => {
  const {
    longPressDelay = 500,
    dragSpeed = 1,
    excludeSelectors = [
      'button',
      'input',
      'select',
      'textarea',
      'a',
      '.vxe-cell',
      '.vxe-cell--text',
      '.vxe-table--cell-text',
      '.vxe-table--cell',
      'td',
      'th',
      '.el-button',
      '.el-input',
      '.el-select',
      '.el-checkbox',
      '.el-radio',
      '.vxe-checkbox',
      '.vxe-radio',
    ],
  } = config;

  const tableElement = tableRef.value?.$el;
  if (!tableElement) return;

  const tableBody = tableElement.querySelector('.vxe-table--body-wrapper');
  if (!tableBody) return;

  let isDragging = false;
  let startX = 0;
  let scrollLeft = 0;
  let dragTimer: NodeJS.Timeout | null = null;

  const handleMouseDown = (e: MouseEvent) => {
    // 只处理左键
    if (e.button !== 0) return;

    // 检查是否点击在排除的元素上
    const target = e.target as HTMLElement;
    for (const selector of excludeSelectors) {
      if (target.closest(selector)) {
        return;
      }
    }

    // 设置长按检测
    dragTimer = setTimeout(() => {
      isDragging = true;
      tableBody.classList.add('dragging');
      startX = e.pageX - tableBody.offsetLeft;
      scrollLeft = tableBody.scrollLeft;
      e.preventDefault();

      // 添加全局事件监听
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }, longPressDelay);

    // 添加临时的mouseup监听器来取消长按检测
    document.addEventListener('mouseup', handleEarlyMouseUp, { once: true });
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;
    e.preventDefault();
    const x = e.pageX - tableBody.offsetLeft;
    const walk = (x - startX) * dragSpeed;
    tableBody.scrollLeft = scrollLeft - walk;
  };

  const handleEarlyMouseUp = () => {
    // 如果在长按时间内松开鼠标，取消拖动检测
    if (dragTimer) {
      clearTimeout(dragTimer);
      dragTimer = null;
    }
  };

  const handleMouseUp = () => {
    if (dragTimer) {
      clearTimeout(dragTimer);
      dragTimer = null;
    }

    if (isDragging) {
      isDragging = false;
      tableBody.classList.remove('dragging');
    }

    // 移除全局事件监听
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };

  const handleMouseLeave = () => {
    if (isDragging) {
      isDragging = false;
      tableBody.classList.remove('dragging');

      // 移除全局事件监听
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    }

    if (dragTimer) {
      clearTimeout(dragTimer);
      dragTimer = null;
    }
  };

  // 绑定事件
  tableBody.addEventListener('mousedown', handleMouseDown);
  tableBody.addEventListener('mouseleave', handleMouseLeave);

  // 清理函数
  const cleanup = () => {
    tableBody.removeEventListener('mousedown', handleMouseDown);
    tableBody.removeEventListener('mouseleave', handleMouseLeave);
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    document.removeEventListener('mouseup', handleEarlyMouseUp);
    if (dragTimer) {
      clearTimeout(dragTimer);
    }
  };

  return cleanup;
};

let dragCleanup: (() => void) | undefined;

// 初始化表格拖动功能
const initDragWhenTableReady = async () => {
  // 等待表格渲染完成
  await nextTick();
  
  // 多次尝试获取表格元素，确保表格已完全渲染
  let attempts = 0;
  const maxAttempts = 10;
  
  const tryInitDrag = () => {
    const tableElement = tableRef.value?.$el;
    const tableBody = tableElement?.querySelector('.vxe-table--body-wrapper');
    
    if (tableBody) {
      // 表格已渲染，初始化拖动功能
      if (dragCleanup) {
        dragCleanup(); // 清理之前的拖动功能
      }
      dragCleanup = initTableDrag({
        longPressDelay: 500,
        dragSpeed: 1,
        excludeSelectors: [
          // 'button',
          // 'input',
          // 'select',
          // 'textarea',
          // 'a',
          '.vxe-cell',
          // '.vxe-cell--text',
          // '.vxe-table--cell-text',
          // '.vxe-table--cell',
          // 'td',
          // 'th',
          // '.el-button',
          // '.el-input',
          // '.el-select',
          // '.el-checkbox',
          // '.el-radio',
          // '.vxe-checkbox',
          // '.vxe-radio',
        ],
      });
      console.log('实例类型表格拖动功能已初始化');
      return;
    }
    
    attempts++;
    if (attempts < maxAttempts) {
      // 表格还未渲染完成，100ms后重试
      console.log(`实例类型表格未渲染完成，第${attempts}次重试...`);
      setTimeout(tryInitDrag, 100);
    } else {
      console.warn('实例类型表格拖动功能初始化失败：超过最大重试次数');
    }
  };
  
  tryInitDrag();
};

onMounted(async () => {
  // getInstanceTypeList();
  await initDragWhenTableReady();
});

onUnmounted(() => {
  if (dragCleanup) {
    dragCleanup();
  }
});
const clearValue = () => {
  selectedInstanceType.value = '';
  selectedInstanceInfo.value = null;
};
defineExpose({
  getSelectedInstanceTypeDetail,
  clearValue,
});
</script>

<style lang="scss" scoped>
.instance-type-selector {
  width: 100%;

  .selector-input {
    cursor: pointer;

    :deep(.el-input__inner) {
      cursor: pointer;
    }
  }
}

/* 表格拖动样式 */
:deep(.vxe-table--body-wrapper.dragging) {
  cursor: grabbing !important;
  user-select: none;
}

:deep(.vxe-table--body-wrapper) {
  cursor: grab;
}

:deep(.vxe-table--body-wrapper.dragging *) {
  pointer-events: none;
}
.el-form-item .el-form-item {
  margin-bottom: 12px;
}
.instance-type-dialog {
  .dialog-container {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  .dialog-header {
    .active-filters {
      margin-bottom: 16px;
      padding: 12px;
      background-color: #f8f9fa;
      border-radius: 6px;
      border: 1px solid #e9ecef;

      .filter-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;

        .filter-tag {
          margin: 0;
          font-size: 12px;

          &:hover {
            background-color: #f56c6c;
            border-color: #f56c6c;
            color: white;
          }
        }
      }
    }
  }

  .dialog-content {
    flex: 1;
    .table-container {
      height: calc(100vh - 300px);
    }
    .instance-table {
      .instance-type-cell {
        display: flex;
        align-items: center;

        .instance-type-name {
          font-weight: 500;
        }
      }
    }

    .pagination-wrapper {
      margin-top: 10px;
      display: flex;
      justify-content: center;
    }
  }

  .dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
  }
}

:deep(.el-dialog) {
  .el-dialog__body {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
}

:deep(.vxe-table) {
  .vxe-body--row {
    cursor: pointer;

    &.row--hover {
      background-color: #f5f7fa;
    }

    &.row--current {
      background-color: #ecf5ff;
    }
  }

  .vxe-header--column {
    .vxe-cell {
      font-weight: 600;
    }
  }

  .vxe-table--custom-wrapper {
    .vxe-custom--option-wrapper {
      max-height: 400px;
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
