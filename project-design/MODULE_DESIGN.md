# 模块设计

## 入口与应用壳(`src/index.jsx`, `src/App.jsx`, `src/ErrorBoundary.jsx`)

- 模块职责:
  - 设置页面语言与启动配置,统一渲染入口。
  - 负责核心功能模块的懒加载与展示顺序。
  - 捕获渲染错误并提供降级提示。
- 输入输出:
  - 输入: localStorage 配置、运行时环境(`window`, `document`)。
  - 输出: 渲染后的新标签页 UI。
- 对外接口:
  - 默认导出 `App` 组件。
- 依赖关系:
  - `utils/settings`、`utils/eventbus`、各功能模块组件。

## 设置系统(`src/utils/settings/`)

- 模块职责:
  - 读取与写入 localStorage 中的用户设置。
  - 将设置应用到 DOM class 与 CSS 变量。
  - 支持导入/导出设置与默认设置初始化。
- 输入输出:
  - 输入: localStorage 中的配置值、默认配置 JSON。
  - 输出: DOM 上的样式状态、主题与动画开关。
- 对外接口:
  - `applyBootSettings`, `loadSettings`, `applyAnimationSettings`.
  - `setDefaultSettings`, `importSettings`, `exportSettings`.
- 依赖关系:
  - `src/utils/settings/*.js` 与 `src/utils/data/*.json`.

## 事件总线(`src/utils/eventbus.js`)

- 模块职责:
  - 以 CustomEvent 封装跨模块事件通知。
  - 提供缓冲触发机制,避免高频事件阻塞 UI。
- 输入输出:
  - 输入: 事件名与负载数据。
  - 输出: 事件广播与监听回调调用。
- 对外接口:
  - `on`, `off`, `once`, `emit`, `emitBuffered` 等静态方法。
- 依赖关系:
  - DOM `document` 事件系统。

## 搜索模块(`src/features/search/`)

- 模块职责:
  - 渲染搜索栏 UI 与模式切换(网页/图片/翻译)。
  - 管理搜索引擎配置、尺寸、位置与样式设置。
  - 支持图片上传与搜索引擎下拉。
- 输入输出:
  - 输入: localStorage 设置、搜索引擎定义(`search_engines.json`)。
  - 输出: 搜索跳转或通过后台脚本调用浏览器搜索 API。
- 对外通信:
  - 选择“浏览器默认”时,前端发送 `{ type: 'search', query, openInNewTab }` 给后台脚本,由后台调用浏览器默认搜索引擎。
- 关键组件/Hook:
  - `Search.jsx`、`useSearchLayout`、`useSearchEngines`、`useSearchStyle`。

## 背景模块(`src/features/background/`)

- 模块职责:
  - 管理背景来源(本地图片、在线图片、纯色、渐变、视频)。
  - 统一渲染背景与滤镜效果。
  - 纯色背景设置使用卡片式模式选择,并为色相/透明度提供文字标注。
- 输入输出:
  - 输入: localStorage 中的背景设置、离线图片列表。
  - 输出: 背景 DOM 与滤镜样式。
- 关键组件/Hook:
  - `Background.jsx`、`useBackgroundState`、`useBackgroundLoader`。

### 在线背景方案（仅 Bing）

- 目标与约束:
  - 在线背景只保留 Bing 图源，不再提供多图源切换。
  - 不再执行本地模型分类、最低分辨率筛选或图源关键词映射。
- 数据获取与展示:
  - `onlineBackgroundSources.js` 仅负责拉取 Bing feed 并转换为统一候选结构:
    - `id`、`provider`、`url`、`thumbUrl`、`credit`、`sourceUrl`。
  - `onlineBackground.js` 负责预览列表与随机背景选择，并维护 `onlineBackgroundBuffer` 作为 3 张缓冲。
- 设置交互:
  - `Online.jsx` 仅展示固定图源 `Bing` 和预览刷新按钮。
  - 不再写入 `backgroundOnlineProvider`、`backgroundOnlineStyle`、`backgroundOnlineMinResolution` 等设置项。
- 关键风险与回退:
  - 扩展运行时仍需在 `manifest/*` 的 `host_permissions` 中放行 Bing feed 与图片直链域名，否则图片请求会被浏览器拦截。
  - 如果 Bing feed 拉取失败，在线背景返回空结果，由上层决定是否回退到现有背景。
- 相关文件:
  - `src/features/background/api/onlineBackgroundSources.js`
  - `src/features/background/api/onlineBackground.js`
  - `src/features/background/options/Online.jsx`

## 图标模块(`src/features/icons/`)

- 模块职责:
  - 获取浏览器书签并生成桌面图标。
  - 计算图标网格布局与拖拽编辑。
  - 避免与搜索/小组件区域重叠。
- 输入输出:
  - 输入: localStorage 布局设置、后台脚本书签数据。
  - 输出: 图标网格与点击跳转行为。
- 关键组件/Hook:
  - `Icons.jsx`、`useIconsBookmarks`、`useIconsLayout`。

## 小组件模块(`src/features/widgets/`)

- 模块职责:
  - 提供时间与天气小组件。
  - 天气小组件使用浏览器定位与 IP 定位,并通过 Open-Meteo/OSM 反查区级位置。
  - 国内优先 CMA 模型,失败回退 Open-Meteo。
  - 城市搜索使用 Open-Meteo + Nominatim 双源检索,并对中文地名做补搜与排序去重。
  - 天气数据在当前浏览器会话内缓存,避免重复请求。
  - 主页时间/天气小组件按尺寸自动切换 `compact`/`medium`/`large` 内容布局,保证不同预设大小下的信息层级不同; 时间小组件额外支持 `信息卡片 / 时钟` 两种样式,其中时钟样式不区分长形/方形,统一使用独立的 5 档方形尺寸。
  - 小组件不再支持自由缩放,仅允许拖拽移动; 尺寸由预设控制。
  - 设置面板为时间/天气小组件分别提供图形化的方形/长形选择、5 档文字大小预设(`XS/S/M/L/XL`)以及独立透明度滑杆; 时间小组件在时钟样式下隐藏长形/方形选择,仅保留 5 档尺寸与透明度控制。当前 5 档映射再次整体缩小一档,最小夹值同步下调,让两个小组件整体占位更轻。
  - 小组件浅蓝底板由外层卡片负责整块铺满,不再依赖内部内容区高度; 时间小组件在 `XS + 长形` 下固定切为纯时间单行布局,避免裁剪。
  - 提供天气详情面板,支持自动定位与固定城市两种模式,并可手动切换城市或回到自动定位。
  - 负责小组件布局、拖拽与尺寸保存。
- 输入输出:
  - 输入: localStorage 小组件开关与布局/预设配置、`weatherManualLocation`/`weatherLocationMode` 位置记录、天气缓存(含会话标记)、定位与天气 API。
  - 输出: 小组件渲染与布局状态、天气详情浮层。
- 关键组件/Hook:
  - `DesktopWidgets.jsx`、`TimeWidget.jsx`、`WeatherWidget.jsx`、`WeatherDetailPanel.jsx`。
  - `api/weatherService.js` 负责定位解析与天气数据获取,`api/weatherLocationSearch.js` 负责双源城市搜索与结果归一化。
  - `api/weatherVisuals.js` 负责天气图标与文案映射,`weatherDetail.scss` 负责详情面板样式。

## 设置界面(`src/features/settings/`, `src/features/misc/`)

- 模块职责:
  - 提供设置入口与弹窗主体。
  - 组织各类设置分区(外观、背景、搜索、图标、小组件等)。
  - 侧边栏切换通过内容容器滚动定位,避免跳转到底部。
  - 导航点击会先触发完整渲染并记录分区高度,再计算滚动位置,避免懒渲染导致定位偏移与跳动。
- 输入输出:
  - 输入: localStorage 当前配置。
  - 输出: 新配置写入与刷新事件通知。
- 关键组件:
  - `SettingsLauncher.jsx`、`ToastHost.jsx`、`MainModal`。

## 共享组件(`src/components/`)

- 模块职责:
  - 提供统一的表单控件、弹窗、提示与布局组件。
  - 供各功能模块复用,避免重复实现。
- 关键组件:
  - `components/Layout/Settings` 提供 `Header` 与 `Item(Row/Content/Action)` 作为设置页面的布局骨架。

## 国际化与文案(`src/i18n/`, `src/lib/translations.js`, `manifest/_locales/`)

- 模块职责:
  - 管理多语言文案与语言切换。
  - 提供统一的文案读取接口供 UI 使用。

## 配置与数据(`src/config/`, `src/utils/data/`)

- 模块职责:
  - 存放默认设置、常量与配置数据。
  - 为设置加载与 UI 渲染提供基础数据。
