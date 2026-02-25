# ClipMind

<div align="center">
  <img src="./resources/icon.png" width="128" height="128" alt="ClipMind Logo" />
  
  <h3>专业的剪贴板管理工具，让工作更高效</h3>
  <p>基于 Electron + Vue 3 + TypeScript 构建的现代化桌面应用</p>

  [![Build Status](https://img.shields.io/github/actions/workflow/status/Siborne/ClipMind/build.yml?style=flat-square)](https://github.com/Siborne/ClipMind/actions)
  [![Version](https://img.shields.io/github/v/release/Siborne/ClipMind?style=flat-square)](https://github.com/Siborne/ClipMind/releases)
  [![License](https://img.shields.io/github/license/Siborne/ClipMind?style=flat-square)](./LICENSE)
  [![Downloads](https://img.shields.io/github/downloads/Siborne/ClipMind/total?style=flat-square)](https://github.com/Siborne/ClipMind/releases)
</div>

---

## 📖 项目简介

ClipMind 是一款轻量级、高性能的跨平台剪贴板管理工具。它能够自动记录您的剪贴板历史，支持文本、图片等多种格式，并提供强大的搜索、置顶、编辑功能，帮助您轻松找回历史记录，提升工作效率。

## ✨ 主要特性

- **跨平台支持**: 完美运行于 Windows, macOS 和 Linux。
- **多格式记录**: 支持文本、图片等多种剪贴板内容的自动捕获。
- **智能搜索**: 快速检索历史记录，支持关键词匹配。
- **便捷操作**: 一键复制、置顶常用条目、快速清除历史。
- **隐私安全**: 所有数据仅存储在本地，不上传云端，保障您的隐私安全。
- **现代化 UI**: 简洁美观的界面设计，支持深色模式。
- **快捷键支持**: 全局快捷键快速唤出（默认 `Cmd/Ctrl + Shift + V`）。

## 📸 演示截图

<div align="center">
  <!-- 请替换为实际的演示截图或 GIF -->
  <img src="https://via.placeholder.com/800x450?text=ClipMind+Demo" alt="ClipMind Screenshot" />
</div>

## 🚀 快速开始

### 安装

您可以从 [Releases](https://github.com/Siborne/ClipMind/releases) 页面下载适合您操作系统的最新版本安装包。

### 开发环境搭建

如果您想参与开发或自行构建，请按照以下步骤操作：

#### 前置要求

- Node.js (建议 v18+)
- npm (建议 v9+)

#### 步骤

1. **克隆仓库**

```bash
git clone https://github.com/Siborne/ClipMind.git
cd ClipMind
```

2. **安装依赖**

```bash
npm install
```

3. **启动开发服务器**

```bash
npm run dev
```

4. **构建生产版本**

```bash
# Windows
npm run build:win

# macOS
npm run build:mac

# Linux
npm run build:linux
```

## 🛠️ 技术栈

- **Electron**: 跨平台桌面应用框架
- **Vue 3**: 渐进式 JavaScript 框架
- **TypeScript**: 类型安全的 JavaScript 超集
- **Vite**: 下一代前端构建工具
- **Better-SQLite3**: 高性能的 SQLite 数据库驱动
- **Electron-Builder**: 强大的应用打包工具

## ❓ 常见问题 (FAQ)

### Q: 为什么无法粘贴图片？
A: 请确保您复制的是图片数据而不是图片文件。目前 ClipMind 主要支持直接复制的图片内容。

### Q: 快捷键冲突怎么办？
A: 您可以在设置页面自定义唤出快捷键，避免与其他软件冲突。

### Q: 数据存储在哪里？
A: 所有数据存储在本地 SQLite 数据库中，Windows 路径通常为 `%APPDATA%/clipmind/data/clipboard.db`。

## 📝 许可证

本项目基于 [MIT 许可证](./LICENSE) 开源。

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

1. Fork 本仓库
2. 创建您的特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交您的更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📅 更新日志

### v1.0.0 (2024-03-20)
- 🎉 首次发布
- ✨ 基础剪贴板历史记录功能
- 🔍 支持搜索和筛选
- 📌 支持置顶和删除条目
- 🌓 支持深色模式
