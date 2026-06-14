# YITAB

面向现代浏览器的新标签页扩展,提供搜索、背景、图标与小组件等可配置功能。

## 主要功能

- 多模式搜索(网页/图片/翻译)与可切换搜索引擎
- 背景管理(纯色/渐变/图片/视频/在线背景)
- 书签图标与网格布局,支持避免与搜索区域重叠
- 桌面小组件(时间/天气)与可拖拽布局
- 丰富的设置面板与样式预设
- 内置多语言文案与本地化支持

## 开发与构建

- 环境要求: Node.js >= 20, Bun >= 1.3
- 安装依赖: `bun install`
- 开发调试: `bun run dev`
- 生产构建: `bun run build`
  - 产物输出到 `dist/`
  - 自动准备扩展包到 `build/chrome/` 与 `build/firefox/`

## 目录结构

- `src/app/` 应用壳与错误边界
- `src/features/` 核心功能模块(搜索、背景、图标、小组件、设置)
- `src/components/` 共享 UI 组件
- `src/config/` 常量、外部 URL 与项目配置
- `src/utils/` 设置、事件、storage 封装、日志与通用工具
- `src/scss/` 全局样式与变量
- `manifest/` 扩展清单与后台脚本
- `public/` 静态资源(图标、离线图片)
- `project-design/` 架构、模块设计文档与设计参考图
- `work-requirements/` 任务清单与工作日志
- `dist/` 与 `build/` 为构建产物,不要手动修改

## 设计文档

- `project-design/ARCHITECTURE.md`
- `project-design/MODULE_DESIGN.md`
