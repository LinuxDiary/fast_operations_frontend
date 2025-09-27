<template>
  <div class="home-container">
    <!-- 主要内容区域 -->
    <div class="home-content">
      <!-- 最近使用模块 -->
      <div class="content-section recent-section">
        <div class="section-header">
          <h2 class="section-title">
            <!-- <el-icon><Clock /></el-icon> -->
            <img class="section-icon" :src="home_recently" alt="" />
            最近使用
          </h2>
          <el-button text @click="clearRecentItems">清空记录</el-button>
        </div>
        <div class="recent-items" v-if="combinedRecentItems.length > 0">
          <div class="recent-items-box" v-for="item in combinedRecentItems" :key="item.id">
            <div class="recent-items-box-1">
              <span class="item-time">{{ formatTime(item.lastVisited) }}</span>
            </div>
            <div class="recent-item" @click="navigateToPage(item)">
              <div class="item-delete" @click.stop="removeItem(item)">
                <el-icon><Close /></el-icon>
              </div>
              <div class="item-icon">
                <img :src="getItemIcon(item.type)" style="width: 24px; height: 24px" :alt="item.title" />
                <div class="source-badge" :class="item.source">
                  <span v-if="item.source === 'recent'">最近</span>
                  <span v-else-if="item.source === 'window'">窗口</span>
                </div>
              </div>
              <div class="item-content">
                <h3 class="item-title">{{ item.title }}</h3>
                <p class="item-description">{{ item.description }}</p>
                <!-- <span class="item-time">{{ formatTime(item.lastVisited) }}</span> -->
              </div>
              <div class="item-actions">
                <el-button size="small" type="primary" text @click.stop="openInNewWindow(item)">
                  <!-- <el-icon><Share /></el-icon> -->
                  <img style="width: 14px; margin-right: 5px" :src="home_link" alt="" />
                  新窗口打开
                </el-button>
              </div>
            </div>
          </div>
        </div>
        <div class="empty-state" v-else>
          <el-empty description="暂无最近使用记录和窗口调用历史" />
        </div>
      </div>

      <!-- 快捷访问模块 -->
      <div class="content-section shortcuts-section">
        <div class="section-header">
          <h2 class="section-title">
            <!-- <el-icon><Star /></el-icon> -->
            <img class="section-icon" :src="home_fast" alt="" />
            快捷访问
          </h2>
          <el-button style="border-color: #03bf8a; color: #03bf8a" @click="showAddShortcutDialog = true">
            <el-icon><Plus /></el-icon>
            添加快捷方式
          </el-button>
        </div>
        <div class="shortcuts-grid">
          <div class="shortcut-item" v-for="shortcut in shortcuts" :key="shortcut.id" @click="navigateToPage(shortcut)">
            <div class="shortcut-icon">
              <img :src="getIconUrl(shortcut.type)" style="width: 24px; height: 24px" :alt="shortcut.title" />
            </div>
            <h3 class="shortcut-title">{{ shortcut.title }}</h3>
            <p class="shortcut-description">{{ shortcut.description }}</p>
            <div class="shortcut-actions">
              <el-button size="small" type="primary" text @click.stop="openInNewWindow(shortcut)"> 新窗口 </el-button>
              <el-button size="small" type="danger" text @click.stop="removeShortcut(shortcut.id)"> 删除 </el-button>
            </div>
          </div>
          <!-- 添加快捷方式卡片 -->
          <div class="shortcut-item add-shortcut" @click="showAddShortcutDialog = true">
            <div class="shortcut-icon">
              <el-icon><Plus /></el-icon>
            </div>
            <h3 class="shortcut-title">添加快捷方式</h3>
            <p class="shortcut-description">自定义常用功能</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加快捷方式对话框 -->
    <el-dialog v-model="showAddShortcutDialog" title="添加快捷方式" width="600px" :before-close="handleDialogClose">
      <el-form :model="shortcutForm" :rules="shortcutRules" ref="shortcutFormRef" label-width="80px">
        <el-form-item label="选择页面" prop="selectedPages">
          <el-checkbox-group v-model="shortcutForm.selectedPages" style="width: 100%">
            <div
              v-if="
                availablePages.filter(page => !shortcuts.some(shortcut => shortcut.path === page.path)).length === 0
              "
              style="text-align: center; padding: 40px; color: #909399"
            >
              <el-icon style="font-size: 48px; margin-bottom: 16px"><InfoFilled /></el-icon>
              <div style="font-size: 16px; margin-bottom: 8px">所有页面都已添加为快捷方式</div>
              <!-- <div style="font-size: 14px;">您可以在快捷方式区域管理现有的快捷方式</div> -->
            </div>
            <div v-else style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px">
              <el-checkbox
                v-for="page in availablePages.filter(page => !shortcuts.some(shortcut => shortcut.path === page.path))"
                :key="page.path"
                :label="page.path"
                style="
                  margin: 0;
                  padding: 20px;
                  border: 1px solid #e4e7ed;
                  border-radius: 6px;
                  display: flex;
                  align-items: center;
                "
                :class="{ 'is-checked': shortcutForm.selectedPages.includes(page.path) }"
              >
                <div style="display: flex; align-items: center; width: 100%">
                  <img
                    :src="getIconUrl(page.icon)"
                    style="width: 20px; height: 20px; margin-right: 8px; flex-shrink: 0"
                    :alt="page.title"
                  />
                  <div style="flex: 1; min-width: 0">
                    <div style="font-weight: 500; font-size: 14px; color: #303133; margin-bottom: 2px">
                      {{ page.title }}
                    </div>
                    <div style="font-size: 12px; color: #909399; line-height: 1.2; word-break: break-all">
                      {{ page.description }}
                    </div>
                  </div>
                </div>
              </el-checkbox>
            </div>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="handleDialogClose">取消</el-button>
          <el-button type="primary" @click="addShortcut" :disabled="shortcutForm.selectedPages.length === 0">
            添加选中的快捷方式 ({{ shortcutForm.selectedPages.length }})
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Close, InfoFilled } from '@element-plus/icons-vue';
// import { useMenuStore } from '@/stores/menu';
import { useWindowManagerStore } from '@/stores/windowManager';
import { useShortcutsStore } from '@/stores/shortcuts';
import { globalRecentItems } from '@/composables/useRecentItems';
import { availablePages as availablePagesData } from '@/utils/pageMapping';
import { safeMergeParams } from '@/utils/paramSerializer';
import home_recently from '@/assets/home/home_recently.png';
import home_fast from '@/assets/home/home_fast.png';
import home_link from '@/assets/home/home_link.png';

interface RecentItem {
  id: string;
  title: string;
  description: string;
  path: string;
  type: string;
  lastVisited: number;
  component?: string;
  source?: 'recent' | 'window';
  params?: Record<string, unknown>;
  isProject?: boolean;
}

const router = useRouter();
// const menuStore = useMenuStore();
const windowManagerStore = useWindowManagerStore();
const shortcutsStore = useShortcutsStore();

// 响应式数据
const { recentItems, clearRecentItems: clearGlobalRecentItems } = globalRecentItems;

// 合并最近使用项目和窗口调用历史
const combinedRecentItems = computed(() => {
  const items: RecentItem[] = [];

  // 添加最近使用的项目
  recentItems.value.forEach(item => {
    items.push({
      ...item,
      source: 'recent',
    });
  });

  // 添加窗口调用历史，转换为RecentItem格式
  windowManagerStore.callHistory.forEach(record => {
    // 避免重复添加相同的项目
    const existingItem = items.find(item => item.component === record.component && item.title === record.title);

    if (!existingItem) {
      items.push({
        id: record.id,
        title: record.title,
        description: `窗口调用 - ${record.callTime}`,
        path: record.component, // 使用component作为path
        type: getTypeFromComponent(record.component),
        component: record.component,
        lastVisited: record.timestamp,
        params: record.params,
        source: 'window',
      });
    }
  });

  // 按最后访问时间排序
  return items.sort((a, b) => b.lastVisited - a.lastVisited).slice(0, 20);
});

// 根据组件名获取类型
const getTypeFromComponent = (component: string): string => {
  const typeMap: Record<string, string> = {
    'server-manage': 'server',
    'project-manage': 'project',
    'cloud-host': 'cloud',
    'script-manage': 'files',
    'task-manage': 'monitor',
    'user-management': 'user',
    'admin-management': 'user',
    'security-manage': 'setting',
    default: 'tools',
  };
  return typeMap[component] || 'tools';
};
// 使用store中的shortcuts数据
const shortcuts = computed(() => shortcutsStore.shortcuts);
const showAddShortcutDialog = ref(false);
const shortcutFormRef = ref();

// 表单数据
const shortcutForm = ref({
  selectedPages: [] as string[],
});

// 表单验证规则
const shortcutRules = {
  selectedPages: [{ required: true, message: '请至少选择一个页面', trigger: 'change' }],
};

// 可用页面列表
const availablePages = computed(() => {
  return availablePagesData;
});

// 图标类型
// const iconTypes = [
//   { value: 'server', label: '服务器', icon: 'server' },
//   { value: 'project', label: '项目', icon: 'project' },
//   { value: 'template', label: '模板', icon: 'template' },
//   { value: 'cloud-server', label: '云服务器', icon: 'cloud-server' },
//   { value: 'cloud-build', label: '云构建', icon: 'cloud-build' },
//   { value: 'security', label: '安全组', icon: 'security' },
//   { value: 'dns', label: '域名解析', icon: 'dns' },
//   { value: 'script', label: '脚本', icon: 'script' },
//   { value: 'task', label: '任务', icon: 'task' },
//   { value: 'user', label: '用户', icon: 'user' },
//   { value: 'admin', label: '管理员', icon: 'admin' },
//   { value: 'resource', label: '资源', icon: 'resource' },
//   { value: 'log', label: '日志', icon: 'log' },
//   { value: 'system', label: '系统', icon: 'system' },
//   { value: 'version', label: '版本', icon: 'version' },
// ];

// 获取图标URL
const getIconUrl = (iconName: string) => {
  try {
    return new URL(`../../assets/menu/${iconName}-active.png`, import.meta.url).href;
  } catch (error) {
    console.error('获取图标失败:', iconName, error);
    return new URL('../../assets/menu/server.png', import.meta.url).href;
  }
};

// 获取图标URL（统一使用图片）
const getItemIcon = (type: string) => {
  // 将类型映射到对应的图标文件名
  const iconMap: Record<string, string> = {
    server: 'server',
    project: 'project',
    document: 'template',
    setting: 'system',
    monitor: 'log',
    cloud: 'cloud-server',
    connection: 'dns',
    analysis: 'resource',
    user: 'user',
    files: 'resource',
    tools: 'script',
    home: 'home',
  };
  return getIconUrl(iconMap[type] || 'server');
};

// 格式化时间
const formatTime = (timestamp: number) => {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;

  return new Date(timestamp).toLocaleDateString();
};

// 导航到页面
const navigateToPage = (item: RecentItem | ShortcutItem) => {
  if ('source' in item && item.source === 'window') {
    openInNewWindow(item);
  } else {
    router.push(item.path);
  }
};

// 在新窗口打开
const openInNewWindow = async (item: RecentItem | ShortcutItem) => {
  console.log('openInNewWindow', item);

  try {
    const component = item.component || getComponentByPath(item.path);
    // 检查标题是否已包含"新窗口"字样，避免重复添加
    const windowTitle = item.title.includes('新窗口') ? item.title : `${item.title} - 新窗口`;
    const result = await windowManagerStore.openDetailWindow({
      windowId: `home-${item.path.replace('/', '')}-${Date.now()}`,
      title: windowTitle,
      component: component,
      params: safeMergeParams(
        {
          path: item.path,
          id: item.title.includes('创建') || component.includes('create') ? '' : item.params?.id,
        },
        item.params,
        item.params?.isProject !== undefined ? { isProject: item.params.isProject } : {}
      ),
    });

    // 记录新窗口打开操作
    globalRecentItems.addToRecentItems(item.title, item.path, component);

    console.log('新窗口打开结果:', result);
  } catch (error) {
    console.error('打开新窗口失败:', error);
    ElMessage.error('打开新窗口失败');
  }
};

// 根据路径获取组件名称
const getComponentByPath = (path: string): string => {
  const page = availablePages.value.find(p => p.path === path);
  return page?.component || 'server-manage';
};

// 清空最近使用记录
const clearRecentItems = async () => {
  try {
    await ElMessageBox.confirm('确定要清空所有最近使用记录吗？', '确认清空', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });

    clearGlobalRecentItems();
    windowManagerStore.clearHistory();
    ElMessage.success('已清空最近使用记录');
  } catch {
    // 用户取消
  }
};

// 添加快捷方式
const addShortcut = async () => {
  try {
    await shortcutFormRef.value?.validate();

    const selectedPaths = shortcutForm.value.selectedPages;
    let addedCount = 0;

    for (const path of selectedPaths) {
      const pageInfo = availablePages.value.find(page => page.path === path);
      if (pageInfo) {
        const newShortcut = {
          title: pageInfo.title,
          description: pageInfo.description,
          path: pageInfo.path,
          type: pageInfo.icon,
          component: getComponentByPath(pageInfo.path),
        };

        shortcutsStore.addShortcut(newShortcut);
        addedCount++;
      }
    }

    ElMessage.success(`成功添加 ${addedCount} 个快捷方式`);
    handleDialogClose();
  } catch (error) {
    console.error('添加快捷方式失败:', error);
  }
};

// 删除快捷方式
const removeShortcut = async (id: string) => {
  try {
    await ElMessageBox.confirm('确定要删除这个快捷方式吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });

    shortcutsStore.removeShortcut(id);
    ElMessage.success('快捷方式删除成功');
  } catch {
    // 用户取消
  }
};

// 删除最近使用记录
const removeItem = async (item: RecentItem) => {
  try {
    await ElMessageBox.confirm('确定要删除这条记录吗？', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });

    if (item.source === 'recent') {
      // 删除最近使用记录
      globalRecentItems.removeRecentItem(item.id);
    } else if (item.source === 'window') {
      // 删除窗口调用历史
      windowManagerStore.removeCallHistory(item.id);
    }

    ElMessage.success('记录删除成功');
  } catch {
    // 用户取消
  }
};

// 关闭对话框
const handleDialogClose = () => {
  showAddShortcutDialog.value = false;
  shortcutForm.value = {
    selectedPages: [],
  };
  shortcutFormRef.value?.resetFields();
};

// 加载数据
const loadData = () => {
  // 初始化快捷方式store
  shortcutsStore.initializeDefaultShortcuts();
};

// 组件挂载时加载数据
onMounted(() => {
  loadData();
});

// 暴露方法给全局使用
defineExpose({
  addToRecentItems: globalRecentItems.addToRecentItems,
});
</script>

<style lang="scss" scoped>
.home-container {
  min-height: calc(100vh - 140px);
}

.page-header {
  text-align: center;
  margin-bottom: 32px;

  .page-title {
    font-size: 32px;
    font-weight: 600;
    color: #1f2937;
    margin: 0 0 8px 0;
  }

  .page-subtitle {
    font-size: 16px;
    color: #6b7280;
    margin: 0;
  }
}

.home-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  max-width: 1400px;
  margin: 0 auto;
}

.content-section {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;

    .section-title {
      font-size: 20px;
      font-weight: 600;
      color: #1f2937;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 8px;

      .el-icon {
        color: #3b82f6;
      }
      .section-icon {
        width: 20px;
      }
    }
  }
}

// 最近使用样式
.recent-items {
  max-height: calc(100vh - 270px);
  overflow-y: auto;

  /* 隐藏滚动条 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE and Edge */

  &::-webkit-scrollbar {
    display: none; /* Chrome, Safari and Opera */
  }
  > .recent-items-box {
    display: flex;
    align-items: center;
    > .recent-items-box-1 {
      width: 15%;
      color: #9ca3af;
      font-size: 14px;
      // flex: 0 0 auto;
    }
  }
  .recent-item {
    width: 85%;
    display: flex;
    align-items: center;
    padding: 16px;
    // border: 1px solid #e5e7eb;
    border-radius: 16px;
    // margin-bottom: 12px;
    margin: 6px auto;
    cursor: pointer;
    transition: all 0.2s;
    position: relative;

    &:hover {
      // border-color: #3b82f6;
      background: rgba(3, 191, 138, 0.1);
      box-shadow: 0 2px 8px rgba(59, 130, 246, 0.1);

      .item-delete {
        opacity: 1;
      }
    }

    &:last-child {
      margin-bottom: 0;
    }

    .item-delete {
      position: absolute;
      top: 8px;
      right: 8px;
      width: 18px;
      height: 18px;
      background: #ef4444;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      opacity: 0;
      transition: all 0.2s;
      z-index: 10;

      &:hover {
        background: #dc2626;
        transform: scale(1.1);
      }

      .el-icon {
        font-size: 12px;
        color: white;
      }
    }

    .item-icon {
      width: 48px;
      height: 48px;
      background: #f3f4f6;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-right: 16px;
      position: relative;

      .el-icon {
        font-size: 24px;
        color: #3b82f6;
      }

      .source-badge {
        position: absolute;
        top: -6px;
        right: -6px;
        padding: 2px 6px;
        border-radius: 10px;
        font-size: 10px;
        font-weight: 500;
        color: white;
        line-height: 1;

        &.recent {
          background: #f3a620;
        }

        &.window {
          background: #f25c14;
        }
      }
    }

    .item-content {
      flex: 1;

      .item-title {
        font-size: 16px;
        font-weight: 500;
        color: #1f2937;
        margin: 0 0 4px 0;
      }

      .item-description {
        font-size: 14px;
        color: #6b7280;
        margin: 0 0 4px 0;
      }

      .item-time {
        font-size: 12px;
        color: #9ca3af;
      }
    }

    .item-actions {
      margin-left: 16px;
    }
  }
}

// 快捷访问样式
.shortcuts-grid {
  padding-top: 5px;
  max-height: calc(100vh - 270px);
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;

  /* 隐藏滚动条 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE and Edge */

  &::-webkit-scrollbar {
    display: none; /* Chrome, Safari and Opera */
  }

  .shortcut-item {
    background: #f9fafb;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    padding: 20px;
    text-align: center;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
      // border-color: #3b82f6;
      background: rgba(3, 191, 138, 0.1);
      box-shadow: 0 2px 8px rgba(59, 130, 246, 0.1);
      transform: translateY(-2px);
    }

    &.add-shortcut {
      border-style: dashed;
      color: #6b7280;

      &:hover {
        color: #3b82f6;
        border-color: #3b82f6;
      }
    }

    .shortcut-icon {
      width: 48px;
      height: 48px;
      background: white;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 12px;

      .el-icon {
        font-size: 24px;
        color: #3b82f6;
      }
    }

    .shortcut-title {
      font-size: 16px;
      font-weight: 500;
      color: #1f2937;
      margin: 0 0 8px 0;
    }

    .shortcut-description {
      font-size: 14px;
      color: #6b7280;
      margin: 0 0 16px 0;
      line-height: 1.4;
    }

    .shortcut-actions {
      display: flex;
      justify-content: center;
      gap: 8px;
    }
  }
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
}

// 响应式设计
@media (max-width: 1200px) {
  .home-content {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .home-container {
    padding: 16px;
  }

  .page-header {
    .page-title {
      font-size: 24px;
    }
  }

  .content-section {
    padding: 16px;
  }

  .shortcuts-grid {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  }
}

// 添加快捷方式对话框样式
.page-selection {
  .el-checkbox {
    width: 100%;
    margin-bottom: 12px;

    .el-checkbox__label {
      width: 100%;
      display: flex;
      align-items: center;
      padding: 12px;
      border: 1px solid #e4e7ed;
      border-radius: 6px;
      transition: all 0.3s;

      &:hover {
        border-color: #409eff;
        background-color: #f0f9ff;
      }
    }

    &.is-checked .el-checkbox__label {
      border-color: #409eff;
      background-color: #ecf5ff;
    }
  }

  .page-info {
    margin-left: 8px;
    flex: 1;

    .page-title {
      font-weight: 500;
      color: #303133;
      margin-bottom: 4px;
    }

    .page-description {
      font-size: 12px;
      color: #909399;
      line-height: 1.4;
    }
  }

  .page-icon {
    width: 20px;
    height: 20px;
    margin-right: 8px;
    flex-shrink: 0;
  }
}
</style>
