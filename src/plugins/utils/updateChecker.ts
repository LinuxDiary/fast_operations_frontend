/**
 * 插件更新检测器
 * 负责检测插件更新并提供更新管理功能
 */

import { EventEmitter } from 'events';
import { pluginApiService } from '../services/pluginService';
import type { PluginMetadata, PluginInstance } from '../types/plugin';

export interface UpdateInfo {
  pluginId: string;
  pluginName: string;
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  changelog?: string;
  downloadUrl?: string;
  fileSize?: number;
  publishedAt?: string;
  critical?: boolean;
}

export interface UpdateCheckOptions {
  autoDownload?: boolean;
  silent?: boolean;
  onProgress?: (pluginId: string, progress: number) => void;
}

/**
 * 插件更新检测器
 */
export class PluginUpdateChecker extends EventEmitter {
  private updateCache = new Map<string, UpdateInfo>();
  private lastCheckTime: Date | null = null;
  private checkInterval: number = 24 * 60 * 60 * 1000; // 24小时
  private autoCheckEnabled: boolean = true;

  /**
   * 检查所有插件的更新
   */
  async checkAllUpdates(options: UpdateCheckOptions = {}): Promise<UpdateInfo[]> {
    try {
      const userPlugins = await pluginApiService.getUserPlugins();
      const updates: UpdateInfo[] = [];

      for (const plugin of userPlugins) {
        const updateInfo = await this.checkPluginUpdate(plugin.pluginId, options);
        if (updateInfo.hasUpdate) {
          updates.push(updateInfo);
        }
      }

      this.lastCheckTime = new Date();
      this.emit('updatesChecked', updates);

      return updates;
    } catch (error) {
      console.error('Failed to check updates:', error);
      this.emit('checkError', error);
      return [];
    }
  }

  /**
   * 检查单个插件的更新
   */
  async checkPluginUpdate(
    pluginId: string,
    options: UpdateCheckOptions = {}
  ): Promise<UpdateInfo> {
    try {
      // 获取插件详情
      const pluginDetail = await pluginApiService.getPluginDetail(pluginId);
      
      // 获取用户插件信息
      const userPlugins = await pluginApiService.getUserPlugins();
      const userPlugin = userPlugins.find(p => p.pluginId === pluginId);

      if (!userPlugin) {
        throw new Error(`Plugin ${pluginId} not installed`);
      }

      const currentVersion = userPlugin.version;
      const latestVersion = pluginDetail.version;
      const hasUpdate = this.compareVersions(latestVersion, currentVersion) > 0;

      const updateInfo: UpdateInfo = {
        pluginId,
        pluginName: pluginDetail.displayName || pluginDetail.name,
        currentVersion,
        latestVersion,
        hasUpdate,
        changelog: pluginDetail.changelog,
        downloadUrl: `${pluginDetail.id}/download`,
        fileSize: pluginDetail.fileSize,
        publishedAt: pluginDetail.publishedAt,
        critical: this.isCriticalUpdate(currentVersion, latestVersion),
      };

      // 缓存更新信息
      this.updateCache.set(pluginId, updateInfo);
      this.emit('updateChecked', updateInfo);

      if (hasUpdate && !options.silent) {
        this.emit('updateAvailable', updateInfo);
      }

      return updateInfo;
    } catch (error) {
      console.error(`Failed to check update for plugin ${pluginId}:`, error);
      throw error;
    }
  }

  /**
   * 获取缓存的更新信息
   */
  getCachedUpdate(pluginId: string): UpdateInfo | undefined {
    return this.updateCache.get(pluginId);
  }

  /**
   * 获取所有缓存的更新信息
   */
  getAllCachedUpdates(): UpdateInfo[] {
    return Array.from(this.updateCache.values());
  }

  /**
   * 获取可用更新列表
   */
  getAvailableUpdates(): UpdateInfo[] {
    return Array.from(this.updateCache.values()).filter(info => info.hasUpdate);
  }

  /**
   * 清除更新缓存
   */
  clearUpdateCache(): void {
    this.updateCache.clear();
    this.emit('cacheCleared');
  }

  /**
   * 清除特定插件的更新缓存
   */
  clearPluginUpdateCache(pluginId: string): void {
    this.updateCache.delete(pluginId);
  }

  /**
   * 启用自动检查
   */
  enableAutoCheck(): void {
    this.autoCheckEnabled = true;
    this.emit('autoCheckEnabled');
  }

  /**
   * 禁用自动检查
   */
  disableAutoCheck(): void {
    this.autoCheckEnabled = false;
    this.emit('autoCheckDisabled');
  }

  /**
   * 设置检查间隔
   */
  setCheckInterval(interval: number): void {
    this.checkInterval = interval;
    this.emit('checkIntervalChanged', interval);
  }

  /**
   * 获取最后检查时间
   */
  getLastCheckTime(): Date | null {
    return this.lastCheckTime;
  }

  /**
   * 检查是否应该进行自动检查
   */
  shouldAutoCheck(): boolean {
    if (!this.autoCheckEnabled) {
      return false;
    }

    if (!this.lastCheckTime) {
      return true;
    }

    const timeSinceLastCheck = Date.now() - this.lastCheckTime.getTime();
    return timeSinceLastCheck >= this.checkInterval;
  }

  /**
   * 比较版本号
   * @returns 1 if v1 > v2, -1 if v1 < v2, 0 if equal
   */
  private compareVersions(v1: string, v2: string): number {
    const parts1 = v1.split('.').map(Number);
    const parts2 = v2.split('.').map(Number);

    for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
      const part1 = parts1[i] || 0;
      const part2 = parts2[i] || 0;

      if (part1 > part2) return 1;
      if (part1 < part2) return -1;
    }

    return 0;
  }

  /**
   * 判断是否为关键更新
   */
  private isCriticalUpdate(currentVersion: string, latestVersion: string): boolean {
    const currentParts = currentVersion.split('.').map(Number);
    const latestParts = latestVersion.split('.').map(Number);

    // 主版本号变化视为关键更新
    return latestParts[0] > currentParts[0];
  }

  /**
   * 获取更新统计信息
   */
  getUpdateStats(): {
    total: number;
    available: number;
    critical: number;
    lastCheckTime: Date | null;
  } {
    const updates = Array.from(this.updateCache.values());
    return {
      total: updates.length,
      available: updates.filter(u => u.hasUpdate).length,
      critical: updates.filter(u => u.hasUpdate && u.critical).length,
      lastCheckTime: this.lastCheckTime,
    };
  }
}

// 创建全局更新检测器实例
export const updateChecker = new PluginUpdateChecker();
