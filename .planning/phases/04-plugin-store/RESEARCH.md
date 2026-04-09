# 阶段 04 研究报告 - 插件商店

## 技术调研

### 1. 插件系统架构设计

#### 插件格式规范
```
plugin.zip
├── plugin.json    # 插件配置文件
├── README.md      # 插件说明文档
├── icons/         # 插件图标
│   ├── icon.png  # 32x32
│   └── icon@2x.png # 64x64
├── src/          # 插件源码
│   ├── index.ts  # 插件入口
│   └── components/ # 插件组件
└── dist/         # 编译后代码
```

#### plugin.json 配置文件结构
```json
{
  "name": "plugin-name",
  "version": "1.0.0",
  "displayName": "插件显示名称",
  "description": "插件描述",
  "author": "作者",
  "homepage": "插件主页",
  "repository": "代码仓库",
  "license": "MIT",
  "icon": "icons/icon.png",
  "categories": ["运维工具", "监控"],
  "tags": ["监控", "告警"],
  "platforms": ["win32", "darwin", "linux"],
  "main": "dist/index.js",
  "dependencies": {
    "lodash": "^4.17.21"
  },
  "permissions": ["storage", "network"],
  "api": "1.0.0"
}
```

### 2. 插件通信机制

#### 主进程到渲染进程
- 使用 IPC 通信
- 插件通过预加载脚本访问主进程 API
- 限制插件访问敏感 API

#### 插件间通信
- 事件总线机制
- 插件注册中心
- 依赖注入系统

### 3. 安全考虑

#### 插件沙箱
- 插件代码在独立的 Electron 上下文中运行
- 限制 Node.js 模块访问
- 验证插件签名（可选）

#### 权限控制
- 细粒度权限系统
- 用户授权确认
- 最小权限原则

### 4. 状态管理

#### 插件状态
- `installed` - 已安装
- `enabled` - 已启用
- `disabled` - 已禁用
- `outdated` - 有新版本
- `error` - 错误状态

#### 插件生命周期
- 安装 → 启动 → 运行 → 停止 → 卸载

### 5. 实现方案对比

| 方案 | 优点 | 缺点 |
|------|------|------|
| 独立进程 | 高安全性，隔离性好 | 资源消耗大，通信复杂 |
| 集成进程 | 性能好，通信简单 | 安全风险相对较高 |
| Web 插件 | 跨平台，易于分发 | 功能受限，性能较差 |

**推荐方案**: 集成进程 + 严格的权限控制

## 前端界面设计

### 1. 插件商店主页
- 顶部搜索栏
- 分类导航
- 推荐插件展示
- 最新插件列表
- 热门插件排行

### 2. 插件详情页
- 插件基本信息
- 版本历史
- 安装量统计
- 用户评价
- 安装按钮
- 配置选项

### 3. 已安装插件管理
- 已安装列表
- 启用/禁用开关
- 更新提示
- 卸载确认
- 插件配置

### 4. 上传插件页面
- 拖拽上传
- 表单填写
- 预览确认
- 提交审核

## 数据库设计建议

### 插件表 (plugins)
```sql
CREATE TABLE plugins (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  version VARCHAR(50) NOT NULL,
  display_name VARCHAR(255),
  description TEXT,
  author VARCHAR(255),
  homepage VARCHAR(500),
  repository VARCHAR(500),
  license VARCHAR(100),
  icon VARCHAR(500),
  categories JSON,
  tags JSON,
  platforms JSON,
  main VARCHAR(255),
  dependencies JSON,
  permissions JSON,
  api_version VARCHAR(20),
  published_at TIMESTAMP,
  updated_at TIMESTAMP,
  downloads INT DEFAULT 0,
  rating DECIMAL(3,2) DEFAULT 0.00,
  rating_count INT DEFAULT 0,
  status ENUM('pending', 'approved', 'rejected', 'draft') DEFAULT 'draft'
);
```

### 用户插件表 (user_plugins)
```sql
CREATE TABLE user_plugins (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  plugin_id VARCHAR(36) NOT NULL,
  version VARCHAR(50) NOT NULL,
  status ENUM('installed', 'enabled', 'disabled', 'uninstalled') DEFAULT 'installed',
  config JSON,
  installed_at TIMESTAMP,
  updated_at TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (plugin_id) REFERENCES plugins(id)
);
```

### 插件版本表 (plugin_versions)
```sql
CREATE TABLE plugin_versions (
  id VARCHAR(36) PRIMARY KEY,
  plugin_id VARCHAR(36) NOT NULL,
  version VARCHAR(50) NOT NULL,
  changelog TEXT,
  download_url VARCHAR(500),
  file_size INT,
  checksum VARCHAR(64),
  created_at TIMESTAMP,
  FOREIGN KEY (plugin_id) REFERENCES plugins(id)
);
```

## 后端 API 设计

### 插件管理 API
```
GET    /api/plugins                  # 获取插件列表
GET    /api/plugins/:id            # 获取插件详情
POST   /api/plugins                 # 上传插件
PUT    /api/plugins/:id             # 更新插件信息
DELETE /api/plugins/:id             # 删除插件
GET    /api/plugins/search          # 搜索插件
```

### 用户插件 API
```
POST   /api/user/plugins/install    # 安装插件
PUT    /api/user/plugins/:id       # 启用/禁用插件
DELETE /api/user/plugins/:id       # 卸载插件
GET    /api/user/plugins           # 获取用户插件列表
```

### 插件下载 API
```
GET    /api/plugins/:id/download    # 下载插件包
```

## 实现计划

### 阶段 1：基础架构
1. 设计插件数据模型
2. 创建插件加载器
3. 实现基础 IPC 通信
4. 插件沙箱环境搭建

### 阶段 2：核心功能
1. 插件上传功能
2. 插件列表展示
3. 插件安装/卸载
4. 插件启用/禁用

### 阶段 3：商店功能
1. 搜索和筛选
2. 插件详情页
3. 插件管理面板
4. 版本管理

### 阶段 4：高级功能
1. 插件配置管理
2. 插件更新检测
3. 插件依赖处理
4. 性能优化