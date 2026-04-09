# 插件系统文档

## 概述

插件系统是快速运维桌面应用的核心功能之一，允许用户安装、管理和使用各种运维插件，扩展应用功能。

## 架构设计

### 核心组件

1. **PluginManager** - 插件管理器
   - 插件的注册、卸载、启用、禁用
   - 插件状态管理
   - 事件系统

2. **PluginLoader** - 插件加载器
   - 插件代码加载
   - 沙箱环境创建
   - 生命周期管理

3. **ConfigManager** - 配置管理器
   - 插件配置保存和加载
   - 配置验证
   - 配置迁移

4. **PluginService** - API 服务
   - 与后端 API 交互
   - 插件商店功能

### 文件结构

```
src/plugins/
├── types/              # 类型定义
│   ├── plugin.ts      # 插件相关类型
│   └── config.ts      # 配置相关类型
├── services/          # 服务层
│   ├── pluginManager.ts    # 插件管理器
│   ├── configManager.ts    # 配置管理器
│   └── pluginService.ts    # API 服务
├── utils/             # 工具函数
│   └── pluginLoader.ts # 插件加载器
├── examples/          # 示例插件
│   ├── monitoringPlugin.json
│   └── MonitoringPlugin.ts
└── index.ts          # 入口文件
```

## 快速开始

### 1. 初始化插件系统

```typescript
import { initializePluginSystem } from '@/plugins';

// 在应用启动时初始化
await initializePluginSystem();
```

### 2. 安装插件

```typescript
import { pluginManager, PluginInstallOptions } from '@/plugins';

const options: PluginInstallOptions = {
  pluginId: 'monitoring-plugin',
  config: {
    interval: 5000,
    enabled: true,
  },
};

const result = await pluginManager.install(options);
if (result.success) {
  console.log('插件安装成功');
}
```

### 3. 启用/禁用插件

```typescript
// 启用插件
await pluginManager.enable('monitoring-plugin');

// 禁用插件
await pluginManager.disable('monitoring-plugin');
```

### 4. 获取插件配置

```typescript
const config = pluginManager.getPluginConfig('monitoring-plugin');
console.log('插件配置:', config);

// 更新配置
await pluginManager.updatePluginConfig('monitoring-plugin', {
  interval: 10000,
});
```

## 创建插件

### 1. 插件包结构

```
my-plugin.zip
├── plugin.json     # 插件配置文件
├── README.md       # 说明文档
├── icons/          # 图标文件
│   ├── icon.png
│   └── icon@2x.png
└── src/           # 插件源码
    ├── index.ts   # 入口文件
    └── components/
        └── MyComponent.vue
```

### 2. plugin.json 配置

```json
{
  "name": "my-plugin",
  "version": "1.0.0",
  "displayName": "我的插件",
  "description": "插件描述",
  "author": "作者名",
  "icon": "icons/icon.png",
  "categories": ["运维工具"],
  "tags": ["工具", "实用"],
  "platforms": ["win32", "darwin", "linux"],
  "main": "dist/index.js",
  "dependencies": {},
  "permissions": ["storage", "network"],
  "api": "1.0.0"
}
```

### 3. 插件类实现

```typescript
import { Plugin } from '@/plugins/types/plugin';

export class MyPlugin implements Plugin {
  public readonly id = 'my-plugin';
  public readonly name = 'my-plugin';
  public readonly version = '1.0.0';
  public readonly displayName = '我的插件';
  public readonly description = '插件描述';
  public readonly author = '作者名';
  public readonly icon = 'icons/icon.png';

  public metadata: PluginMetadata;
  public instance: PluginInstance;

  async activate(): Promise<void> {
    // 激活插件逻辑
  }

  async deactivate(): Promise<void> {
    // 停用插件逻辑
  }
}
```

## API 参考

### PluginManager

```typescript
// 注册插件
await pluginManager.register(plugin);

// 卸载插件
await pluginManager.unregister(pluginId);

// 搜索插件
const { plugins, total } = await pluginManager.searchPlugins(params);

// 获取已启用的插件
const enabledPlugins = pluginManager.getEnabledPlugins();
```

### 事件系统

```typescript
// 监听插件事件
pluginManager.on('pluginLoaded', (plugin) => {
  console.log('插件已加载:', plugin);
});

// 触发事件
pluginManager.emit('customEvent', data);
```

### 配置管理

```typescript
// 获取配置
const config = await configManager.getPluginConfig(pluginId);

// 验证配置
const { valid, errors } = await configManager.validateConfig(pluginId, config);
```

## 插件权限

插件可以请求以下权限：

- `storage` - 访问本地存储
- `network` - 网络访问
- `shell` - 执行 shell 命令
- `read-file` - 读取文件
- `write-file` - 写入文件
- `system-info` - 获取系统信息

## 安全考虑

1. **沙箱隔离** - 插件在隔离环境中运行
2. **权限控制** - 细粒度的权限管理
3. **代码验证** - 插包签名验证（可选）
4. **资源限制** - 限制插件资源使用

## 最佳实践

1. **错误处理** - 始终处理可能出现的错误
2. **资源清理** - 在插件卸载时清理资源
3. **配置验证** - 验证用户输入的配置
4. **日志记录** - 记录重要事件和错误
5. **性能监控** - 监控插件性能影响

## 故障排除

### 常见问题

1. **插件加载失败**
   - 检查 plugin.json 是否正确
   - 确认依赖项已安装

2. **权限被拒绝**
   - 检查插件请求的权限
   - 确认用户已授权

3. **配置保存失败**
   - 检查配置格式
   - 确认存储空间充足

### 调试方法

```typescript
// 开启调试模式
process.env.NODE_ENV = 'development';

// 查看插件日志
console.log('Plugin debug:', data);
```

## 更新日志

### v1.0.0 (2024-01-01)
- 初始版本发布
- 基础插件管理功能
- 配置管理系统
- 插件商店 API