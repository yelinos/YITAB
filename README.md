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

- 环境要求: Node.js >= 20.19, Bun >= 1.3
- 依赖与锁文件统一由 Bun 管理: `bun install --frozen-lockfile`
- 开发调试: `bun run dev`
- 代码检查: `bun run lint`
- 单元测试: `bun run test`
- 完整验证: `bun run check`
- 生产构建: `bun run build`
  - 产物输出到 `dist/`
  - 自动准备扩展包到 `build/chrome/` 与 `build/firefox/`

## 加载扩展

- Chrome/Edge: 打开扩展管理页并启用开发者模式,选择“加载已解压的扩展”,目录为 `build/chrome/`。
- Firefox: 打开 `about:debugging#/runtime/this-firefox`,选择“临时载入附加组件”,加载 `build/firefox/manifest.json`。

更新已加载的扩展时,先在其加载目录对应的源码仓库执行 `bun run build`,再在扩展管理页点击 YITAB 的“重新加载”,最后刷新新标签页。`bun run dev` 的更新仅作用于开发网页,不会更新已加载的扩展。

Git worktree 各自拥有独立的源码和 `build/` 目录。在一个 worktree 修改或构建,不会自动更新另一个目录中的扩展包;排查“修改没有生效”时,应先核对扩展详情中的加载来源。

## 权限与外部服务

- `search`: 调用浏览器默认搜索引擎。
- `bookmarks`: 读取书签树并生成桌面图标。
- `geolocation`: 为天气小组件获取当前位置。
- `storage`: 在浏览器会话内复用天气缓存标记。
- 天气、在线背景和以图搜图会访问清单中声明的第三方服务。
- 书签图标当前会按书签域名请求 Google favicon 服务;不会发送书签完整路径,但会向该服务披露域名。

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
- `dist/` 与 `build/` 为构建产物,不要手动修改或纳入版本控制

## 设计文档

- `project-design/ARCHITECTURE.md`
- `project-design/MODULE_DESIGN.md`
