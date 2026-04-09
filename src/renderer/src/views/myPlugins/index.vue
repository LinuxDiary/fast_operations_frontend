<template>
  <div class="my-plugins">
    <!-- 页面头部 -->
    <div class="page-header">
      <h1>我的插件</h1>
      <p>管理已安装的插件，配置和使用各种扩展功能</p>
    </div>

    <!-- 统计信息 -->
    <div class="stats-section">
      <el-row :gutter="20">
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-icon">
                <el-icon><Extension /></el-icon>
              </div>
              <div class="stat-info">
                <h3>{{ installedCount }}</h3>
                <p>已安装</p>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-icon enabled">
                <el-icon><Check /></el-icon>
              </div>
              <div class="stat-info">
                <h3>{{ enabledCount }}</h3>
                <p>已启用</p>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-icon disabled">
                <el-icon><Close /></el-icon>
              </div>
              <div class="stat-info">
                <h3>{{ disabledCount }}</h3>
                <p>已禁用</p>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card class="stat-card">
            <div class="stat-content">
              <div class="stat-icon">
                <el-icon><Download /></el-icon>
              </div>
              <div class="stat-info">
                <h3>{{ totalDownloads }}</h3>
                <p>总下载</p>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 筛选和搜索 -->
    <div class="filter-section">
      <el-card>
        <div class="filter-content">
          <el-input
            v-model="searchQuery"
            placeholder="搜索已安装的插件..."
            class="search-input"
            clearable
            @input="handleSearch"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>

          <el-select
            v-model="statusFilter"
            placeholder="状态筛选"
            clearable
            class="status-select"
            @change="handleFilterChange"
          >
            <el-option label="全部" value="" />
            <el-option label="已启用" value="enabled" />
            <el-option label="已禁用" value="disabled" />
          </el-select>

          <el-select
            v-model="sortBy"
            placeholder="排序方式"
            class="sort-select"
            @change="handleSortChange"
          >
            <el-option label="名称排序" value="name" />
            <el-option label="安装时间" value="installedAt" />
            <el-option label="启用状态" value="status" />
          </el-select>
        </div>
      </el-card>
    </div>

    <!-- 插件列表 -->
    <div class="plugins-list">
      <div v-if="loading" class="loading-container">
        <el-skeleton :rows="5" animated />
      </div>

      <div v-else-if="filteredPlugins.length === 0" class="empty-container">
        <el-empty description="暂无已安装的插件">
          <el-button type="primary" @click="goToPluginStore">
            前往插件商店
          </el-button>
        </el-empty>
      </div>

      <div v-else class="plugins-grid">
        <div
          v-for="plugin in filteredPlugins"
          :key="plugin.instanceId || plugin.pluginId"
          class="plugin-card"
          :class="{ 'disabled': plugin.status === 'disabled' }"
        >
          <div class="plugin-header">
            <div class="plugin-info">
              <img
                :src="plugin.icon || '/default-plugin-icon.png'"
                class="plugin-icon"
                @error="handleImageError"
              />
              <div class="plugin-details">
                <h3 class="plugin-name">{{ plugin.name }}</h3>
                <p class="plugin-version">v{{ plugin.version }}</p>
                <p class="plugin-status">
                  <el-tag
                    :type="plugin.status === 'enabled' ? 'success' : 'info'"
                    size="small"
                  >
                    {{ plugin.status === 'enabled' ? '已启用' : '已禁用' }}
                  </el-tag>
                </p>
              </div>
            </div>

            <div class="plugin-actions">
              <el-button
                type="primary"
                size="small"
                @click="openPluginConfig(plugin)"
              >
                配置
              </el-button>
              <el-button
                :type="plugin.status === 'enabled' ? 'warning' : 'success'"
                size="small"
                @click="togglePlugin(plugin)"
              >
                {{ plugin.status === 'enabled' ? '禁用' : '启用' }}
              </el-button>
              <el-button
                type="danger"
                size="small"
                @click="uninstallPlugin(plugin)"
              >
                卸载
              </el-button>
            </div>
          </div>

          <div class="plugin-content">
            <div class="plugin-description">
              <h4>描述</h4>
              <p>{{ plugin.description || '暂无描述' }}</p>
            </div>

            <div class="plugin-meta">
              <div class="meta-item">
                <span class="label">安装时间：</span>
                <span class="value">{{ formatDate(plugin.installedAt) }}</span>
              </div>
              <div class="meta-item">
                <span class="label">最后更新：</span>
                <span class="value">{{ formatDate(plugin.updatedAt) }}</span>
              </div>
            </div>

            <div v-if="plugin.config && Object.keys(plugin.config).length > 0" class="plugin-config-preview">
              <h4>当前配置</h4>
              <pre>{{ JSON.stringify(plugin.config, null, 2) }}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Extension, Check, Close, Download, Search } from '@element-plus/icons-vue';
import { pluginApiService } from '@/plugins/services/pluginService';
import type { PluginInstance } from '@/plugins/types/plugin';

const router = useRouter();

// 响应式数据
const plugins = ref<PluginInstance[]>([]);
const loading = ref(true);
const searchQuery = ref('');
const statusFilter = ref('');
const sortBy = ref('name');

// 计算属性
const installedCount = computed(() => plugins.value.length);
const enabledCount = computed(() => plugins.value.filter(p => p.status === 'enabled').length);
const disabledCount = computed(() => plugins.value.filter(p => p.status === 'disabled').length);
const totalDownloads = computed(() => plugins.value.reduce((sum, p) => sum + (p.downloads || 0), 0));

// 筛选后的插件列表
const filteredPlugins = computed(() => {
  let result = [...plugins.value];

  // 搜索筛选
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    result = result.filter(plugin =>
      plugin.name.toLowerCase().includes(query) ||
      (plugin.description && plugin.description.toLowerCase().includes(query))
    );
  }

  // 状态筛选
  if (statusFilter.value) {
    result = result.filter(plugin => plugin.status === statusFilter.value);
  }

  // 排序
  result.sort((a, b) => {
    switch (sortBy.value) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'installedAt':
        return new Date(b.installedAt).getTime() - new Date(a.installedAt).getTime();
      case 'status':
        const statusOrder = { 'enabled': 0, 'disabled': 1 };
        return statusOrder[a.status] - statusOrder[b.status];
      default:
        return 0;
    }
  });

  return result;
});

// 获取用户插件列表
const fetchUserPlugins = async () => {
  loading.value = true;
  try {
    const response = await pluginApiService.getUserPlugins();
    plugins.value = response;
  } catch (error) {
    console.error('Failed to fetch user plugins:', error);
    ElMessage.error('获取插件列表失败');
  } finally {
    loading.value = false;
  }
};

// 切换插件状态
const togglePlugin = async (plugin: PluginInstance) => {
  try {
    if (plugin.status === 'enabled') {
      await pluginApiService.disablePlugin(plugin.pluginId);
      ElMessage.success('插件已禁用');
      plugin.status = 'disabled';
    } else {
      await pluginApiService.enablePlugin(plugin.pluginId);
      ElMessage.success('插件已启用');
      plugin.status = 'enabled';
    }
  } catch (error) {
    console.error('Failed to toggle plugin:', error);
    ElMessage.error('操作失败：' + (error as Error).message);
  }
};

// 卸载插件
const uninstallPlugin = async (plugin: PluginInstance) => {
  ElMessageBox.confirm(
    `确定要卸载插件 "${plugin.name}" 吗？`,
    '确认卸载',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(async () => {
    try {
      await pluginApiService.uninstallUserPlugin(plugin.pluginId);
      ElMessage.success('插件卸载成功');

      // 从列表中移除
      const index = plugins.value.findIndex(p => p.pluginId === plugin.pluginId);
      if (index > -1) {
        plugins.value.splice(index, 1);
      }
    } catch (error) {
      console.error('Failed to uninstall plugin:', error);
      ElMessage.error('卸载失败：' + (error as Error).message);
    }
  });
};

// 打开插件配置
const openPluginConfig = (plugin: PluginInstance) => {
  router.push({
    path: '/pluginConfig',
    query: { id: plugin.pluginId },
  });
};

// 前往插件商店
const goToPluginStore = () => {
  router.push('/pluginStore');
};

// 搜索处理
const handleSearch = () => {
  // 搜索由计算属性自动处理
};

// 筛选处理
const handleFilterChange = () => {
  // 筛选由计算属性自动处理
};

// 排序处理
const handleSortChange = () => {
  // 排序由计算属性自动处理
};

// 格式化日期
const formatDate = (dateString: string): string => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-CN') + ' ' + date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
};

// 图片加载错误处理
const handleImageError = (e: Event) => {
  const target = e.target as HTMLImageElement;
  target.src = '/default-plugin-icon.png';
};

// 初始化
onMounted(() => {
  fetchUserPlugins();
});
</script>

<style scoped lang="scss">
.my-plugins {
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 32px;

  h1 {
    font-size: 32px;
    font-weight: 600;
    margin-bottom: 8px;
    color: var(--el-text-color-primary);
  }

  p {
    color: var(--el-text-color-secondary);
    font-size: 16px;
  }
}

.stats-section {
  margin-bottom: 32px;

  .stat-card {
    .stat-content {
      display: flex;
      align-items: center;
      gap: 16px;

      .stat-icon {
        width: 48px;
        height: 48px;
        border-radius: 12px;
        background: var(--el-fill-color-light);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 24px;
        color: var(--el-text-color-secondary);

        &.enabled {
          background: var(--el-color-success-light-9);
          color: var(--el-color-success);
        }

        &.disabled {
          background: var(--el-color-info-light-9);
          color: var(--el-color-info);
        }
      }

      .stat-info {
        h3 {
          font-size: 24px;
          font-weight: 600;
          margin-bottom: 4px;
          color: var(--el-text-color-primary);
        }

        p {
          font-size: 14px;
          color: var(--el-text-color-secondary);
          margin: 0;
        }
      }
    }
  }
}

.filter-section {
  margin-bottom: 24px;

  .filter-content {
    display: flex;
    gap: 16px;
    align-items: center;

    .search-input {
      flex: 1;
      max-width: 400px;
    }

    .status-select,
    .sort-select {
      width: 160px;
    }
  }
}

.plugins-list {
  .loading-container {
    padding: 40px 0;
  }

  .empty-container {
    padding: 60px 0;
    text-align: center;
  }

  .plugins-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
    gap: 24px;

    .plugin-card {
      border: 1px solid var(--el-border-color);
      border-radius: 12px;
      overflow: hidden;
      background: var(--el-bg-color);
      transition: all 0.3s ease;

      &:hover {
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
        border-color: var(--el-color-primary);
      }

      &.disabled {
        opacity: 0.7;
        background: var(--el-fill-color-lighter);
      }

      .plugin-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 20px;
        border-bottom: 1px solid var(--el-border-color-light);

        .plugin-info {
          display: flex;
          gap: 16px;
          align-items: center;

          .plugin-icon {
            width: 48px;
            height: 48px;
            border-radius: 8px;
            background: var(--el-fill-color-light);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 20px;
            color: var(--el-text-color-secondary);
          }

          .plugin-details {
            .plugin-name {
              font-size: 18px;
              font-weight: 500;
              margin-bottom: 4px;
              color: var(--el-text-color-primary);
            }

            .plugin-version {
              font-size: 14px;
              color: var(--el-text-color-secondary);
              margin-bottom: 4px;
            }

            .plugin-status {
              margin: 0;
            }
          }
        }

        .plugin-actions {
          display: flex;
          gap: 8px;
        }
      }

      .plugin-content {
        padding: 20px;

        .plugin-description {
          margin-bottom: 16px;

          h4 {
            font-size: 16px;
            font-weight: 500;
            margin-bottom: 8px;
            color: var(--el-text-color-primary);
          }

          p {
            font-size: 14px;
            color: var(--el-text-color-regular);
            line-height: 1.6;
            margin: 0;
          }
        }

        .plugin-meta {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-bottom: 16px;

          .meta-item {
            display: flex;
            align-items: center;

            .label {
              font-size: 14px;
              color: var(--el-text-color-secondary);
              margin-right: 8px;
            }

            .value {
              font-size: 14px;
              color: var(--el-text-color-primary);
              font-weight: 500;
            }
          }
        }

        .plugin-config-preview {
          h4 {
            font-size: 16px;
            font-weight: 500;
            margin-bottom: 8px;
            color: var(--el-text-color-primary);
          }

          pre {
            background: var(--el-fill-color-lighter);
            border: 1px solid var(--el-border-color-light);
            border-radius: 4px;
            padding: 12px;
            font-size: 12px;
            color: var(--el-text-color-regular);
            overflow-x: auto;
            max-height: 200px;
            overflow-y: auto;
          }
        }
      }
    }
  }
}

// 响应式设计
@media (max-width: 1200px) {
  .plugins-grid {
    grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  }
}

@media (max-width: 768px) {
  .my-plugins {
    padding: 16px;
  }

  .stats-section {
    .stat-card {
      .stat-content {
        flex-direction: column;
        text-align: center;
      }
    }
  }

  .filter-section {
    .filter-content {
      flex-direction: column;
      align-items: stretch;

      .search-input,
      .status-select,
      .sort-select {
        width: 100%;
      }
    }
  }

  .plugins-grid {
    grid-template-columns: 1fr;
  }
}
</style>