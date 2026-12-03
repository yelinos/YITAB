# 架构设计

## 系统概述

YITAB 是一个浏览器新标签页扩展,通过替换浏览器的 new tab 页面提供可定制的搜索、背景、书签图标、小组件与设置面板。运行时完全基于前端静态资源,不依赖服务器,用户配置存储在浏览器本地。

## 技术栈

- Vite 7 + React 19: 前端构建与 UI 渲染
- Bun 1.3+/Node 20.19+: 依赖安装、测试与开发构建;`bun.lock` 是唯一依赖锁文件
- ESLint + Bun Test + GitHub Actions: 静态检查、单元测试与持续集成
- SCSS: 组件与模块样式管理
- 浏览器扩展 Manifest v3: Chrome/Edge/Firefox 打包规范
- localStorage: 持久化用户设置与天气会话缓存
- chrome.storage.session/sessionStorage: 天气会话标记,用于浏览器关闭后清理缓存
- CustomEvent + DOM 监听: 轻量事件总线通知 UI 刷新
- i18n: `src/i18n/` 与 `manifest/_locales/` 提供文案本地化
- 浏览器 Geolocation + IP 定位: 天气定位与区级反查

## 项目结构

- `src/`: 业务代码
  - `index.jsx`: 浏览器新标签页入口,负责启动配置和 React 挂载
  - `app/`: 应用壳与错误边界(`App.jsx`, `ErrorBoundary.jsx`)
  - `startup/`: 无 React 依赖的首屏壁纸入口、选图模型、外观计算与预览缓存/预取
  - `features/`: 核心功能模块(搜索/背景/图标/小组件/设置), 其中 `features/widgets/api/` 负责天气数据与定位解析，`weatherNumbers.js` 统一缺失数值校验与展示格式化；`features/widgets/weatherDetail.scss` 提供详情面板样式
    - `features/settings/`: 设置入口、弹窗页面、设置分区、样式预设与设置页样式
  - `components/`: 共享 UI 组件(表单、弹窗、布局)
  - `hooks/`: 跨 feature 通用 React hook(`useSetting` 受控设置值、`useSettingsSync` 刷新订阅)
  - `utils/`: 工具与设置加载逻辑(事件总线、设置读写、共享布局计算 `utils/layout/`)
  - `config/`: 全局配置与运行参数,含 `events.js`(EventBus 事件名/refresh 分类契约)
  - `lib/`: 底层平台封装(扩展 API `extensionApi.js`、HTTP `http.js`、文件读取 `fileReader.js`、文案 `translations.js`)
  - `i18n/`: 多语言文案
  - `scss/`: 全局样式与变量；`scss/ui/` 为公共控件令牌、按钮、输入、表面及 MUI 适配样式的唯一外观入口，`_responsive.scss` 按设置面板实际宽度调整布局
- `manifest/`: 浏览器扩展清单与后台脚本
- `public/`: 静态资源(离线图片与图标)
- `dist/`: Vite 构建产物(忽略且不纳入 Git)
- `build/`: 浏览器扩展打包产物(忽略且不纳入 Git)
- `project-design/`: 架构、模块设计文档与 `references/` 设计参考图
- `work-requirements/`: 任务清单与工作日志

## 运行时架构

- 入口 `src/index.jsx` 设置页面语言,执行启动设置,并渲染全局 `ToastHost` 与 `src/app/App.jsx`。
- `index.html` 在主模块和外部样式前加载独立的经典脚本 `startup-<hash>.js`。它同步恢复主题并选定壁纸，使用内嵌或缓存小图绘制 `data-startup-pending` 壁纸层；主应用复用同一次选图结果和外观参数，先接住预览、后替换清晰图。`utils/startupPaint.js` 等一帧实际绘制后撤掉首屏壁纸层，不再使用固定灰色过渡。视频优先用缓存首帧作 poster，预览失败时让主界面可见并回退正常加载。
- 首屏预览仅属于运行时缓存：最多保留 4 份，每份图片字符串不超过 48,000 字符；背景来源写入/删除时清空缓存并更换来源版本，异步任务凭版本拒绝旧结果；亮度与滤镜由早期入口和背景模块共用纯函数计算。缓存和来源版本不进入设置备份，不新增扩展权限。
- `src/app/App.jsx` 在首屏同步挂载背景，图标和小组件继续按空闲调度懒加载，并挂载设置入口；背景代码与样式不再等待空闲回调和动态导入。
- 设置系统从 localStorage 读取配置,应用到 CSS 变量与 DOM class;首次启动只补齐缺失默认项,显式重置才清空设置。
- 设置写入统一走 `utils/settings/write.js:writeSetting`(持久化 + 回调 + 顶栏提醒 + refresh 广播);表单控件经 `hooks/useSetting` 接入,各 feature 的 handler 不再复制这套流程。
- 设置备份采用带版本的白名单格式,导入前完成类型/范围校验,写入失败时回滚本次变更。
- 旧版设置迁移集中在 `utils/settings/migrations.js`(亮度、标签名、字体、背景类型),启动时统一执行;背景迁移把旧 `random_colour`/`random_gradient` 类型并入 `colour`,移除的 Marketplace 图源(`api`/`photo_pack`)回落 `custom`。
- 事件总线 `src/utils/eventbus.js` 通过 `on/off/emit/emitBuffered` 通知组件重新加载配置；事件名与 refresh 分类由 `src/config/events.js` 统一定义(`EVENT`/`REFRESH_CATEGORY`)，仅保留当前生产者和消费者使用的接口与分类。
- 后台脚本 `manifest/background.js` 负责浏览器搜索与书签树读取；Chrome/Edge 通过 Manifest V3 `background.service_worker` 注册，Firefox 通过 `background.scripts` 注册为非持久后台脚本。
- 高频交互按模块控制工作量：搜索缓存字体/几何度量，设置与尺寸变化时按帧合并重测；书签仅挂载当前页及相邻页，拖动更新合并到动画帧；时间组件按显示精度对齐秒/分钟边界更新，页面隐藏时停止计时。背景过渡层仅在切换期间申请合成优化。

## 核心模块

- **搜索模块**: 搜索栏 UI、搜索引擎与布局管理。默认主题为鸿蒙玉青玻璃拟态:常态白玉青隐身胶囊,focus 时玉青下划线+实心提交按钮应答。
- **背景模块**: 背景图片/颜色/视频加载与渲染,在线背景仅接入 Bing 图源。
- **图标模块**: 书签图标获取、布局计算与渲染。
- **小组件模块**: 时间/天气展示与拖拽布局,包含天气详情面板、区级定位与数据源切换逻辑。默认主题为鸿蒙表盘感:数字时钟按档位分字重(L 档 Thin 100 至 micro 档 Regular 400),指针时钟单色化(浅态墨黑/深态月白),玉青不入时钟。
- **设置模块**: 设置面板与配置写入。
- **共享组件**: `Button/IconButton`、`TextField`、`ChoiceGroup`、`Surface`、`Dialog/DialogContent` 与受控 `Toggle` 统一交互和结构；每个预设独立提供 `--ui-*` 令牌，同一预设内部统一外观，各预设保留各自设计语言。业务预览、搜索框和桌面图标保留专属布局。
- **工具与配置**: 事件总线、设置加载、常量与变量配置。

- 公共 UI 的预设适配由 `utils/settings/presetUi.js` 在启动和设置刷新时同步，`applyPresetSettings.js` 统一应用令牌和预设 CSS，并在 React 首次渲染前完成；默认预设区分明暗，终末地映射 `--endfield-*`，自定义 token 预设映射颜色、圆角和阴影。切换时仅清除公共层拥有的内联变量，不改写用户存储的 CSS。`Dialog` 保持按需导入，公共 Elements 索引不导出 ReactModal，避免增加首页依赖。
- feature 索引仅导出设置页面实际使用的选项组件，主页组件通过具体文件按需加载。共享控件保留 Button、Tooltip、ResetModal、ChoiceGroup、DialogContent 的聚合入口，其余控件按具体路径导入；MainModal 使用具体实现路径懒加载。已移除未使用的 Radio 控件及其专用样式、无引用的背景索引和旧搜索设置页面。

## 模块关系

- 设置面板经 `writeSetting` 写入 localStorage 后,通过 EventBus 触发 `refresh` 事件;全局 ToastHost 监听 `toast` 事件。
- 默认主题的 accent 令牌集中在 `src/scss/_variables.scss` 的 `$harmony-blue`(浅态 #0FB9B1)与 `$harmony-blue-dark`(深态 #4ECDC4);链接/focus ring/确认按钮全站消费这两个变量,不再硬编码。
- 各功能模块监听 `refresh` 后重新读取设置并更新 UI;形态简单的订阅统一封装为 `hooks/useSettingsSync`,分类有差异化分支的仍手写监听。
- 浏览器扩展 API(chrome/browser 命名空间)统一从 `src/lib/extensionApi.js` 获取;后台脚本 `manifest/background.js` 独立打包,消息协议常量 `RUNTIME_MESSAGE` 与其字符串约定需两侧同步。
- 第三方 HTTP 请求统一经 `src/lib/http.js`(天气、Bing 背景、以图搜图上传);文件读取统一经 `src/lib/fileReader.js`。
- 画布编辑涉及的矩形几何与屏幕缩放计算由 `src/utils/layout/` 提供,icons/widgets 共用。
  - 搜索栏、小组件与图标在 `SCALE` 刷新和窗口变化后重新计算视口边界；搜索多行扩展额外合并搜索栏自身缩放。
  - 小组件、天气详情与图标样式统一消费设置系统解析后的 `dark/light` class，手动主题与系统自动主题使用相同样式入口。
- 搜索与图标模块通过后台脚本访问浏览器原生搜索/书签 API。
- 动效由组件和各样式预设的 CSS 固定定义，不提供用户动画开关、速度、样式或缓动配置，也不再通过 JavaScript 注入动画变量。背景图片首张解码后直接显示，后续换图保留 1.2 秒淡入且仅此时创建过渡层；系统减少动态效果、页面隐藏和输入聚焦时的动效限制继续生效。
- 启动迁移清理已退役的动画设置；导入旧备份时跳过这些字段，导出时排除，保留备份中其他设置。
- 跨 feature 使用的 DOM 选择器与布局事件由 `src/config/domContracts.js` 统一定义,避免依赖散落的 class/event 字符串。

## 数据流与控制流

1. 页面加载 -> `applyBootSettings` 应用主题/预设 CSS/缩放等启动设置。
2. `App` 渲染并挂载各功能模块。
3. 用户在设置面板修改选项 -> 经 `useSetting`/`writeSetting` 统一写入 localStorage。
4. EventBus 广播刷新事件 -> 模块(多经 `useSettingsSync`)重新读取设置并更新。
5. 搜索/书签请求经 `lib/extensionApi.js` 通过后台脚本调用浏览器 API。
6. 天气小组件使用会话缓存避免重复请求,仅在浏览器关闭后清理。
7. 天气小组件优先使用浏览器定位,失败则使用 IP 定位,并通过 Open-Meteo/OSM 反查区级位置。
8. 国内优先 CMA 模型数据,失败后回退 Open-Meteo; 详情页城市搜索使用 Open-Meteo + Nominatim 双源检索,并对中文地名做补搜与去重排序。
9. 在线背景从 Bing 拉取候选图片并在前端随机展示与预览。

## 构建与打包

- Vite 以 ES2022 为语法目标,`vite build` 生成 `dist/` 静态资源。
- `vite.config.mjs:startupBootstrap` 用现有 Vite 将 `src/startup/bootstrap.js` 单独构建为无模块依赖的 IIFE，带内容哈希输出；HTML 在 head 中以经典脚本加载它，遵循现有扩展 CSP，无内联脚本。开发服务器提供 `/startup.js` 并在源码变化时重新编译，不改变常规开发/构建命令。
- `vite.config.mjs` 内置 `prepareBuilds` 插件,将产物复制到:
  - `build/chrome/` (包含 `manifest/chrome.json` 与本地化文案)
  - `build/firefox/` (包含 `manifest/firefox.json`)
- `public/` 静态资源会自动合并进 `dist/` 并进入扩展包。
- `bun run lint`、`bun run test` 与 `bun run build` 构成提交前验证;CI 使用冻结的 `bun.lock` 重复执行三项检查。

## 约束与规范

- 样式文件按模块拆分,避免单文件过长。
- `dist/` 与 `build/` 为构建产物,不要手动修改。
- `dist/` 与 `build/` 已加入 `.gitignore`,默认不纳入版本控制。
- `node_modules/` 不纳入版本控制,依赖只能通过 `bun.lock` 还原。
