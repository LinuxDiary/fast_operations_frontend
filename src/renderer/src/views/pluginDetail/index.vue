<template>
  <div class="plugin-detail">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-container">
      <el-skeleton :rows="10" animated />
    </div>

    <!-- 插件详情内容 -->
    <div v-else-if="plugin" class="detail-container">
      <!-- 返回按钮 -->
      <el-button
        type="primary"
        link
        @click="goBack"
        class="back-button"
      >
        <el-icon><ArrowLeft /></el-icon> 返回插件商店
      </el-button>

      <!-- 插件头部信息 -->
      <div class="plugin-header">
        <div class="header-left">
          <img
            :src="plugin.icon || '/default-plugin-icon.png'"
            class="plugin-icon"
            @error="handleImageError"
          />
          <div class="info-section">
            <div class="title-section">
              <h1 class="plugin-name">{{ plugin.displayName || plugin.name }}</h1>
              <el-tag
                v-if="isPluginInstalled(plugin.id)"
                type="success"
                size="large"
                class="install-status"
              >
                已安装
              </el-tag>
              <el-tag
                v-else
                type="info"
                size="large"
                class="install-status"
              >
                未安装
              </el-tag>
            </div>

            <p class="plugin-version">版本 {{ plugin.version }}</p>
            <p class="plugin-author">作者：{{ plugin.author }}</p>

            <!-- 评分和下载量 -->
            <div class="stats-section">
              <div class="rating">
                <el-rate
                  v-model="plugin.rating"
                  disabled
                  text-color="#ff9900"
                  show-score
                />
                <span class="rating-text">
                  {{ plugin.rating.toFixed(1) }} ({{ plugin.ratingCount }} 条评价)
                </span>
              </div>
              <div class="downloads">
                <el-icon><Download /></el-icon>
                {{ formatNumber(plugin.downloads) }} 次下载
              </div>
            </div>
          </div>
        </div>

        <div class="header-actions">
          <el-button
            v-if="isPluginInstalled(plugin.id)"
            type="primary"
            :disabled="installing"
            @click="togglePlugin"
          >
            {{ isPluginEnabled(plugin.id) ? '禁用' : '启用' }}
          </el-button>
          <el-button
            v-else
            type="primary"
            :loading="installing"
            @click="installPlugin"
          >
            安装插件
          </el-button>
          <el-button
            @click="goToPluginConfig"
          >
            配置
          </el-button>
        </div>
      </div>

      <!-- 插件描述 -->
      <el-card class="description-card">
        <template #header>
          <div class="card-header">
            <span>插件描述</span>
          </div>
        </template>
        <div class="description-content">
          <p>{{ plugin.description }}</p>
        </div>
      </el-card>

      <!-- 功能特性 -->
      <el-card class="features-card">
        <template #header>
          <div class="card-header">
            <span>功能特性</span>
          </div>
        </template>
        <div class="features-content">
          <el-row :gutter="20">
            <el-col :span="8">
              <div class="feature-item">
                <el-icon><Monitor /></el-icon>
                <h4>跨平台支持</h4>
                <p>支持 Windows、macOS、Linux</p>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="feature-item">
                <el-icon><Shield /></el-icon>
                <h4>安全可靠</h4>
                <p>通过安全认证，保护你的数据</p>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="feature-item">
                <el-icon><Setting /></el-icon>
                <h4>易于配置</h4>
                <p>直观的配置界面，简单易用</p>
              </div>
            </el-col>
          </el-row>
        </div>
      </el-card>

      <!-- 版本历史 -->
      <el-card class="versions-card">
        <template #header>
          <div class="card-header">
            <span>版本历史</span>
          </div>
        </template>
        <div class="versions-content">
          <div v-if="plugin.versions && plugin.versions.length > 0" class="version-list">
            <div
              v-for="version in plugin.versions"
              :key="version.version"
              class="version-item"
              :class="{ 'current': version.version === plugin.version }"
            >
              <div class="version-info">
                <h4>v{{ version.version }}</h4>
                <p class="version-date">{{ formatDate(version.publishedAt) }}</p>
                <p class="version-size">{{ formatSize(version.size) }}</p>
              </div>
              <div class="version-changelog">
                <p>{{ version.changelog }}</p>
              </div>
              <div class="version-actions">
                <el-button
                  v-if="version.version !== plugin.version"
                  size="small"
                  @click="installVersion(version)"
                >
                  安装此版本
                </el-button>
              </div>
            </div>
          </div>
          <div v-else class="no-versions">
            <el-empty description="暂无版本历史" />
          </div>
        </div>
      </el-card>

      <!-- 权限要求 -->
      <el-card class="permissions-card">
        <template #header>
          <div class="card-header">
            <span>权限要求</span>
          </div>
        </template>
        <div class="permissions-content">
          <div v-if="plugin.permissions && plugin.permissions.length > 0" class="permissions-list">
            <div
              v-for="permission in plugin.permissions"
              :key="permission"
              class="permission-item"
            >
              <el-icon><Warning /></el-icon>
              <span>{{ getPermissionDescription(permission) }}</span>
            </div>
          </div>
          <div v-else class="no-permissions">
            <el-empty description="不需要特殊权限" />
          </div>
        </div>
      </el-card>

      <!-- 相关文档 -->
      <el-card class="docs-card">
        <template #header>
          <div class="card-header">
            <span>相关文档</span>
          </div>
        </template>
        <div class="docs-content">
          <div class="docs-links">
            <div v-if="plugin.homepage" class="doc-link">
              <el-icon><Link /></el-icon>
              <a :href="plugin.homepage" target="_blank">插件主页</a>
            </div>
            <div v-if="plugin.repository" class="doc-link">
              <el-icon><Document /></el-icon>
              <a :href="plugin.repository" target="_blank">源码仓库</a>
            </div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 错误状态 -->
    <div v-else class="error-container">
      <el-result
        icon="error"
        title="插件不存在"
        sub-title="该插件可能已被下架或ID错误"
      >
        <template #extra>
          <el-button type="primary" @click="goBack">返回插件商店</el-button>
        </template>
      </el-result>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { ArrowLeft, Download, Monitor, Shield, Setting, Warning, Link, Document } from '@element-plus/icons-vue';
import { pluginApiService } from '@/plugins/services/pluginService';
import type { PluginMetadata, PluginInstance } from '@/plugins/types/plugin';

const route = useRoute();
const router = useRouter();

// 响应式数据
const plugin = ref<PluginMetadata | null>(null);
const loading = ref(true);
const installing = ref(false);
const userPlugins = ref<PluginInstance[]>([]);

// 检查插件是否已安装
const isPluginInstalled = (pluginId: string) => {
  return userPlugins.value.some(p => p.pluginId === pluginId);
};

// 检查插件是否已启用
const isPluginEnabled = (pluginId: string) => {
  const userPlugin = userPlugins.value.find(p => p.pluginId === pluginId);
  return userPlugin?.status === 'enabled';
};

// 安装插件
const installPlugin = async () => {
  if (!plugin.value) return;

  installing.value = true;
  try {
    const response = await pluginApiService.installUserPlugin({
      pluginId: plugin.value.id,
      version: plugin.value.version,
      options: {
        autoEnable: true,
      },
    });

    ElMessage.success('插件安装成功');
    userPlugins.value.push({
      pluginId: plugin.value.id,
      name: plugin.value.name,
      version: plugin.value.version,
      status: 'enabled',
      installedAt: new Date().toISOString(),
      config: {},
    });

    // 模拟增加下载量
    if (plugin.value) {
      plugin.value.downloads += 1;
    }
  } catch (error) {
    console.error('Failed to install plugin:', error);
    ElMessage.error('安装失败：' + (error as Error).message);
  } finally {
    installing.value = false;
  }
};

// 切换插件状态
const togglePlugin = async () => {
  if (!plugin.value) return;

  const isCurrentlyEnabled = isPluginEnabled(plugin.value.id);
  try {
    if (isCurrentlyEnabled) {
      await pluginApiService.disablePlugin(plugin.value.id);
      ElMessage.success('插件已禁用');
    } else {
      await pluginApiService.enablePlugin(plugin.value.id);
      ElMessage.success('插件已启用');
    }

    // 更新用户插件状态
    const userPlugin = userPlugins.value.find(p => p.pluginId === plugin.value!.id);
    if (userPlugin) {
      userPlugin.status = isCurrentlyEnabled ? 'disabled' : 'enabled';
    }
  } catch (error) {
    console.error('Failed to toggle plugin:', error);
    ElMessage.error('操作失败：' + (error as Error).message);
  }
};

// 安装指定版本
const installVersion = async (version: any) => {
  if (!plugin.value) return;

  ElMessageBox.confirm(
    `确定要安装版本 ${version.version} 吗？当前版本为 ${plugin.value.version}`,
    '安装版本',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(async () => {
    try {
      await pluginApiService.installUserPlugin({
        pluginId: plugin.value!.id,
        version: version.version,
        options: {
          autoEnable: true,
        },
      });

      ElMessage.success(`成功安装版本 ${version.version}`);
      // 刷新当前页面数据
      await fetchPluginDetail();
    } catch (error) {
      console.error('Failed to install version:', error);
      ElMessage.error('安装失败：' + (error as Error).message);
    }
  });
};

// 跳转到插件配置
const goToPluginConfig = () => {
  if (!plugin.value) return;
  router.push({
    path: '/pluginConfig',
    query: { id: plugin.value.id },
  });
};

// 返回上一页
const goBack = () => {
  router.back();
};

// 获取插件详情
const fetchPluginDetail = async () => {
  const pluginId = route.query.id as string;
  if (!pluginId) {
    plugin.value = null;
    loading.value = false;
    return;
  }

  loading.value = true;
  try {
    const detail = await pluginApiService.getPluginDetail(pluginId);
    plugin.value = detail;
  } catch (error) {
    console.error('Failed to fetch plugin detail:', error);
    plugin.value = null;
  } finally {
    loading.value = false;
  }
};

// 获取用户插件列表
const fetchUserPlugins = async () => {
  try {
    const plugins = await pluginApiService.getUserPlugins();
    userPlugins.value = plugins;
  } catch (error) {
    console.error('Failed to fetch user plugins:', error);
  }
};

// 图片加载错误处理
const handleImageError = (e: Event) => {
  const target = e.target as HTMLImageElement;
  target.src = '/default-plugin-icon.png';
};

// 格式化数字
const formatNumber = (num: number): string => {
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'k';
  }
  return num.toString();
};

// 格式化日期
const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-CN');
};

// 格式化文件大小
const formatSize = (size: number): string => {
  if (size < 1024) return size + ' B';
  if (size < 1024 * 1024) return (size / 1024).toFixed(2) + ' KB';
  return (size / (1024 * 1024)).toFixed(2) + ' MB';
};

// 获取权限描述
const getPermissionDescription = (permission: string): string => {
  const descriptions: Record<string, string> = {
    'network': '访问网络连接',
    'fileSystem': '访问文件系统',
    'systemInfo': '获取系统信息',
    'notifications': '发送通知',
    'storage': '存储数据',
  };
  return descriptions[permission] || permission;
};

// 初始化
onMounted(async () => {
  await fetchPluginDetail();
  await fetchUserPlugins();
});
</script>

<style scoped lang="scss">
.plugin-detail {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;

  .loading-container,
  .error-container {
    padding: 60px 0;
    text-align: center;
  }

  .back-button {
    margin-bottom: 24px;
  }

  .plugin-header {
    background: var(--el-bg-color);
    border-radius: 12px;
    padding: 32px;
    margin-bottom: 24px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border: 1px solid var(--el-border-color);

    .header-left {
      display: flex;
      gap: 24px;
      flex: 1;

      .plugin-icon {
        width: 80px;
        height: 80px;
        border-radius: 12px;
        object-fit: cover;
        background: var(--el-fill-color-light);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 36px;
        color: var(--el-text-color-secondary);
      }

      .info-section {
        flex: 1;

        .title-section {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 8px;

          .plugin-name {
            font-size: 28px;
            font-weight: 600;
            margin: 0;
          }

          .install-status {
            font-size: 14px;
          }
        }

        .plugin-version {
          font-size: 16px;
          color: var(--el-text-color-secondary);
          margin-bottom: 8px;
        }

        .plugin-author {
          font-size: 14px;
          color: var(--el-text-color-secondary);
          margin-bottom: 16px;
        }

        .stats-section {
          display: flex;
          gap: 32px;
          align-items: center;

          .rating {
            display: flex;
            align-items: center;
            gap: 8px;

            .rating-text {
              font-size: 14px;
              color: var(--el-text-color-secondary);
            }
          }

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

    .header-actions {
      display: flex;
      gap: 12px;
      flex-shrink: 0;
    }
  }

  .el-card {
    margin-bottom: 24px;
    border-radius: 12px;
    border: 1px solid var(--el-border-color);

    .card-header {
      font-size: 18px;
      font-weight: 500;
    }

    &.description-card {
      .description-content {
        line-height: 1.8;
        color: var(--el-text-color-regular);
      }
    }

    &.features-card {
      .features-content {
        .feature-item {
          text-align: center;
          padding: 20px;

          .el-icon {
            font-size: 32px;
            color: var(--el-color-primary);
            margin-bottom: 12px;
          }

          h4 {
            font-size: 16px;
            margin-bottom: 8px;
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

    &.versions-card {
      .versions-content {
        .version-list {
          .version-item {
            padding: 16px;
            border: 1px solid var(--el-border-color-light);
            border-radius: 8px;
            margin-bottom: 12px;
            display: flex;
            gap: 16px;
            align-items: center;

            &.current {
              border-color: var(--el-color-primary);
              background: var(--el-color-primary-light-9);
            }

            .version-info {
              flex-shrink: 0;
              width: 120px;

              h4 {
                margin: 0;
                font-size: 16px;
                color: var(--el-text-color-primary);
              }

              .version-date {
                font-size: 12px;
                color: var(--el-text-color-secondary);
                margin: 4px 0;
              }

              .version-size {
                font-size: 12px;
                color: var(--el-text-color-secondary);
              }
            }

            .version-changelog {
              flex: 1;
              font-size: 14px;
              color: var(--el-text-color-regular);
            }

            .version-actions {
              flex-shrink: 0;
            }
          }
        }

        .no-versions {
          padding: 40px 0;
          text-align: center;
        }
      }
    }

    &.permissions-card {
      .permissions-content {
        .permissions-list {
          .permission-item {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 12px;
            background: var(--el-fill-color-light);
            border-radius: 6px;
            margin-bottom: 8px;

            .el-icon {
              color: var(--el-color-warning);
            }

            span {
              font-size: 14px;
              color: var(--el-text-color-regular);
            }
          }
        }

        .no-permissions {
          padding: 40px 0;
          text-align: center;
        }
      }
    }

    &.docs-card {
      .docs-content {
        .docs-links {
          .doc-link {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 12px;
            background: var(--el-fill-color-light);
            border-radius: 6px;
            margin-bottom: 8px;

            .el-icon {
              color: var(--el-color-primary);
            }

            a {
              font-size: 14px;
              color: var(--el-link-color);
              text-decoration: none;

              &:hover {
                text-decoration: underline;
              }
            }
          }
        }
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .plugin-detail {
    padding: 16px;

    .plugin-header {
      flex-direction: column;
      align-items: stretch;

      .header-left {
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 16px;

        .info-section {
          .title-section {
            flex-direction: column;
            align-items: flex-start;
            gap: 8px;
          }

          .stats-section {
            justify-content: center;
            gap: 16px;
          }
        }
      }

      .header-actions {
        justify-content: center;
      }
    }

    .el-card {
      .versions-content {
        .version-list {
          .version-item {
            flex-direction: column;
            align-items: flex-start;

            .version-info {
              width: 100%;
            }

            .version-actions {
              width: 100%;
              margin-top: 12px;
            }
          }
        }
      }
    }
  }
}
</style>