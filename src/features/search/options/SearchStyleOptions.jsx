import variables from 'config/variables';
import { memo, useState, useCallback, useEffect } from 'react';
import { MdExpandMore, MdExpandLess, MdCheck } from 'react-icons/md';

import { Slider } from 'components/Form/Settings';
import EventBus from 'utils/eventbus';
import { local as localStorage } from 'utils/storage';
import values from 'utils/data/slider_values.json';

import './searchStyleOptions.scss';

const SEARCH_SECTION = 'modals.main.settings.sections.search';

// 与 Search.jsx 保持一致的常量
const SEARCH_SIZE_DEFAULT = 100;
const SEARCH_SIZE_MIN = 50;
const SEARCH_SIZE_MAX = 300;
const SEARCH_LENGTH_MIN = 200;
const SEARCH_LENGTH_MAX_FALLBACK = 800;

// 动态计算最大长度（与 Search.jsx 保持一致）
const getMaxSearchLength = (searchScale = 1) => {
  if (typeof window === 'undefined') {
    return SEARCH_LENGTH_MAX_FALLBACK;
  }
  const viewportWidth =
    window.innerWidth || document.documentElement?.clientWidth || SEARCH_LENGTH_MAX_FALLBACK;
  const safeScale = Number.isFinite(searchScale) && searchScale > 0 ? searchScale : 1;
  return Math.max(SEARCH_LENGTH_MIN, Math.floor(viewportWidth / safeScale));
};

// 搜索栏预设样式 - 每个预设都有独特的视觉风格
// 包含：基础样式、动画效果、边框效果、文字效果、选中指示器样式
const SEARCH_PRESETS = [
  {
    id: 'default',
    nameKey: `${SEARCH_SECTION}.style.presets.default`,
    descriptionKey: `${SEARCH_SECTION}.style.presets.default_desc`,
    name: '默认',
    opacity: 70,
    blur: 40,
    radius: 100,
    description: '经典毛玻璃风格',
    // 扩展样式属性
    accentColor: '#0A59F7',
    borderStyle: 'glass', // glass, solid, gradient, glow
    animation: 'float', // float, bounce, pulse, shake, none
    textEffect: 'normal', // normal, glow, shadow, gradient
    indicatorStyle: 'underline', // underline, dot, highlight, pill
  },
  {
    id: 'geometric',
    nameKey: `${SEARCH_SECTION}.style.presets.geometric`,
    descriptionKey: `${SEARCH_SECTION}.style.presets.geometric_desc`,
    name: '几何',
    opacity: 88,
    blur: 15,
    radius: 8,
    description: '硬朗直角 · 科技感',
    accentColor: '#00D4AA',
    borderStyle: 'solid',
    animation: 'none',
    textEffect: 'sharp',
    indicatorStyle: 'line',
  },
  {
    id: 'aurora',
    nameKey: `${SEARCH_SECTION}.style.presets.aurora`,
    descriptionKey: `${SEARCH_SECTION}.style.presets.aurora_desc`,
    name: '极光',
    opacity: 45,
    blur: 50,
    radius: 100,
    description: '梦幻流光 · 渐变动效',
    accentColor: '#A855F7',
    borderStyle: 'gradient',
    animation: 'aurora',
    textEffect: 'gradient',
    indicatorStyle: 'glow',
  },
  {
    id: 'neon',
    nameKey: `${SEARCH_SECTION}.style.presets.neon`,
    descriptionKey: `${SEARCH_SECTION}.style.presets.neon_desc`,
    name: '霓虹',
    opacity: 25,
    blur: 30,
    radius: 100,
    description: '赛博朋克 · 发光边框',
    accentColor: '#FF00FF',
    borderStyle: 'glow',
    animation: 'pulse',
    textEffect: 'glow',
    indicatorStyle: 'neon',
  },
  {
    id: 'candy',
    nameKey: `${SEARCH_SECTION}.style.presets.candy`,
    descriptionKey: `${SEARCH_SECTION}.style.presets.candy_desc`,
    name: '糖果',
    opacity: 80,
    blur: 45,
    radius: 100,
    description: '甜美可爱 · 弹跳动画',
    accentColor: '#FF6B9D',
    borderStyle: 'soft',
    animation: 'bounce',
    textEffect: 'playful',
    indicatorStyle: 'bubble',
  },
  {
    id: 'minimal',
    nameKey: `${SEARCH_SECTION}.style.presets.minimal`,
    descriptionKey: `${SEARCH_SECTION}.style.presets.minimal_desc`,
    name: '极简',
    opacity: 98,
    blur: 5,
    radius: 6,
    description: '纯净简约 · 细线边框',
    accentColor: '#333333',
    borderStyle: 'thin',
    animation: 'subtle',
    textEffect: 'clean',
    indicatorStyle: 'minimal',
  },
  {
    id: 'endfield',
    nameKey: `${SEARCH_SECTION}.style.presets.endfield`,
    descriptionKey: `${SEARCH_SECTION}.style.presets.endfield_desc`,
    name: '终末地',
    opacity: 96,
    blur: 14,
    radius: 0,
    description: '工业纸感 · 锐利切角 · 单点暖橙',
    accentColor: '#f26419',
    borderStyle: 'chamfer',
    animation: 'none',
    textEffect: 'mono',
    indicatorStyle: 'chamfer',
  },
];

const SearchStyleOptions = memo(() => {
  const [activePreset, setActivePreset] = useState(() => {
    return localStorage.get('searchStylePreset', 'default');
  });
  const [showSizeOptions, setShowSizeOptions] = useState(false);

  // 计算搜索栏缩放比例和最大长度
  const getSearchScale = useCallback(() => {
    const storedSize = Number(localStorage.get('searchSize'));
    const safeSize =
      Number.isFinite(storedSize) && storedSize > 0 ? storedSize : SEARCH_SIZE_DEFAULT;
    return Math.max(SEARCH_SIZE_MIN, Math.min(SEARCH_SIZE_MAX, safeSize)) / 100;
  }, []);

  const [searchLengthMax, setSearchLengthMax] = useState(() => getMaxSearchLength(getSearchScale()));

  // 监听窗口大小变化和搜索栏大小变化，更新最大长度
  useEffect(() => {
    const updateMaxLength = () => {
      setSearchLengthMax(getMaxSearchLength(getSearchScale()));
    };

    window.addEventListener('resize', updateMaxLength);

    const handleRefresh = (category) => {
      if (category === 'search') {
        updateMaxLength();
      }
    };
    EventBus.on('refresh', handleRefresh);

    return () => {
      window.removeEventListener('resize', updateMaxLength);
      EventBus.off('refresh', handleRefresh);
    };
  }, [getSearchScale]);

  // 应用预设样式
  const applyPreset = useCallback((preset) => {
    // 保存基础样式
    localStorage.set('searchStylePreset', preset.id);
    localStorage.set('searchOpacity', String(preset.opacity));
    localStorage.set('searchBlur', String(preset.blur));
    localStorage.set('searchRadius', String(preset.radius));
    // 保存扩展样式属性
    localStorage.set('searchAccentColor', preset.accentColor || '#0A59F7');
    localStorage.set('searchBorderStyle', preset.borderStyle || 'glass');
    localStorage.set('searchAnimation', preset.animation || 'float');
    localStorage.set('searchTextEffect', preset.textEffect || 'normal');
    localStorage.set('searchIndicatorStyle', preset.indicatorStyle || 'underline');
    setActivePreset(preset.id);
    EventBus.emitBuffered('refresh', 'searchStyle');
  }, []);

  // 用户调节滑块时只改变参数值，预设的视觉风格（动画、边框、图标等）仍然保留
  // 不再自动切换到自定义模式

  return (
    <div className="search-style-options-wrapper">
      {/* 预设样式选择 */}
      <div className="search-style-section">
        <div className="search-style-section-title">
          {variables.getMessage(`${SEARCH_SECTION}.style.presets_title`) || '外观预设'}
        </div>
        <div className="search-presets-grid">
          {SEARCH_PRESETS.map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className={`search-preset-card ${isActive ? 'active' : ''}`}
                onClick={() => applyPreset(preset)}
              >
                <div className={`search-preset-preview preset-${preset.id}`}>
                  <div className="preset-search-mock" />
                </div>
                <div className="search-preset-info">
                  <span className="search-preset-name">
                    {variables.getMessage(preset.nameKey) || preset.name}
                  </span>
                  <span className="search-preset-desc">{variables.getMessage(preset.descriptionKey) || preset.description}</span>
                </div>
                {isActive && (
                  <div className="search-preset-check">
                    <MdCheck />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 透明度、模糊和圆角调节 - 使用紧凑型滑块 */}
      <div className="search-style-sliders-container">
        <Slider
          title={variables.getMessage(`${SEARCH_SECTION}.style.opacity`) || '透明度'}
          name="searchOpacity"
          min="0"
          max="100"
          step="5"
          default="70"
          display="%"
          marks={values.background}
          category="searchStyle"
          liveUpdate={true}
          autoHideSettings={true}
          compact={true}
        />
        <Slider
          title={variables.getMessage(`${SEARCH_SECTION}.style.blur`) || '模糊效果'}
          name="searchBlur"
          min="0"
          max="100"
          step="5"
          default="40"
          display="px"
          marks={values.background}
          category="searchStyle"
          liveUpdate={true}
          autoHideSettings={true}
          compact={true}
        />
        <Slider
          title={variables.getMessage(`${SEARCH_SECTION}.style.radius`) || '圆润程度'}
          name="searchRadius"
          min="0"
          max="100"
          step="5"
          default="100"
          display="%"
          marks={values.background}
          category="searchStyle"
          liveUpdate={true}
          autoHideSettings={true}
          compact={true}
        />
      </div>

      {/* 可折叠的大小调节区域 */}
      <div className="search-style-section search-size-section">
        <button
          type="button"
          className="search-size-toggle"
          onClick={() => setShowSizeOptions(!showSizeOptions)}
        >
          <div className="search-size-toggle-content">
            <span className="search-size-toggle-title">
              {variables.getMessage(`${SEARCH_SECTION}.style.size_section`) || '尺寸调节'}
            </span>
            <span className="search-size-toggle-hint">
              {variables.getMessage(`${SEARCH_SECTION}.style.size_hint`) || '调整搜索栏的高度和长度'}
            </span>
          </div>
          <div className={`search-size-toggle-icon ${showSizeOptions ? 'expanded' : ''}`}>
            {showSizeOptions ? <MdExpandLess /> : <MdExpandMore />}
          </div>
        </button>

        <div className={`search-size-sliders ${showSizeOptions ? 'expanded' : ''}`}>
          <Slider
            title={variables.getMessage(`${SEARCH_SECTION}.style.height`) || '高度'}
            name="searchHeight"
            min="24"
            max="80"
            step="2"
            default="52"
            display="px"
            marks={values.background}
            category="search"
            liveUpdate={true}
            autoHideSettings={true}
            compact={true}
          />
          <Slider
            title={variables.getMessage(`${SEARCH_SECTION}.style.width`) || '长度'}
            name="searchLength"
            min="200"
            max={String(searchLengthMax)}
            step="10"
            default="400"
            display="px"
            marks={values.background}
            category="search"
            liveUpdate={true}
            autoHideSettings={true}
            compact={true}
          />
        </div>
      </div>
    </div>
  );
});

SearchStyleOptions.displayName = 'SearchStyleOptions';

export { SearchStyleOptions as default, SearchStyleOptions };
