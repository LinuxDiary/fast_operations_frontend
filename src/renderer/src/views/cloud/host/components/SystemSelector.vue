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
        <!-- Tab 切换：快速启动 / 我的镜像 -->
        <el-tabs v-model="activeTab" class="image-tabs" @tab-change="handleTabChange">
          <el-tab-pane label="快速启动" name="quickstart" />
          <el-tab-pane label="全部镜像" name="myami" />
        </el-tabs>

        <!-- ===== 快速启动面板 ===== -->
        <template v-if="activeTab === 'quickstart'">
          <!-- 平台筛选 -->
          <div class="qs-platform-bar">
            <div
              class="qs-platform-item"
              v-for="p in qsPlatforms"
              :key="p.key"
              :class="{ active: qsActivePlatform === p.key }"
              @click="qsActivePlatform = p.key"
            >
              <span v-if="!p.icon" class="qs-all-icon">全</span>
              <component v-else :is="p.icon" class="type-icon" />
              <span class="type-name">{{ p.name }}</span>
            </div>
          </div>

          <!-- 加载状态 -->
          <div v-if="qsLoading" class="qs-loading">
            <el-icon class="is-loading"><Loading /></el-icon>
            <span>正在加载快速启动列表…</span>
          </div>
          <div v-else-if="qsError" class="qs-error">
            <el-alert type="error" :title="qsError" :closable="false" show-icon />
          </div>

          <!-- AMI 卡片列表 -->
          <el-scrollbar v-else class="qs-scroll">
            <div class="qs-list">
              <div
                class="qs-card"
                v-for="item in filteredQsItems"
                :key="item.title"
                :class="{ 'qs-card--selected': qsSelected?.title === item.title }"
                @click="selectQsItem(item)"
              >
                <div class="qs-card-left">
                  <component :is="getPlatformIcon(item.platform)" class="qs-logo" />
                </div>
                <div class="qs-card-body">
                  <div class="qs-title">{{ item.title }}</div>
                  <div class="qs-desc">{{ item.description }}</div>
                  <div class="qs-meta">
                    <el-tag v-if="item.freeTierEligible" type="warning" size="small">免费套餐</el-tag>
                    <el-tag type="info" size="small">{{ item.totalImageSize }} GiB</el-tag>
                    <el-tag type="info" size="small">{{ item.rootDeviceType }}</el-tag>
                    <el-tag type="info" size="small">{{ item.virtualizationType }}</el-tag>
                  </div>
                  <!-- 架构选择 -->
                  <div class="qs-archs" v-if="getQsArchitectures(item).length > 0">
                    <span class="qs-arch-label">架构：</span>
                    <el-radio-group
                      :model-value="qsSelected?.title === item.title ? qsArchType : ''"
                      size="small"
                      @change="(v: string) => selectQsArch(item, v)"
                      @click.stop
                    >
                      <el-radio-button
                        v-for="arch in getQsArchitectures(item)"
                        :key="arch.type"
                        :value="arch.type"
                      >{{ arch.label }}</el-radio-button>
                    </el-radio-group>
                  </div>
                  <div v-if="qsSelected?.title === item.title && qsImageId" class="qs-selected-id">
                    <el-icon><Check /></el-icon>
                    已选择：{{ qsImageId }}
                  </div>
                </div>
              </div>
              <div v-if="filteredQsItems.length === 0" class="qs-empty">
                <el-empty description="该平台暂无快速启动镜像" :image-size="80" />
              </div>
            </div>
          </el-scrollbar>
        </template>

        <!-- ===== 我的镜像面板（原有逻辑） ===== -->
        <template v-else>
        <!-- 对话框头部筛选区域 -->
        <div class="dialog-header">
          <!-- 系统类型选择 -->
          <div class="system-type-section">
            <div class="section-title">
              系统类型
              <el-button type="primary" size="small" :loading="syncLoading" @click="syncImages">同步镜像</el-button>
            </div>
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
        <div class="dialog-content">
          <vxe-toolbar ref="toolbarRef" :refresh="{ queryMethod: applyAdvancedFilter }" custom>
            <template #buttons>
              <vxe-button @click="openFilterDialog" icon="vxe-icon-funnel" content="筛选设置"></vxe-button>
            </template>
          </vxe-toolbar>
          <div class="table-container">
            <vxe-table
              ref="tableRef"
              :data="tableData"
              :row-config="{ keyField: 'ImageId', isHover: true }"
              :column-config="{ resizable: true }"
              :sort-config="{
                multiple: false,
                remote: true,
                trigger: 'cell',
                showIcon: true,
                allowBtn: false,
              }"
              id="systemSelectorStorage"
              height="100%"
              @cell-click="handleCellClick"
              @sort-change="handleSortChange"
              class="image-table"
              :custom-config="customConfig"
              :loading="loading"
            >
              <vxe-column type="radio" width="50" fixed="left"></vxe-column>

              <vxe-column field="groupName" title="镜像组" width="200" show-overflow="tooltip">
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

              <vxe-column field="Name" title="镜像名称" width="250" show-overflow="tooltip"></vxe-column>
              <vxe-column field="storage" title="存储信息" width="120">
                <template #default="{ row }">
                  <div class="storage-info">
                    {{ getStorageInfo(row) }}
                  </div>
                </template>
              </vxe-column>

              <vxe-column field="Architecture" title="架构" sortable width="100"></vxe-column>

              <vxe-column
                field="PlatformDetails"
                title="平台"
                sortable
                width="150"
                show-overflow="tooltip"
              ></vxe-column>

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

              <vxe-column field="BlockDeviceMappings" title="块设备映射" width="200" show-overflow="tooltip">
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
          </div>

          <!-- 分页 -->
          <div class="pagination-wrapper">
            <el-pagination
              v-model:current-page="currentPage"
              v-model:page-size="pageSize"
              :page-sizes="[10, 20, 50, 100]"
              :total="totalCount"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleSizeChange"
              @current-change="handlePageChange"
            />
          </div>
        </div>
        </template><!-- end v-else (我的镜像) -->
      </div>

      <!-- 对话框底部 -->
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button
            v-if="activeTab === 'quickstart'"
            type="primary"
            :disabled="!qsSelected || !qsImageId"
            @click="confirmQsSelection"
          >确定</el-button>
          <el-button v-else type="primary" @click="confirmSelection">确定</el-button>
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
import { ref, computed, watch, onMounted, onUnmounted, reactive, defineAsyncComponent, nextTick } from 'vue';
import { ArrowDown, Loading, Check } from '@element-plus/icons-vue';
import { ec2instance, searchAmiList } from '@/api';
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
import { storeToRefs } from 'pinia';
import type { DragConfig } from '@/types/table-drag';
domZIndex.setCurrent(3000);

// ===== Tab 状态 =====
const activeTab = ref<'quickstart' | 'myami'>('quickstart');

const handleTabChange = (tab: string) => {
  if (tab === 'myami' && imageList.value.length === 0) {
    loadImages();
  }
};

// ===== 快速启动相关 =====

// platform → svgIcon 组件映射（与 systemTypeList 图标一致）
const platformIconMap: Record<string, any> = {
  amazon: defineAsyncComponent(() => import('@/components/svgIcon/amazon.vue')),
  x86_64_mac: defineAsyncComponent(() => import('@/components/svgIcon/macos.vue')),
  ubuntu: defineAsyncComponent(() => import('@/components/svgIcon/ubuntu.vue')),
  windows: defineAsyncComponent(() => import('@/components/svgIcon/windows.vue')),
  rhel: defineAsyncComponent(() => import('@/components/svgIcon/redhat.vue')),
  suse: defineAsyncComponent(() => import('@/components/svgIcon/suse linux.vue')),
  debian: defineAsyncComponent(() => import('@/components/svgIcon/debian.vue')),
};

const qsPlatforms = [
  { key: 'all', name: '全部', icon: null },
  { key: 'amazon', name: 'Amazon Linux', icon: platformIconMap.amazon },
  { key: 'x86_64_mac', name: 'macOS', icon: platformIconMap.x86_64_mac },
  { key: 'ubuntu', name: 'Ubuntu', icon: platformIconMap.ubuntu },
  { key: 'windows', name: 'Windows', icon: platformIconMap.windows },
  { key: 'rhel', name: 'Red Hat', icon: platformIconMap.rhel },
  { key: 'suse', name: 'SUSE Linux', icon: platformIconMap.suse },
  { key: 'debian', name: 'Debian', icon: platformIconMap.debian },
];

const getPlatformIcon = (platform: string) => platformIconMap[platform] ?? platformIconMap.amazon;

const qsActivePlatform = ref('all');
const qsLoading = ref(false);
const qsError = ref('');
const qsRawItems = ref<any[]>([]);
const qsSelected = ref<any>(null); // 当前选中的快速启动条目
const qsArchType = ref('');        // 当前选中架构类型，如 x86_64 / arm64
const qsImageId = ref('');         // 解析后的 AMI ID

// 过滤后的快速启动列表
const filteredQsItems = computed(() => {
  if (qsActivePlatform.value === 'all') return qsRawItems.value;
  return qsRawItems.value.filter(i => i.platform === qsActivePlatform.value);
});

// 获取某条目可选架构列表，统一为 { type, id, label } 格式
const getQsArchitectures = (item: any) => {
  const archs: { type: string; id: string; label: string }[] = [];
  const archLabelMap: Record<string, string> = {
    x86_64: 'x86_64',
    arm64: 'arm64',
    arm64_mac: 'arm64 (Mac)',
    x86_64_mac: 'x86_64 (Mac)',
  };
  if (Array.isArray(item.architectures) && item.architectures.length > 0) {
    item.architectures.forEach((a: any) => {
      archs.push({ type: a.architectureType, id: a.imageId, label: archLabelMap[a.architectureType] ?? a.architectureType });
    });
  } else {
    if (item.imageId64) archs.push({ type: 'x86_64', id: item.imageId64, label: 'x86_64' });
    if (item.imageIdArm64) archs.push({ type: 'arm64', id: item.imageIdArm64, label: 'arm64' });
  }
  return archs;
};

// 点击 AMI 卡片：默认选第一个架构
const selectQsItem = (item: any) => {
  qsSelected.value = item;
  const archs = getQsArchitectures(item);
  if (archs.length > 0) {
    qsArchType.value = archs[0].type;
    qsImageId.value = archs[0].id;
  } else {
    qsArchType.value = '';
    qsImageId.value = '';
  }
};

// 在架构单选按钮变化时更新 AMI ID
const selectQsArch = (item: any, archType: string) => {
  qsSelected.value = item;
  qsArchType.value = archType;
  const archs = getQsArchitectures(item);
  const found = archs.find(a => a.type === archType);
  qsImageId.value = found?.id ?? '';
};

// 加载快速启动数据（region 变化时重新请求）
const loadQuickStart = async (region: string) => {
  if (!region) return;
  qsLoading.value = true;
  qsError.value = '';
  qsRawItems.value = [];
  try {
    const url = `https://${region}.console.aws.amazon.com/ec2/quickstart/get_quickstart_list_zh_CN.json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    qsRawItems.value = (data.amiList ?? []).sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0));
  } catch (e: any) {
    qsError.value = '快速启动列表加载失败：' + (e?.message ?? '网络错误');
  } finally {
    qsLoading.value = false;
  }
};

// 快速启动确认时，emit 空字符串会触发 watcher 清空 selectedImage，用此标志跳过一次
let skipNextWatcherReset = false;

// 确认快速启动选择
// 快速启动直接使用 ImageId，不传描述，父组件通过 _source 区分处理
const confirmQsSelection = () => {
  if (!qsSelected.value || !qsImageId.value) return;
  const item = qsSelected.value;
  // arm64_mac → arm64，x86_64_mac → x86_64
  const normalizedArch = qsArchType.value.includes('mac')
    ? qsArchType.value.startsWith('arm') ? 'arm64' : 'x86_64'
    : qsArchType.value;

  const imageInfo = {
    ImageId: qsImageId.value,
    Description: item.title,
    Name: item.title,
    Architecture: normalizedArch,
    PlatformDetails: item.platform,
    VirtualizationType: item.virtualizationType,
    RootDeviceType: item.rootDeviceType,
    EnaSupport: item.enaSupport,
    FreeTierEligible: item.freeTierEligible,
    State: 'available',
    Public: true,
    // 标识来源，供父组件区分快速启动与全部镜像
    _source: 'quickstart',
  };

  selectedImage.value = imageInfo;
  selectedImageDesc.value = item.title;
  // emit 空值让父组件 image_des 保持为空，同时跳过 watcher 的清空逻辑
  skipNextWatcherReset = true;
  emit('update:modelValue', '');
  emit('system-change', imageInfo);
  dialogVisible.value = false;
};

const syncLoading = ref(false);
const syncImages = async () => {
  try {
    syncLoading.value = true;
    await ec2instance.syncImage({ region: props.region });
    ElMessage.success('镜像同步成功');
  } catch (error) {
    ElMessage.error('镜像同步失败');
  } finally {
    syncLoading.value = false;
  }
};
// 系统类型配置
const systemTypeList = [
  {
    name: 'Amazon Linux',
    value: 'amzn',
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
  {
    name: 'Rocky',
    value: 'Rocky',
    icon: defineAsyncComponent(() => import('@/components/svgIcon/rocky.vue')),
  },
];

// Props 和 Emits
interface Props {
  modelValue?: any;
  disabled?: boolean;
  region?: string;
}

interface Emits {
  (e: 'update:modelValue', value: any): void;
  (e: 'system-change', imageInfo: any): void;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: null,
  disabled: false,
  region: '',
});

const emit = defineEmits<Emits>();

// 响应式数据
const dialogVisible = ref(false);
const filterDialogVisible = ref(false);
const imageList = ref<any[]>([]);
const totalCount = ref(0);
const loading = ref(false);
const selectedImageDesc = ref('');
const selectedImage = ref<any>(null);
const currentPage = ref(1);
const pageSize = ref(20);
const checkedType = ref('amzn');
const toolbarRef = ref<VxeToolbarInstance>();
const tableRef = ref<VxeTableInstance>();
const sortParams = ref<Array<{ key: string; value: string }>>([{ key: 'CreationDate', value: 'ASC' }]);
const hasUserSorted = ref(false); // 标记用户是否进行过排序操作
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
import { systemStore } from '@/stores/system';
// 筛选表单
const filterForm = storeToRefs(systemStore()).sysFilterForm;

// 系统类型映射
const systemTypeMap: Record<string, string> = {
  amazon: 'amazon',
  macos: 'macos',
  ubuntu: 'ubuntu',
  windows: 'windows',
  redhat: 'redhat',
  suse: 'suse',
  debian: 'debian',
};
const displayValue = computed(() => {
  if (selectedImage.value) {
    return selectedImage.value.Description;
  }
  return '';
});
const fetchImageInfo = async (imageId: string, isRetry = false) => {
  try {
    const response = await ec2instance.imageDetailById(imageId, props.region);
    // 接口直接返回镜像对象，无外层包装
    const image = response?.ImageId ? response : response?.image;

    if (image?.ImageId) {
      selectedImage.value = image;
      selectedImageDesc.value = image.Description;
      emit('update:modelValue', image.Description);
    } else if (!isRetry) {
      // 本地库无此镜像，先同步再重试一次
      await ec2instance.syncImage({ region: props.region });
      await fetchImageInfo(imageId, true);
    } else {
      console.warn('同步后仍未找到对应镜像:', imageId);
    }
  } catch (error) {
    console.error('获取镜像信息失败:', error);
  }
  return '';
};
const fetchDecsImageInfo = async (imageDesc: string) => {
  try {
    const response = await ec2instance.imageDetail({ image_des: imageDesc, region: props.region || undefined });

    if (response) {
      selectedImage.value = response.image;
      selectedImageDesc.value = response.image.Description;
      // 触发SystemSelector组件的system-change事件
    } else {
      console.warn('未找到对应的镜像信息:', imageDesc);
    }
  } catch (error) {
    console.error('获取镜像信息失败:', error);
  }
  return '';
};
const reset = () => {
  selectedImage.value = null;
  selectedImageDesc.value = '';
};
defineExpose({
  fetchImageInfo,
  fetchDecsImageInfo,
  reset
});

// 筛选选项
const architectureOptions = computed(() => {
  const architectures = new Set<string>();
  imageList.value.forEach(item => {
    if (item.image?.Architecture) architectures.add(item.image.Architecture);
  });
  return Array.from(architectures).sort();
});

const platformOptions = computed(() => {
  const platforms = new Set<string>();
  imageList.value.forEach(item => {
    if (item.image?.PlatformDetails) platforms.add(item.image.PlatformDetails);
  });
  return Array.from(platforms).sort();
});

const stateOptions = computed(() => {
  const states = new Set<string>();
  imageList.value.forEach(item => {
    if (item.image?.State) states.add(item.image.State);
  });
  return Array.from(states).sort();
});

const imageTypeOptions = computed(() => {
  const types = new Set<string>();
  imageList.value.forEach(item => {
    if (item.image?.ImageType) types.add(item.image.ImageType);
  });
  return Array.from(types).sort();
});

const virtualizationTypeOptions = computed(() => {
  const types = new Set<string>();
  imageList.value.forEach(item => {
    if (item.image?.VirtualizationType) types.add(item.image.VirtualizationType);
  });
  return Array.from(types).sort();
});

const rootDeviceTypeOptions = computed(() => {
  const types = new Set<string>();
  imageList.value.forEach(item => {
    if (item.image?.RootDeviceType) types.add(item.image.RootDeviceType);
  });
  return Array.from(types).sort();
});

const hypervisorOptions = computed(() => {
  const hypervisors = new Set<string>();
  imageList.value.forEach(item => {
    if (item.image?.Hypervisor) hypervisors.add(item.image.Hypervisor);
  });
  return Array.from(hypervisors).sort();
});

const bootModeOptions = computed(() => {
  const modes = new Set<string>();
  imageList.value.forEach(item => {
    if (item.image?.BootMode) modes.add(item.image.BootMode);
  });
  return Array.from(modes).sort();
});

// 处理后的镜像数据（按Description归类分组）
const processedImages = computed(() => {
  // return imageList.value;
  // 按Description分组
  const groupedByDescription = new Map<string, any[]>();

  imageList.value.forEach(item => {
    const image = item.image;
    const description = image?.Description || ''; // 确保description不为undefined

    if (!groupedByDescription.has(description)) {
      groupedByDescription.set(description, []);
    }
    groupedByDescription.get(description)!.push(image);
  });

  // 处理每个分组，选择最新的镜像作为代表
  const result: any[] = [];

  groupedByDescription.forEach((images, description) => {
    // 按创建时间排序，选择最新的作为代表
    const sortedImages = images.sort((a, b) => {
      const dateA = new Date(a.CreationDate || 0).getTime();
      const dateB = new Date(b.CreationDate || 0).getTime();
      return dateB - dateA; // 降序，最新的在前
    });

    // 选择创建时间最新的镜像作为代表
    const latestImage = sortedImages[0];
    const groupName = description;

    // 合并相同Description的镜像，使用最新的镜像数据
    result.push({
      ...latestImage, // 使用最新镜像的所有属性
      groupName,
      groupCount: images.length, // 该组的镜像数量
      isLatest: true,
      originalDescription: description, // 保存原始描述用于分组
      allImages: sortedImages, // 保存该组的所有镜像，按时间排序
    });
  });

  // 如果用户进行过排序操作，不在前端重新排序，保持后端排序结果
  if (hasUserSorted.value) {
    return result;
  }

  // 没有用户排序操作时，按组名排序返回结果
  return result.sort((a, b) => a.groupName.localeCompare(b.groupName));
});

// BlockDeviceMappings:[
//     {
//         "Ebs": {
//             "Encrypted": false,
//             "SnapshotId": "snap-03f0c1014e4596cab",
//             "VolumeSize": 8,
//             "VolumeType": "gp2",
//             "DeleteOnTermination": true
//         },
//         "DeviceName": "/dev/sda1"
//     },
//     {
//         "DeviceName": "/dev/sdb",
//         "VirtualName": "ephemeral0"
//     },
//     {
//         "DeviceName": "/dev/sdc",
//         "VirtualName": "ephemeral1"
//     }
// ]
// 表格显示的数据（后端已处理筛选和分页）
const tableData = computed(() => {
  return processedImages.value;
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

    if (activeTab.value === 'quickstart') {
      // 只有尚未加载过（或 region 对应数据为空）时才请求
      if (qsRawItems.value.length === 0) {
        loadQuickStart(props.region);
      }
    } else {
      const $table = tableRef.value;
      const $toolbar = toolbarRef.value;
      if ($table && $toolbar) {
        $table.connect($toolbar);
      }
      loadImages();
      await initDragWhenTableReady();
    }
  }
};

const handleTypeChange = (type: string) => {
  checkedType.value = type;
  currentPage.value = 1;
  resetFilters();
  loadImages();
};

const handleCellClick = ({ row }: any) => {
  // selectedImageId.value = row.Description;
  // selectedImage.value = row;
  // 设置单选框选中状态
  if (tableRef.value) {
    tableRef.value.setRadioRow(row);
  }
  // emit('update:modelValue', selectedImage.value.ImageId);
  // emit('system-change', selectedImage.value);
};

// const handleCurrentChange = ({ row }: any) => {
//   if (row) {
//     selectedImageDesc.value = row.ImageId;
//     selectedImage.value = row;
//   }
// };

const confirmSelection = () => {
  let selectedRow: any = null;
  if (tableRef.value) {
    selectedRow = tableRef.value.getRadioRecord(true);
  }
  if (selectedRow) {
    selectedImage.value = selectedRow;
    selectedImageDesc.value = selectedRow.Description;
    emit('update:modelValue', selectedRow.Description);
    emit('system-change', selectedRow);
    dialogVisible.value = false;
  } else {
    dialogVisible.value = false;
    // selectedImage.value = null;
    // selectedImageId.value = '';
  }
};

const handleSizeChange = (size: number) => {
  pageSize.value = size;
  currentPage.value = 1;
  loadImages();
};

const handlePageChange = (page: number) => {
  currentPage.value = page;
  loadImages();
};

// 处理排序变化
const handleSortChange = ({ field, order }: { field: string; order: string | null }) => {
  hasUserSorted.value = true; // 标记用户进行了排序操作

  if (order) {
    // 将vxe-table的排序方向转换为后端需要的格式
    const sortValue = order === 'asc' ? 'ASC' : 'DESC';
    if (field === 'groupName') {
      field = 'Description';
    }
    sortParams.value = [{ key: field, value: sortValue }];
  } else {
    // 如果取消排序，恢复默认排序
    sortParams.value = [];
  }

  // 重置到第一页并重新加载数据
  currentPage.value = 1;
  loadImages();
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
  loadImages();
};

// 重置高级筛选
const resetAdvancedFilter = () => {
  resetFilters();
  currentPage.value = 1;
  loadImages();
};

// 打开列设置

// 提取分组名称
const extractGroupName = (description: string): string => {
  if (!description) return 'Unknown';

  // 移除版本号和日期等变化的部分
  let groupName = description;

  // 如果处理后为空，使用原始描述的前50个字符
  if (!groupName) {
    groupName = description.substring(0, 50);
  }

  return groupName;
};

// 获取存储信息
const getStorageInfo = (row: any): string => {
  if (!row.BlockDeviceMappings || !Array.isArray(row.BlockDeviceMappings)) {
    return '-';
  }

  // 查找根设备的存储信息
  const rootDevice = row.BlockDeviceMappings.find((device: any) => device.Ebs && device.Ebs.VolumeSize);

  if (rootDevice && rootDevice.Ebs) {
    const size = rootDevice.Ebs.VolumeSize;
    const type = rootDevice.Ebs.VolumeType || 'gp2';
    return `${size}GB (${type.toUpperCase()})`;
  }

  // 如果没找到EBS设备，检查是否有其他存储信息
  const storageDevices = row.BlockDeviceMappings.filter((device: any) => device.Ebs || device.VirtualName);

  if (storageDevices.length > 0) {
    return `${storageDevices.length}个设备`;
  }

  return '-';
};

// 构建查询参数
const buildQueryParams = () => {
  const params: Record<string, any> = {
    page: currentPage.value,
    pageSize: pageSize.value,
  };

  // 构建find数组用于查询条件
  const find: Array<{ key: string; value: any }> = [];

  // 固定添加ImageType条件
  // find.push({ key: 'ImageType', value: 'machine' });

  // 根据系统类型添加筛选条件
  if (checkedType.value) {
    // 这里可以根据系统类型添加相应的筛选条件
    find.push({ key: 'Name', value: checkedType.value });
  }

  // 添加筛选表单的条件到find数组
  if (filterForm.value.imageId) {
    find.push({ key: 'ImageId', value: filterForm.value.imageId });
  }
  if (filterForm.value.imageName) {
    find.push({ key: 'Name', value: filterForm.value.imageName });
  }
  if (filterForm.value.description) {
    find.push({ key: 'Description', value: filterForm.value.description });
  }
  if (filterForm.value.architecture.length > 0) {
    find.push({ key: 'Architecture', value: filterForm.value.architecture });
  }
  if (filterForm.value.platform.length > 0) {
    find.push({ key: 'PlatformDetails', value: filterForm.value.platform });
  }
  if (filterForm.value.state.length > 0) {
    find.push({ key: 'State', value: filterForm.value.state });
  }
  if (filterForm.value.imageType.length > 0) {
    find.push({ key: 'ImageType', value: filterForm.value.imageType });
  }
  if (filterForm.value.visibility === 'public') {
    find.push({ key: 'Public', value: true });
  } else if (filterForm.value.visibility === 'private') {
    find.push({ key: 'Public', value: false });
  }
  if (filterForm.value.virtualizationType.length > 0) {
    find.push({ key: 'VirtualizationType', value: filterForm.value.virtualizationType });
  }
  if (filterForm.value.rootDeviceType.length > 0) {
    find.push({ key: 'RootDeviceType', value: filterForm.value.rootDeviceType });
  }
  if (filterForm.value.ownerId) {
    find.push({ key: 'OwnerId', value: filterForm.value.ownerId });
  }
  if (filterForm.value.enaSupport) {
    find.push({ key: 'EnaSupport', value: filterForm.value.enaSupport === 'true' });
  }
  if (filterForm.value.freeTier) {
    find.push({ key: 'FreeTierEligible', value: filterForm.value.freeTier === 'true' });
  }
  if (filterForm.value.hypervisor.length > 0) {
    find.push({ key: 'Hypervisor', value: filterForm.value.hypervisor });
  }
  if (filterForm.value.bootMode.length > 0) {
    find.push({ key: 'BootMode', value: filterForm.value.bootMode });
  }
  // 添加区域筛选条件
  if (props.region) {
    // find.push({ key: 'SourceImageRegion', value: props.region });
    params.region = props.region;
  }

  // 添加find数组到参数中
  if (find.length > 0) {
    params.find = find;
  }

  // 添加排序参数
  params.sort = sortParams.value;

  return params;
};

// 加载镜像数据
const loadImages = async () => {
  try {
    loading.value = true;

    // 构建查询参数
    const params = buildQueryParams();

    // 从API获取分页数据
    const response = await searchAmiList(params);

    // 处理返回的数据结构
    // 假设返回格式为: { list: [...], total: number }
    if (response && response.list) {
      imageList.value = response.list;
      totalCount.value = response.total || 0;
    }
  } catch (error) {
    console.error('获取系统镜像列表失败:', error);
    ElMessage.error('获取系统镜像列表失败');
    imageList.value = [];
    totalCount.value = 0;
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

// region 变化时清空快速启动缓存，下次打开对话框时重新拉取
watch(
  () => props.region,
  (newRegion, oldRegion) => {
    if (newRegion && newRegion !== oldRegion) {
      qsRawItems.value = [];
      qsSelected.value = null;
      qsImageId.value = '';
      qsArchType.value = '';
      // 如果对话框是开着且当前在快速启动 tab，立刻刷新
      if (dialogVisible.value && activeTab.value === 'quickstart') {
        loadQuickStart(newRegion);
      }
    }
  }
);

// 监听modelValue变化
// 注意：只有 newValue 为空时才重置显示；imageList 为空（如仅用了快速启动tab）
// 不代表没有选中镜像，不能在此时清空 selectedImage
watch(
  () => props.modelValue,
  newValue => {
    if (!newValue) {
      // 快速启动 emit 空值时跳过一次，避免清掉刚设置的 selectedImage
      if (skipNextWatcherReset) {
        skipNextWatcherReset = false;
        return;
      }
      selectedImageDesc.value = '';
      selectedImage.value = null;
      return;
    }
    // 尝试在已加载的列表中匹配，找到则同步显示
    if (imageList.value.length > 0) {
      const item = imageList.value.find(item => item.image?.ImageId === newValue || item.image?.Description === newValue);
      if (item && item.image) {
        selectedImageDesc.value = newValue;
        selectedImage.value = item.image;
      }
    }
    // 列表为空或未匹配时保留 selectedImage 当前值（快速启动已设置）
  },
  { immediate: true }
);

// 表格横向拖动功能
const initTableDrag = (config: DragConfig = {}) => {
  const {
    longPressDelay = 100,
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
        longPressDelay: 200,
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
      console.log('表格拖动功能已初始化');
      return;
    }

    attempts++;
    if (attempts < maxAttempts) {
      // 表格还未渲染完成，100ms后重试
      console.log(`表格未渲染完成，第${attempts}次重试...`);
      setTimeout(tryInitDrag, 100);
    } else {
      console.warn('表格拖动功能初始化失败：超过最大重试次数');
    }
  };

  tryInitDrag();
};

// 组件挂载时不预加载数据，等用户打开对话框时再加载
onMounted(async () => {
  // 不再预加载数据
  await initDragWhenTableReady();
});

onUnmounted(() => {
  if (dragCleanup) {
    dragCleanup();
  }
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

  // 表格拖动样式
  :deep(.image-table) {
    .vxe-table--body-wrapper {
      cursor: grab;

      &.dragging {
        cursor: grabbing;
        user-select: none;
      }

      // 优化滚动条样式
      &::-webkit-scrollbar {
        height: 8px;
      }

      &::-webkit-scrollbar-track {
        background: #f1f1f1;
        border-radius: 4px;
      }

      &::-webkit-scrollbar-thumb {
        background: #c1c1c1;
        border-radius: 4px;

        &:hover {
          background: #a8a8a8;
        }
      }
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
      margin-top: 8px;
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
    flex: 1;
    .table-container {
      height: calc(100vh - 420px);
    }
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

  // 禁用排序图标的点击事件，只允许表头排序
  .vxe-header--column {
    .vxe-sort--btn {
      pointer-events: none;
      cursor: default;
    }

    .vxe-cell {
      cursor: pointer;
    }
  }
}

/* ===== 快速启动样式 ===== */
.image-tabs {
  margin-bottom: 12px;
  :deep(.el-tabs__header) {
    margin-bottom: 0;
  }
}

.qs-platform-bar {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 16px;

  .qs-platform-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 10px 14px;
    border: 1px solid #dcdfe6;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.2s;
    min-width: 70px;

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
      width: 28px;
      height: 28px;
      max-width: 36px;
      max-height: 28px;
      margin-bottom: 6px;
      object-fit: contain;
    }

    .type-name {
      font-size: 11px;
      text-align: center;
      line-height: 1.2;
    }
  }
}

.qs-all-icon {
  width: 28px;
  height: 28px;
  line-height: 28px;
  text-align: center;
  font-size: 13px;
  font-weight: 700;
  background: #e4e7ed;
  border-radius: 6px;
  margin-bottom: 6px;
  color: #606266;
}

.qs-loading,
.qs-error {
  padding: 32px;
  text-align: center;
  color: #909399;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 14px;
}

.qs-scroll {
  // 与原表格高度保持一致
  height: calc(100vh - 380px);
}

.qs-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-right: 8px;
}

.qs-empty {
  padding: 40px 0;
  display: flex;
  justify-content: center;
}

.qs-card {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 16px;
  border: 1.5px solid #e4e7ed;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  background: #fff;

  &:hover {
    border-color: #409eff;
    box-shadow: 0 2px 10px rgba(64, 158, 255, 0.15);
  }

  &.qs-card--selected {
    border-color: #409eff;
    background-color: #f0f7ff;
  }

  .qs-card-left {
    flex-shrink: 0;
    width: 52px;
    display: flex;
    align-items: center;
    justify-content: center;

    .qs-logo {
      width: 48px;
      height: 48px;
      object-fit: contain;
    }
  }

  .qs-card-body {
    flex: 1;
    min-width: 0;

    .qs-title {
      font-size: 14px;
      font-weight: 600;
      color: #303133;
      margin-bottom: 6px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .qs-desc {
      font-size: 12px;
      color: #606266;
      margin-bottom: 8px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .qs-meta {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 8px;
    }

    .qs-archs {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;

      .qs-arch-label {
        font-size: 12px;
        color: #909399;
        white-space: nowrap;
      }
    }

    .qs-selected-id {
      margin-top: 6px;
      font-size: 12px;
      color: #67c23a;
      display: flex;
      align-items: center;
      gap: 4px;
    }
  }
}
</style>
