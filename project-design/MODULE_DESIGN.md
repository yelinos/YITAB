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

### 在线背景分类与筛选方案（本地模型）

- 目标与约束:
  - 允许当前所有图源(Bing/Unsplash/360/国内),但分类结果完全由本地模型产出,不依赖图源标签。
  - 用户可选择“最低分辨率”门槛,低于阈值的图片直接剔除。
  - 无自建服务器,所有分类与筛选在浏览器本地完成。
- 配置与设置键:
  - `backgroundOnlineProvider`: 当前图源。
  - `backgroundOnlineStyle`: 分类选择(风景/动漫/动物/游戏/人物/汽车)。
  - `backgroundOnlineMinResolution`: 最低分辨率阈值。
- 图源候选适配:
  - `onlineBackgroundSources.js` 将不同图源转换为统一候选结构:
    - `id`、`provider`、`url`、`thumbUrl`、`width`、`height`、`sourceUrl`。
  - 图源标签只用于“候选检索”,最终分类以本地模型结果为准。
- 本地模型分类:
  - `onlineBackgroundLocalClassifier.js` 采用零样本图像分类模型在浏览器内推理。
  - 模型输入为候选图片 URL,输出分类置信度,以目标标签最高分作为匹配分数进行过滤。
  - 模型文件构建前下载至 `public/models/` 并随包发布,运行时仅加载本地资源。
  - 运行时强制 wasm 单线程(`numThreads=1`)以避免扩展页缺少跨域隔离导致的 backend 初始化失败。
  - 预下载脚本支持超时与重试,可通过环境变量切换下载源与调整策略,详见 `scripts/OnlineBackgroundModelAssetDownloader.mjs`。若网络需要代理,脚本会通过 `undici` 的 ProxyAgent 读取 `HTTPS_PROXY`/`HTTP_PROXY` 让下载走代理;必要时可设置 `ONLINE_BACKGROUND_MODEL_FORCE_IPV4=true` 强制 IPv4 优先解析。
  - ONNX wasm 文件从 `public/onnx/` 加载,避免运行时依赖 CDN。
- 质量筛选与排序:
  - 最低分辨率: 使用短边阈值过滤。
  - 横屏比例: 过滤过窄或过高的图片。
  - 排序优先: 分辨率面积 + 目标标签匹配分数。
- 预览与设置交互:
  - `Online.jsx` 使用统一的 Dropdown UI 展示最低分辨率选项。
  - 预览列表仅展示通过分类与分辨率筛选的结果。
- 缓存与去重:
  - `onlineBackgroundBuffer` 保持 3 张缓冲,后台预热下一批。
  - `onlineBackgroundClassificationCache` 记录分类结果,减少重复推理。
- 关键风险与回退:
  - 分类需要读取图片像素,图源必须支持 CORS。
  - 默认阈值无结果时自动降低分数阈值再次筛选,仍为空则返回空列表,由上层决定回退策略。
  - 扩展运行时需在 `manifest/*` 的 `host_permissions` 中放行图源域名(包含 `img.peapix.com` 等图片直链域名),否则候选图片请求会被浏览器拦截。
  - 本地模型推理依赖 ONNX wasm,扩展页 CSP 需要允许 `'wasm-unsafe-eval'`,否则模型会被阻止加载。
- 相关文件:
  - `scripts/OnlineBackgroundModelAssetDownloader.mjs`
  - `src/features/background/api/onlineBackgroundCategoryCatalog.js`
  - `src/features/background/api/onlineBackgroundSources.js`
  - `src/features/background/api/onlineBackgroundLocalClassifier.js`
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
  - 天气数据在当前浏览器会话内缓存,避免重复请求。
  - 提供天气详情面板,支持手动切换城市与回到当前定位。
  - 负责小组件布局、拖拽与尺寸保存。
- 输入输出:
  - 输入: localStorage 小组件开关与布局配置、`weatherManualLocation` 位置记录、天气缓存(含会话标记)、定位与天气 API。
  - 输出: 小组件渲染与布局状态、天气详情浮层。
- 关键组件/Hook:
  - `DesktopWidgets.jsx`、`TimeWidget.jsx`、`WeatherWidget.jsx`、`WeatherDetailPanel.jsx`。
  - `api/weatherService.js` 负责定位解析与天气数据获取。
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
