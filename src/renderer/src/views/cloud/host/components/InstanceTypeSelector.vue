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
          <vxe-toolbar ref="toolbarRef" :refresh="{ queryMethod: applyAdvancedFilter }" custom>
            <template #buttons>
              <vxe-button @click="openFilterDialog" icon="vxe-icon-funnel" content="筛选设置"></vxe-button>
            </template>
          </vxe-toolbar>
          <vxe-table
            ref="tableRef"
            :data="paginatedData"
            :row-config="{ keyField: 'InstanceType', isHover: true }"
            :column-config="{ resizable: true }"
            :sort-config="{ multiple: false, remote: false }"
            id="instanceTypeSelectorStorage"
            height="500"
            @cell-click="handleCellClick"
            @current-change="handleCurrentChange"
            class="instance-table"
            :custom-config="customConfig"
          >
            <vxe-column type="radio" width="50" fixed="left"></vxe-column>

            <vxe-column field="InstanceType" title="实例类型" sortable width="150" show-overflow="tooltip">
              <template #default="{ row }">
                <div class="instance-type-cell">
                  <span class="instance-type-name">{{ row.InstanceType }}</span>
                  <el-tag v-if="row.isCustom" type="success" size="small" style="margin-left: 8px">自定义</el-tag>
                </div>
              </template>
            </vxe-column>

            <vxe-column field="VCpuInfo.DefaultVCpus" title="CPU" sortable width="100">
              <template #default="{ row }"> {{ row.VCpuInfo?.DefaultVCpus || 0 }}vCPU </template>
            </vxe-column>

            <vxe-column field="MemoryInfo.SizeInMiB" title="内存" sortable width="100">
              <template #default="{ row }"> {{ Math.round((row.MemoryInfo?.SizeInMiB || 0) / 1024) }}GB </template>
            </vxe-column>

            <vxe-column
              field="ProcessorInfo.Manufacturer"
              title="处理器"
              sortable
              width="120"
              show-overflow="tooltip"
            ></vxe-column>

            <vxe-column field="ProcessorInfo.SupportedArchitectures" title="架构" sortable width="120">
              <template #default="{ row }">
                {{ row.ProcessorInfo?.SupportedArchitectures?.join(', ') || '未知' }}
              </template>
            </vxe-column>

            <vxe-column
              field="NetworkInfo.NetworkPerformance"
              title="网络性能"
              sortable
              width="150"
              show-overflow="tooltip"
            ></vxe-column>

            <vxe-column field="CurrentGeneration" title="代次" sortable width="100">
              <template #default="{ row }">
                <el-tag :type="row.CurrentGeneration ? 'success' : 'info'" size="small">
                  {{ row.CurrentGeneration ? '最新一代' : '上一代' }}
                </el-tag>
              </template>
            </vxe-column>

            <vxe-column field="FreeTierEligible" title="免费套餐" sortable width="100">
              <template #default="{ row }">
                <el-tag v-if="row.FreeTierEligible" type="warning" size="small">免费</el-tag>
                <span v-else class="text-gray-400">-</span>
              </template>
            </vxe-column>

            <vxe-column field="InstanceStorageInfo.TotalSizeInGB" title="存储类型" sortable width="150">
              <template #default="{ row }">
                {{ row.InstanceStorageSupported ? `${row.InstanceStorageInfo?.TotalSizeInGB || 0}GB SSD` : 'EBS存储' }}
              </template>
            </vxe-column>

            <vxe-column field="SupportedVirtualizationTypes" title="虚拟化类型" sortable width="120">
              <template #default="{ row }">
                {{ row.SupportedVirtualizationTypes?.join(', ') || '未知' }}
              </template>
            </vxe-column>

            <vxe-column field="Hypervisor" title="Hypervisor" sortable width="120"></vxe-column>

            <vxe-column field="HibernationSupported" title="休眠支持" sortable width="100">
              <template #default="{ row }">
                <el-tag :type="row.HibernationSupported ? 'success' : 'info'" size="small">
                  {{ row.HibernationSupported ? '支持' : '不支持' }}
                </el-tag>
              </template>
            </vxe-column>

            <vxe-column field="DedicatedHostsSupported" title="专用主机" sortable width="100">
              <template #default="{ row }">
                <el-tag :type="row.DedicatedHostsSupported ? 'success' : 'info'" size="small">
                  {{ row.DedicatedHostsSupported ? '支持' : '不支持' }}
                </el-tag>
              </template>
            </vxe-column>
          </vxe-table>

          <!-- 分页 -->
          <div class="pagination-wrapper">
            <el-pagination
              v-model:current-page="currentPage"
              v-model:page-size="pageSize"
              :page-sizes="[10, 20, 50, 100]"
              :total="filteredData.length"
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
          <el-button type="primary" @click="confirmSelection" :disabled="!selectedInstanceType">确定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 筛选设置弹窗 -->
    <el-dialog v-model="filterDialogVisible" title="筛选设置" width="800px" :before-close="handleFilterDialogClose">
      <el-form :model="filterForm" label-width="100px">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="实例类型">
              <el-input v-model="filterForm.instanceType" placeholder="搜索实例类型" clearable />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="处理器制造商">
              <el-select
                v-model="filterForm.processorManufacturer"
                placeholder="选择处理器制造商"
                clearable
                multiple
                style="width: 100%"
              >
                <el-option
                  v-for="manufacturer in processorManufacturerOptions"
                  :key="manufacturer"
                  :label="manufacturer"
                  :value="manufacturer"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="CPU范围">
              <div style="display: flex; gap: 8px; align-items: center; width: 100%">
                <el-select v-model="filterForm.cpuMin" placeholder="最小CPU" clearable style="flex: 1">
                  <el-option v-for="cpu in cpuOptions" :key="cpu" :label="`${cpu}vCPU`" :value="cpu" />
                </el-select>
                <span>-</span>
                <el-select v-model="filterForm.cpuMax" placeholder="最大CPU" clearable style="flex: 1">
                  <el-option v-for="cpu in cpuOptions" :key="cpu" :label="`${cpu}vCPU`" :value="cpu" />
                </el-select>
              </div>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="内存范围">
              <div style="display: flex; gap: 8px; align-items: center; width: 100%">
                <el-select v-model="filterForm.memoryMin" placeholder="最小内存" clearable style="flex: 1">
                  <el-option v-for="memory in memoryOptions" :key="memory" :label="`${memory}GB`" :value="memory" />
                </el-select>
                <span>-</span>
                <el-select v-model="filterForm.memoryMax" placeholder="最大内存" clearable style="flex: 1">
                  <el-option v-for="memory in memoryOptions" :key="memory" :label="`${memory}GB`" :value="memory" />
                </el-select>
              </div>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="架构">
              <el-select
                v-model="filterForm.architecture"
                placeholder="选择架构"
                clearable
                multiple
                style="width: 100%"
              >
                <el-option v-for="arch in architectureOptions" :key="arch" :label="arch" :value="arch" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="代次">
              <el-select v-model="filterForm.generation" placeholder="选择代次" clearable style="width: 100%">
                <el-option label="全部" value="" />
                <el-option label="最新一代" value="current" />
                <el-option label="上一代" value="previous" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="免费套餐">
              <el-select v-model="filterForm.freeTier" placeholder="选择免费套餐" clearable style="width: 100%">
                <el-option label="全部" value="" />
                <el-option label="符合条件" value="true" />
                <el-option label="不符合" value="false" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="存储类型">
              <el-select v-model="filterForm.storageType" placeholder="选择存储类型" clearable style="width: 100%">
                <el-option label="全部" value="" />
                <el-option label="本地存储" value="instance" />
                <el-option label="EBS存储" value="ebs" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="虚拟化类型">
              <el-select
                v-model="filterForm.virtualizationType"
                placeholder="选择虚拟化类型"
                clearable
                multiple
                style="width: 100%"
              >
                <el-option v-for="vType in virtualizationTypeOptions" :key="vType" :label="vType" :value="vType" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="Hypervisor">
              <el-select
                v-model="filterForm.hypervisor"
                placeholder="选择Hypervisor"
                clearable
                multiple
                style="width: 100%"
              >
                <el-option v-for="hyper in hypervisorOptions" :key="hyper" :label="hyper" :value="hyper" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="休眠支持">
              <el-select v-model="filterForm.hibernation" placeholder="选择休眠支持" clearable style="width: 100%">
                <el-option label="全部" value="" />
                <el-option label="支持" value="true" />
                <el-option label="不支持" value="false" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="专用主机">
              <el-select
                v-model="filterForm.dedicatedHost"
                placeholder="选择专用主机支持"
                clearable
                style="width: 100%"
              >
                <el-option label="全部" value="" />
                <el-option label="支持" value="true" />
                <el-option label="不支持" value="false" />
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
import { ref, onMounted, computed, watch, reactive, nextTick } from 'vue';
import { ArrowDown } from '@element-plus/icons-vue';
import { getInstanceType } from '@/api';
import {
  VxeTable,
  VxeColumn,
  VxeToolbarPropTypes,
  VxeToolbarInstance,
  VxeTableInstance,
  VxeTablePropTypes,
} from 'vxe-table';
import XEUtils from 'xe-utils';
import domZIndex from 'dom-zindex';
domZIndex.setCurrent(3000);

// 定义props和emits
interface Props {
  modelValue?: any;
  disabled?: boolean;
  architectureFilter?: string;
}

interface Emits {
  (e: 'update:modelValue', value: any): void;
  (e: 'instance-type-change', params: { find: Array<{ key: string; value: any }> }): void;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: null,
  disabled: false,
  architectureFilter: '',
});

const emit = defineEmits<Emits>();

// 响应式数据
const dialogVisible = ref(false);
const filterDialogVisible = ref(false);
const systemOption = ref<any[]>([]);
const allInstanceTypes = ref<any[]>([]);
const loading = ref(false);
const selectedInstanceType = ref('');
const currentPage = ref(1);
const pageSize = ref(20);
const toolbarRef = ref<VxeToolbarInstance>();
const tableRef = ref<VxeTableInstance>();
const customConfig = reactive<VxeTablePropTypes.CustomConfig>({
  mode: 'model',
  storage: true,
  enabled: true,
});

// 筛选表单
const filterForm = ref({
  instanceType: '',
  processor: '',
  architecture: [] as string[],
  generation: '',
  freeTier: '',
  storageType: '',
  virtualizationType: [] as string[],
  hypervisor: [] as string[],
  hibernation: '',
  dedicatedHost: '',
  // 新增筛选项
  cpuMin: null as number | null,
  cpuMax: null as number | null,
  memoryMin: null as number | null,
  memoryMax: null as number | null,
  processorManufacturer: [] as string[],
});

// 计算属性实现v-model
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: any) => emit('update:modelValue', value),
});

// 显示值
const displayValue = computed(() => {
  if (props.modelValue) {
    const instance = allInstanceTypes.value.find(item => item.InstanceType === props.modelValue);
    return instance ? instance.InstanceType : props.modelValue;
  }
  return '';
});

// 筛选选项
const architectureOptions = computed(() => {
  const architectures = new Set<string>();
  allInstanceTypes.value.forEach(item => {
    item.ProcessorInfo?.SupportedArchitectures?.forEach((arch: string) => {
      architectures.add(arch);
    });
  });
  return Array.from(architectures).sort();
});

const virtualizationTypeOptions = computed(() => {
  const types = new Set<string>();
  allInstanceTypes.value.forEach(item => {
    item.SupportedVirtualizationTypes?.forEach((type: string) => {
      types.add(type);
    });
  });
  return Array.from(types).sort();
});

const hypervisorOptions = computed(() => {
  const hypervisors = new Set<string>();
  allInstanceTypes.value.forEach(item => {
    if (item.Hypervisor) hypervisors.add(item.Hypervisor);
  });
  return Array.from(hypervisors).sort();
});

// 处理器制造商选项
const processorManufacturerOptions = computed(() => {
  const manufacturers = new Set<string>();
  allInstanceTypes.value.forEach(item => {
    if (item.ProcessorInfo?.Manufacturer) {
      manufacturers.add(item.ProcessorInfo.Manufacturer);
    }
  });
  return Array.from(manufacturers).sort();
});

// CPU范围选项
const cpuOptions = computed(() => {
  const cpus = new Set<number>();
  allInstanceTypes.value.forEach(item => {
    if (item.VCpuInfo?.DefaultVCpus) {
      cpus.add(item.VCpuInfo.DefaultVCpus);
    }
  });
  return Array.from(cpus).sort((a, b) => a - b);
});

// 内存范围选项
const memoryOptions = computed(() => {
  const memories = new Set<number>();
  allInstanceTypes.value.forEach(item => {
    if (item.MemoryInfo?.SizeInMiB) {
      const memoryGB = Math.round(item.MemoryInfo.SizeInMiB / 1024);
      memories.add(memoryGB);
    }
  });
  return Array.from(memories).sort((a, b) => a - b);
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

// 筛选后的数据
const filteredData = computed(() => {
  let data = [...filteredInstanceTypes.value];

  // 实例类型筛选
  if (filterForm.value.instanceType) {
    const keyword = filterForm.value.instanceType.toLowerCase();
    data = data.filter(item => item.InstanceType?.toLowerCase().includes(keyword));
  }

  // 处理器制造商筛选
  if (filterForm.value.processorManufacturer.length > 0) {
    data = data.filter(item => {
      const manufacturer = item.ProcessorInfo?.Manufacturer;
      return manufacturer && filterForm.value.processorManufacturer.includes(manufacturer);
    });
  }

  // CPU范围筛选
  if (filterForm.value.cpuMin !== null) {
    data = data.filter(item => {
      const cpu = item.VCpuInfo?.DefaultVCpus || 0;
      return cpu >= filterForm.value.cpuMin!;
    });
  }
  if (filterForm.value.cpuMax !== null) {
    data = data.filter(item => {
      const cpu = item.VCpuInfo?.DefaultVCpus || 0;
      return cpu <= filterForm.value.cpuMax!;
    });
  }

  // 内存范围筛选
  if (filterForm.value.memoryMin !== null) {
    data = data.filter(item => {
      const memory = Math.round((item.MemoryInfo?.SizeInMiB || 0) / 1024);
      return memory >= filterForm.value.memoryMin!;
    });
  }
  if (filterForm.value.memoryMax !== null) {
    data = data.filter(item => {
      const memory = Math.round((item.MemoryInfo?.SizeInMiB || 0) / 1024);
      return memory <= filterForm.value.memoryMax!;
    });
  }

  // 架构筛选
  if (filterForm.value.architecture.length > 0) {
    data = data.filter(item => {
      const supportedArchs = item.ProcessorInfo?.SupportedArchitectures || [];
      return filterForm.value.architecture.some(arch => supportedArchs.includes(arch));
    });
  }

  // 代次筛选
  if (filterForm.value.generation === 'current') {
    data = data.filter(item => item.CurrentGeneration === true);
  } else if (filterForm.value.generation === 'previous') {
    data = data.filter(item => item.CurrentGeneration === false);
  }

  // 免费套餐筛选
  if (filterForm.value.freeTier === 'true') {
    data = data.filter(item => item.FreeTierEligible === true);
  } else if (filterForm.value.freeTier === 'false') {
    data = data.filter(item => item.FreeTierEligible === false);
  }

  // 存储类型筛选
  if (filterForm.value.storageType === 'instance') {
    data = data.filter(item => item.InstanceStorageSupported === true);
  } else if (filterForm.value.storageType === 'ebs') {
    data = data.filter(item => item.InstanceStorageSupported === false);
  }

  // 虚拟化类型筛选
  if (filterForm.value.virtualizationType.length > 0) {
    data = data.filter(item => {
      const supportedTypes = item.SupportedVirtualizationTypes || [];
      return filterForm.value.virtualizationType.some(type => supportedTypes.includes(type));
    });
  }

  // Hypervisor筛选
  if (filterForm.value.hypervisor.length > 0) {
    data = data.filter(item => filterForm.value.hypervisor.includes(item.Hypervisor));
  }

  // 休眠支持筛选
  if (filterForm.value.hibernation === 'true') {
    data = data.filter(item => item.HibernationSupported === true);
  } else if (filterForm.value.hibernation === 'false') {
    data = data.filter(item => item.HibernationSupported === false);
  }

  // 专用主机筛选
  if (filterForm.value.dedicatedHost === 'true') {
    data = data.filter(item => item.DedicatedHostsSupported === true);
  } else if (filterForm.value.dedicatedHost === 'false') {
    data = data.filter(item => item.DedicatedHostsSupported === false);
  }

  return data;
});

// 分页后的数据
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return filteredData.value.slice(start, end);
});

// 活跃筛选标签
const activeFilters = computed(() => {
  const filters: Array<{ key: string; label: string; displayValue: string }> = [];

  if (filterForm.value.instanceType) {
    filters.push({ key: 'instanceType', label: '实例类型', displayValue: filterForm.value.instanceType });
  }
  if (filterForm.value.processorManufacturer.length > 0) {
    filters.push({
      key: 'processorManufacturer',
      label: '处理器制造商',
      displayValue: filterForm.value.processorManufacturer.join(', '),
    });
  }
  if (filterForm.value.cpuMin !== null || filterForm.value.cpuMax !== null) {
    const cpuRange = [];
    if (filterForm.value.cpuMin !== null) cpuRange.push(`≥${filterForm.value.cpuMin}vCPU`);
    if (filterForm.value.cpuMax !== null) cpuRange.push(`≤${filterForm.value.cpuMax}vCPU`);
    filters.push({ key: 'cpuRange', label: 'CPU范围', displayValue: cpuRange.join(' ') });
  }
  if (filterForm.value.memoryMin !== null || filterForm.value.memoryMax !== null) {
    const memoryRange = [];
    if (filterForm.value.memoryMin !== null) memoryRange.push(`≥${filterForm.value.memoryMin}GB`);
    if (filterForm.value.memoryMax !== null) memoryRange.push(`≤${filterForm.value.memoryMax}GB`);
    filters.push({ key: 'memoryRange', label: '内存范围', displayValue: memoryRange.join(' ') });
  }
  if (filterForm.value.architecture.length > 0) {
    filters.push({ key: 'architecture', label: '架构', displayValue: filterForm.value.architecture.join(', ') });
  }
  if (filterForm.value.generation) {
    const generationMap: Record<string, string> = { current: '最新一代', previous: '上一代' };
    filters.push({ key: 'generation', label: '代次', displayValue: generationMap[filterForm.value.generation] });
  }
  if (filterForm.value.freeTier) {
    const freeTierMap: Record<string, string> = { true: '符合条件', false: '不符合' };
    filters.push({ key: 'freeTier', label: '免费套餐', displayValue: freeTierMap[filterForm.value.freeTier] });
  }
  if (filterForm.value.storageType) {
    const storageTypeMap: Record<string, string> = { instance: '本地存储', ebs: 'EBS存储' };
    filters.push({ key: 'storageType', label: '存储类型', displayValue: storageTypeMap[filterForm.value.storageType] });
  }
  if (filterForm.value.virtualizationType.length > 0) {
    filters.push({
      key: 'virtualizationType',
      label: '虚拟化类型',
      displayValue: filterForm.value.virtualizationType.join(', '),
    });
  }
  if (filterForm.value.hypervisor.length > 0) {
    filters.push({ key: 'hypervisor', label: 'Hypervisor', displayValue: filterForm.value.hypervisor.join(', ') });
  }
  if (filterForm.value.hibernation) {
    const hibernationMap: Record<string, string> = { true: '支持', false: '不支持' };
    filters.push({ key: 'hibernation', label: '休眠支持', displayValue: hibernationMap[filterForm.value.hibernation] });
  }
  if (filterForm.value.dedicatedHost) {
    const dedicatedHostMap: Record<string, string> = { true: '支持', false: '不支持' };
    filters.push({
      key: 'dedicatedHost',
      label: '专用主机',
      displayValue: dedicatedHostMap[filterForm.value.dedicatedHost],
    });
  }

  return filters;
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
  }
};

const handleCellClick = ({ row }: any) => {
  selectedInstanceType.value = row.InstanceType;
  // 设置单选框选中状态
  if (tableRef.value) {
    tableRef.value.setRadioRow(row);
  }
};

const handleCurrentChange = ({ row }: any) => {
  if (row) {
    selectedInstanceType.value = row.InstanceType;
  }
};

const confirmSelection = () => {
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
  pageSize.value = size;
  currentPage.value = 1;
};

const handlePageChange = (page: number) => {
  currentPage.value = page;
};

// 筛选相关方法
const openFilterDialog = () => {
  filterDialogVisible.value = true;
};

const handleFilterDialogClose = () => {
  filterDialogVisible.value = false;
};

const applyFilterAndClose = () => {
  applyAdvancedFilter();
  filterDialogVisible.value = false;
};

const applyAdvancedFilter = () => {
  currentPage.value = 1;
};

const resetAdvancedFilter = () => {
  filterForm.value = {
    instanceType: '',
    processor: '',
    architecture: [],
    generation: '',
    freeTier: '',
    storageType: '',
    virtualizationType: [],
    hypervisor: [],
    hibernation: '',
    dedicatedHost: '',
    // 重置新增筛选项
    cpuMin: null,
    cpuMax: null,
    memoryMin: null,
    memoryMax: null,
    processorManufacturer: [],
  };
  currentPage.value = 1;
};

const removeFilter = (key: string) => {
  switch (key) {
    case 'instanceType':
      filterForm.value.instanceType = '';
      break;
    case 'processorManufacturer':
      filterForm.value.processorManufacturer = [];
      break;
    case 'cpuRange':
      filterForm.value.cpuMin = null;
      filterForm.value.cpuMax = null;
      break;
    case 'memoryRange':
      filterForm.value.memoryMin = null;
      filterForm.value.memoryMax = null;
      break;
    case 'architecture':
      filterForm.value.architecture = [];
      break;
    case 'generation':
      filterForm.value.generation = '';
      break;
    case 'freeTier':
      filterForm.value.freeTier = '';
      break;
    case 'storageType':
      filterForm.value.storageType = '';
      break;
    case 'virtualizationType':
      filterForm.value.virtualizationType = [];
      break;
    case 'hypervisor':
      filterForm.value.hypervisor = [];
      break;
    case 'hibernation':
      filterForm.value.hibernation = '';
      break;
    case 'dedicatedHost':
      filterForm.value.dedicatedHost = '';
      break;
  }
  applyAdvancedFilter();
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
