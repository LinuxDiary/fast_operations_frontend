import request from '../../renderer/src/api/request';
import { PluginService, PluginMetadata, PluginSearchParams, PluginInstallOptions, PluginInstance, ProgressEvent, PluginPermission } from '../types/plugin';

/**
 * 插件 API 服务
 * 负责与后端 API 交互
 */
export class PluginApiService implements PluginService {
  private baseUrl = '/api/plugins';

  /**
   * 获取插件列表
   */
  async getPlugins(params: PluginSearchParams): Promise<{ plugins: PluginMetadata[]; total: number }> {
    try {
      const queryParams = new URLSearchParams();

      if (params.q) queryParams.append('q', params.q);
      if (params.categories?.length) queryParams.append('categories', params.categories.join(','));
      if (params.tags?.length) queryParams.append('tags', params.tags.join(','));
      if (params.platforms?.length) queryParams.append('platforms', params.platforms.join(','));
      if (params.permissions?.length) queryParams.append('permissions', params.permissions.join(','));
      if (params.status) queryParams.append('status', params.status);
      if (params.sortBy) queryParams.append('sortBy', params.sortBy);
      if (params.sortOrder) queryParams.append('sortOrder', params.sortOrder);
      if (params.page) queryParams.append('page', params.page.toString());
      if (params.limit) queryParams.append('limit', params.limit.toString());

      const response = await request.get(`${this.baseUrl}?${queryParams}`);
      return {
        plugins: (response as any).data || [],
        total: (response as any).total || 0,
      };
    } catch (error) {
      console.error('Failed to fetch plugins:', error);
      return { plugins: [], total: 0 };
    }
  }

  /**
   * 获取插件详情
   */
  async getPluginDetail(pluginId: string): Promise<PluginMetadata> {
    try {
      const response = await request.get(`${this.baseUrl}/${pluginId}`);
      return (response as any).data;
    } catch (error) {
      console.error(`Failed to fetch plugin detail for ${pluginId}:`, error);
      throw error;
    }
  }

  /**
   * 下载插件
   */
  async downloadPlugin(pluginId: string, version?: string): Promise<ProgressEvent> {
    return new Promise((resolve, reject) => {
      try {
        // 创建下载请求
        const response = request.get(`${this.baseUrl}/${pluginId}/download`, {
          params: { version },
          responseType: 'blob',
          onDownloadProgress: (progressEvent: any) => {
            if (progressEvent.lengthComputable) {
              const percentCompleted = Math.round(
                (progressEvent.loaded * 100) / progressEvent.total
              );
              const speed = progressEvent.rate ? progressEvent.rate / 1024 : 0; // KB/s

              resolve({
                type: 'progress',
                progress: percentCompleted,
                loaded: progressEvent.loaded,
                total: progressEvent.total,
                speed,
              });
            }
          },
        });

        // 处理下载完成
        response.then(() => {
          resolve({
            type: 'complete',
            progress: 100,
          });
        }).catch((error: any) => {
          reject({
            type: 'error',
            progress: 0,
            error: error.message,
          });
        });
      } catch (error: any) {
        reject({
          type: 'error',
          progress: 0,
          error: error.message,
        });
      }
    });
  }

  /**
   * 上传插件
   */
  async uploadPlugin(file: File): Promise<any> {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await request.post(`${this.baseUrl}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      return response;
    } catch (error) {
      console.error('Failed to upload plugin:', error);
      throw error;
    }
  }

  /**
   * 获取用户插件列表
   */
  async getUserPlugins(): Promise<PluginInstance[]> {
    try {
      const response = await request.get('/api/user/plugins');
      return (response as any).data || [];
    } catch (error) {
      console.error('Failed to fetch user plugins:', error);
      return [];
    }
  }

  /**
   * 安装用户插件
   */
  async installUserPlugin(options: PluginInstallOptions): Promise<any> {
    try {
      const response = await request.post('/api/user/plugins/install', options);
      return response;
    } catch (error) {
      console.error('Failed to install plugin:', error);
      throw error;
    }
  }

  /**
   * 更新用户插件
   */
  async updateUserPlugin(pluginId: string, updates: Partial<PluginInstance>): Promise<any> {
    try {
      const response = await request.put(`/api/user/plugins/${pluginId}`, updates);
      return response;
    } catch (error) {
      console.error('Failed to update plugin:', error);
      throw error;
    }
  }

  /**
   * 卸载用户插件
   */
  async uninstallUserPlugin(pluginId: string): Promise<any> {
    try {
      const response = await request.delete(`/api/user/plugins/${pluginId}`);
      return response;
    } catch (error) {
      console.error('Failed to uninstall plugin:', error);
      throw error;
    }
  }

  /**
   * 获取插件配置
   */
  async getPluginConfig(pluginId: string): Promise<Record<string, any>> {
    try {
      const response = await request.get(`/api/user/plugins/${pluginId}/config`);
      return (response as any).data || {};
    } catch (error) {
      console.error('Failed to fetch plugin config:', error);
      throw error;
    }
  }

  /**
   * 更新插件配置
   */
  async updatePluginConfig(pluginId: string, config: Record<string, any>): Promise<any> {
    try {
      const response = await request.put(`/api/user/plugins/${pluginId}/config`, { config });
      return response;
    } catch (error) {
      console.error('Failed to update plugin config:', error);
      throw error;
    }
  }

  /**
   * 启用插件
   */
  async enablePlugin(pluginId: string): Promise<any> {
    return this.updateUserPlugin(pluginId, { status: 'enabled' });
  }

  /**
   * 禁用插件
   */
  async disablePlugin(pluginId: string): Promise<any> {
    return this.updateUserPlugin(pluginId, { status: 'disabled' });
  }

  /**
   * 获取插件权限列表
   */
  async getPluginPermissions(pluginId: string): Promise<PluginPermission[]> {
    try {
      const response = await request.get(`/api/plugins/${pluginId}/permissions`);
      return (response as any).data || [];
    } catch (error) {
      console.error('Failed to fetch plugin permissions:', error);
      return [];
    }
  }

  /**
   * 请求插件权限
   */
  async requestPluginPermissions(pluginId: string, permissions: PluginPermission[]): Promise<any> {
    try {
      const response = await request.post(`/api/plugins/${pluginId}/permissions/request`, {
        permissions,
      });
      return response;
    } catch (error) {
      console.error('Failed to request plugin permissions:', error);
      throw error;
    }
  }

  /**
   * 检查插件更新
   */
  async checkPluginUpdates(): Promise<{ pluginId: string; hasUpdate: boolean; latestVersion?: string }[]> {
    try {
      const response = await request.get('/api/user/plugins/check-updates');
      return (response as any).data || [];
    } catch (error) {
      console.error('Failed to check plugin updates:', error);
      return [];
    }
  }

  /**
   * 获取插件统计信息
   */
  async getPluginStats(): Promise<{
    totalPlugins: number;
    enabledPlugins: number;
    disabledPlugins: number;
    installedPlugins: number;
  }> {
    try {
      const response = await request.get('/api/user/plugins/stats');
      return (response as any).data as {
        totalPlugins: number;
        enabledPlugins: number;
        disabledPlugins: number;
        installedPlugins: number;
      };
    } catch (error) {
      console.error('Failed to fetch plugin stats:', error);
      throw error;
    }
  }
}

// 创建全局实例
export const pluginApiService = new PluginApiService();