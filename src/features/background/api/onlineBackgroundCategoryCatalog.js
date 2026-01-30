/**
 * @module OnlineBackgroundCategoryCatalog - 在线背景分类与分辨率配置
 *
 * @description 在线背景的分类、标签、分辨率选项与默认值集中管理
 * - 统一提供前端 UI 与后端分类逻辑使用的配置
 * - 避免分类与关键词在多个文件中重复维护
 *
 * @responsibilities 模块职责
 * - 定义在线背景的分类列表与显示文案
 * - 提供每个分类的本地模型提示词与候选检索关键词
 * - 管理最低分辨率选项与默认值
 *
 * @input 模块输入
 * - localStorage 键值:
 *   - backgroundOnlineStyle
 *   - backgroundOnlineMinResolution
 *
 * @output 模块输出
 * - 导出常量:
 *   - ONLINE_BACKGROUND_STYLE_CATALOG
 *   - ONLINE_BACKGROUND_MIN_RESOLUTION_OPTIONS
 * - 导出函数:
 *   - resolveOnlineBackgroundStyleId(storedValue)
 *   - resolveOnlineBackgroundMinimumResolution(storedValue)
 *   - getStoredOnlineBackgroundStyleId()
 *   - getStoredOnlineBackgroundMinimumResolution()
 *   - getOnlineBackgroundStyleById(styleId)
 *   - getOnlineBackgroundClassificationLabels()
 *   - getOnlineBackgroundClassificationLabelMap()
 *
 * @dependencies 依赖项
 * - 无
 *
 * @example 使用示例
 * ```
 * const styleId = getStoredOnlineBackgroundStyleId();
 * const style = getOnlineBackgroundStyleById(styleId);
 * ```
 */

const DEFAULT_ONLINE_BACKGROUND_STYLE_ID = 'scenery';
const DEFAULT_ONLINE_BACKGROUND_MIN_RESOLUTION = 1080;

const ONLINE_BACKGROUND_STYLE_CATALOG = [
  {
    id: 'scenery',
    labelKey: 'modals.main.settings.sections.background.online.styles.scenery',
    fallbackLabel: '风景',
    classificationLabels: ['landscape scenery', 'nature landscape', 'mountain landscape'],
    unsplashQuery: 'nature',
    btstuCategory: 'fengjing',
  },
  {
    id: 'anime',
    labelKey: 'modals.main.settings.sections.background.online.styles.anime',
    fallbackLabel: '动漫',
    classificationLabels: ['anime illustration', 'anime art', 'manga style art'],
    unsplashQuery: 'anime',
    btstuCategory: 'dongman',
  },
  {
    id: 'animal',
    labelKey: 'modals.main.settings.sections.background.online.styles.animal',
    fallbackLabel: '动物',
    classificationLabels: ['animal photo', 'wildlife', 'pet animal'],
    unsplashQuery: 'animal',
    btstuCategory: 'dongwu',
  },
  {
    id: 'game',
    labelKey: 'modals.main.settings.sections.background.online.styles.game',
    fallbackLabel: '游戏',
    classificationLabels: ['video game scene', 'game screenshot', 'gaming artwork'],
    unsplashQuery: 'game',
    btstuCategory: 'youxi',
  },
  {
    id: 'beauty',
    labelKey: 'modals.main.settings.sections.background.online.styles.beauty',
    fallbackLabel: '人物',
    classificationLabels: ['portrait photo', 'fashion portrait', 'studio portrait'],
    unsplashQuery: 'portrait',
    btstuCategory: 'meinu',
  },
  {
    id: 'car',
    labelKey: 'modals.main.settings.sections.background.online.styles.car',
    fallbackLabel: '汽车',
    classificationLabels: ['car photo', 'sports car', 'vehicle photography'],
    unsplashQuery: 'car',
    btstuCategory: 'qiche',
  },
];

const ONLINE_BACKGROUND_MIN_RESOLUTION_OPTIONS = [
  {
    value: '720',
    labelKey: 'modals.main.settings.sections.background.online.min_resolution.options.720',
    fallbackLabel: '720p',
  },
  {
    value: '1080',
    labelKey: 'modals.main.settings.sections.background.online.min_resolution.options.1080',
    fallbackLabel: '1080p',
  },
  {
    value: '1440',
    labelKey: 'modals.main.settings.sections.background.online.min_resolution.options.1440',
    fallbackLabel: '1440p',
  },
  {
    value: '2160',
    labelKey: 'modals.main.settings.sections.background.online.min_resolution.options.2160',
    fallbackLabel: '4K',
  },
];

const resolveOnlineBackgroundStyleId = (storedValue) => {
  if (ONLINE_BACKGROUND_STYLE_CATALOG.some((style) => style.id === storedValue)) {
    return storedValue;
  }
  return DEFAULT_ONLINE_BACKGROUND_STYLE_ID;
};

const resolveOnlineBackgroundMinimumResolution = (storedValue) => {
  const numericValue = Number(storedValue);
  if (Number.isFinite(numericValue) && numericValue > 0) {
    return numericValue;
  }
  return DEFAULT_ONLINE_BACKGROUND_MIN_RESOLUTION;
};

const getStoredOnlineBackgroundStyleId = () => {
  return resolveOnlineBackgroundStyleId(localStorage.getItem('backgroundOnlineStyle'));
};

const getStoredOnlineBackgroundMinimumResolution = () => {
  return resolveOnlineBackgroundMinimumResolution(
    localStorage.getItem('backgroundOnlineMinResolution'),
  );
};

const getOnlineBackgroundStyleById = (styleId) => {
  return ONLINE_BACKGROUND_STYLE_CATALOG.find((style) => style.id === styleId) || null;
};

const getOnlineBackgroundClassificationLabels = () => {
  return ONLINE_BACKGROUND_STYLE_CATALOG.flatMap((style) => style.classificationLabels);
};

const getOnlineBackgroundClassificationLabelMap = () => {
  return ONLINE_BACKGROUND_STYLE_CATALOG.reduce((acc, style) => {
    style.classificationLabels.forEach((label) => {
      acc[label] = style.id;
    });
    return acc;
  }, {});
};

export {
  ONLINE_BACKGROUND_STYLE_CATALOG,
  ONLINE_BACKGROUND_MIN_RESOLUTION_OPTIONS,
  resolveOnlineBackgroundStyleId,
  resolveOnlineBackgroundMinimumResolution,
  getStoredOnlineBackgroundStyleId,
  getStoredOnlineBackgroundMinimumResolution,
  getOnlineBackgroundStyleById,
  getOnlineBackgroundClassificationLabels,
  getOnlineBackgroundClassificationLabelMap,
};
