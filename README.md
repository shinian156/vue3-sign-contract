# Vue3 电子签合同项目

## 项目概述

本项目是一个电子文档签署系统，支持 PDF 和 Word 文档的拖拽上传、内容编辑和盖章功能。采用 Vue3 + Vite 技术栈实现。

## 功能特性

### 新增功能
- 📁 **文件拖拽上传**：支持 PDF 和 Word 文档拖拽上传
- 📄 **PDF 查看签署**：PDF 文档渲染、盖章、文本编辑
- 📝 **Word 查看签署**：Word 文档转换、编辑、盖章
- ✏️ **内容编辑**：支持在文档中添加和编辑文本内容
- 🎯 **拖拽盖章**：印章可拖拽到文档任意位置
- 🖼️ **自定义印章**：支持拖拽图片作为印章
- 💾 **导出功能**：导出签署后的文档为图片格式

### 原有功能
- 📝 **手写签名**：支持鼠标和触屏设备上手写签名
- 🔴 **电子印章**：支持多种印章类型（合同专用章、财务章、公章）
- 🎯 **拖拽定位**：印章可自由拖拽到任意位置
- 📄 **合同预览**：完整的合同模板展示
- 💰 **金额转换**：数字金额自动转换为大写中文

## 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| Vue | ^3.4.21 | 核心框架 |
| Vite | ^5.2.0 | 构建工具 |
| Pinia | ^2.1.7 | 状态管理 |
| html2canvas | ^1.4.1 | 文档导出 |
| pdfjs-dist | ^3.11.174 | PDF 渲染 |
| mammoth | ^1.7.2 | Word 转换 |

## 项目结构

```
vue3-sign-contract/
├── .claude/                 # Claude Code 配置
│   ├── commands/           # 自定义命令
│   ├── hooks/              # Git hooks
│   ├── rules/              # 代码规范
│   ├── skills/             # 项目技能
│   └── settings.json       # 全局设置
├── public/                 # 静态资源
├── src/
│   ├── App.vue            # 主应用组件
│   └── main.js            # 入口文件
├── index.html             # HTML 模板
├── package.json           # 依赖配置
└── vite.config.js         # Vite 配置
```

## 开发流程

### 1. 环境准备

```bash
# 克隆项目
git clone <repository-url>
cd vue3-sign-contract

# 安装依赖
npm install
```

### 2. 开发模式

```bash
# 启动开发服务器
npm run dev
```

访问 http://localhost:3000 查看效果。

### 3. 构建生产版本

```bash
# 构建
npm run build

# 预览构建结果
npm run preview
```

## Everything Claude Code 集成

### 什么是 Everything Claude Code？

Everything Claude Code 是由 Anthropic 黑客松冠军 Affaan Mustafa 创建的 Claude Code 配置合集，包含：
- 13+ 专业 Agent
- 40+ Skills
- 自定义 Commands
- 代码规范 Rules
- Git Hooks
- MCP 集成

### 本项目配置

本项目已集成以下 Claude Code 配置：

| 配置项 | 说明 |
|--------|------|
| settings.json | 全局设置，包含中文提示 |
| commands/dev.md | 启动开发服务器命令 |
| commands/build.md | 构建生产版本命令 |
| skills/electronic-signature.md | 电子签项目技能 |
| rules/vue3-code-style.md | Vue3 代码规范 |
| hooks/pre-commit | 提交前检查 |

### 使用方式

在 Claude Code 中可以直接使用自定义命令：

```
/dev     # 启动开发服务器
/build   # 构建项目
```

## 电子签核心实现

### 1. 手写签名 (Canvas)

```javascript
// 使用 Canvas API 实现手写签名
const startDraw = (e) => {
  isDrawing = true
  const rect = canvas.getBoundingClientRect()
  lastX = e.clientX - rect.left
  lastY = e.clientY - rect.top
}

const drawing = (e) => {
  if (!isDrawing) return
  ctx.beginPath()
  ctx.moveTo(lastX, lastY)
  ctx.lineTo(x, y)
  ctx.stroke()
  lastX = x
  lastY = y
}
```

### 2. 印章拖拽

```javascript
// 鼠标事件实现拖拽
const startDrag = (e, type, index) => {
  dragType.value = type
  dragIndex = index
  offsetX = e.clientX - rect.left
  offsetY = e.clientY - rect.top
  document.addEventListener('mousemove', onDrag)
  document.addEventListener('mouseup', stopDrag)
}
```

### 3. 合同导出

```javascript
// 使用 html2canvas 导出
import html2canvas from 'html2canvas'

const exportContract = async () => {
  const canvas = await html2canvas(element, { scale: 2 })
  const link = document.createElement('a')
  link.download = '合同.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
}
```

## 快速开始

### 安装依赖
```bash
npm install
```

### 启动开发服务器
```bash
npm run dev
```

访问 http://localhost:3000 查看效果。

### 构建生产版本
```bash
npm run build
```

## 使用说明

详细使用说明请参考 [使用指南.md](./使用指南.md)

### 主要功能
1. **文件上传**：拖拽 PDF 或 Word 文件到页面任意位置
2. **内容编辑**：
   - PDF：点击"添加文本"按钮，双击文本编辑
   - Word：直接点击段落编辑
3. **盖章**：
   - 点击"添加印章"按钮添加印章
   - 拖拽印章到任意位置
   - 拖拽图片作为自定义印章
4. **导出**：点击"导出"按钮保存为图片

## 项目结构

```
vue3-sign-contract/
├── public/                    # 静态资源
├── src/
│   ├── components/            # 组件
│   │   ├── FileUpload.vue    # 文件拖拽上传
│   │   ├── PdfViewer.vue     # PDF 查看器
│   │   └── WordViewer.vue    # Word 查看器
│   ├── App.vue               # 主应用
│   └── main.js               # 入口文件
├── index.html                # HTML 模板
├── package.json              # 依赖配置
├── 使用指南.md               # 详细使用说明
└── vite.config.js            # Vite 配置
```

## 常见问题

**Q: 签名不显示？**
A: 检查 Canvas 是否正确初始化，ctx 是否可用。

**Q: 印章无法拖拽？**
A: 检查事件监听是否正确绑定，注意阻止默认事件。

**Q: 导出图片模糊？**
A: 调整 html2canvas 的 scale 参数，建议使用 2。

## 许可证

MIT License
