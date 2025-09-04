# 快速运维 - Electron桌面应用

本项目已集成Electron，可以同时支持Web端和桌面端应用。

## 🚀 快速开始

### 开发环境

1. **启动Web开发服务器**
```bash
yarn dev
```

2. **启动Electron开发环境**
```bash
yarn electron:dev
```

3. **仅启动Electron（需要先启动Web服务器）**
```bash
yarn electron
```

### 生产环境打包

1. **打包所有平台**
```bash
yarn electron:build
```

2. **打包Windows版本**
```bash
yarn electron:build:win
```

3. **打包macOS版本**
```bash
yarn electron:build:mac
```

4. **打包Linux版本**
```bash
yarn electron:build:linux
```

## 📁 项目结构

```
├── electron/                 # Electron相关文件
│   ├── main.js              # 主进程文件
│   └── preload.js           # 预加载脚本
├── scripts/                 # 构建脚本
│   └── electron-dev.js      # 开发环境启动脚本
├── public/
│   └── logo.jpg             # 应用图标
└── dist-electron/           # 打包输出目录
```

## ⚙️ 配置说明

### 应用配置
- **应用名称**: 快速运维
- **应用ID**: com.fastops.desktop
- **图标**: public/logo.jpg
- **开发端口**: 5173

### 支持的平台
- **Windows**: NSIS安装包 (.exe)
- **macOS**: DMG镜像 (.dmg)
- **Linux**: AppImage (.AppImage) 和 DEB包 (.deb)

## 🔧 开发说明

### 环境变量
- `IS_ELECTRON`: 标识是否在Electron环境中运行
- `NODE_ENV`: 环境模式 (development/production)

### 主要特性
- ✅ 支持热重载开发
- ✅ 自动更新检测
- ✅ 原生菜单栏
- ✅ 窗口状态管理
- ✅ 安全的渲染进程
- ✅ 跨平台支持

### 安全配置
- 禁用Node.js集成
- 启用上下文隔离
- 禁用远程模块
- 启用Web安全

## 🐛 常见问题

### 1. 开发环境启动失败
确保端口5173没有被占用，或修改vite.config.ts中的端口配置。

### 2. 打包失败
检查是否安装了所有依赖：
```bash
yarn install
```

### 3. 图标显示异常
确保public/logo.jpg文件存在且格式正确。

### 4. 菜单显示问题
在macOS上，应用菜单会自动适配系统风格。

## 📦 打包输出

打包完成后，可执行文件将输出到 `dist-electron/` 目录：

- **Windows**: `快速运维 Setup 1.0.0.exe`
- **macOS**: `快速运维-1.0.0.dmg`
- **Linux**: `快速运维-1.0.0.AppImage` 和 `快速运维_1.0.0_amd64.deb`

## 🔄 Web端兼容性

项目完全兼容Web端部署，Electron相关代码不会影响Web端功能：

- Web端构建: `yarn build`
- Web端预览: `yarn preview`
- 部署方式: 将dist目录部署到Web服务器

## 📝 更新日志

### v1.0.0
- ✅ 集成Electron支持
- ✅ 添加桌面端打包配置
- ✅ 实现跨平台兼容
- ✅ 保持Web端完整功能
