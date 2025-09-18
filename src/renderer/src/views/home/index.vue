<template>
  <div class="home-container">
    <!-- 主要内容区域 -->
    <div class="home-content">
      <!-- 最近使用模块 -->
      <div class="content-section recent-section">
        <div class="section-header">
          <h2 class="section-title">
            <el-icon><Clock /></el-icon>
            最近使用
          </h2>
          <el-button text @click="clearRecentItems">清空记录</el-button>
        </div>
        <div class="recent-items" v-if="combinedRecentItems.length > 0">
          <div class="recent-item" v-for="item in combinedRecentItems" :key="item.id" @click="navigateToPage(item)">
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
              <span class="item-time">{{ formatTime(item.lastVisited) }}</span>
            </div>
            <div class="item-actions">
              <el-button size="small" type="primary" text @click.stop="openInNewWindow(item)"> 新窗口打开 </el-button>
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
            <el-icon><Star /></el-icon>
            快捷访问
          </h2>
          <el-button type="primary" @click="showAddShortcutDialog = true">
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
    <el-dialog v-model="showAddShortcutDialog" title="添加快捷方式" width="500px" :before-close="handleDialogClose">
      <el-form :model="shortcutForm" :rules="shortcutRules" ref="shortcutFormRef" label-width="80px">
        <el-form-item label="名称" prop="title">
          <el-input v-model="shortcutForm.title" placeholder="请输入快捷方式名称" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="shortcutForm.description" type="textarea" :rows="2" placeholder="请输入描述信息" />
        </el-form-item>
        <el-form-item label="页面" prop="path">
          <el-select v-model="shortcutForm.path" placeholder="请选择要跳转的页面" style="width: 100%">
            <el-option v-for="page in availablePages" :key="page.path" :label="page.title" :value="page.path" />
          </el-select>
        </el-form-item>
        <el-form-item label="图标" prop="type">
          <el-select v-model="shortcutForm.type" placeholder="请选择图标类型" style="width: 100%">
            <el-option v-for="icon in iconTypes" :key="icon.value" :label="icon.label" :value="icon.value">
              <template #default>
                <img
                  :src="getIconUrl(icon.icon)"
                  style="width: 16px; height: 16px; margin-right: 8px; vertical-align: middle"
                  :alt="icon.label"
                />
                {{ icon.label }}
              </template>
            </el-option>
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="handleDialogClose">取消</el-button>
          <el-button type="primary" @click="addShortcut">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Clock, Star, Plus, Close } from '@element-plus/icons-vue';
import { useMenuStore } from '@/stores/menu';
import { useWindowManagerStore } from '@/stores/windowManager';
import { globalRecentItems } from '@/composables/useRecentItems';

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

interface ShortcutItem {
  id: string;
  title: string;
  description: string;
  path: string;
  type: string;
  component?: string;
  isProject?: boolean;
  params?: Record<string, unknown>;
}

interface ShortcutForm {
  title: string;
  description: string;
  path: string;
  type: string;
}

const router = useRouter();
const menuStore = useMenuStore();
const windowManagerStore = useWindowManagerStore();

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
  return items.sort((a, b) => b.lastVisited - a.lastVisited).slice(0, 10);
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
const shortcuts = ref<ShortcutItem[]>([]);
const showAddShortcutDialog = ref(false);
const shortcutFormRef = ref();

// 表单数据
const shortcutForm = ref<ShortcutForm>({
  title: '',
  description: '',
  path: '',
  type: 'server',
});

// 表单验证规则
const shortcutRules = {
  title: [{ required: true, message: '请输入快捷方式名称', trigger: 'blur' }],
  description: [{ required: true, message: '请输入描述信息', trigger: 'blur' }],
  path: [{ required: true, message: '请选择页面', trigger: 'change' }],
  type: [{ required: true, message: '请选择图标类型', trigger: 'change' }],
};

// 可用页面列表
const availablePages = computed(() => {
  const pages = [
    { path: '/serverManage', title: '服务器管理', component: 'server-manage' },
    { path: '/project', title: '项目管理', component: 'project-manage' },
    { path: '/template', title: '模板管理', component: 'template-manage' },
    { path: '/cloudHost', title: '云主机管理', component: 'cloud-host' },
    { path: '/cloudSecurity', title: '安全组管理', component: 'security-manage' },
    { path: '/cloudDns', title: '域名解析', component: 'cloud-dns' },
    { path: '/cloudBuild', title: '构建服务器', component: 'cloud-build' },
    { path: '/scriptManage', title: '脚本管理', component: 'script-manage' },
    { path: '/taskManage', title: '任务管理', component: 'task-manage' },
    { path: '/userManagement', title: '用户管理', component: 'user-management' },
    { path: '/admin', title: '管理员管理', component: 'admin-manage' },
    { path: '/resource', title: '资源管理', component: 'resource-manage' },
    { path: '/version', title: '版本管理', component: 'version-manage' },
    { path: '/log', title: '日志管理', component: 'log-manage' },
  ];
  return pages;
});

// 图标类型
const iconTypes = [
  { value: 'server', label: '服务器', icon: 'server' },
  { value: 'project', label: '项目', icon: 'project' },
  { value: 'template', label: '模板', icon: 'template' },
  { value: 'cloud-server', label: '云服务器', icon: 'cloud-server' },
  { value: 'cloud-build', label: '云构建', icon: 'cloud-build' },
  { value: 'security', label: '安全组', icon: 'security' },
  { value: 'dns', label: '域名解析', icon: 'dns' },
  { value: 'script', label: '脚本', icon: 'script' },
  { value: 'task', label: '任务', icon: 'task' },
  { value: 'user', label: '用户', icon: 'user' },
  { value: 'admin', label: '管理员', icon: 'admin' },
  { value: 'resource', label: '资源', icon: 'resource' },
  { value: 'log', label: '日志', icon: 'log' },
  { value: 'system', label: '系统', icon: 'system' },
  { value: 'version', label: '版本', icon: 'version' },
];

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
      params: {
        path: item.path,
        id: item.title.includes('创建') || component.includes('create') ? '' : item.params?.id,
        ...(item.params && item.params),
        ...(item.params?.isProject !== undefined && { isProject: item.params.isProject }),
      },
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

    const newShortcut: ShortcutItem = {
      id: Date.now().toString(),
      title: shortcutForm.value.title,
      description: shortcutForm.value.description,
      path: shortcutForm.value.path,
      type: shortcutForm.value.type,
      component: getComponentByPath(shortcutForm.value.path),
    };

    shortcuts.value.push(newShortcut);
    localStorage.setItem('shortcuts', JSON.stringify(shortcuts.value));

    ElMessage.success('快捷方式添加成功');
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

    shortcuts.value = shortcuts.value.filter(item => item.id !== id);
    localStorage.setItem('shortcuts', JSON.stringify(shortcuts.value));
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
    title: '',
    description: '',
    path: '',
    type: 'server',
  };
  shortcutFormRef.value?.resetFields();
};

// 加载数据
const loadData = () => {
  // 加载快捷方式
  const savedShortcuts = localStorage.getItem('shortcuts');
  if (savedShortcuts) {
    try {
      shortcuts.value = JSON.parse(savedShortcuts);
    } catch (error) {
      console.error('加载快捷方式失败:', error);
    }
  } else {
    // 初始化默认快捷方式
    shortcuts.value = [
      {
        id: '1',
        title: '服务器管理',
        description: '管理和监控服务器状态',
        path: '/serverManage',
        type: 'server',
        component: 'server-manage',
      },
      {
        id: '2',
        title: '项目管理',
        description: '管理项目和部署配置',
        path: '/project',
        type: 'project',
        component: 'project-manage',
      },
      {
        id: '3',
        title: '云主机管理',
        description: '管理云服务器实例',
        path: '/cloudHost',
        type: 'cloud-server',
        component: 'cloud-host',
      },
      {
        id: '4',
        title: '用户管理',
        description: '管理系统用户和权限',
        path: '/userManagement',
        type: 'user',
        component: 'user-management',
      },
    ];
    localStorage.setItem('shortcuts', JSON.stringify(shortcuts.value));
  }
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
    }
  }
}

// 最近使用样式
.recent-items {
  max-height: calc(100vh - 270px);
  overflow-y: auto;

  .recent-item {
    display: flex;
    align-items: center;
    padding: 16px;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    margin-bottom: 12px;
    cursor: pointer;
    transition: all 0.2s;
    position: relative;

    &:hover {
      border-color: #3b82f6;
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
          background: #10b981;
        }

        &.window {
          background: #dcdc02;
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
  max-height: calc(100vh - 270px);
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;

  .shortcut-item {
    background: #f9fafb;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    padding: 20px;
    text-align: center;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
      border-color: #3b82f6;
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
</style>
