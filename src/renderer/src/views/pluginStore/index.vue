<template>
  <div class="plugin-store">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-content">
        <h1>插件商店</h1>
        <p>浏览、搜索并安装各种插件，扩展你的应用功能</p>
      </div>

      <!-- 统计信息 -->
      <div class="stats-section">
        <el-row :gutter="16">
          <el-col :span="6">
            <div class="stat-item">
              <div class="stat-icon total">
                <el-icon><Collection /></el-icon>
              </div>
              <div class="stat-content">
                <h3>{{ total }}</h3>
                <p>总插件数</p>
              </div>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item">
              <div class="stat-icon installed">
                <el-icon><CircleCheck /></el-icon>
              </div>
              <div class="stat-content">
                <h3>{{ userPlugins.length }}</h3>
                <p>已安装</p>
              </div>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item">
              <div class="stat-icon downloads">
                <el-icon><Download /></el-icon>
              </div>
              <div class="stat-content">
                <h3>{{ totalDownloads }}</h3>
                <p>总下载量</p>
              </div>
            </div>
          </el-col>
          <el-col :span="6">
            <div class="stat-item">
              <div class="stat-icon categories">
                <el-icon><Grid /></el-icon>
              </div>
              <div class="stat-content">
                <h3>{{ categories.length }}</h3>
                <p>分类数</p>
              </div>
            </div>
          </el-col>
        </el-row>
      </div>
    </div>

      <!-- 搜索和筛选 -->
      <div class="search-section">
        <el-input
          v-model="searchQuery"
          placeholder="搜索插件..."
          class="search-input"
          clearable
          @input="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>

        <el-select
          v-model="selectedCategory"
          placeholder="选择分类"
          clearable
          class="category-select"
          @change="handleCategoryChange"
        >
          <el-option
            v-for="category in categories"
            :key="category.id"
            :label="category.name"
            :value="category.id"
          />
        </el-select>

        <el-select
          v-model="selectedPlatform"
          placeholder="选择平台"
          clearable
          class="platform-select"
          @change="handlePlatformChange"
        >
          <el-option label="Windows" value="win32" />
          <el-option label="macOS" value="darwin" />
          <el-option label="Linux" value="linux" />
        </el-select>

        <el-select
          v-model="sortBy"
          placeholder="排序方式"
          class="sort-select"
          @change="handleSortChange"
        >
          <el-option label="最新发布" value="publishedAt" />
          <el-option label="最多下载" value="downloads" />
          <el-option label="评分最高" value="rating" />
          <el-option label="名称排序" value="name" />
        </el-select>
      </div>
    </div>

    <!-- 插件列表 -->
    <div class="plugin-list">
      <div class="list-header">
        <h2>发现插件</h2>
        <span class="count">共 {{ total }} 个插件</span>
      </div>

      <!-- 插件网格 -->
      <div v-if="loading" class="loading-container">
        <el-skeleton :rows="3" animated />
      </div>

      <div v-else-if="plugins.length === 0" class="empty-container">
        <el-empty description="暂无相关插件">
          <el-button type="primary" @click="resetFilters">重置筛选</el-button>
        </el-empty>
      </div>

      <div v-else class="plugin-grid">
        <div
          v-for="plugin in plugins"
          :key="plugin.id"
          class="plugin-card"
          @click="goToPluginDetail(plugin.id)"
        >
          <div class="plugin-header">
            <img
              :src="plugin.icon || '/default-plugin-icon.png'"
              class="plugin-icon"
              @error="handleImageError"
            />
            <div class="plugin-info">
              <h3 class="plugin-name">{{ plugin.displayName || plugin.name }}</h3>
              <p class="plugin-version">v{{ plugin.version }}</p>
              <div class="plugin-meta">
                <span class="author">{{ plugin.author }}</span>
                <div class="rating">
                  <el-rate
                    v-model="plugin.rating"
                    disabled
                    text-color="#ff9900"
                    show-score
                  />
                  <span class="rating-count">({{ plugin.ratingCount }})</span>
                </div>
              </div>
            </div>
          </div>

          <p class="plugin-description">{{ truncateDescription(plugin.description) }}</p>

          <div class="plugin-footer">
            <div class="tags">
              <el-tag
                v-for="category in plugin.categories"
                :key="category"
                size="small"
                class="category-tag"
              >
                {{ category }}
              </el-tag>
            </div>

            <div class="actions">
              <span class="downloads">
                <el-icon><Download /></el-icon>
                {{ formatNumber(plugin.downloads) }}
              </span>
              <el-button
                type="primary"
                size="small"
                @click.stop="installPlugin(plugin)"
                :loading="installingPlugins[plugin.id]"
              >
                {{ isPluginInstalled(plugin.id) ? '已安装' : '安装' }}
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="total > 0" class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[12, 24, 36, 48]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handlePageSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Search, Download, Collection, CircleCheck, Grid } from '@element-plus/icons-vue';
import { pluginApiService } from '@plugins/services/pluginService';
import type { PluginMetadata } from '@plugins/types/plugin';

const router = useRouter();

// 响应式数据
const searchQuery = ref('');
const selectedCategory = ref('');
const selectedPlatform = ref('');
const sortBy = ref('publishedAt');
const sortOrder = ref('desc');
const currentPage = ref(1);
const pageSize = ref(12);
const total = ref(0);
const plugins = ref<PluginMetadata[]>([]);
const loading = ref(true);
const installingPlugins = ref<Record<string, boolean>>({});
const userPlugins = ref<string[]>([]);

// 分类数据
const categories = ref([
  { id: 'monitoring', name: '监控' },
  { id: 'backup', name: '备份' },
  { id: 'deploy', name: '部署' },
  { id: 'security', name: '安全' },
  { id: 'network', name: '网络' },
  { id: 'storage', name: '存储' },
  { id: 'database', name: '数据库' },
  { id: 'devops', name: 'DevOps' },
]);

// 搜索参数
const searchParams = computed(() => ({
  q: searchQuery.value,
  categories: selectedCategory.value ? [selectedCategory.value] : undefined,
  platforms: selectedPlatform.value ? [selectedPlatform.value] : undefined,
  status: 'approved',
  sortBy: sortBy.value,
  sortOrder: sortOrder.value,
  page: currentPage.value,
  limit: pageSize.value,
}));

// 总下载量
const totalDownloads = computed(() => {
  return plugins.value.reduce((sum, plugin) => sum + (plugin.downloads || 0), 0);
});

// 获取插件列表
const fetchPlugins = async () => {
  loading.value = true;
  try {
    const response = await pluginApiService.getPlugins(searchParams.value);
    plugins.value = response.plugins;
    total.value = response.total;
  } catch (error) {
    console.error('Failed to fetch plugins:', error);
    ElMessage.error('获取插件列表失败');
  } finally {
    loading.value = false;
  }
};

// 获取用户已安装插件
const fetchUserPlugins = async () => {
  try {
    const userPluginsList = await pluginApiService.getUserPlugins();
    userPlugins.value = userPluginsList.map(plugin => plugin.pluginId);
  } catch (error) {
    console.error('Failed to fetch user plugins:', error);
  }
};

// 检查插件是否已安装
const isPluginInstalled = (pluginId: string) => {
  return userPlugins.value.includes(pluginId);
};

// 安装插件
const installPlugin = async (plugin: PluginMetadata) => {
  if (isPluginInstalled(plugin.id)) {
    ElMessage.info('插件已安装');
    return;
  }

  installingPlugins.value[plugin.id] = true;
  try {
    const response = await pluginApiService.installUserPlugin({
      pluginId: plugin.id,
      version: plugin.version,
      options: {
        autoEnable: true,
      },
    });

    ElMessage.success('插件安装成功');
    userPlugins.value.push(plugin.id);
  } catch (error) {
    console.error('Failed to install plugin:', error);
    ElMessage.error('安装失败：' + (error as Error).message);
  } finally {
    installingPlugins.value[plugin.id] = false;
  }
};

// 跳转到插件详情
const goToPluginDetail = (pluginId: string) => {
  router.push({
    path: '/pluginDetail',
    query: { id: pluginId },
  });
};

// 搜索处理
const handleSearch = () => {
  currentPage.value = 1;
  fetchPlugins();
};

// 分类处理
const handleCategoryChange = () => {
  currentPage.value = 1;
  fetchPlugins();
};

// 平台处理
const handlePlatformChange = () => {
  currentPage.value = 1;
  fetchPlugins();
};

// 排序处理
const handleSortChange = () => {
  currentPage.value = 1;
  fetchPlugins();
};

// 分页处理
const handlePageChange = () => {
  fetchPlugins();
};

const handlePageSizeChange = () => {
  currentPage.value = 1;
  fetchPlugins();
};

// 重置筛选
const resetFilters = () => {
  searchQuery.value = '';
  selectedCategory.value = '';
  selectedPlatform.value = '';
  sortBy.value = 'publishedAt';
  currentPage.value = 1;
  fetchPlugins();
};

// 格式化数字
const formatNumber = (num: number): string => {
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'k';
  }
  return num.toString();
};

// 截断描述
const truncateDescription = (description: string): string => {
  if (description.length <= 100) return description;
  return description.substring(0, 100) + '...';
};

// 图片加载错误处理
const handleImageError = (e: Event) => {
  const target = e.target as HTMLImageElement;
  target.src = '/default-plugin-icon.png';
};

// 初始化
onMounted(() => {
  fetchPlugins();
  fetchUserPlugins();
});
</script>

<style scoped lang="scss">
.plugin-store {
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 32px;

  .header-content {
    margin-bottom: 24px;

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
    .stat-item {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 20px;
      background: var(--el-bg-color);
      border-radius: 12px;
      border: 1px solid var(--el-border-color);
      transition: all 0.3s;

      &:hover {
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        transform: translateY(-2px);
      }

      .stat-icon {
        width: 48px;
        height: 48px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 24px;

        &.total {
          background: var(--el-color-primary-light-9);
          color: var(--el-color-primary);
        }

        &.installed {
          background: var(--el-color-success-light-9);
          color: var(--el-color-success);
        }

        &.downloads {
          background: var(--el-color-warning-light-9);
          color: var(--el-color-warning);
        }

        &.categories {
          background: var(--el-color-info-light-9);
          color: var(--el-color-info);
        }
      }

      .stat-content {
        h3 {
          font-size: 24px;
          font-weight: 600;
          margin: 0 0 4px 0;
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

  .search-section {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
    align-items: center;

    .search-input {
      width: 300px;
    }

    .category-select,
    .platform-select,
    .sort-select {
      width: 160px;
    }
  }
}

.plugin-list {
  .list-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;

    h2 {
      font-size: 24px;
      font-weight: 500;
      margin: 0;
    }

    .count {
      color: var(--el-text-color-secondary);
    }
  }

  .loading-container {
    margin-bottom: 32px;
  }

  .empty-container {
    padding: 60px 0;
    text-align: center;
  }

  .plugin-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
    gap: 24px;
    margin-bottom: 32px;

    .plugin-card {
      border: 1px solid var(--el-border-color);
      border-radius: 12px;
      padding: 20px;
      background: var(--el-bg-color);
      cursor: pointer;
      transition: all 0.3s ease;
      display: flex;
      flex-direction: column;

      &:hover {
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
        transform: translateY(-2px);
        border-color: var(--el-color-primary);
      }

      .plugin-header {
        display: flex;
        align-items: center;
        margin-bottom: 16px;

        .plugin-icon {
          width: 48px;
          height: 48px;
          border-radius: 8px;
          margin-right: 16px;
          object-fit: cover;
          background: var(--el-fill-color-light);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          color: var(--el-text-color-secondary);
        }

        .plugin-info {
          flex: 1;

          .plugin-name {
            font-size: 18px;
            font-weight: 500;
            margin-bottom: 4px;
            color: var(--el-text-color-primary);
          }

          .plugin-version {
            font-size: 14px;
            color: var(--el-text-color-secondary);
            margin-bottom: 8px;
          }

          .plugin-meta {
            display: flex;
            justify-content: space-between;
            align-items: center;

            .author {
              font-size: 14px;
              color: var(--el-text-color-secondary);
            }

            .rating {
              display: flex;
              align-items: center;
              gap: 4px;

              .rating-count {
                font-size: 12px;
                color: var(--el-text-color-secondary);
              }
            }
          }
        }
      }

      .plugin-description {
        flex: 1;
        font-size: 14px;
        color: var(--el-text-color-regular);
        line-height: 1.6;
        margin-bottom: 16px;
        overflow: hidden;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
      }

      .plugin-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;

        .tags {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;

          .category-tag {
            background: var(--el-fill-color-light);
            border: 1px solid var(--el-border-color-light);
          }
        }

        .actions {
          display: flex;
          align-items: center;
          gap: 8px;

          .downloads {
            display: flex;
            align-items: center;
            gap: 4px;
            font-size: 14px;
            color: var(--el-text-color-secondary);
          }
        }
      }
    }
  }

  .pagination-container {
    display: flex;
    justify-content: center;
    margin-top: 32px;
  }
}

// 响应式设计
@media (max-width: 1200px) {
  .plugin-store {
    padding: 16px;
  }

  .plugin-grid {
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 20px;
  }

  .search-section {
    .search-input {
      width: 250px;
    }
  }
}

@media (max-width: 768px) {
  .plugin-grid {
    grid-template-columns: 1fr;
  }

  .search-section {
    flex-direction: column;
    align-items: stretch;

    .search-input,
    .category-select,
    .platform-select,
    .sort-select {
      width: 100%;
    }
  }
}
</style>