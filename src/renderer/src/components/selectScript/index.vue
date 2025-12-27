<template>
  <el-select
    v-model="value"
    :placeholder="placeholder"
    :loading="scriptStore.loading"
    @visible-change="handleVisibleChange"
    class="script-select"
    @change="handleChange"
    clearable
    :disabled="disabled"
    :popper-class="popperClass"
  >
    <!-- 搜索输入框 -->
    <template #header>
      <div class="search-header">
        <el-input
          v-model="localSearchKeyword"
          placeholder="搜索脚本名称或备注"
          clearable
          @input="handleSearchInput"
          @keyup.enter="handleSearchClick"
          style="width: 200px"
        >
        </el-input>
        <el-button type="primary" @click="handleSearchClick" class="search-btn"> 搜索 </el-button>
      </div>
    </template>

    <!-- 脚本选项 -->
    <el-option
      v-for="item in scriptStore.scriptList"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      class="script-option"
    >
      <div class="option-content">
        <div class="option-main">
          <div class="script-warp">
            <div class="script-name">
              <span class="option-name">{{ item.name }} </span>
              <el-tooltip v-if="item.tags && item.tags.length > 0" effect="light" placement="top">
                <template #content>
                  <div v-for="tag in item.tags || []" :key="tag">
                    <el-tag size="small" class="option-tag">
                      {{ tag }}
                    </el-tag>
                  </div>
                </template>
                <el-tag size="small" class="option-tag">
                  {{ item.tags[0] }}
                </el-tag>
              </el-tooltip>
            </div>

            <div class="script-type">
              <el-link type="warning" size="small" @click.stop="handleEditScript(item)">编辑/查看</el-link>
              <el-tag class="script-tag" size="small" type="info">{{ item.script_type }}</el-tag>
              <span class="script-desc">{{ item.description }}</span>
            </div>
          </div>
        </div>
        <div v-if="item.remark" class="option-remark">
          {{ item.remark }}
        </div>
      </div>
    </el-option>

    <!-- 空状态 -->
    <template #empty>
      <div v-if="!scriptStore.loading" class="empty-state">
        <el-empty :description="localSearchKeyword ? '未找到匹配的脚本' : '暂无脚本数据'" :image-size="80">
          <template v-if="!localSearchKeyword">
            <el-button type="primary" size="small" @click="handleRefresh"> 刷新数据 </el-button>
          </template>
        </el-empty>
      </div>
    </template>

    <!-- 加载更多提示 -->
    <template
      #footer
      v-if="scriptStore.loading && scriptStore.scriptList.length > 0 && scriptStore.pagination.page > 1"
    >
      <div class="loading-more">
        <el-icon class="is-loading">
          <Loading />
        </el-icon>
        <span>加载中...</span>
      </div>
    </template>
  </el-select>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, nextTick, getCurrentInstance } from 'vue';
import { Loading } from '@element-plus/icons-vue';
import { useScriptStore } from '@/stores/script';
import { useWindowManagerStore } from '@/stores/windowManager';

interface Props {
  placeholder?: string;
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '请选择脚本',
  disabled: false,
});

const value = defineModel<string>('objValue',{
  default: '',
});

// 使用脚本store
const scriptStore = useScriptStore();
const windowManagerStore = useWindowManagerStore();
const localSearchKeyword = ref('');
// const REFRESH_INTERVAL = 5 * 1000; // 5秒刷新间隔

const popperClass = `script-select-dropdown-${getCurrentInstance()?.uid ?? Math.random().toString(16).slice(2)}`;

// 处理搜索输入
const handleSearchInput = () => {
  scriptStore.searchScripts(localSearchKeyword.value);
};

const handleSearchClick = () => {
  scriptStore.searchScripts(localSearchKeyword.value);
};

// 下拉滚动容器（用于滚动加载更多）
const dropdownWrapEl = ref<HTMLElement | null>(null);
const scrollListener = (e: Event) => {
  const target = e.target as HTMLElement;
  const { scrollTop, scrollHeight, clientHeight } = target;
  if (scrollTop + clientHeight >= scrollHeight - 10 && scriptStore.hasMore && !scriptStore.loading) {
    scriptStore.loadMore();
  }
};
const bindDropdownScroll = () => {
  // Element Plus: 下拉面板滚动容器为 .el-select-dropdown__wrap
  const el = document.querySelector(`.${popperClass} .el-select-dropdown__wrap`) as HTMLElement | null;
  if (!el || dropdownWrapEl.value === el) return;
  unbindDropdownScroll();
  dropdownWrapEl.value = el;
  el.addEventListener('scroll', scrollListener, { passive: true });
};
const unbindDropdownScroll = () => {
  if (dropdownWrapEl.value) {
    dropdownWrapEl.value.removeEventListener('scroll', scrollListener);
    dropdownWrapEl.value = null;
  }
};

// 处理下拉框显示状态变化
const handleVisibleChange = async (visible: boolean) => {
  if (visible) {
    // 每次都检查时间间隔，决定是读取本地数据还是从接口获取
    // const now = Date.now();
    // const timeDiff = now - scriptStore.lastRequestTime;
    // const shouldRefresh = timeDiff > REFRESH_INTERVAL;
    // if (shouldRefresh) {
    //   await scriptStore.refreshData();
    //   scriptStore.lastRequestTime = now;
    // } else {
    //   await scriptStore.initializeData();
    // }
    await scriptStore.initializeData({ backgroundRefresh: true });
    scriptStore.startAutoRefresh();
    await nextTick();
    bindDropdownScroll();
  } else {
    unbindDropdownScroll();
  }
};

// 处理选择变化
const emit = defineEmits(['change']);
const handleChange = (val: string | number) => {
  const find = scriptStore.findScriptById(String(val));
  // 将选中的脚本移到列表顶部
  if (val) {
    scriptStore.moveSelectedToTop(String(val));
  }
  emit('change', find);
};
const handleEditScript = (item: any) => {
  windowManagerStore.openDetailWindow({
    windowId: `script-detail-${item.id}`,
    title: `脚本详情 - ${item.name}`,
    component: 'script-edit',
    params: {
      id: item.id,
    },
  });
};
// 刷新数据
const handleRefresh = async () => {
  localSearchKeyword.value = '';
  await scriptStore.refreshData();
};

// 组件挂载时初始化数据
onMounted(async () => {
  // const now = Date.now();
  // const timeDiff = now - scriptStore.lastRequestTime;
  // const shouldRefresh = timeDiff > REFRESH_INTERVAL;

  // if (shouldRefresh) {
  //   await scriptStore.refreshData();
  //   scriptStore.lastRequestTime = now;
  // } else {
  //   await scriptStore.initializeData();
  //   // 如果是第一次初始化且lastRequestTime为0，也要更新时间戳
  //   if (scriptStore.lastRequestTime === 0) {
  //     scriptStore.lastRequestTime = now;
  //   }
  // }
  await scriptStore.initializeData({ backgroundRefresh: true });
  scriptStore.startAutoRefresh();

  // 如果组件初始化时已有选中值，将其移到顶部
  if (value.value) {
    scriptStore.moveSelectedToTop(String(value.value));
  }
});

onUnmounted(() => {
  unbindDropdownScroll();
});
</script>

<style scoped lang="scss">
.script-select {
  width: 100%;
}

.search-header {
  /* padding: 8px 12px; */
  // border-bottom: 1px solid #e4e7ed;
  background-color: #fafafa;
}

.search-btn {
  margin-left: 8px;
  padding: 4px 8px;
  font-size: 12px;
}

.script-option {
  height: auto;
  padding: 8px 12px;
}

.option-content {
  width: 100%;
}

.option-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
  .script-warp {
    width: 100%;
    // display: flex;
    // align-items: center;
    line-height: 14px;
    .script-name {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 16px;
    }
    .script-desc {
      font-size: 12px;
      color: #666;
    }
    .script-type {
      display: flex;
      align-items: center;
      margin: 2px 0;
      .el-tag {
        margin: 0 0 0 4px;
      }
    }
  }
}

.option-name {
  font-weight: 500;
  // color: #303133;
  font-size: 16px;
}

.option-tag {
  font-size: 11px;
  padding: 2px 6px;
}

.option-remark {
  color: #909399;
  font-size: 12px;
  line-height: 1.4;
  margin-top: 2px;
}

.empty-state {
  padding: 20px;
  text-align: center;
}

.loading-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px;
  border-top: 1px solid #e4e7ed;
  color: #909399;
  font-size: 12px;
}

:deep(.el-select-dropdown__item) {
  height: auto;
  padding: 0;
}

:deep(.el-select-dropdown__item.hover) {
  background-color: #f5f7fa;
}

:deep(.el-select-dropdown__item.selected) {
  background-color: #ecf5ff;
  color: #409eff;
}

:deep(.el-input__suffix) {
  display: flex;
  align-items: center;
}
</style>
