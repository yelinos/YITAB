/**
 * EventBus 事件名与 refresh 分类的统一契约。
 * 与 domContracts.js(DOM 选择器契约)互补:这里是跨模块 EventBus 协议的单一出处,
 * 避免事件名与分类字符串散落在各个 feature 中靠复制维持一致。
 */

export const EVENT = {
  REFRESH: 'refresh',
  TOAST: 'toast',
  TOGGLE: 'toggle',
  REMINDER: 'reminder',
  SETTINGS_PEEK: 'settings-peek',
  SEARCH_POSITION_EDIT: 'search-position-edit',
  ICON_POSITION_EDIT: 'icon-position-edit',
  DESKTOP_WIDGETS_EDIT: 'desktop-widgets-edit',
};

/**
 * refresh 事件的分类负载:设置面板写入某类设置后,只通知关心该分类的模块。
 * `undefined` 与 OTHER 同义(部分旧控件不传分类,监听方按"其他/全局"处理)。
 */
export const REFRESH_CATEGORY = {
  OTHER: 'other',
  SEARCH: 'search',
  SEARCH_STYLE: 'searchStyle',
  ICONS: 'icons',
  ICON_STYLE: 'iconStyle',
  WIDGETS: 'widgets',
  ANIMATION: 'animation',
  BACKGROUND: 'background',
  BACKGROUND_EFFECT: 'backgroundeffect',
  BACKGROUND_VIDEO: 'backgroundvideo',
  LANGUAGE: 'language',
  SCALE: 'scale',
  // 以下三项当前已无 emit 方,仅 background 事件处理器保留历史兼容分支。
  WELCOME_LANGUAGE: 'welcomeLanguage',
  BACKGROUND_WELCOME: 'backgroundwelcome',
  BACKGROUND_REFRESH: 'backgroundrefresh',
};
