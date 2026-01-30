# 架构设计

## 系统概述

YITAB 是一个浏览器新标签页扩展,通过替换浏览器的 new tab 页面提供可定制的搜索、背景、书签图标、小组件与设置面板。运行时完全基于前端静态资源,不依赖服务器,用户配置存储在浏览器本地。

## 技术栈

- Vite 7 + React 19: 前端构建与 UI 渲染
- Bun/Node: 依赖安装与开发构建
- SCSS: 组件与模块样式管理
- 浏览器扩展 Manifest v3: Chrome/Edge/Firefox 打包规范
- localStorage: 持久化用户设置与天气会话缓存
- chrome.storage.session/sessionStorage: 天气会话标记,用于浏览器关闭后清理缓存
- CustomEvent + DOM 监听: 轻量事件总线通知 UI 刷新
- i18n: `src/i18n/` 与 `manifest/_locales/` 提供文案本地化
- Transformers.js(@xenova/transformers): 在线背景本地模型分类推理(模型与 ONNX wasm 资源随包发布)
- 浏览器 Geolocation + IP 定位: 天气定位与区级反查

## 项目结构

- `src/`: 业务代码
  - `App.jsx`/`index.jsx`: 入口与应用壳
  - `features/`: 核心功能模块(搜索/背景/图标/小组件/设置), 其中 `features/widgets/api/` 负责天气数据与定位解析, `features/widgets/weatherDetail.scss` 提供详情面板样式
  - `components/`: 共享 UI 组件(表单、弹窗、布局)
  - `utils/`: 工具与设置加载逻辑(事件总线、设置读写)
  - `config/`: 全局配置与运行参数
  - `i18n/` 与 `lib/`: 多语言与文案封装
  - `scss/`: 全局样式与变量
- `manifest/`: 浏览器扩展清单与后台脚本
- `scripts/`: 构建前资源准备脚本(在线背景模型与 wasm 预下载)
- `public/`: 静态资源(离线图片、图标与本地模型资源,包含 `models/` 与 `onnx/`)
- `dist/`: Vite 构建产物
- `build/`: 浏览器扩展打包产物
- `project-design/`: 架构与模块设计文档
- `work-requirements/`: 任务清单与工作日志

## 运行时架构

- 入口 `src/index.jsx` 设置页面语言,执行启动设置,并渲染 `App`。
- `App` 负责懒加载核心功能模块(背景、图标、小组件)并挂载设置入口。
- 设置系统从 localStorage 读取配置,应用到 CSS 变量与 DOM class。
- 事件总线 `src/utils/eventbus.js` 用于通知组件重新加载配置。
- 后台脚本 `manifest/background.js` 负责浏览器搜索与书签树读取。

## 核心模块

- **搜索模块**: 搜索栏 UI、搜索引擎与布局管理。
- **背景模块**: 背景图片/颜色/视频加载与渲染,在线背景使用本地模型分类与分辨率过滤。
- **图标模块**: 书签图标获取、布局计算与渲染。
- **小组件模块**: 时间/天气展示与拖拽布局,包含天气详情面板、区级定位与数据源切换逻辑。
- **设置模块**: 设置面板与配置写入。
- **共享组件**: 统一的表单控件、弹窗与布局部件。
- **工具与配置**: 事件总线、设置加载、常量与变量配置。

## 模块关系

- 设置面板写入 localStorage 后,通过 EventBus 触发 `refresh` 事件。
- 各功能模块监听 `refresh` 后重新读取设置并更新 UI。
- 搜索与图标模块通过后台脚本访问浏览器原生搜索/书签 API。
- 背景与动画模块统一使用 CSS 变量与 class 来控制样式。

## 数据流与控制流

1. 页面加载 -> `applyBootSettings` 应用主题/缩放等启动设置。
2. `App` 渲染并挂载各功能模块。
3. 用户在设置面板修改选项 -> localStorage 写入。
4. EventBus 广播刷新事件 -> 模块重新读取设置并更新。
5. 搜索/书签请求通过后台脚本调用浏览器 API。
6. 天气小组件使用会话缓存避免重复请求,仅在浏览器关闭后清理。
7. 天气小组件优先使用浏览器定位,失败则使用 IP 定位,并通过 Open-Meteo/OSM 反查区级位置。
8. 国内优先 CMA 模型数据,失败后回退 Open-Meteo,详情页支持城市切换。
9. 在线背景候选图片在前端完成本地分类与最低分辨率筛选后展示。

## 构建与打包

- `vite build` 生成 `dist/` 静态资源。
- `vite.config.mjs` 内置 `prepareBuilds` 插件,将产物复制到:
  - `build/chrome/` (包含 `manifest/chrome.json` 与本地化文案)
  - `build/firefox/` (包含 `manifest/firefox.json`)
- 构建前通过脚本预下载在线背景模型与 wasm 文件,再由 `vite build` 打包进 `dist/`。
- 预下载脚本支持超时与重试,并允许通过 `ONLINE_BACKGROUND_MODEL_ASSET_BASE_URL` 或 `HF_ENDPOINT`/`HUGGING_FACE_ENDPOINT` 切换下载源,也可通过 `ONLINE_BACKGROUND_MODEL_DOWNLOAD_*` 环境变量调整超时与重试策略。若网络需要代理,脚本会通过 `undici` 的 ProxyAgent 读取 `HTTPS_PROXY`/`HTTP_PROXY` 让下载走代理;必要时可设置 `ONLINE_BACKGROUND_MODEL_FORCE_IPV4=true` 强制 IPv4 优先解析。
- `public/` 静态资源会自动合并进 `dist/` 并进入扩展包。

## 约束与规范

- 样式文件按模块拆分,避免单文件过长。
- `dist/` 与 `build/` 为构建产物,不要手动修改。
- `build/` 已加入 `.gitignore`,默认不纳入版本控制。
