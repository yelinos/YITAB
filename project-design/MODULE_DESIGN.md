# 模块设计

## 入口与应用壳(`src/index.jsx`, `src/app/App.jsx`, `src/app/ErrorBoundary.jsx`)

- 模块职责:
  - 设置页面语言与启动配置,统一渲染入口。
  - 在应用根部常驻挂载 `ToastHost`,保证设置弹窗未打开时也能展示异步错误。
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
  - 支持带版本、白名单和类型校验的设置导入/导出与默认设置初始化。
- 输入输出:
  - 输入: localStorage 中的配置值、默认配置 JSON。
  - 输出: DOM 上的样式状态、主题与动画开关。
- 对外接口:
  - `applyBootSettings`, `loadSettings`, `applyAnimationSettings`.
  - `setDefaultSettings`, `initializeDefaultSettings`, `importSettings`, `exportSettings`.
  - `settingsStorage` 提供安全的 `get`、`set`、`remove`、`clear`、`keys` 与对象读写接口。
  - `defaultsModel.js` 生成默认项并计算缺失项;首次初始化只补缺失设置,显式重置才清空并重建。
  - `schema.js` 定义备份版本、允许键、类型/范围与 JSON 结构;导入采用先校验后事务写入,失败时回滚。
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

> 默认主题样式见 `project-design/默认主题鸿蒙玉青设计规范.md`:常态玉青隐身白玻璃胶囊,focus 时底部 2px 玉青下划线(250ms 展开)+ 提交按钮实心玉青(图标反白,浅态白/深态深青)。

- 模块职责:
  - 渲染搜索栏 UI 与模式切换(网页/图片/翻译)。
  - 管理搜索引擎配置、尺寸、位置与样式设置。
  - 支持图片上传与搜索引擎下拉;上传流程在成功、失败和卸载路径统一清理状态,错误通过全局 Toast 事件反馈。
- 输入输出:
  - 输入: localStorage 设置、搜索引擎定义(`search_engines.json`)。
  - 输出: 搜索跳转或通过后台脚本调用浏览器搜索 API。
- 对外通信:
  - 选择“浏览器默认”时,前端发送 `{ type: 'search', query, openInNewTab }` 给后台脚本,由后台调用浏览器默认搜索引擎。
- 关键组件/Hook:
  - `Search.jsx`、`useSearchLayout`、`useSearchEngines`、`useSearchStyle`。
  - `useSearchEngines` 按模式分别使用 `searchEngine`、`imageEngine`、`translateEngine` 存储当前引擎，并在模式切换或设置刷新时重新解析可用引擎。
  - `constants.js` 集中维护搜索尺寸、位置、布局及设置文案命名空间等跨组件常量。
- 搜索栏样式预设:
  - `useSearchStyle` 根据 `localStorage.searchStylePreset` 在根 div 上拼接 `searchPreset-<id>` 类名。
  - `SearchStyleOptions.jsx:SEARCH_PRESETS` 登记可选样式(含 `default`/`aurora`/`neon`/`candy`/`minimal`/`endfield`)。
  - 每个预设的视觉细节由 `src/features/search/scss/*.scss` 分文件承载;`endfield.scss` 即"终末地"搜索栏预设(米白切角纸面 + 深色引擎贴片 + 亮黄提交块 + 底部 YITAB 铭牌),通过 `.searchPreset-endfield` 前缀限定作用域,避免波及其他预设。
  - 注:该搜索栏预设独立于 `stylePresets/endfieldPreset.css` 所定义的整页主题;二者同名但作用面不同,可单独启用或叠加。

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
  - `api/backgroundUpload.js` 负责媒体类型识别、Data URL 读取(经 `lib/fileReader.js`)、列表替换和配额估算;共享 `FileUpload` 不依赖背景 feature。
  - `BackgroundVideo.jsx` 监听设置刷新事件,实时同步静音与循环选项。
  - 旧版背景类型迁移不实现在本模块内,统一由 `utils/settings/migrations.js` 的 `migrateLegacyBackgroundSettings` 处理。

### 在线背景方案（仅 Bing）

- 目标与约束:
  - 在线背景只保留 Bing 图源，不再提供多图源切换。
  - 不再执行本地模型分类、最低分辨率筛选或图源关键词映射。
- 数据获取与展示:
  - `onlineBackgroundSources.js` 仅负责拉取 Bing feed 并转换为统一候选结构:
    - `id`、`provider`、`url`、`thumbUrl`、`credit`、`sourceUrl`。
  - `onlineBackground.js` 负责预览列表与随机背景选择,维护 `onlineBackgroundBuffer` 作为 3 张缓冲,并用 `Image` 对新补入项进行内存预热。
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
- 跨浏览器行为:
  - Chromium 的“添加书签”入口打开浏览器书签管理页。
  - Firefox 禁止 WebExtension 打开特权 `about:` 页面,因此入口通过 `bookmarks.create` 在确认 URL/标题后直接创建书签。
- 关键组件/Hook:
  - `Icons.jsx`、`useIconsBookmarks`、`useIconsLayout`。
  - `useIconsLayoutInteraction.js` 承担拖拽、缩放与编辑态交互;`useIconsLayout.js` 保留状态装配和对外接口。
  - `PaginatedGridPage.jsx` 负责单页图标渲染,`folderModel.js` 负责文件夹树与路径纯函数。
  - 矩形几何与屏幕缩放计算来自共享的 `utils/layout/`(原 `icons/layout/metrics.js` 已并入);feature 内 `layout/` 仅保留常量与存储键。
  - 搜索栏障碍区域选择器及桌面小组件布局事件来自 `config/domContracts.js`。

## 小组件模块(`src/features/widgets/`)

> 默认主题样式见 `project-design/默认主题鸿蒙玉青设计规范.md`:数字时钟按档位分字重(L=Thin 100 至 micro=Regular 400),指针时钟单色化(浅态墨黑/深态月白渐变);玉青不入时钟,装饰球已从 140px 大球收为 6px 状态点(见 widgets-detail.css)。字体基建由 `src/scss/index.scss` 注册的 Lexend Deca 100-700 全字重支撑。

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
  - `api/weatherService.js` 负责定位解析与天气数据获取,`api/weatherLocationSearch.js` 负责双源城市搜索与结果归一化;两者的 HTTP 请求统一经 `lib/http.js`。
  - `api/weatherLocale.js` 统一把当前 UI 语言映射为天气 API、日期与展示文案使用的 locale;天气缓存按语言隔离。
  - 布局几何/度量计算复用 `utils/layout/`(原 `widgets/layout/geometry.js`、`metrics.js` 已并入);feature 内 `layout/` 仅保留存储键。
  - `api/weatherVisuals.js` 负责天气图标与文案映射,`weatherDetail.scss` 负责详情面板样式。

## 设置界面(`src/features/settings/`)

- 模块职责:
  - 提供设置入口与弹窗主体。
  - 组织各类设置分区(外观、背景、搜索、图标、小组件等)。
  - 侧边栏切换通过内容容器滚动定位,避免跳转到底部。
  - 导航点击会先触发完整渲染并记录分区高度,再计算滚动位置,避免懒渲染导致定位偏移与跳动。
- 输入输出:
  - 输入: localStorage 当前配置。
  - 输出: 新配置写入与刷新事件通知。
- 关键组件:
  - `SettingsLauncher.jsx`、`ToastHost.jsx`、`views/Settings.jsx`、`MainModal`;其中 `ToastHost` 由应用入口常驻挂载。

## 样式预设(`src/features/settings/sections/StylePresets.jsx`, `src/features/settings/sections/stylePresets/`)

- 模块职责:
  - 提供主题切换入口,支持内建预设、自定义预设(CRUD)与预设的导入/导出。
  - 将选中预设生成的 CSS 字符串写入 `localStorage.customcss`,由 `utils/settings/load.js` 注入 `<style id="customcss">` 到 `<head>`,并通过 EventBus 广播 `refresh`。
- 预设形态:
  - **tokens 形态**:预设提供一组令牌(颜色/圆角/阴影/搜索框风格),由 `utils.js:buildPresetCSS` 生成 CSS。用户自定义预设使用这种形态,作用面限于设置面板与搜索栏。
  - **rawCss 形态**:预设直接提供一段完整的 CSS 字符串,覆盖全局外观(含字体、切角、动效)。适合设计差异巨大、token 模型表达不了的整体主题。
- 内建预设(`constants.js:BUILTIN_PRESETS`):
  - `default`:tokens=null,应用后清空 `customcss`,回到项目原样。
  - `endfield`:终末地风格,rawCss 形态,CSS 源文件按功能拆分到 `stylePresets/endfield/` 子目录下 13 个 `.css` 文件(每份 ≤600 行),由 `constants.js` 通过 Vite `?raw` 修饰符分别 import 后按 cascade 顺序 `.join('')` 拼接为完整字符串,顺序不可调换(后段依赖前段的层叠覆盖,例如搜索栏 v2 必须在 `search-preset-lock` 之后,`settings-refine` 必须在最末)。覆盖主页、搜索栏、图标、桌面小组件、设置弹窗、按钮/输入/Toggle/Slider、MUI 组件、Toast、滚动条、链接,以及样式预设卡片自身;用 `!important` 强制覆盖字体(会覆盖用户在"外观 → 字体"中的选择,切换回其他预设后恢复)。主色调为明亮黄 (`#f5c400`),搭配白面板 + 细网格底纹 + 切角几何感;设置弹窗侧栏依赖 `SettingsSidebar` 在按钮上导出的 `data-section-id` 钩子,通过 CSS 伪元素注入"外观 APPEARANCE / 通用 GENERAL / 搜索栏 SEARCH / 图标 ICONS / 高级 ADVANCED"等中英文双行标签,底部追加"ARKNIGHTS ENDFIELD"品牌水印。
- 存储键:
  - `stylePresets`:用户自定义预设数组。
  - `stylePresetActive`:当前激活预设 id,默认 `default`。
  - `customcss`:当前预设生成的 CSS 字符串(也承载旧版用户从 `customcss` 直接迁移而来的"旧版自定义样式"卡片)。
- 关键文件:
  - `StylePresets.jsx`:主入口,列表/编辑器/导入导出。
  - `stylePresets/constants.js`:BUILTIN_PRESETS、DEFAULT_TOKENS、SEARCH_STYLE_OPTIONS;并负责按 cascade 顺序导入 `endfield/*.css?raw` 并拼接为完整 rawCss 字符串。
  - `stylePresets/utils.js`:token 归一化与 `buildPresetCSS`。
  - `stylePresets/endfield/`:终末地预设按功能拆分的 CSS 源目录(每份 ≤600 行;不走 Vite 的 CSS 处理管道,仅作为字符串常量;文件间的导入顺序由 `constants.js` 决定,不可调换)。含:
    - `base.css` — 设计令牌/关键帧/全局字体 + 图标桌面基础 + 桌面小组件基础
    - `modal-shell.css` — 设置入口按钮 + 设置弹窗外壳/侧栏/内容骨架
    - `controls.css` — 通用按钮/输入/MUI/滑块/开关 + 样式预设卡 + Toast/滚动条/链接
    - `search-toolbar.css` — 搜索栏工具栏(位置编辑/尺寸/上传预览/引擎下拉)
    - `background-options.css` — 背景选项(Colour/Custom/Online/Video)
    - `icons-desktop.css` — 图标桌面(卡片/文件夹/收藏/图标样式页)
    - `widgets-detail.css` — 桌面小组件 shape/size 变体 + 天气详情面板
    - `settings-topbar.css` — 设置页顶栏/面包屑/Capsule/Segmented/动画 + 错误边界 + 预设补充 + 圆角兜底
    - `search-preset-lock.css` — 搜索栏·锁死 searchPreset-* 预设装饰
    - `searchbar-core.css` — 终末地搜索栏·核心(容器/输入/引擎按钮/类型切换)
    - `searchbar-aux.css` — 终末地搜索栏·辅助(外层容器/引擎下拉/上传预览/位置工具栏/动画禁用)
    - `preview-align.css` — 设置面板变量对齐 + 搜索样式预设卡 + 预览层终末地化
    - `settings-refine.css` — 设置页精修(对齐 `project-design/references/设置页面风格.png` 参考图)
  - `stylePresets/components/PresetCard.jsx`、`PresetEditor.jsx`。

## 共享组件(`src/components/`)

- 模块职责:
  - 提供统一的表单控件、弹窗、提示与布局组件。
  - 供各功能模块复用,避免重复实现。
- 关键组件:
  - `components/Layout/Settings` 提供设置页面的布局骨架:`Header` 与 `Item(Row/Content/Action)` 为基础件;`SectionShell`(分区外壳,按需渲染标题)替代各分区复制的 `showHeader ? <Header/> : null` 样板;`SettingsEntryRow`(标题/副标题 + settings 按钮的"进入子页面"入口行,此前同样 JSX 复制 8 份);`PositionEditRow`("编辑位置/重置布局"入口行,搜索/图标/小组件共用,编辑态经 `settings/editMode.js:startFeatureEdit` 处理);`SettingsCardList`(统一 `settingsCard settings-section` 容器与 `--card-index` 变量)。
  - `components/Elements/SegmentedControlPortal` 将分段控件经 Portal 挂载到设置弹窗顶栏中央容器,避免弹层裁剪。
- 表单控件链路:
  - `components/Form/Settings` 的六个控件统一接入统一设置链路:Checkbox/Radio/Switch 使用 `hooks/useSetting`(受控值,写入即持久化并广播),Dropdown/Slider/FileUpload 直接调用 `settings/write.js:writeSetting`;控件不再各自手写 `localStorage.set + EventBus.emit + reminder` 流程。

## 平台封装层(`src/lib/`, `src/hooks/`, `src/utils/layout/`, `src/config/events.js`)

- 模块职责:
  - 把浏览器平台 API、跨模块事件契约与通用 React 模式收敛为单一出处,消除各 feature 的手写复制品。
- 对外接口:
  - `lib/extensionApi.js`:`getExtensionApi`/`getRuntimeApi`/`isFirefoxExtension` 统一 chrome/browser 命名空间解析(此前 6 处 5 种写法);`RUNTIME_MESSAGE` 定义与 `manifest/background.js` 对应的消息协议常量(background.js 独立打包无法 import,改名需两侧同步);另提供 Promise 化的消息发送(`runtime.lastError` 转 reject)。使用方:搜索跳转、书签读取、图标桌面、天气小组件商店评分等。
  - `lib/http.js`:`fetchJson` 统一 JSON 请求;使用方为天气服务、Bing 背景图源、以图搜图上传。
  - `lib/fileReader.js`:`readFileAsText`/`readFileAsDataURL` 封装 FileReader;使用方为设置导入、背景上传、共享 FileUpload 控件。
  - `hooks/useSetting(name, read, options)`:受控设置值,更新走 `writeSetting` 统一链路;`persist:false` 时仅更新内存态(对应 Dropdown 的 noSetting 模式)。
  - `hooks/useSettingsSync(categories, resync)`:EventBus `refresh` 订阅的声明式封装,按分类精确匹配后回调;此前 15 处手写"on/off + 分类过滤 + 重读"样板,分类有差异化分支的逻辑仍保留手写。
  - `utils/layout/geometry.js`:`clampValue`/`clampPercent`/`normalizeRect`/`rectsIntersect`/`clampRectToBounds` 等矩形几何纯函数,自 icons/widgets 各自的 `layout/metrics.js`、`layout/geometry.js`(已删除)收拢。
  - `utils/layout/screenMetrics.js`:`readScreenScale`/`getCenterMetrics`/`toUnscaledPoint`/`screenRectToUnscaledRect`/`getViewportBounds`,处理全局缩放下的坐标换算,供画布编辑与拖拽共用。
  - `config/events.js`:`EVENT`(EventBus 事件名)与 `REFRESH_CATEGORY`(refresh 分类负载)的统一契约,与 `domContracts.js`(DOM 选择器契约)互补。

## 国际化与文案(`src/i18n/`, `src/lib/translations.js`, `manifest/_locales/`)

- 模块职责:
  - 管理多语言文案与语言切换。
  - 提供统一的文案读取接口供 UI 使用。

## 配置与数据(`src/config/`, `src/utils/data/`)

- 模块职责:
  - 存放默认设置、常量与配置数据。
  - 为设置加载与 UI 渲染提供基础数据。
- 关键文件:
- `src/config/urls.js`:集中管理外部服务地址(Bing feed、Google 搜索/翻译/以图搜图、Yandex 上传、天气 API、IP 定位等),业务代码中不再硬编码第三方 URL。
  - `src/config/domContracts.js`:集中维护跨 feature 的 DOM class/selector 与布局事件名。

## 支撑模块与健壮性约束

以下模块属于当前稳定设计的一部分,不是临时迁移层:

### 通用工具

- `src/utils/storage.js`:基于浏览器 Storage 的轻量封装,对外提供 `{ local, session }` 对象,统一异常处理(`QuotaExceededError`/`SecurityError`),业务文件统一用它替代裸 `localStorage.*`/`sessionStorage.*` 调用。
- `src/utils/logger.js`:最小化日志封装,`import.meta.env.DEV` 或 `yitab_debug` 开启时才输出,避免向用户暴露调试信息。
- `src/config/urls.js`:所有外部服务 URL 的单一入口。

### 设置系统拆分

`src/utils/settings/load.js` 按职责拆分为子模块(每个 ≤600 行):

- `boot.js`:启动时应用初始设置。
- `settingsStorage.js`:设置模块专用的 storage 读写。
- `migrations.js`:旧版设置迁移,由 `runAllMigrations` 统一执行;背景迁移 `migrateLegacyBackgroundSettings` 把旧 `random_colour`/`random_gradient` 类型并入 `colour` + `backgroundColourMode`,已移除的 Marketplace 图源(`api`/`photo_pack`)回落 `custom`,替代 `backgroundLoader.js` 与 `BackgroundOptions.jsx` 曾各持一份且规则分叉的迁移逻辑。
- `normalize.js`:默认值合并与类型归一化。
- `appliers.js`:把设置应用到 DOM(CSS 变量、class、缩放等)。
- `animations.js`:动画相关应用逻辑。
- `domUtils.js`:DOM 操作辅助。
- `load.js`:入口协调,职责保持简洁。
- `write.js`:`writeSetting`(持久化 + onChange 回调 + 顶栏提醒 + refresh 广播)的统一写入链路,收口原 6 个表单控件与各 feature handler 的复制流程;写入必须先于回调,提醒命中时跳过 refresh。
- `readers.js`:`readNumberSetting`(范围钳制)/`readBoolSetting`/`readEnumSetting` 三种常用读取形态,语义有差异的场景保留原实现不硬套。
- `editMode.js`:`startFeatureEdit` 统一处理"进入画布编辑"的写入与广播,供搜索栏/图标/小组件的位置编辑入口复用。
- `theme.js`:`resolveIsDarkTheme`/`resolveEffectiveTheme`/`applyThemeClasses`,主题判定与应用的单点。

### 体验与健壮性

- 搜索: `Search.jsx` 增加 `aria-describedby`; `useImageUpload.js` 以图搜图失败通过 `EventBus` 给用户 Toast 反馈,并增加卸载防护。
- 背景: `onlineBackground.js` 仅对 3 张缓冲中的新项执行 `Image` 内存预热;`BackgroundVideo.jsx` 尊重 `prefers-reduced-motion`;相关 hooks 增加 `mountedRef` 避免卸载后 setState。
- 图标: `useIconsLayout.js` 将纯辅助函数放在 `useIconsLayoutHelpers.js`,将交互状态机放在 `useIconsLayoutInteraction.js`;分页渲染和文件夹模型分别位于 `PaginatedGridPage.jsx`、`folderModel.js`。
- 小组件: `WeatherWidget.jsx` 增加 `AbortController` 与挂载守卫; `widgets/api/weatherLocationPreference.js` 与 `widgets/layout/storage.js` 改用 storage wrapper。
- 组件: `Settings/views/Settings.jsx`、`DesktopWidgets.jsx`、`DesktopWidgetsOptions.jsx` 等剩余 raw Storage 调用迁移到 wrapper。
