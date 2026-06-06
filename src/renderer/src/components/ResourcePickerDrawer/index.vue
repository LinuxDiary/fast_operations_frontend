<template>
  <el-drawer
    :model-value="modelValue"
    title="选择资源"
    direction="rtl"
    size="640px"
    :z-index="2200"
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="rp-drawer">
      <!-- 面包屑路径导航 -->
      <div class="rp-breadcrumb">
        <el-icon class="rp-breadcrumb__home" @click="navigateTo('/')"><HomeFilled /></el-icon>
        <template v-for="(seg, idx) in pathSegments" :key="idx">
          <span class="rp-breadcrumb__sep">/</span>
          <span
            class="rp-breadcrumb__item"
            :class="{ 'is-last': idx === pathSegments.length - 1 }"
            @click="navigateTo(segmentPath(idx))"
          >{{ seg }}</span>
        </template>
      </div>

      <!-- 搜索栏 -->
      <div class="rp-search">
        <el-input
          v-model="keyword"
          placeholder="搜索文件 / 文件夹名称..."
          clearable
          @input="onSearch"
          @clear="onSearch"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
      </div>

      <!-- 文件列表 -->
      <el-table
        :data="list"
        v-loading="loading"
        size="small"
        border
        highlight-current-row
        style="width: 100%"
        @row-click="handleRowClick"
      >
        <!-- 名称列：文件夹可点击进入 -->
        <el-table-column label="名称" min-width="200">
          <template #default="{ row }">
            <div class="rp-name-cell" :class="{ 'is-dir': isDir(row) }">
              <el-icon class="rp-icon" :class="isDir(row) ? 'rp-icon--folder' : 'rp-icon--file'">
                <Folder v-if="isDir(row)" />
                <Document v-else />
              </el-icon>
              <span>{{ row.rs_name }}</span>
              <el-icon v-if="isDir(row)" class="rp-icon--enter"><ArrowRight /></el-icon>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="类型" width="90">
          <template #default="{ row }">
            <el-tag size="small" :type="isDir(row) ? 'info' : ''">
              {{ row.rs_type || '-' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="大小" width="90">
          <template #default="{ row }">
            {{ !isDir(row) && row.rs_size ? formatSize(row.rs_size) : '-' }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="70" align="center">
          <template #default="{ row }">
            <el-button type="primary" size="small" link @click.stop="selectRow(row)">选择</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 空态（非加载中） -->
      <div v-if="!loading && list.length === 0" class="rp-empty">
        <el-empty description="暂无内容" :image-size="60" />
      </div>

      <!-- 分页 -->
      <div class="rp-pagination" v-if="total > pageSize">
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          small
          @current-change="load"
        />
      </div>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { Search, Folder, Document, HomeFilled, ArrowRight } from '@element-plus/icons-vue';
import { resourceSpaces } from '@/api/index';

const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{
  (e: 'update:modelValue', val: boolean): void;
  (e: 'select', row: any): void;
}>();

const currentPath = ref('/');
const keyword = ref('');
const list = ref<any[]>([]);
const loading = ref(false);
const page = ref(1);
const pageSize = 20;
const total = ref(0);

// 将当前路径解析为面包屑段
const pathSegments = computed<string[]>(() => {
  return currentPath.value
    .split('/')
    .filter(Boolean);
});

// 根据面包屑索引还原路径（末尾带 /）
const segmentPath = (idx: number): string => {
  return '/' + pathSegments.value.slice(0, idx + 1).join('/') + '/';
};

const isDir = (row: any): boolean =>
  row.rs_type === 'directory' || row.rs_type === 'dir';

const navigateTo = (path: string) => {
  currentPath.value = path;
  keyword.value = '';
  page.value = 1;
  load();
};

let searchTimer: ReturnType<typeof setTimeout> | null = null;
const onSearch = () => {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    page.value = 1;
    load();
  }, 300);
};

const load = async () => {
  loading.value = true;
  try {
    const res = await resourceSpaces.list({
      rs_path: currentPath.value,
      rs_name: keyword.value || undefined,
      page: page.value,
      pageSize,
    });
    const data = Array.isArray(res) ? res : (res?.list || res?.data || []);
    list.value = data;
    total.value = res?.total ?? data.length;
  } catch (e: any) {
    ElMessage.error(e?.message || '加载资源列表失败');
  } finally {
    loading.value = false;
  }
};

// 点击行：文件夹进入，文件直接选中
const handleRowClick = (row: any) => {
  if (isDir(row)) {
    const path = row.rs_path?.endsWith('/') ? row.rs_path : `${row.rs_path}/`;
    navigateTo(path);
  }
};

// 操作列"选择"按钮：任何类型都可选中
const selectRow = (row: any) => {
  emit('select', row);
  emit('update:modelValue', false);
};

const formatSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

// 抽屉打开时重置并加载
watch(
  () => props.modelValue,
  (val) => {
    if (val) {
      currentPath.value = '/';
      keyword.value = '';
      page.value = 1;
      list.value = [];
      load();
    }
  }
);
</script>

<style scoped lang="scss">
.rp-drawer {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 12px;
}

.rp-breadcrumb {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  padding: 6px 10px;
  background: var(--el-fill-color-light);
  border-radius: 6px;
  font-size: 13px;
  min-height: 34px;

  &__home {
    cursor: pointer;
    color: var(--el-color-primary);
    font-size: 15px;
    flex-shrink: 0;
    &:hover { opacity: 0.75; }
  }

  &__sep {
    color: var(--el-text-color-placeholder);
    margin: 0 2px;
  }

  &__item {
    cursor: pointer;
    color: var(--el-color-primary);
    &.is-last {
      color: var(--el-text-color-primary);
      font-weight: 500;
      cursor: default;
    }
    &:not(.is-last):hover { text-decoration: underline; }
  }
}

.rp-search {
  flex-shrink: 0;
}

.rp-name-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;

  &.is-dir {
    color: var(--el-color-primary);
    font-weight: 500;
  }
}

.rp-icon {
  font-size: 15px;
  flex-shrink: 0;
  &--folder { color: #f5a623; }
  &--file   { color: var(--el-text-color-secondary); }
  &--enter  { margin-left: auto; opacity: 0.45; font-size: 12px; }
}

.rp-empty {
  padding: 20px 0;
  text-align: center;
}

.rp-pagination {
  display: flex;
  justify-content: center;
  padding-top: 4px;
}
</style>
