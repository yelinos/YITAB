# 模块设计

## 入口与应用壳(`src/index.jsx`, `src/app/App.jsx`, `src/app/ErrorBoundary.jsx`)

- 模块职责:
  - 设置页面语言与启动配置,统一渲染入口。
  - 在应用根部常驻挂载 `ToastHost`,保证设置弹窗未打开时也能展示异步错误。
  - 背景在首屏挂载并优先加载图片；图标与小组件保留空闲调度懒加载。
  - `index.html` 在主应用前加载 `src/startup/bootstrap.js` 的独立构建产物，先恢复主题和壁纸小图。`globalThis.__YITAB_STARTUP__` 仅保存当前页的来源版本、选图 key、背景数据、小图及解码 Promise；主应用复用该记录，不再次随机选图。
  - `utils/startupPaint.js:finishStartup` 在主应用接住相同预览后通过两次动画帧回调撤掉首屏壁纸层，并清理临时 CSS 变量。重复就绪事件合并，完成后不再调度。未启用背景时由 App 完成交接；预览失败时先露出可操作的主界面。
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
  - 输出: DOM 上的样式状态、主题与缩放。
- 对外接口:
  - `applyBootSettings`, `loadSettings`.
  - `applyPresetSettings.js` 统一应用预设令牌和 CSS，启动时在 React 渲染前同步执行，设置刷新时复用；字体生成仍延后执行。
  - `applyThemeClasses` 同时维护页面主题 class 和 HTML 的 `color-scheme` 提示，与首屏入口使用相同的用户明暗模式。
  - `setDefaultSettings`, `initializeDefaultSettings`, `importSettings`, `exportSettings`.
  - `settingsStorage` 提供安全的 `get`、`set`、`remove`、`clear`、`keys` 与对象读写接口。
  - `defaultsModel.js` 生成默认项并计算缺失项;首次初始化只补缺失设置,显式重置才清空并重建。
  - `schema.js` 定义备份版本、允许键、类型/范围与 JSON 结构;导入采用先校验后事务写入,失败时回滚。
  - `retiredAnimationSettings.js` 仅提供旧动画字段识别与清理：启动时删除已知的旧开关、样式和速度，导入旧版及版本 1 备份时忽略这些字段，导出和新安装默认值均不再包含。未知字段仍按原备份校验规则处理。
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
  - `on`、`off`、`emit`、`emitBuffered` 静态方法；无调用方的一次性、捕获、监听枚举和批量清理接口已移除。
- 依赖关系:
  - DOM `document` 事件系统。

## 搜索模块(`src/features/search/`)

> 默认主题样式见 `project-design/默认主题鸿蒙玉青设计规范.md`:常态玉青隐身白玻璃胶囊,focus 时底部 2px 玉青下划线(250ms 展开)+ 提交按钮实心玉青(图标反白,浅态白/深态深青)。

- 模块职责:
  - 渲染搜索栏 UI 与模式切换(网页/图片/翻译)。
  - 输入框留空时不显示“搜索”占位文字；输入框与提交按钮仍通过 ARIA 名称标识用途。
  - 管理搜索引擎配置、尺寸、位置与样式设置。
  - 支持图片上传与搜索引擎下拉;上传流程在成功、失败和卸载路径统一清理状态,错误通过全局 Toast 事件反馈。
  - 搜索栏宽度与多行扩展高度按主屏幕缩放 × 搜索栏缩放换算视口边界；缩放、窗口尺寸和位置变化后重新测量。临时缩小视口只限制显示宽度，不覆盖保存的宽度偏好。
  - 多行状态使用完整宽度的文字区与固定高度的底部操作栏，随内容展开，视口容纳不下时仅文字区滚动。搜索类型与输入框一起上移，避免展开后遮挡类型切换。
  - 单行输入切换或自动展开为多行时，清除文本框内部的横向和纵向滚动位置，从顶部首行显示已有内容；保留文字、光标和选区。展开后的正常输入与手动滚动不重复归零。
  - 搜索位置始终按收起状态的基准尺寸换算保存的比例；长文本输入期间调整窗口或缩放后，缩短/清空内容仍回到原位置基准。
  - 输入高度镜像复制实际字体、字距和内容宽度，并保留尾部空行；按收起宽度判断是否需要多行，避免展开后变宽引起反复收起。字体加载与宽度变化后重新测量。
  - 普通输入复用字体、宽度、位置与预留空间快照，只测内容镜像高度；模式、尺寸、位置、展开状态、缩放、字体及样式刷新会使快照失效。外部刷新按动画帧合并，未变化的展开状态不重复提交更新。最大搜索宽度仅在布局、窗口或缩放变化时重算。
- 输入输出:
  - 输入: localStorage 设置、搜索引擎定义(`search_engines.json`)。
  - 输出: 搜索跳转或通过后台脚本调用浏览器搜索 API。
- 对外通信:
  - 选择“浏览器默认”时,前端发送 `{ type: 'search', query, openInNewTab }` 给后台脚本,由后台调用浏览器默认搜索引擎。
- 关键组件/Hook:
  - `Search.jsx`、`useSearchLayout`、`useSearchEngines`、`useSearchStyle`。
  - 搜索设置使用 `SearchOptions`、`SearchEnginesOptions`、`SearchStyleOptions` 三个有效入口；旧尺寸/布局/位置包装页和重复的三引擎设置页已移除。外观预设只保存有效参数，`searchBorderStyle/searchTextEffect/searchIndicatorStyle` 不再写入，备份校验仍兼容这些旧字段。
  - `useSearchEngines` 按模式分别使用 `searchEngine`、`imageEngine`、`translateEngine` 存储当前引擎，并在模式切换或设置刷新时重新解析可用引擎。
  - 引擎菜单以实际按钮为锚点，`layout/engineDropdownLayout.js` 按总缩放换算视口空间，限制菜单宽高并处理左右边界；展开期间监听按钮与搜索框尺寸变化。多行输入的底部按钮可使用上方空间，方向键/Home/End 移动选项，选择或 Escape 关闭后恢复按钮焦点；打开菜单时隐藏按钮提示，避免遮挡选项。
  - 搜索引擎设置的模式切换复用 `SegmentedControlPortal`；图片上传期间原生按钮禁用并标记忙碌，失败后清理预览并恢复重试，错误文案支持中英文。
  - `constants.js` 集中维护搜索尺寸、位置、布局及设置文案命名空间等跨组件常量。
  - `layout/utils.js:getEnginesForMode` 按模式筛选内置引擎，并将“浏览器默认”名称按当前语言展示；多行输入提示使用 `widgets.search_type.textarea_hint`，与搜索类型文案共用语言源。
  - `layout/textareaLayout.js:getTextareaExpansion` 接收逻辑高度、总缩放、屏幕边界和上下控件/装饰预留空间，返回受视口限制的逻辑高度与向上偏移；优先向下扩展，剩余文本在输入框内滚动。
  - `layout/searchKeyboard.js:getSearchEnterAction` 区分普通 Enter 搜索、Shift+Enter 换行与禁用换行；输入法正在组词或事件标记为 229 时保留候选词确认行为。
  - `layout/textareaMeasurement.js` 管理收起/展开两份隐藏镜像、缓存度量和内容高度测量；先批量写入内容再读取高度，避免每个字符交替修改镜像宽度并读取布局。
  - `layout/textareaViewport.js` 仅在进入展开布局时归零滚动，并在下一帧校正浏览器重排后滚动到光标的行为；输入或选区变化时放弃延迟校正，收起或卸载时取消待执行帧。
  - `scss/multiline.scss` 统一多行文字区和操作栏的几何布局，保留各搜索预设的配色；间距与操作栏高度由 CSS 变量同时供样式和高度测量使用。
  - `scss/performance.scss` 在输入聚焦或设置打开时暂停搜索框整体漂移，保留子控件短动画；毛玻璃滤镜直接更新，不参与过渡插值。
  - 动画名称、时长和缓动直接使用各预设原有的 CSS 定义：默认整体漂浮 6 秒，悬停 0.8 秒，点击与下划线展开 0.4 秒，类型选中 0.5 秒、光晕 2 秒。移除用户动画变量及其专用变体；选择搜索外观预设不再写入 `searchAnimation`。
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
  - 自定义背景 URL 输入始终受控；无效链接使用背景模块的本地化错误提示，修改输入或重新打开弹窗后清除旧错误。
  - 背景首屏随应用挂载，从早期入口复用初始数据，先绘制同一小图并应用相同亮度、滤镜和居中 cover 裁切；清晰图以高请求优先级预加载，解码后直接替换，不创建首张全屏淡入层。换图加载期间保留上一张图片。
  - 小图解码就绪且主应用接住后完成首屏壁纸层交接；纯色在样式应用后交接，视频优先使用缓存首帧 poster，或等待 `loadeddata`。无效图片不覆盖有效预览；小图失败时撤掉遮盖，不阻止搜索和设置操作。
  - `useBackgroundRenderer` 仅在后续换图时创建并复用覆盖层；图片过渡期间添加 `is-transitioning`/`will-change`，结束、取消或卸载时释放；静态图片与亮度覆盖层不常驻申请 `will-change`。
  - 后续图片切换固定为 1.2 秒透明度淡入，不再读取用户动画开关、速度或缩放/滑入样式；系统启用减少动态效果时解码后直接切换。
  - 自带壁纸保留原有 `/offline-images/1.png` 地址以兼容已存配置，内容继续使用 JPEG 编码；缩小至 3840×2143，质量 88、4:4:4 采样并移除元数据，文件约 980 KiB，RGBA 等效像素内存由约 64.5 MiB 降至 31.4 MiB。
  - `offline_previews.json` 内嵌同一壁纸的 320×179、质量 55 的 JPEG 预览，约 8 KiB；首次没有缓存时也可在主应用前显示。
- 输入输出:
  - 输入: localStorage 中的背景设置、离线图片列表。
  - 输出: 背景 DOM 与滤镜样式。
- 关键组件/Hook:
  - `Background.jsx`、`useBackgroundState`、`useBackgroundLoader`。
  - `api/backgroundUpload.js` 负责媒体类型识别、Data URL 读取(经 `lib/fileReader.js`)、列表替换和配额估算;共享 `FileUpload` 不依赖背景 feature。
  - `BackgroundVideo.jsx` 监听设置刷新事件,实时同步静音与循环选项。
  - 旧版背景类型迁移不实现在本模块内,统一由 `utils/settings/migrations.js` 的 `migrateLegacyBackgroundSettings` 处理。

### 首屏预览与下一张预取(`src/startup/`)

- `model.js` 提供 `backgroundChoices/selectBackground/initialBackground`，统一离线、自定义、在线、颜色及旧配置的首屏选择；优先使用已准备的下一张并保留随机候选，主应用用来源版本检查早期记录仍然有效。
- `appearance.js` 提供共享图片滤镜和亮度计算，允许亮度 0，不把预览像素染色保存，因此切换明暗模式或滤镜时无需丢弃小图。
- `cache.js` 管理 `backgroundStartupCache/backgroundSourceRevision`；最多 4 份预览，每份不超过 48,000 字符，上传图片完整 Data URL 不重复存入缓存。背景来源的有效改动通过 `utils/storage.js` 同步失效并更新版本，旧异步结果不能回写；损坏数据和配额失败退回普通加载。运行时缓存不进入设置导出。
- `preview.js:rememberBackground` 在首屏绘制后的空闲时段生成原始小图并准备下一张。跨域资源不能导出像素时使用已配置图源缩略图或浏览器缓存；在线视频与上传资源不增加代理服务或依赖。
- 在线队列的 `consumePreparedOnlineBackground/prepareOnlineBackground` 让主应用消费早期选中的同一张，然后补充并预热后续图片，避免第二次弹出队列导致选图不一致。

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
  - 主屏幕缩放或窗口尺寸变化后重新计算尺寸、位置和搜索栏避让区域；图标及文件夹界面跟随应用解析后的主题 class。
  - 分页只挂载当前页和前后各一页，以占位宽度保持原坐标与相邻翻页动画；远距离跳转、切换文件夹与页数收缩直接定位，避免经过未挂载页面时出现空白。非活动页使用 `inert` 和 `aria-hidden`，不进入键盘焦点。
  - 多页导航限制在画布宽度内独立滚动，保留全部页码入口并保持当前页可见；画布使用 `overflow: clip`，防止导航焦点横向滚动整块画布。拖动位移每帧最多提交一次，结束和取消时清理待执行帧。
  - 目录菜单关闭或分支折叠时使用 `inert` 排除隐藏焦点，空目录的箭头占位不再使用按钮；关闭或选择目录后恢复入口焦点。菜单打开时同步变更后的目录列表，列表未变时重复打开会保留折叠状态。缩进最多累积四级，长名称省略并可查看完整标题，入口按钮在展开前后保持原位。
- 输入输出:
  - 输入: localStorage 布局设置、后台脚本书签数据。
  - 输出: 图标网格与点击跳转行为。
- 跨浏览器行为:
  - 书签选择新标签页打开时仅调用一次 `window.open`，保留 `noopener,noreferrer`；空返回值不触发当前页跳转。
  - Chromium 的“添加书签”入口打开浏览器书签管理页。
  - Firefox 禁止 WebExtension 打开特权 `about:` 页面,因此入口通过 `bookmarks.create` 在确认 URL/标题后直接创建书签。
- 关键组件/Hook:
  - `Icons.jsx`、`useIconsBookmarks`、`useIconsLayout`。
  - `useIconsLayoutInteraction.js` 承担拖拽、缩放与编辑态交互;`useIconsLayout.js` 保留状态装配和对外接口。
  - `PaginatedGridPage.jsx` 负责单页图标渲染,`folderModel.js` 负责文件夹树与路径纯函数。
  - `paginatedGrid/pageWindow.js:getPageWindow` 根据页码和总页数返回最多三页的挂载窗口，处理边缘页和页数收缩。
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
  - 天气数值统一经 `api/weatherNumbers.js` 校验和格式化：空值、空字符串与无效值保留为无数据，详情使用 `--` 占位，真实零值正常显示；缺失天气代码不会显示成晴天。
  - 负责小组件布局、拖拽与尺寸保存。
  - 主屏幕缩放和窗口变化后从预设重新计算受视口限制的尺寸、按保存的位置比例重新布局，并在搜索栏定位后测量避让区域；恢复视口后恢复预设尺寸。重置布局同时清除矩形与比例记录，恢复默认位置。
  - 小组件及天气详情跟随应用的 `dark/light` class；内容容器提供宽高尺寸查询，数字时钟按可用高度收紧字号与标签间距，指针表盘保持正方形。
  - 时间组件复用日期格式化器，同一天的公历/农历文案缓存到午夜；显示秒针或秒数时每秒更新，只显示时分时每分钟更新。计时对齐边界，隐藏页面停止，恢复可见时立即校准。
- 输入输出:
  - 输入: localStorage 小组件开关与布局/预设配置、`weatherManualLocation`/`weatherLocationMode` 位置记录、天气缓存(含会话标记)、定位与天气 API。
  - 输出: 小组件渲染与布局状态、天气详情浮层。
- 关键组件/Hook:
  - `DesktopWidgets.jsx`、`TimeWidget.jsx`、`WeatherWidget.jsx`、`WeatherDetailPanel.jsx`。
  - `components/clockTime.js` 提供 `createClockFormatters(locale)` 和 `startVisibilityClock({ document, interval, onTick })`；后者返回清理函数，并支持注入时间与定时器进行边界验证。
  - `api/weatherService.js` 负责定位解析与天气数据获取,`api/weatherLocationSearch.js` 负责双源城市搜索与结果归一化;两者的 HTTP 请求统一经 `lib/http.js`。
  - `api/weatherLocale.js` 统一把当前 UI 语言映射为天气 API、日期与展示文案使用的 locale;天气缓存按语言隔离。
  - 布局几何/度量计算复用 `utils/layout/`(原 `widgets/layout/geometry.js`、`metrics.js` 已并入);feature 内 `layout/` 仅保留存储键。
  - `api/weatherVisuals.js` 负责天气图标与文案映射,`weatherDetail.scss` 负责详情面板样式。

## 设置界面(`src/features/settings/`)

- 模块职责:
  - 提供设置入口与弹窗主体。
  - 高级设置保留样式预设与数据管理，移除动画自定义入口、子页面及其专用样式和翻译文案。
  - 组织各类设置分区(外观、背景、搜索、图标、小组件等)。
  - 设置项只呈现名称、当前值和操作控件；移除各级页面的说明副标题、预设卡片描述、尺寸提示和上传格式说明，不保留空白占位。输入错误、禁用状态及重置确认等必要反馈继续显示。
  - 顶栏把语言/主题/关闭动作与分段选择分为两行；选择保持横排，极窄面板可横向滚动。隐藏的刷新提醒不占用空间。主题/语言菜单与各自触发按钮左对齐，展开动画以左上角为基点；菜单内 Escape 只关闭菜单并恢复触发按钮焦点。
  - 顶栏和侧栏不再显示重复的“设置”标题及其占位；弹窗和侧栏保留无障碍名称，侧栏从分类入口开始排列。
  - `scss/ui/_responsive.scss` 按实际内容容器宽度调整布局，拖动面板和设置缩放均生效：440px 以下表单上下排列，小组件的复杂选项在 650px 以下使用全宽；滑杆允许收缩，标题与数值可换行；侧栏文字不拆成单个汉字，终末地在极窄面板隐藏英文副标签。背景缩略图使用自适应列宽，键盘聚焦时显示删除动作。
  - 侧边栏切换通过内容容器滚动定位,避免跳转到底部。
  - 滚动选中状态直接比较分区相对滚动容器顶部的屏幕坐标，进入顶部 50px 区域后切换高亮，不重复叠加滚动距离。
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
  - **tokens 形态**:预设提供一组令牌(颜色/圆角/阴影/搜索框风格),由 `utils.js:buildPresetCSS` 生成 CSS。用户自定义预设使用这种形态,同时桥接到公共控件，包括天气详情的通用动作和卡片；搜索预设的业务装饰保留独立作用域。
    - 搜索框背景、边框、阴影和圆角作用于完整 `.searchBar`，文字与占位文案作用于 `textarea.searchTextarea`；选择器限定在 `#center` 内，优先于基础主题状态样式。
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
    - `settings-topbar.css` — 设置页顶栏/Capsule/Segmented/动画 + 错误边界 + 预设补充 + 圆角兜底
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
  - `components/Layout/Settings` 提供设置页面的布局骨架:`Header` 与 `Item(Row/Content/Action)` 为基础件，`Content` 仅接收标题并保留控件关联的无障碍标签;`SectionShell`(分区外壳,按需渲染标题)替代各分区复制的 `showHeader ? <Header/> : null` 样板;`SettingsEntryRow`(标题 + settings 按钮的"进入子页面"入口行,此前同样 JSX 复制 8 份);`PositionEditRow`("编辑位置/重置布局"入口行,搜索/图标/小组件共用,编辑态经 `settings/editMode.js:startFeatureEdit` 处理);`SettingsCardList`(统一 `settingsCard settings-section` 容器与 `--card-index` 变量)。
  - `Elements/Button` 的 `variant` 统一 `primary/secondary/ghost/danger/icon/option/optionCard` 外观，`size` 为 `normal/small/large`。旧外观 `type` 保持兼容，原生 `button/submit/reset` 完整透传，默认 `button`；支持 children、className、ARIA、键盘事件和 ref。禁用链接移除 href 与点击处理；新窗口链接默认带 `noopener noreferrer`。
  - `Elements/TextField` 通过 `as` 提供原生 input/textarea/select，保留受控值、ref、输入法和原生事件，无额外 DOM 包装。`contextual` 外观用于业务专属的搜索输入/文件上传/桌面图标，保留几何和预设装饰；公共交互动作使用标准 variant。
  - 公共 Dropdown 的独立标签显示在输入上方，以 `labelId` 关联；无独立标签时使用设置行标题，不创建空标签或轮廓缺口。菜单颜色与当前预设一致，窄容器内控件可收缩。
  - `Elements/FormField` 为统一的原生 label 包装，关联子输入并管理标签间距；预设编辑器使用它和响应式表单网格，窄容器单列、宽容器双列，预览与动作保持独立布局。公共布局适配层覆盖旧预设的固定列宽，保证预览具有实际宽度，并让终末地双行导航适应紧凑侧栏。多行搜索布局优先于旧预设的单行 flex，终末地提交按钮与当前预设强调色同步。
  - `Elements/ChoiceGroup` 接收 options/value/onChange，共用原生按钮、选中状态和禁用状态；`SegmentedControlPortal` 将它挂载到设置弹窗顶栏中央。背景类型与小组件大小/形态使用相同选择契约；公共聚合入口仅保留实际调用的导出，其余组件按具体路径导入。
  - `Elements/Surface` 提供 `card/panel` 表面，可通过 `as` 保留语义标签；设置卡片、预设卡片、滑杆容器与天气详情卡片统一读取当前预设令牌，布局和业务内容由调用方负责。
  - `Elements/Dialog` 封装 ReactModal 的焦点管理、Escape/遮罩关闭与恢复焦点；支持通用或业务布局 appearance。设置入口按需加载，背景网址/重置/天气详情直接复用；`DialogContent` 统一小弹窗标题、关闭按钮、内容与底部动作。Dialog 不从 Elements 索引导出。
  - `Elements/Tooltip` 支持 `disabled` 临时隐藏浮层，展示时才关联 `aria-describedby`，供菜单展开等交互避免重叠提示。
  - `Form/Controls/Toggle` 为受控 MUI 开关，Header 与 Settings.Switch 共用。`Item/ControlLabelContext` 将行标题关联到开关和无独立 label 的下拉控件，保留现有设置写入链路。
  - `scss/ui/` 按 tokens/buttons/fields/surfaces/forms/adapters/preset-editor/responsive 分拆。公共控件的预设令牌控制颜色、圆角、尺寸、间距及状态；旧业务 class 只保留布局和兼容钩子，不再各自定义公共按钮外观。MUI 下拉菜单通过公共 class 接入同一令牌。
- 表单控件链路:
  - `components/Form/Settings` 的五个有效控件接入统一设置链路：Checkbox/Switch 使用 `hooks/useSetting`(受控值,写入即持久化并广播)，Dropdown/Slider/FileUpload 直接调用 `settings/write.js:writeSetting`；未使用的 Radio 及其样式已移除。Dropdown 的 `noSetting` 本地选择不因无关主题刷新而重置。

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
- `src/utils/logger.js`:仅保留生产代码使用的 `warn/error` 日志封装，`import.meta.env.DEV` 或 `yitab_debug` 开启时才输出。
- `src/config/urls.js`:所有外部服务 URL 的单一入口。

### 设置系统拆分

`src/utils/settings/load.js` 按职责拆分为子模块(每个 ≤600 行):

- `boot.js`:启动时应用初始设置。
- `settingsStorage.js`:设置模块专用的 storage 读写。
- `migrations.js`:旧版设置迁移,由 `runAllMigrations` 统一执行;背景迁移 `migrateLegacyBackgroundSettings` 把旧 `random_colour`/`random_gradient` 类型并入 `colour` + `backgroundColourMode`,已移除的 Marketplace 图源(`api`/`photo_pack`)回落 `custom`,替代 `backgroundLoader.js` 与 `BackgroundOptions.jsx` 曾各持一份且规则分叉的迁移逻辑。
- `normalize.js`:默认值合并与类型归一化。
- `appliers.js`:把设置应用到 DOM(CSS 变量、class、缩放等)。
- `presetUi.js`: `getPresetUiVariables(activeId, presets)` 校验并映射自定义令牌；`applyPresetUi(root, activeId, presets)` 在启动与刷新时更新 `data-ui-preset` 和受控内联变量，清理前一个预设的覆盖且跳过相同值，避免无谓样式写入。内建预设由 CSS 提供独立令牌，不依赖导入原始主题字符串。
- `presetCss.js`:注入已保存的 token 预设 CSS 时兼容旧版搜索框 input 选择器，将框体样式应用到 `.searchBar`、文字样式应用到 textarea；不改写存储内容或用户直接编写的 rawCss。
- `retiredAnimationSettings.js`:已删除动画功能的旧字段兼容与清理；预设原生动效由 CSS 定义。
- `domUtils.js`:DOM 操作辅助。
- `load.js`:入口协调,职责保持简洁。
- `write.js`:`writeSetting`(持久化 + onChange 回调 + 顶栏提醒 + refresh 广播)的统一写入链路,收口原 6 个表单控件与各 feature handler 的复制流程;写入必须先于回调,提醒命中时跳过 refresh。
- `readers.js`：提供当前使用的 `readBoolSetting`，保留默认启用与默认禁用的区分；未使用的数字与枚举读取器、旧动画解析器已移除。
- `editMode.js`:`startFeatureEdit` 统一处理"进入画布编辑"的写入与广播,供搜索栏/图标/小组件的位置编辑入口复用。
- `theme.js`:`resolveIsDarkTheme`/`resolveEffectiveTheme`/`applyThemeClasses`,主题判定与应用的单点。

### 体验与健壮性

- 搜索: `Search.jsx` 增加 `aria-describedby`; `useImageUpload.js` 以图搜图失败通过 `EventBus` 给用户 Toast 反馈,并增加卸载防护。
- 背景: `onlineBackground.js` 仅对 3 张缓冲中的新项执行 `Image` 内存预热;`BackgroundVideo.jsx` 尊重 `prefers-reduced-motion`;相关 hooks 增加 `mountedRef` 避免卸载后 setState。
- 图标: `useIconsLayout.js` 将纯辅助函数放在 `useIconsLayoutHelpers.js`,将交互状态机放在 `useIconsLayoutInteraction.js`;分页渲染和文件夹模型分别位于 `PaginatedGridPage.jsx`、`folderModel.js`。
- 小组件: `WeatherWidget.jsx` 增加 `AbortController` 与挂载守卫; `widgets/api/weatherLocationPreference.js` 与 `widgets/layout/storage.js` 改用 storage wrapper。
- 组件: `Settings/views/Settings.jsx`、`DesktopWidgets.jsx`、`DesktopWidgetsOptions.jsx` 等剩余 raw Storage 调用迁移到 wrapper。
