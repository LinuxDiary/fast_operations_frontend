/**
 * 插件包解析工具
 * 用于解析 ZIP 格式的插件包，提取 plugin.json 配置文件
 */

import AdmZip from 'adm-zip';
import type { PluginMetadata } from '../types/plugin';

/**
 * 解析插件包
 * @param file 插件包文件
 * @returns 插件元数据
 */
export async function parsePluginPackage(file: File): Promise<PluginMetadata> {
  try {
    // 将 File 转换为 ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 读取 ZIP 文件
    const zip = new AdmZip(buffer);

    // 查找 plugin.json 文件
    const pluginJsonEntry = zip.getEntry('plugin.json');
    if (!pluginJsonEntry) {
      throw new Error('插件包中未找到 plugin.json 配置文件');
    }

    // 读取 plugin.json 内容
    const pluginJsonContent = pluginJsonEntry.getData().toString('utf-8');
    const pluginJson = JSON.parse(pluginJsonContent);

    // 验证必需字段
    validatePluginJson(pluginJson);

    // 检查主入口文件是否存在
    if (pluginJson.main) {
      const mainEntry = zip.getEntry(pluginJson.main);
      if (!mainEntry) {
        throw new Error(`插件主入口文件 ${pluginJson.main} 不存在`);
      }
    }

    // 计算文件大小
    const fileSize = file.size;

    // 生成插件 ID
    const pluginId = pluginJson.name || generatePluginId(pluginJson);

    // 构建插件元数据
    const metadata: PluginMetadata = {
      id: pluginId,
      name: pluginJson.name || '',
      version: pluginJson.version || '1.0.0',
      displayName: pluginJson.displayName || pluginJson.name || '',
      description: pluginJson.description || '',
      author: pluginJson.author || '',
      homepage: pluginJson.homepage,
      repository: pluginJson.repository,
      license: pluginJson.license || 'MIT',
      icon: pluginJson.icon || '',
      categories: pluginJson.categories || [],
      tags: pluginJson.tags || [],
      platforms: pluginJson.platforms || ['win32', 'darwin', 'linux'],
      main: pluginJson.main || 'index.js',
      dependencies: pluginJson.dependencies || {},
      permissions: pluginJson.permissions || [],
      permissionRequests: pluginJson.permissionRequests,
      apiVersion: pluginJson.apiVersion || '1.0.0',
      keywords: pluginJson.keywords || [],
      screenshots: pluginJson.screenshots || [],
      changelog: pluginJson.changelog || '',
      minElectronVersion: pluginJson.minElectronVersion,
      maxElectronVersion: pluginJson.maxElectronVersion,
      fileSize,
      checksum: await calculateChecksum(file),
      publishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      downloads: 0,
      rating: 0,
      ratingCount: 0,
    };

    return metadata;
  } catch (error) {
    console.error('Failed to parse plugin package:', error);
    throw new Error(`插件包解析失败: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * 验证 plugin.json 格式
 */
function validatePluginJson(pluginJson: any): void {
  const errors: string[] = [];

  // 必需字段检查
  if (!pluginJson.name) {
    errors.push('缺少 name 字段（插件名称）');
  }

  if (!pluginJson.version) {
    errors.push('缺少 version 字段（插件版本）');
  }

  if (!pluginJson.main) {
    errors.push('缺少 main 字段（主入口文件）');
  }

  // 版本号格式验证
  if (pluginJson.version && !isValidVersion(pluginJson.version)) {
    errors.push('version 字段格式不正确，应为语义化版本号（如 1.0.0）');
  }

  // 插件名称格式验证
  if (pluginJson.name && !isValidPluginName(pluginJson.name)) {
    errors.push('name 字段格式不正确，只能包含小写字母、数字和连字符');
  }

  // 权限验证
  if (pluginJson.permissions) {
    if (!Array.isArray(pluginJson.permissions)) {
      errors.push('permissions 必须是数组');
    }
  }

  // 分类验证
  if (pluginJson.categories) {
    if (!Array.isArray(pluginJson.categories)) {
      errors.push('categories 必须是数组');
    }
  }

  if (errors.length > 0) {
    throw new Error(`plugin.json 验证失败:\n${errors.join('\n')}`);
  }
}

/**
 * 验证版本号格式（语义化版本）
 */
function isValidVersion(version: string): boolean {
  const semverRegex = /^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?(\+[a-zA-Z0-9.]+)?$/;
  return semverRegex.test(version);
}

/**
 * 验证插件名称格式
 */
function isValidPluginName(name: string): boolean {
  const nameRegex = /^[a-z0-9][a-z0-9-]*[a-z0-9]$/;
  return nameRegex.test(name);
}

/**
 * 生成插件 ID
 */
function generatePluginId(pluginJson: any): string {
  const name = pluginJson.name || 'unknown';
  const version = pluginJson.version || '1.0.0';
  return `${name}-${version}`;
}

/**
 * 计算文件校验和（SHA-256）
 * 注意：这是一个简化实现，实际应该使用 Web Crypto API
 */
async function calculateChecksum(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const buffer = event.target?.result as ArrayBuffer;
        const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        resolve(hashHex);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

/**
 * 提取插件包中的文件列表
 */
export async function extractFileList(file: File): Promise<string[]> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const zip = new AdmZip(buffer);
    const entries = zip.getEntries();

    const files: string[] = [];
    entries.forEach((entry) => {
      if (!entry.isDirectory) {
        files.push(entry.entryName);
      }
    });

    return files.sort();
  } catch (error) {
    console.error('Failed to extract file list:', error);
    throw new Error('提取文件列表失败');
  }
}

/**
 * 验证插件包结构
 */
export async function validatePluginStructure(file: File): Promise<{ valid: boolean; errors: string[] }> {
  const errors: string[] = [];

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const zip = new AdmZip(buffer);
    const entries = zip.getEntries();

    // 检查必需文件
    const requiredFiles = ['plugin.json'];
    for (const requiredFile of requiredFiles) {
      if (!zip.getEntry(requiredFile)) {
        errors.push(`缺少必需文件: ${requiredFile}`);
      }
    }

    // 检查是否有危险的文件
    const dangerousFiles = ['.env', '.git', 'node_modules'];
    entries.forEach((entry) => {
      for (const dangerous of dangerousFiles) {
        if (entry.entryName.includes(dangerous)) {
          errors.push(`包含不应存在的文件或目录: ${entry.entryName}`);
        }
      }
    });

    // 检查文件大小限制
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      errors.push(`插件包大小超过限制 (${maxSize / 1024 / 1024}MB)`);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  } catch (error) {
    return {
      valid: false,
      errors: [`插件包验证失败: ${error instanceof Error ? error.message : String(error)}`],
    };
  }
}

/**
 * 读取插件包中的特定文件
 */
export async function readPluginFile(file: File, filePath: string): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const zip = new AdmZip(buffer);
    const entry = zip.getEntry(filePath);

    if (!entry) {
      throw new Error(`文件不存在: ${filePath}`);
    }

    return entry.getData().toString('utf-8');
  } catch (error) {
    console.error('Failed to read plugin file:', error);
    throw new Error(`读取文件失败: ${error instanceof Error ? error.message : String(error)}`);
  }
}
