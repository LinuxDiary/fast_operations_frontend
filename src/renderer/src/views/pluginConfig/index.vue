<template>
  <div class="plugin-config">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-content">
        <h1>插件配置</h1>
        <p>配置插件的参数和选项</p>
      </div>
    </div>

    <!-- 插件信息 -->
    <div v-if="pluginInfo" class="plugin-info">
      <el-card>
        <div class="plugin-header">
          <img
            :src="pluginInfo.icon || '/default-plugin-icon.png'"
            class="plugin-icon"
            @error="handleImageError"
          />
          <div class="plugin-details">
            <h2>{{ pluginInfo.displayName || pluginInfo.name }}</h2>
            <p class="plugin-version">版本 {{ pluginInfo.version }}</p>
            <p class="plugin-author">作者：{{ pluginInfo.author }}</p>
            <div class="plugin-status">
              <el-tag
                :type="userPlugin?.status === 'enabled' ? 'success' : 'info'"
                size="large"
              >
                {{ userPlugin?.status === 'enabled' ? '已启用' : '已禁用' }}
              </el-tag>
            </div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 配置内容 -->
    <div v-if="loading" class="loading-container">
      <el-skeleton :rows="10" animated />
    </div>

    <div v-else-if="!pluginInfo" class="error-container">
      <el-result
        icon="error"
        title="插件不存在"
        sub-title="该插件可能已被卸载或ID错误"
      >
        <template #extra>
          <el-button type="primary" @click="goBack">返回</el-button>
        </template>
      </el-result>
    </div>

    <div v-else class="config-container">
      <!-- 基本配置 -->
      <el-card class="config-section">
        <template #header>
          <div class="section-header">
            <span>基本配置</span>
            <el-button
              type="primary"
              :loading="saving"
              @click="saveConfig"
            >
              保存配置
            </el-button>
          </div>
        </template>

        <el-form
          ref="configFormRef"
          :model="configForm"
          :rules="configRules"
          label-width="150px"
          size="default"
        >
          <!-- 插件启用状态 -->
          <el-form-item label="启用插件">
            <el-switch
              v-model="configForm.enabled"
              @change="handleTogglePlugin"
            />
          </el-form-item>

          <!-- 插件描述 -->
          <el-form-item label="描述">
            <el-input
              v-model="pluginInfo.description"
              type="textarea"
              :rows="3"
              readonly
            />
          </el-form-item>

          <!-- 配置项 -->
          <div v-if="pluginConfigSchema?.properties" class="config-form">
            <h4>配置参数</h4>

            <!-- 文本输入 -->
            <div
              v-for="(property, key) in pluginConfigSchema.properties"
              :key="key"
              class="config-item"
            >
              <el-form-item
                :label="property.title || key"
                :prop="'config.' + key"
                :rules="getPropertyRules(property)"
              >
                <el-input
                  v-if="property.type === 'string'"
                  v-model="configForm.config[key]"
                  :placeholder="property.description || `请输入${property.title || key}`"
                  :type="property.format === 'password' ? 'password' : 'text'"
                />

                <!-- 数字输入 -->
                <el-input-number
                  v-else-if="property.type === 'number'"
                  v-model="configForm.config[key]"
                  :placeholder="property.description || `请输入${property.title || key}`"
                  :min="property.minimum"
                  :max="property.maximum"
                  :step="property.step || 1"
                />

                <!-- 布尔值 -->
                <el-switch
                  v-else-if="property.type === 'boolean'"
                  v-model="configForm.config[key]"
                />

                <!-- 选择器 -->
                <el-select
                  v-else-if="property.type === 'string' && property.enum"
                  v-model="configForm.config[key]"
                  :placeholder="property.description || `请选择${property.title || key}`"
                >
                  <el-option
                    v-for="option in property.enum"
                    :key="option"
                    :label="option"
                    :value="option"
                  />
                </el-select>

                <!-- 多选 -->
                <el-select
                  v-else-if="property.type === 'array'"
                  v-model="configForm.config[key]"
                  multiple
                  :placeholder="property.description || `请选择${property.title || key}`"
                >
                  <el-option
                    v-for="option in property.items?.enum"
                    :key="option"
                    :label="option"
                    :value="option"
                  />
                </el-select>

                <!-- 其他类型 -->
                <el-input
                  v-else
                  v-model="configForm.config[key]"
                  :placeholder="property.description || `请输入${property.title || key}`"
                />
              </el-form-item>
            </div>
          </div>
        </el-form>
      </el-card>

      <!-- 高级配置 -->
      <el-card class="config-section">
        <template #header>
          <div class="section-header">
            <span>高级配置</span>
          </div>
        </template>

        <div class="advanced-config">
          <!-- 插件目录 -->
          <div class="config-item">
            <h4>插件目录</h4>
            <p class="config-description">
              插件文件在本地存储的位置
            </p>
            <el-input
              v-model="pluginInfo.path"
              readonly
            >
              <template #append>
                <el-button @click="openPluginDirectory">
                  打开目录
                </el-button>
              </template>
            </el-input>
          </div>

          <!-- 安装时间 -->
          <div class="config-item">
            <h4>安装时间</h4>
            <p class="config-description">
              插件被安装的时间
            </p>
            <el-input
              :model-value="formatDate(pluginInfo.installedAt)"
              readonly
            />
          </div>

          <!-- 最后更新时间 -->
          <div v-if="pluginInfo.updatedAt" class="config-item">
            <h4>最后更新时间</h4>
            <p class="config-description">
              插件配置最后一次被修改的时间
            </p>
            <el-input
              :model-value="formatDate(pluginInfo.updatedAt)"
              readonly
            />
          </div>

          <!-- 重置配置 -->
          <div class="config-item">
            <h4>重置配置</h4>
            <p class="config-description">
              将插件配置重置为默认值
            </p>
            <el-button
              type="warning"
              @click="resetConfig"
            >
              重置为默认值
            </el-button>
          </div>

          <!-- 卸载插件 -->
          <div class="config-item uninstall">
            <h4>卸载插件</h4>
            <p class="config-description warning">
              卸载插件后将完全移除该插件及其所有数据
            </p>
            <el-button
              type="danger"
              @click="uninstallPlugin"
            >
              卸载插件
            </el-button>
          </div>
        </div>
      </el-card>

      <!-- 配置说明 -->
      <el-card v-if="pluginConfigSchema?.description" class="config-section">
        <template #header>
          <div class="section-header">
            <span>配置说明</span>
          </div>
        </template>

        <div class="config-description-content">
          <div v-html="formatConfigDescription(pluginConfigSchema.description)" />
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus';
import { pluginApiService } from '@/plugins/services/pluginService';
import type { PluginMetadata, PluginInstance, PluginConfigSchema } from '@/plugins/types/plugin';

const route = useRoute();
const router = useRouter();

// 响应式数据
const pluginInfo = ref<PluginMetadata | null>(null);
const userPlugin = ref<PluginInstance | null>(null);
const loading = ref(true);
const saving = ref(false);
const configForm = ref({
  enabled: true,
  config: {} as Record<string, any>,
});
const pluginConfigSchema = ref<PluginConfigSchema | null>(null);

// 配置表单引用
const configFormRef = ref<FormInstance>();

// 配置规则
const configRules: FormRules = {
  'config.enabled': [
    { required: true, message: '请选择是否启用插件', trigger: 'change' },
  ],
};

// 获取插件详情
const fetchPluginDetail = async () => {
  const pluginId = route.query.id as string;
  if (!pluginId) {
    pluginInfo.value = null;
    loading.value = false;
    return;
  }

  loading.value = true;
  try {
    const detail = await pluginApiService.getPluginDetail(pluginId);
    pluginInfo.value = detail;

    // 获取用户插件信息
    const userPlugins = await pluginApiService.getUserPlugins();
    userPlugin.value = userPlugins.find(p => p.pluginId === pluginId) || null;

    // 设置表单初始值
    configForm.value = {
      enabled: userPlugin.value?.status === 'enabled',
      config: userPlugin.value?.config || {},
    };

    // 获取插件配置schema
    try {
      const schema = await pluginApiService.getPluginConfig(pluginId);
      pluginConfigSchema.value = schema;
    } catch (error) {
      console.error('Failed to fetch plugin config schema:', error);
    }
  } catch (error) {
    console.error('Failed to fetch plugin detail:', error);
    pluginInfo.value = null;
  } finally {
    loading.value = false;
  }
};

// 切换插件状态
const handleTogglePlugin = async (enabled: boolean) => {
  if (!pluginInfo.value) return;

  try {
    if (enabled) {
      await pluginApiService.enablePlugin(pluginInfo.value.id);
      ElMessage.success('插件已启用');
      if (userPlugin.value) {
        userPlugin.value.status = 'enabled';
      }
    } else {
      await pluginApiService.disablePlugin(pluginInfo.value.id);
      ElMessage.success('插件已禁用');
      if (userPlugin.value) {
        userPlugin.value.status = 'disabled';
      }
    }
  } catch (error) {
    console.error('Failed to toggle plugin:', error);
    // 恢复开关状态
    configForm.value.enabled = !enabled;
    ElMessage.error('操作失败：' + (error as Error).message);
  }
};

// 保存配置
const saveConfig = async () => {
  if (!pluginInfo.value) return;

  try {
    await configFormRef.value?.validate();
  } catch (error) {
    return;
  }

  saving.value = true;
  try {
    await pluginApiService.updatePluginConfig(pluginInfo.value.id, configForm.value.config);
    ElMessage.success('配置保存成功');

    // 更新用户插件信息
    if (userPlugin.value) {
      userPlugin.value.config = { ...configForm.value.config };
      userPlugin.value.updatedAt = new Date().toISOString();
    }
  } catch (error) {
    console.error('Failed to save config:', error);
    ElMessage.error('保存失败：' + (error as Error).message);
  } finally {
    saving.value = false;
  }
};

// 重置配置
const resetConfig = async () => {
  ElMessageBox.confirm(
    '确定要重置插件配置为默认值吗？',
    '重置配置',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(async () => {
    try {
      await pluginApiService.updatePluginConfig(pluginInfo.value!.id, {});
      configForm.value.config = {};
      ElMessage.success('配置已重置为默认值');
    } catch (error) {
      console.error('Failed to reset config:', error);
      ElMessage.error('重置失败：' + (error as Error).message);
    }
  });
};

// 卸载插件
const uninstallPlugin = async () => {
  if (!pluginInfo.value) return;

  ElMessageBox.confirm(
    `确定要卸载插件 "${pluginInfo.value.displayName}" 吗？卸载后将完全移除该插件及其所有配置数据。`,
    '确认卸载',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'error',
      inputPattern: pluginInfo.value.displayName,
      inputPlaceholder: `请输入插件名称 "${pluginInfo.value.displayName}" 确认卸载`,
      inputValidator: (value: string) => {
        if (value !== pluginInfo.value!.displayName) {
          return '输入的插件名称不正确';
        }
        return true;
      },
      showInput: true,
    }
  ).then(async () => {
    try {
      await pluginApiService.uninstallUserPlugin(pluginInfo.value!.id);
      ElMessage.success('插件卸载成功');

      // 返回插件管理页面
      router.push('/myPlugins');
    } catch (error) {
      console.error('Failed to uninstall plugin:', error);
      ElMessage.error('卸载失败：' + (error as Error).message);
    }
  });
};

// 打开插件目录
const openPluginDirectory = () => {
  // 实际实现应该使用 Electron 的 API 打开文件目录
  ElMessage.info('功能开发中...');
};

// 格式化日期
const formatDate = (dateString: string): string => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN');
};

// 获取属性规则
const getPropertyRules = (property: any) => {
  const rules: any[] = [];

  if (property.required) {
    rules.push({ required: true, message: `请输入${property.title || '该字段'}`, trigger: 'blur' });
  }

  if (property.minLength || property.maxLength) {
    rules.push({
      min: property.minLength || 0,
      max: property.maxLength || Infinity,
      message: `长度应在 ${property.minLength || 0} 到 ${property.maxLength || ''} 个字符之间`,
      trigger: 'blur',
    });
  }

  if (property.pattern) {
    rules.push({
      pattern: new RegExp(property.pattern),
      message: '格式不正确',
      trigger: 'blur',
    });
  }

  if (property.minimum !== undefined || property.maximum !== undefined) {
    rules.push({
      type: 'number',
      min: property.minimum,
      max: property.maximum,
      message: `数值应在 ${property.minimum || ''} 到 ${property.maximum || ''} 之间`,
      trigger: 'blur',
    });
  }

  return rules;
};

// 格式化配置说明
const formatConfigDescription = (description: string): string => {
  // 简单的 Markdown 渲染
  return description
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
};

// 图片加载错误处理
const handleImageError = (e: Event) => {
  const target = e.target as HTMLImageElement;
  target.src = '/default-plugin-icon.png';
};

// 返回上一页
const goBack = () => {
  router.back();
};

// 初始化
onMounted(() => {
  fetchPluginDetail();
});
</script>

<style scoped lang="scss">
.plugin-config {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;

  .page-header {
    margin-bottom: 32px;

    .header-content {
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
  }

  .plugin-info {
    margin-bottom: 24px;

    .el-card {
      .plugin-header {
        display: flex;
        align-items: center;
        gap: 24px;

        .plugin-icon {
          width: 64px;
          height: 64px;
          border-radius: 12px;
          background: var(--el-fill-color-light);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          color: var(--el-text-color-secondary);
        }

        .plugin-details {
          flex: 1;

          h2 {
            font-size: 24px;
            font-weight: 500;
            margin-bottom: 8px;
            color: var(--el-text-color-primary);
          }

          .plugin-version {
            font-size: 14px;
            color: var(--el-text-color-secondary);
            margin-bottom: 8px;
          }

          .plugin-author {
            font-size: 14px;
            color: var(--el-text-color-secondary);
            margin-bottom: 16px;
          }

          .plugin-status {
            margin: 0;
          }
        }
      }
    }
  }

  .loading-container,
  .error-container {
    padding: 60px 0;
    text-align: center;
  }

  .config-container {
    .config-section {
      margin-bottom: 24px;

      .section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .config-form {
        margin-top: 20px;

        h4 {
          margin-bottom: 20px;
          color: var(--el-text-color-primary);
        }

        .config-item {
          margin-bottom: 20px;

          .el-form-item {
            margin-bottom: 0;
          }
        }
      }

      .advanced-config {
        .config-item {
          margin-bottom: 24px;

          h4 {
            font-size: 16px;
            font-weight: 500;
            margin-bottom: 8px;
            color: var(--el-text-color-primary);
          }

          .config-description {
            font-size: 14px;
            color: var(--el-text-color-secondary);
            margin-bottom: 12px;
            line-height: 1.5;

            &.warning {
              color: var(--el-color-danger);
            }
          }

          .uninstall {
            border-top: 1px solid var(--el-border-color-light);
            padding-top: 24px;
            margin-top: 24px;
          }
        }
      }

      .config-description-content {
        line-height: 1.8;
        color: var(--el-text-color-regular);
      }
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .plugin-config {
    padding: 16px;

    .config-section {
      .section-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
      }

      .config-form {
        .config-item {
          .el-form-item {
            margin-bottom: 16px;
          }
        }
      }
    }
  }
}
</style>