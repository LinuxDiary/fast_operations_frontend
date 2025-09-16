<template>
  <div class="system-selector">
    <!-- 选择框 -->
    <el-input
      v-model="displayValue"
      placeholder="请选择系统镜像"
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
    <!-- 选中系统镜像信息显示 -->
    <div v-if="selectedImage" class="selected-image-info">
      <div class="info-content">
        <div class="info-item">
          <span class="info-label">镜像ID:</span>
          <span class="info-value">{{ selectedImage.ImageId }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">镜像名称:</span>
          <span class="info-value">{{ selectedImage.Name || '未知' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">平台类型:</span>
          <span class="info-value">{{ selectedImage.PlatformDetails || '未知' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">镜像类型:</span>
          <span class="info-value">{{ selectedImage.ImageType || '未知' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">架构:</span>
          <span class="info-value">{{ selectedImage.Architecture || '未知' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">状态:</span>
          <span class="info-value">{{ selectedImage.State || '未知' }}</span>
        </div>
        <div class="info-item" v-if="selectedImage.Public === false">
          <span class="info-label">类型:</span>
          <span class="info-value custom-tag">私有镜像</span>
        </div>
      </div>
    </div>
    <!-- 选择对话框 -->
    <el-dialog
      v-model="dialogVisible"
      title="选择系统镜像"
      width="90%"
      align-center
      :close-on-click-modal="false"
      class="system-selector-dialog"
    >
      <div class="dialog-container">
        <!-- 对话框头部筛选区域 -->
        <div class="dialog-header">
          <!-- 系统类型选择 -->
          <div class="system-type-section">
            <div class="section-title">系统类型</div>
            <div class="system-type-list">
              <div
                class="system-type-item"
                v-for="item in systemTypeList"
                :key="item.value"
                :class="{ active: checkedType === item.value }"
                @click="handleTypeChange(item.value)"
              >
                <component :is="item.icon" class="type-icon" />
                <span class="type-name">{{ item.name }}</span>
              </div>
            </div>
          </div>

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
            :row-config="{ keyField: 'ImageId', isHover: true }"
            :column-config="{ resizable: true }"
            :sort-config="{ multiple: true, remote: false }"
            id="systemSelectorStorage"
            height="500"
            @cell-click="handleCellClick"
            @current-change="handleCurrentChange"
            class="image-table"
            :custom-config="customConfig"
          >
            <vxe-column type="radio" width="50" fixed="left"></vxe-column>

            <vxe-column field="groupName" title="镜像组" sortable min-width="200" show-overflow="tooltip">
              <template #default="{ row }">
                <div class="image-group">
                  <div class="group-name">{{ row.groupName }}</div>
                  <div class="group-info">
                    <el-tag size="small" type="info">{{ row.groupCount }}个版本</el-tag>
                    <el-tag v-if="row.isLatest" size="small" type="success">最新</el-tag>
                  </div>
                </div>
              </template>
            </vxe-column>

            <vxe-column field="Name" title="镜像名称" sortable min-width="250" show-overflow="tooltip"></vxe-column>

            <vxe-column field="Description" title="描述" sortable min-width="300" show-overflow="tooltip"></vxe-column>

            <vxe-column field="Architecture" title="架构" sortable width="100"></vxe-column>

            <vxe-column field="PlatformDetails" title="平台" sortable width="150" show-overflow="tooltip"></vxe-column>

            <vxe-column field="State" title="状态" sortable width="100">
              <template #default="{ row }">
                <el-tag :type="row.State === 'available' ? 'success' : 'warning'" size="small">
                  {{ row.State }}
                </el-tag>
              </template>
            </vxe-column>

            <vxe-column field="ImageType" title="镜像类型" sortable width="100"></vxe-column>

            <vxe-column field="Public" title="可见性" sortable width="100">
              <template #default="{ row }">
                <el-tag :type="row.Public ? 'primary' : 'info'" size="small">
                  {{ row.Public ? '公共' : '私有' }}
                </el-tag>
              </template>
            </vxe-column>

            <vxe-column field="ImageId" title="镜像ID" sortable width="150" show-overflow="tooltip"></vxe-column>

            <vxe-column field="VirtualizationType" title="虚拟化类型" sortable width="120"></vxe-column>

            <vxe-column field="RootDeviceType" title="根设备类型" sortable width="120"></vxe-column>

            <vxe-column
              field="RootDeviceName"
              title="根设备名称"
              sortable
              width="120"
              show-overflow="tooltip"
            ></vxe-column>

            <vxe-column field="EnaSupport" title="ENA支持" sortable width="100">
              <template #default="{ row }">
                <el-tag :type="row.EnaSupport ? 'success' : 'info'" size="small">
                  {{ row.EnaSupport ? '支持' : '不支持' }}
                </el-tag>
              </template>
            </vxe-column>

            <vxe-column field="FreeTierEligible" title="免费套餐" sortable width="100">
              <template #default="{ row }">
                <el-tag v-if="row.FreeTierEligible" type="warning" size="small"> 免费 </el-tag>
                <span v-else class="text-gray-400">-</span>
              </template>
            </vxe-column>

            <vxe-column field="Hypervisor" title="Hypervisor" sortable width="100"></vxe-column>

            <vxe-column field="BootMode" title="启动模式" sortable width="120"></vxe-column>

            <vxe-column field="SriovNetSupport" title="SRIOV支持" sortable width="120">
              <template #default="{ row }">
                <el-tag v-if="row.SriovNetSupport" type="primary" size="small">
                  {{ row.SriovNetSupport }}
                </el-tag>
                <span v-else class="text-gray-400">-</span>
              </template>
            </vxe-column>

            <vxe-column field="OwnerId" title="拥有者ID" sortable width="120" show-overflow="tooltip"></vxe-column>

            <vxe-column field="DeprecationTime" title="弃用时间" sortable width="150">
              <template #default="{ row }">
                {{ row.DeprecationTime ? formatDate(row.DeprecationTime) : '-' }}
              </template>
            </vxe-column>

            <vxe-column field="BlockDeviceMappings" title="块设备映射" sortable width="200" show-overflow="tooltip">
              <template #default="{ row }">
                {{ formatBlockDeviceMappings(row.BlockDeviceMappings) }}
              </template>
            </vxe-column>

            <vxe-column field="CreationDate" title="创建时间" sortable width="150">
              <template #default="{ row }">
                {{ formatDate(row.CreationDate) }}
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
              @current-change="handleCurrentChange"
            />
          </div>
        </div>
      </div>

      <!-- 对话框底部 -->
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmSelection" :disabled="!selectedImageId"> 确定 </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 筛选设置弹窗 -->
    <el-dialog v-model="filterDialogVisible" title="筛选设置" width="800px" :before-close="handleFilterDialogClose">
      <el-form :model="filterForm" label-width="100px">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="镜像ID">
              <el-input v-model="filterForm.imageId" placeholder="搜索镜像ID" clearable />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="镜像名称">
              <el-input v-model="filterForm.imageName" placeholder="搜索镜像名称" clearable />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="描述">
              <el-input v-model="filterForm.description" placeholder="搜索描述" clearable />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="拥有者ID">
              <el-input v-model="filterForm.ownerId" placeholder="搜索拥有者ID" clearable />
            </el-form-item>
          </el-col>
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
            <el-form-item label="平台">
              <el-select v-model="filterForm.platform" placeholder="选择平台" clearable multiple style="width: 100%">
                <el-option v-for="platform in platformOptions" :key="platform" :label="platform" :value="platform" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态">
              <el-select v-model="filterForm.state" placeholder="选择状态" clearable multiple style="width: 100%">
                <el-option v-for="state in stateOptions" :key="state" :label="state" :value="state" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="镜像类型">
              <el-select
                v-model="filterForm.imageType"
                placeholder="选择镜像类型"
                clearable
                multiple
                style="width: 100%"
              >
                <el-option v-for="type in imageTypeOptions" :key="type" :label="type" :value="type" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="可见性">
              <el-select v-model="filterForm.visibility" placeholder="选择可见性" clearable style="width: 100%">
                <el-option label="全部" value="" />
                <el-option label="公共镜像" value="public" />
                <el-option label="私有镜像" value="private" />
              </el-select>
            </el-form-item>
          </el-col>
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
            <el-form-item label="根设备类型">
              <el-select
                v-model="filterForm.rootDeviceType"
                placeholder="选择根设备类型"
                clearable
                multiple
                style="width: 100%"
              >
                <el-option v-for="rType in rootDeviceTypeOptions" :key="rType" :label="rType" :value="rType" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="ENA支持">
              <el-select v-model="filterForm.enaSupport" placeholder="选择ENA支持" clearable style="width: 100%">
                <el-option label="全部" value="" />
                <el-option label="支持" value="true" />
                <el-option label="不支持" value="false" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="免费套餐">
              <el-select v-model="filterForm.freeTier" placeholder="选择免费套餐" clearable style="width: 100%">
                <el-option label="全部" value="" />
                <el-option label="支持免费套餐" value="true" />
                <el-option label="不支持免费套餐" value="false" />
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
          <el-col :span="12">
            <el-form-item label="启动模式">
              <el-select
                v-model="filterForm.bootMode"
                placeholder="选择启动模式"
                clearable
                multiple
                style="width: 100%"
              >
                <el-option v-for="boot in bootModeOptions" :key="boot" :label="boot" :value="boot" />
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
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, reactive, defineAsyncComponent, nextTick } from 'vue';
import { ArrowDown } from '@element-plus/icons-vue';
import { searchAmiList } from '@/api';
import { ElMessage } from 'element-plus';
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

// 系统类型配置
const systemTypeList = [
  {
    name: 'Amazon Linux',
    value: 'amazon',
    icon: defineAsyncComponent(() => import('@/components/svgIcon/amazon.vue')),
  },
  {
    name: 'MacOs',
    value: 'macos',
    icon: defineAsyncComponent(() => import('@/components/svgIcon/macos.vue')),
  },
  {
    name: 'Ubuntu',
    value: 'ubuntu',
    icon: defineAsyncComponent(() => import('@/components/svgIcon/ubuntu.vue')),
  },
  {
    name: 'Windows',
    value: 'windows',
    icon: defineAsyncComponent(() => import('@/components/svgIcon/windows.vue')),
  },
  {
    name: 'Red Hat',
    value: 'redhat',
    icon: defineAsyncComponent(() => import('@/components/svgIcon/redhat.vue')),
  },
  {
    name: 'SUSE Linux',
    value: 'suse',
    icon: defineAsyncComponent(() => import('@/components/svgIcon/suse linux.vue')),
  },
  {
    name: 'Debian',
    value: 'debian',
    icon: defineAsyncComponent(() => import('@/components/svgIcon/debian.vue')),
  },
];

// Props 和 Emits
interface Props {
  modelValue?: any;
  disabled?: boolean;
}

interface Emits {
  (e: 'update:modelValue', value: any): void;
  (e: 'system-change', imageInfo: any): void;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: null,
  disabled: false,
});

const emit = defineEmits<Emits>();

// 响应式数据
const dialogVisible = ref(false);
const loading = ref(false);
const checkedType = ref('amazon');
const allImages = ref<any[]>([]);
const selectedImageId = ref('');
const selectedImage = ref<any>(null);
const currentPage = ref(1);
const pageSize = ref(20);
const toolbarRef = ref<VxeToolbarInstance>();
const tableRef = ref<VxeTableInstance>();
const filterDialogVisible = ref(false);
const toolbarButtons = ref<VxeToolbarPropTypes.Buttons>([
  { code: 'myToolbarExport', name: '点击导出' },
  { code: 'myToolbarLink', name: '点击跳转' },
  { code: 'myToolbarCustom', name: '打开个性化列' },
]);
const customConfig = reactive<VxeTablePropTypes.CustomConfig>({
  mode: 'model',
  storage: true,
  enabled: true,
});

// 筛选表单
const filterForm = ref({
  imageId: '',
  imageName: '',
  description: '',
  architecture: [] as string[],
  platform: [] as string[],
  state: [] as string[],
  imageType: [] as string[],
  visibility: '',
  virtualizationType: [] as string[],
  rootDeviceType: [] as string[],
  ownerId: '',
  enaSupport: '',
  freeTier: '',
  hypervisor: [] as string[],
  bootMode: [] as string[],
});

// IndexedDB 相关
const DB_NAME = 'SystemImagesDB';
const DB_VERSION = 1;
const STORE_NAME = 'images';

// 计算属性
const displayValue = computed(() => {
  if (selectedImage.value) {
    return `${selectedImage.value.groupName} (${selectedImage.value.Name})`;
  }
  return '';
});

// 筛选选项
const architectureOptions = computed(() => {
  const architectures = new Set<string>();
  categorizedImages.value[checkedType.value]?.forEach(img => {
    if (img.Architecture) architectures.add(img.Architecture);
  });
  return Array.from(architectures).sort();
});

const platformOptions = computed(() => {
  const platforms = new Set<string>();
  categorizedImages.value[checkedType.value]?.forEach(img => {
    if (img.PlatformDetails) platforms.add(img.PlatformDetails);
  });
  return Array.from(platforms).sort();
});

const stateOptions = computed(() => {
  const states = new Set<string>();
  categorizedImages.value[checkedType.value]?.forEach(img => {
    if (img.State) states.add(img.State);
  });
  return Array.from(states).sort();
});

const imageTypeOptions = computed(() => {
  const types = new Set<string>();
  categorizedImages.value[checkedType.value]?.forEach(img => {
    if (img.ImageType) types.add(img.ImageType);
  });
  return Array.from(types).sort();
});

const virtualizationTypeOptions = computed(() => {
  const types = new Set<string>();
  categorizedImages.value[checkedType.value]?.forEach(img => {
    if (img.VirtualizationType) types.add(img.VirtualizationType);
  });
  return Array.from(types).sort();
});

const rootDeviceTypeOptions = computed(() => {
  const types = new Set<string>();
  categorizedImages.value[checkedType.value]?.forEach(img => {
    if (img.RootDeviceType) types.add(img.RootDeviceType);
  });
  return Array.from(types).sort();
});

const hypervisorOptions = computed(() => {
  const hypervisors = new Set<string>();
  categorizedImages.value[checkedType.value]?.forEach(img => {
    if (img.Hypervisor) hypervisors.add(img.Hypervisor);
  });
  return Array.from(hypervisors).sort();
});

const bootModeOptions = computed(() => {
  const modes = new Set<string>();
  categorizedImages.value[checkedType.value]?.forEach(img => {
    if (img.BootMode) modes.add(img.BootMode);
  });
  return Array.from(modes).sort();
});

// 分类后的镜像数据
const categorizedImages = ref<Record<string, any[]>>({});

// 分组后的镜像数据
const groupedImages = computed(() => {
  const typeImages = categorizedImages.value[checkedType.value] || [];
  const groups = new Map<string, any[]>();

  typeImages.forEach(image => {
    const groupKey = extractGroupName(image.Description || image.Name || '');
    if (!groups.has(groupKey)) {
      groups.set(groupKey, []);
    }
    groups.get(groupKey)!.push(image);
  });

  // 为每个组选择最新的镜像作为代表
  const result: any[] = [];
  groups.forEach((images, groupName) => {
    // 按创建时间排序，选择最新的
    const sortedImages = images.sort((a, b) => new Date(b.CreationDate).getTime() - new Date(a.CreationDate).getTime());

    const latestImage = sortedImages[0];
    result.push({
      ...latestImage,
      groupName,
      groupCount: images.length,
      isLatest: true,
      allVersions: sortedImages,
    });
  });

  return result;
});

// 筛选后的数据
const filteredData = computed(() => {
  let data = [...groupedImages.value];

  // 镜像ID筛选
  if (filterForm.value.imageId) {
    const keyword = filterForm.value.imageId.toLowerCase();
    data = data.filter(item => item.ImageId?.toLowerCase().includes(keyword));
  }

  // 镜像名称筛选
  if (filterForm.value.imageName) {
    const keyword = filterForm.value.imageName.toLowerCase();
    data = data.filter(item => item.Name?.toLowerCase().includes(keyword));
  }

  // 描述筛选
  if (filterForm.value.description) {
    const keyword = filterForm.value.description.toLowerCase();
    data = data.filter(item => item.Description?.toLowerCase().includes(keyword));
  }

  // 架构筛选
  if (filterForm.value.architecture.length > 0) {
    data = data.filter(item => filterForm.value.architecture.includes(item.Architecture));
  }

  // 平台筛选
  if (filterForm.value.platform.length > 0) {
    data = data.filter(item => filterForm.value.platform.includes(item.PlatformDetails));
  }

  // 状态筛选
  if (filterForm.value.state.length > 0) {
    data = data.filter(item => filterForm.value.state.includes(item.State));
  }

  // 镜像类型筛选
  if (filterForm.value.imageType.length > 0) {
    data = data.filter(item => filterForm.value.imageType.includes(item.ImageType));
  }

  // 可见性筛选
  if (filterForm.value.visibility === 'public') {
    data = data.filter(item => item.Public === true);
  } else if (filterForm.value.visibility === 'private') {
    data = data.filter(item => item.Public === false);
  }

  // 虚拟化类型筛选
  if (filterForm.value.virtualizationType.length > 0) {
    data = data.filter(item => filterForm.value.virtualizationType.includes(item.VirtualizationType));
  }

  // 根设备类型筛选
  if (filterForm.value.rootDeviceType.length > 0) {
    data = data.filter(item => filterForm.value.rootDeviceType.includes(item.RootDeviceType));
  }

  // 拥有者ID筛选
  if (filterForm.value.ownerId) {
    const keyword = filterForm.value.ownerId.toLowerCase();
    data = data.filter(item => item.OwnerId?.toLowerCase().includes(keyword));
  }

  // ENA支持筛选
  if (filterForm.value.enaSupport === 'true') {
    data = data.filter(item => item.EnaSupport === true);
  } else if (filterForm.value.enaSupport === 'false') {
    data = data.filter(item => item.EnaSupport === false);
  }

  // 免费套餐筛选
  if (filterForm.value.freeTier === 'true') {
    data = data.filter(item => item.FreeTierEligible === true);
  } else if (filterForm.value.freeTier === 'false') {
    data = data.filter(item => item.FreeTierEligible === false);
  }

  // Hypervisor筛选
  if (filterForm.value.hypervisor.length > 0) {
    data = data.filter(item => filterForm.value.hypervisor.includes(item.Hypervisor));
  }

  // 启动模式筛选
  if (filterForm.value.bootMode.length > 0) {
    data = data.filter(item => filterForm.value.bootMode.includes(item.BootMode));
  }

  return data;
});

// 分页后的数据
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return filteredData.value.slice(start, end);
});

// 筛选弹窗相关方法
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

// 活跃筛选标签
const activeFilters = computed(() => {
  const filters: Array<{ key: string; label: string; displayValue: string }> = [];

  if (filterForm.value.imageId) {
    filters.push({ key: 'imageId', label: '镜像ID', displayValue: filterForm.value.imageId });
  }
  if (filterForm.value.imageName) {
    filters.push({ key: 'imageName', label: '镜像名称', displayValue: filterForm.value.imageName });
  }
  if (filterForm.value.description) {
    filters.push({ key: 'description', label: '描述', displayValue: filterForm.value.description });
  }
  if (filterForm.value.architecture.length > 0) {
    filters.push({ key: 'architecture', label: '架构', displayValue: filterForm.value.architecture.join(', ') });
  }
  if (filterForm.value.platform.length > 0) {
    filters.push({ key: 'platform', label: '平台', displayValue: filterForm.value.platform.join(', ') });
  }
  if (filterForm.value.state.length > 0) {
    filters.push({ key: 'state', label: '状态', displayValue: filterForm.value.state.join(', ') });
  }
  if (filterForm.value.imageType.length > 0) {
    filters.push({ key: 'imageType', label: '镜像类型', displayValue: filterForm.value.imageType.join(', ') });
  }
  if (filterForm.value.visibility) {
    const visibilityMap: Record<string, string> = { public: '公共', private: '私有' };
    filters.push({ key: 'visibility', label: '可见性', displayValue: visibilityMap[filterForm.value.visibility] });
  }
  if (filterForm.value.virtualizationType.length > 0) {
    filters.push({
      key: 'virtualizationType',
      label: '虚拟化类型',
      displayValue: filterForm.value.virtualizationType.join(', '),
    });
  }
  if (filterForm.value.rootDeviceType.length > 0) {
    filters.push({
      key: 'rootDeviceType',
      label: '根设备类型',
      displayValue: filterForm.value.rootDeviceType.join(', '),
    });
  }
  if (filterForm.value.ownerId) {
    filters.push({ key: 'ownerId', label: '拥有者ID', displayValue: filterForm.value.ownerId });
  }
  if (filterForm.value.enaSupport) {
    const enaSupportMap: Record<string, string> = { true: '支持', false: '不支持' };
    filters.push({ key: 'enaSupport', label: 'ENA支持', displayValue: enaSupportMap[filterForm.value.enaSupport] });
  }
  if (filterForm.value.freeTier) {
    const freeTierMap: Record<string, string> = { true: '支持免费套餐', false: '不支持免费套餐' };
    filters.push({ key: 'freeTier', label: '免费套餐', displayValue: freeTierMap[filterForm.value.freeTier] });
  }
  if (filterForm.value.hypervisor.length > 0) {
    filters.push({ key: 'hypervisor', label: 'Hypervisor', displayValue: filterForm.value.hypervisor.join(', ') });
  }
  if (filterForm.value.bootMode.length > 0) {
    filters.push({ key: 'bootMode', label: '启动模式', displayValue: filterForm.value.bootMode.join(', ') });
  }

  return filters;
});

const removeFilter = (key: string) => {
  switch (key) {
    case 'imageId':
      filterForm.value.imageId = '';
      break;
    case 'imageName':
      filterForm.value.imageName = '';
      break;
    case 'description':
      filterForm.value.description = '';
      break;
    case 'architecture':
      filterForm.value.architecture = [];
      break;
    case 'platform':
      filterForm.value.platform = [];
      break;
    case 'state':
      filterForm.value.state = [];
      break;
    case 'imageType':
      filterForm.value.imageType = [];
      break;
    case 'visibility':
      filterForm.value.visibility = '';
      break;
    case 'virtualizationType':
      filterForm.value.virtualizationType = [];
      break;
    case 'rootDeviceType':
      filterForm.value.rootDeviceType = [];
      break;
    case 'ownerId':
      filterForm.value.ownerId = '';
      break;
    case 'enaSupport':
      filterForm.value.enaSupport = '';
      break;
    case 'freeTier':
      filterForm.value.freeTier = '';
      break;
    case 'hypervisor':
      filterForm.value.hypervisor = [];
      break;
    case 'bootMode':
      filterForm.value.bootMode = [];
      break;
  }
  applyAdvancedFilter();
};

// 方法
const openDialog = async () => {
  if (!props.disabled) {
    dialogVisible.value = true;
    await nextTick();
    const $table = tableRef.value;
    const $toolbar = toolbarRef.value;
    if ($table && $toolbar) {
      $table.connect($toolbar);
    }
    if (allImages.value.length === 0) {
      loadImages();
    }
  }
};

const handleTypeChange = (type: string) => {
  checkedType.value = type;
  currentPage.value = 1;
  resetFilters();
};

const handleCellClick = ({ row }: any) => {
  selectedImageId.value = row.ImageId;
  selectedImage.value = row;
  // 设置单选框选中状态
  if (tableRef.value) {
    tableRef.value.setRadioRow(row);
  }
};

const handleCurrentChange = ({ row }: any) => {
  if (row) {
    selectedImageId.value = row.ImageId;
    selectedImage.value = row;
  }
};

const confirmSelection = () => {
  if (selectedImage.value) {
    emit('update:modelValue', selectedImage.value.ImageId);
    emit('system-change', selectedImage.value);
    dialogVisible.value = false;
  }
};

const handleSizeChange = (size: number) => {
  pageSize.value = size;
  currentPage.value = 1;
};

const resetFilters = () => {
  filterForm.value = {
    imageId: '',
    imageName: '',
    description: '',
    architecture: [],
    platform: [],
    state: [],
    imageType: [],
    visibility: '',
    virtualizationType: [],
    rootDeviceType: [],
    ownerId: '',
    enaSupport: '',
    freeTier: '',
    hypervisor: [],
    bootMode: [],
  };
};

// 应用高级筛选
const applyAdvancedFilter = () => {
  currentPage.value = 1;
};

// 重置高级筛选
const resetAdvancedFilter = () => {
  resetFilters();
  currentPage.value = 1;
};

// 打开列设置

// 提取分组名称
const extractGroupName = (description: string): string => {
  if (!description) return 'Unknown';

  // 移除版本号和日期等变化的部分
  let groupName = description
    .replace(/\d{4}\.\d{2}\.\d{2}[\d\.]*/, '') // 移除日期版本
    .replace(/v\d+\.\d+[\d\.]*/, '') // 移除版本号
    .replace(/\d{8,}/, '') // 移除长数字
    .replace(/\s+/g, ' ') // 合并多个空格
    .trim();

  // 如果处理后为空，使用原始描述的前50个字符
  if (!groupName) {
    groupName = description.substring(0, 50);
  }

  return groupName;
};

// 分类镜像数据
const categorizeImages = (images: any[]) => {
  const categories: Record<string, any[]> = {
    amazon: [],
    macos: [],
    ubuntu: [],
    windows: [],
    redhat: [],
    suse: [],
    debian: [],
  };

  images.forEach(item => {
    const description = item.Description?.toLowerCase() || '';
    const name = item.Name?.toLowerCase() || '';

    if (description.includes('amazon') || description.includes('amzn') || name.includes('amazon')) {
      categories.amazon.push(item);
    }
    if (description.includes('macos') || description.includes('mac') || name.includes('macos')) {
      categories.macos.push(item);
    }
    if (description.includes('ubuntu') || name.includes('ubuntu')) {
      categories.ubuntu.push(item);
    }
    if (description.includes('windows') || description.includes('win') || name.includes('windows')) {
      categories.windows.push(item);
    }
    if (
      description.includes('red hat') ||
      description.includes('redhat') ||
      description.includes('rhel') ||
      name.includes('redhat')
    ) {
      categories.redhat.push(item);
    }
    if (description.includes('suse') || description.includes('opensuse') || name.includes('suse')) {
      categories.suse.push(item);
    }
    if (description.includes('debian') || name.includes('debian')) {
      categories.debian.push(item);
    }
  });

  return categories;
};

// IndexedDB 操作
const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = event => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };
  });
};

const saveToIndexedDB = async (data: any[]) => {
  try {
    const db = await openDB();
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);

    await store.put({
      id: 'system_images',
      data,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('保存到IndexedDB失败:', error);
  }
};

const loadFromIndexedDB = async (): Promise<any[] | null> => {
  try {
    const db = await openDB();
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);

    return new Promise((resolve, reject) => {
      const request = store.get('system_images');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const result = request.result;
        if (result && result.data) {
          // 检查数据是否过期（24小时）
          const isExpired = Date.now() - result.timestamp > 24 * 60 * 60 * 1000;
          resolve(isExpired ? null : result.data);
        } else {
          resolve(null);
        }
      };
    });
  } catch (error) {
    console.error('从IndexedDB加载失败:', error);
    return null;
  }
};

// 加载镜像数据
const loadImages = async () => {
  try {
    loading.value = true;

    // 先尝试从IndexedDB加载
    const cachedData = await loadFromIndexedDB();
    if (cachedData) {
      allImages.value = cachedData;
      categorizedImages.value = categorizeImages(cachedData);
      return;
    }

    // 从API获取数据
    const data = await searchAmiList();

//    [ {
//     "id": 29,
//     "imageId": "ami-006538ee338f83f68",
//     "name": "ubuntu-minimal/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-minimal-20250915",
//     "ownerId": "099720109477",
//     "public": true,
//     "architecture": "x86_64",
//     "imageType": "machine",
//     "image": {
//         "Name": "ubuntu-minimal/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-minimal-20250915",
//         "State": "available",
//         "Public": true,
//         "ImageId": "ami-006538ee338f83f68",
//         "OwnerId": "099720109477",
//         "BootMode": "uefi-preferred",
//         "ImageType": "machine",
//         "EnaSupport": true,
//         "Hypervisor": "xen",
//         "Description": "Canonical, Ubuntu Minimal, 24.04, amd64 noble image",
//         "ImdsSupport": "v2.0",
//         "Architecture": "x86_64",
//         "CreationDate": "2025-09-15T13:19:39.000Z",
//         "ImageLocation": "amazon/ubuntu-minimal/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-minimal-20250915",
//         "RootDeviceName": "/dev/sda1",
//         "RootDeviceType": "ebs",
//         "UsageOperation": "RunInstances",
//         "DeprecationTime": "2027-09-15T13:19:39.000Z",
//         "ImageOwnerAlias": "amazon",
//         "PlatformDetails": "Linux/UNIX",
//         "SriovNetSupport": "simple",
//         "FreeTierEligible": true,
//         "VirtualizationType": "hvm",
//         "BlockDeviceMappings": [
//             {
//                 "Ebs": {
//                     "Encrypted": false,
//                     "SnapshotId": "snap-0dd2c71baedf54714",
//                     "VolumeSize": 8,
//                     "VolumeType": "gp3",
//                     "DeleteOnTermination": true
//                 },
//                 "DeviceName": "/dev/sda1"
//             },
//             {
//                 "DeviceName": "/dev/sdb",
//                 "VirtualName": "ephemeral0"
//             },
//             {
//                 "DeviceName": "/dev/sdc",
//                 "VirtualName": "ephemeral1"
//             }
//         ]
//     },
//     "creationDate": "1757942379000",
//     "syncTime": "1757988571468"
// }]
    allImages.value = data;
    categorizedImages.value = categorizeImages(data);

    // 保存到IndexedDB
    await saveToIndexedDB(data);
  } catch (error) {
    console.error('获取系统镜像列表失败:', error);
    ElMessage.error('获取系统镜像列表失败');
  } finally {
    loading.value = false;
  }
};

// 格式化日期
const formatDate = (dateString: string) => {
  if (!dateString) return '未知';
  return new Date(dateString).toLocaleDateString('zh-CN');
};

// 格式化块设备映射
const formatBlockDeviceMappings = (blockDeviceMappings: any[]) => {
  if (!blockDeviceMappings || blockDeviceMappings.length === 0) return '-';

  const mappings = blockDeviceMappings.map((device: any) => {
    if (device.Ebs) {
      return `${device.DeviceName}: ${device.Ebs.VolumeSize}GB ${device.Ebs.VolumeType}`;
    } else if (device.VirtualName) {
      return `${device.DeviceName}: ${device.VirtualName}`;
    }
    return device.DeviceName;
  });

  return mappings.join(', ');
};

// 监听modelValue变化
watch(
  () => props.modelValue,
  newValue => {
    if (newValue && allImages.value.length > 0) {
      const image = allImages.value.find(img => img.ImageId === newValue);
      if (image) {
        selectedImageId.value = newValue;
        selectedImage.value = image;
      }
    }
  },
  { immediate: true }
);

// 组件挂载时预加载数据
onMounted(() => {
  loadImages();
});
</script>

<style lang="scss" scoped>
.selected-image-info {
  margin-top: 6px;
  padding: 6px;
  background-color: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e9ecef;

  .info-content {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 6px;

    .info-item {
      display: flex;
      align-items: center;
      line-height: 14px;
      .info-label {
        font-weight: 500;
        color: #606266;
        margin-right: 8px;
        min-width: 80px;
        flex-shrink: 0;
      }

      .info-value {
        color: #303133;
        word-break: break-all;

        &.custom-tag {
          background-color: #e6f7ff;
          color: #1890ff;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 500;
        }
      }
    }
  }
}
.el-form-item .el-form-item {
  margin-bottom: 12px;
}
.system-selector {
  width: 100%;

  .selector-input {
    cursor: pointer;

    :deep(.el-input__inner) {
      cursor: pointer;
    }
  }
}

.system-selector-dialog {
  .dialog-container {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  .dialog-header {
    // margin-bottom: 20px;

    .system-type-section {
      // margin-bottom: 20px;

      .section-title {
        font-size: 16px;
        font-weight: 600;
        margin-bottom: 12px;
        color: #303133;
      }

      .system-type-list {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;

        .system-type-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 12px;
          border: 1px solid #dcdfe6;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.3s;
          min-width: 80px;

          &:hover {
            border-color: #409eff;
            box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
          }

          &.active {
            border-color: #409eff;
            background-color: #ecf5ff;
            color: #409eff;
          }

          .type-icon {
            flex: 1;
            width: 32px;
            max-width: 48px;
            max-height: 32px;
            margin-bottom: 8px;
            object-fit: contain;
            display: block;
          }

          .type-name {
            font-size: 12px;
            text-align: center;
            line-height: 1.2;
          }
        }
      }
    }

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

    .filter-section {
      .el-form-item {
        margin-bottom: 0;
      }
    }
  }

  .dialog-content {
    .image-table {
      .image-group {
        .group-name {
          font-weight: 500;
          margin-bottom: 4px;
        }

        .group-info {
          display: flex;
          gap: 4px;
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
  // max-height: 90vh;
  // display: flex;
  // flex-direction: column;

  .el-dialog__body {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;

    // .dialog-content {
    //   flex: 1;
    //   overflow: auto;
    //   padding-bottom: 40px;
    // }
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
</style>
