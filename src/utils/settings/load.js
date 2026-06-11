import variables from 'config/variables';
import {
  ALLOWED_CHINESE_FONTS,
  ALLOWED_ENGLISH_FONTS,
  FONT_WEIGHTS,
  GENERIC_FAMILIES,
  LATIN_RANGE,
  LIGHT_UNSUPPORTED_CHINESE_FONTS,
  SYSTEM_CHINESE_FONTS,
  SYSTEM_ENGLISH_FONTS,
  WEB_FONTS,
  WEIGHT_SUFFIXES,
} from './fontConstants';

const requestIdle = (callback, { timeout = 1500 } = {}) => {
  if (typeof window === 'undefined') return null;
  if (typeof window.requestIdleCallback === 'function') {
    return window.requestIdleCallback(callback, { timeout });
  }
  const id = window.setTimeout(() => callback({ didTimeout: true, timeRemaining: () => 0 }), 0);
  return { __fallback: true, id };
};

const cancelIdle = (handle) => {
  if (!handle || typeof window === 'undefined') return;
  if (handle.__fallback) {
    window.clearTimeout(handle.id);
    return;
  }
  if (typeof window.cancelIdleCallback === 'function') {
    window.cancelIdleCallback(handle);
  }
};

const setVarIfChanged = (el, name, value) => {
  if (!el) return;
  if (el.style.getPropertyValue(name) === value) {
    return;
  }
  el.style.setProperty(name, value);
};

const upsertStyleTag = (id, cssText) => {
  if (typeof document === 'undefined') {
    return;
  }
  const trimmed = typeof cssText === 'string' ? cssText.trim() : '';
  const existing = document.getElementById(id);

  if (!trimmed) {
    existing?.remove();
    return;
  }

  const el = existing || document.createElement('style');
  if (!existing) {
    el.id = id;
    document.head.appendChild(el);
  }
  if (el.textContent !== trimmed) {
    el.textContent = trimmed;
  }
};

const scheduleTimeout = (callback, delay = 0) => {
  if (typeof window === 'undefined') return null;
  const id = window.setTimeout(callback, delay);
  return { __fallback: true, id };
};

// 动画设置相关的 localStorage key，批量读取减少逐次 getItem 调用。
const ANIM_KEYS = [
  'animations', 'animationSpeed', 'animationStyle',
  'animSearchHover', 'animSearchHoverStyle', 'animSearchHoverSpeed',
  'animSearchRipple', 'animSearchRippleStyle', 'animSearchRippleSpeed',
  'animSearchBounce', 'animSearchBounceStyle', 'animSearchBounceSpeed',
  'animSearchClear', 'animSearchClearStyle', 'animSearchClearSpeed',
  'animSearchUploadFade', 'animSearchUploadFadeStyle', 'animSearchUploadFadeSpeed',
  'animSearchUploadPulse', 'animSearchUploadPulseSpeed',
  'animSearchUploadSpin', 'animSearchUploadSpinSpeed',
  'animSearchUploadPreviewEnter', 'animSearchUploadPreviewEnterSpeed',
  'animSearchUploadPreviewImage', 'animSearchUploadPreviewImageSpeed',
  'animSearchUploadPreviewOverlay', 'animSearchUploadPreviewOverlaySpeed',
  'animSearchUploadPreviewShine', 'animSearchUploadPreviewShineSpeed',
  'animSearchDropdownStyle', 'animSearchEngineDropdown', 'animSearchEngineDropdownSpeed',
  'animSearchToolbarDropdown', 'animSearchToolbarDropdownSpeed',
  'animPresetFloatIdle', 'animPresetFloatIdleSpeed',
  'animPresetDefaultTypeSelect', 'animPresetDefaultTypeSelectSpeed',
  'animPresetDefaultTypeGlow', 'animPresetDefaultTypeGlowSpeed',
  'animPresetDefaultIndicator', 'animPresetDefaultIndicatorSpeed',
  'animTooltip', 'animTooltipStyle', 'animTooltipSpeed',
  'animBackgroundFilterTransition', 'animBackgroundFilterTransitionSpeed',
];

const readAnimCache = () => {
  const cache = Object.create(null);
  for (let i = 0; i < ANIM_KEYS.length; i++) {
    cache[ANIM_KEYS[i]] = localStorage.getItem(ANIM_KEYS[i]);
  }
  return cache;
};

let pendingNonCriticalHandle = null;
let pendingFontHandle = null;
let lastAnimationVars = Object.create(null);
let lastQuickFontSig = null;

export function applyBootSettings() {
  if (typeof document === 'undefined') {
    return;
  }

  const storedTheme = localStorage.getItem('theme');
  const prefersDark = Boolean(
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  const isDark = storedTheme === 'dark' || (storedTheme === 'auto' && prefersDark);

  const applyThemeClasses = (el) => {
    if (!el) return;
    el.classList.toggle('dark', isDark);
    el.classList.toggle('light', !isDark);
  };

  applyThemeClasses(document.documentElement);
  applyThemeClasses(document.body);

  if (document.body) {
    if (localStorage.getItem('animations') === 'false') {
      document.body.classList.add('no-animations');
    } else {
      document.body.classList.remove('no-animations');
    }
  }

  const clampScale = (value, min, max, fallback) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, numeric));
  };
  const SCREEN_SCALE_MIN = 50;
  const SCREEN_SCALE_MAX = 200;
  const SETTINGS_SCALE_MIN = 80;
  const SETTINGS_SCALE_MAX = 130;
  const rawScreenScale = localStorage.getItem('screenScale');
  const rawSettingsScale = localStorage.getItem('settingsScale');
  const screenScale = clampScale(rawScreenScale ?? 100, SCREEN_SCALE_MIN, SCREEN_SCALE_MAX, 100);
  const settingsScale = clampScale(
    rawSettingsScale ?? 100,
    SETTINGS_SCALE_MIN,
    SETTINGS_SCALE_MAX,
    100,
  );

  setVarIfChanged(document.documentElement, '--screen-scale', `${screenScale / 100}`);
  setVarIfChanged(document.documentElement, '--settings-scale', `${settingsScale / 100}`);
}

export function applyAnimationSettings() {
  if (typeof document === 'undefined') {
    return;
  }

  // 批量读取所有动画相关 key，避免后续逐次 localStorage.getItem 调用。
  const anim = readAnimCache();

  if (anim.animations === 'false') {
    document.body.classList.add('no-animations');
  } else {
    document.body.classList.remove('no-animations');
  }

  const root = document.documentElement;
  const setVar = (name, value) => {
    const next = String(value);
    if (lastAnimationVars[name] === next) {
      return;
    }
    lastAnimationVars[name] = next;
    root.style.setProperty(name, next);
  };
  const removeVar = (name) => {
    if (!(name in lastAnimationVars) && root.style.getPropertyValue(name) === '') {
      return;
    }
    delete lastAnimationVars[name];
    root.style.removeProperty(name);
  };
  const getBool = (key, fallback = true) => {
    const raw = anim[key];
    if (raw === null) return fallback;
    return raw === 'true';
  };
  const getString = (key, fallback) => {
    const raw = anim[key];
    return raw === null ? fallback : raw;
  };
  const getNumber = (key, fallback, min = 0.1, max = 5) => {
    const raw = Number(anim[key]);
    if (!Number.isFinite(raw)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, raw));
  };

  const globalEnabled = anim.animations !== 'false';
  const globalSpeed = getNumber('animationSpeed', 1, 0.5, 2);

  // Ensure global speed is saved correctly if malformed
  if (anim.animationSpeed !== String(globalSpeed)) {
    localStorage.setItem('animationSpeed', String(globalSpeed));
  }
  setVar('--anim-speed-scale', String(globalSpeed));

  // Helper to calculate duration based on global and local speed
  const calculateDuration = (seconds, localSpeedKey) => {
    const localSpeed = getNumber(localSpeedKey + 'Speed', 1, 0.1, 10);
    // Duration is inversely proportional to speed
    // Speed 2x = 0.5x duration
    const totalSpeed = globalSpeed * localSpeed;
    // Avoid division by zero
    const safeSpeed = totalSpeed <= 0 ? 0.001 : totalSpeed;
    return `${(seconds / safeSpeed).toFixed(3)}s`;
  };

  const motionStyle = getString('animationStyle', 'default');
  const motionProfiles = {
    spring: {
      interaction: 'cubic-bezier(0.2, 0.0, 0.2, 1.0)',
      entrance: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      ambient: 'ease-in-out',
      linear: 'linear',
    },
    smooth: {
      interaction: 'cubic-bezier(0.4, 0.0, 0.2, 1.0)',
      entrance: 'ease-out',
      ambient: 'ease-in-out',
      linear: 'linear',
    },
    snappy: {
      interaction: 'cubic-bezier(0.4, 0.0, 0.1, 1.0)',
      entrance: 'cubic-bezier(0.2, 0.0, 0.2, 1.0)',
      ambient: 'ease-in-out',
      linear: 'linear',
    },
    linear: {
      interaction: 'linear',
      entrance: 'linear',
      ambient: 'linear',
      linear: 'linear',
    },
  };

  if (motionStyle === 'default') {
    ['--anim-ease-interaction', '--anim-ease-entrance', '--anim-ease-ambient', '--anim-ease-linear']
      .forEach(removeVar);
  } else {
    const profile = motionProfiles[motionStyle] || motionProfiles.spring;
    setVar('--anim-ease-interaction', profile.interaction);
    setVar('--anim-ease-entrance', profile.entrance);
    setVar('--anim-ease-ambient', profile.ambient);
    setVar('--anim-ease-linear', profile.linear);
  }

  // --- Animation Functions ---

  // Sets a simple animation (keyframe name only)
  const applySimpleAnim = (key, cssVarName, keyframeName, defaultDuration) => {
    const enabled = globalEnabled && getBool(key, true);
    const duration = calculateDuration(defaultDuration, key);

    setVar(cssVarName + '-name', enabled ? keyframeName : 'none');
    setVar(cssVarName + '-duration', duration);
  };

  // Sets an animation with style variants
  const applyStyledAnim = (key, cssVarName, styleKey, stylesMap, defaultStyle, defaultDuration) => {
    const enabled = globalEnabled && getBool(key, true);
    const selectedStyle = getString(styleKey, defaultStyle);
    const keyframeName = stylesMap[selectedStyle] || stylesMap[defaultStyle] || 'none';
    const duration = calculateDuration(defaultDuration, key);

    setVar(cssVarName + '-name', enabled ? keyframeName : 'none');
    setVar(cssVarName + '-duration', duration);
  };

  // --- Configuration ---

  // 1. Search Interactions
  const hoverStyles = { tilt: 'searchHover', pulse: 'searchHoverPulse', spin: 'searchHoverSpin' };
  applyStyledAnim('animSearchHover', '--anim-search-hover', 'animSearchHoverStyle', hoverStyles, 'tilt', 0.8);

  const rippleStyles = { ripple: 'searchRipple', flash: 'searchRippleFlash', ring: 'searchRippleRing' };
  applyStyledAnim('animSearchRipple', '--anim-search-ripple', 'animSearchRippleStyle', rippleStyles, 'ripple', 0.4);

  const bounceStyles = { bounce: 'searchBounce', squeeze: 'searchBounceSqueeze', twist: 'searchBounceTwist' };
  applyStyledAnim('animSearchBounce', '--anim-search-bounce', 'animSearchBounceStyle', bounceStyles, 'bounce', 0.4);

  const clearStyles = { smash: 'clearSmash', shrink: 'clearShrink', fade: 'clearFade' };
  applyStyledAnim('animSearchClear', '--anim-search-clear', 'animSearchClearStyle', clearStyles, 'smash', 0.4);

  // 2. Search Upload
  const uploadFadeStyles = { pop: 'harmonyFadeIn', slide: 'harmonyFadeInSlide', scale: 'harmonyFadeInScale' };
  applyStyledAnim('animSearchUploadFade', '--anim-search-upload-fade', 'animSearchUploadFadeStyle', uploadFadeStyles, 'pop', 0.5);

  applySimpleAnim('animSearchUploadPulse', '--anim-search-upload-pulse', 'harmonyPulse', 1.2);
  applySimpleAnim('animSearchUploadSpin', '--anim-search-upload-spin', 'harmonySpin', 1.0);
  applySimpleAnim('animSearchUploadPreviewEnter', '--anim-search-upload-preview-enter', 'harmonyPreviewEnter', 0.5);
  // Note: preview enter bottom shares the same duration/key usually, but we treat it as part of the same group for now
  const previewEnterDuration = calculateDuration(0.5, 'animSearchUploadPreviewEnter');
  setVar('--anim-search-upload-preview-enter-bottom-name', (globalEnabled && getBool('animSearchUploadPreviewEnter', true)) ? 'harmonyPreviewEnterBottom' : 'none');
  setVar('--anim-search-upload-preview-enter-bottom-duration', previewEnterDuration);

  applySimpleAnim('animSearchUploadPreviewImage', '--anim-search-upload-preview-image', 'harmonyImagePulse', 1.5);
  applySimpleAnim('animSearchUploadPreviewOverlay', '--anim-search-upload-preview-overlay', 'harmonyOverlayPulse', 1.5);
  applySimpleAnim('animSearchUploadPreviewShine', '--anim-search-upload-preview-shine', 'harmonyShineLoop', 1.8);

  // 3. Search Dropdowns
  const dropdownStyles = { pop: 'popIn', fade: 'dropdownFadeIn', slide: 'dropdownSlideIn' };
  const ddStyle = getString('animSearchDropdownStyle', 'auto');
  const ddTargetStyle = ddStyle === 'auto' ? null : (dropdownStyles[ddStyle] || 'popIn');

  // Engine Dropdown
  const engineDdName = ddTargetStyle || 'popIn';
  applySimpleAnim('animSearchEngineDropdown', '--anim-search-engine-dropdown', engineDdName, 0.3);

  // Toolbar Dropdown
  const toolbarDdName = ddTargetStyle || 'dropdownFadeIn';
  applySimpleAnim('animSearchToolbarDropdown', '--anim-search-toolbar-dropdown', toolbarDdName, 0.2);

  // 4. Preset base (shared) animations
  applySimpleAnim('animPresetFloatIdle', '--anim-preset-float', 'presetFloatIdle', 6.0);
  applySimpleAnim('animPresetDefaultTypeSelect', '--anim-default-type-select', 'defaultTypeSelect', 0.5);
  applySimpleAnim('animPresetDefaultTypeGlow', '--anim-default-type-glow', 'defaultTypeGlow', 2.0);
  applySimpleAnim('animPresetDefaultIndicator', '--anim-default-indicator-expand', 'defaultIndicatorExpand', 0.4);

  // 5. Tooltip
  const tooltipStyles = { float: 'floating', fade: 'tooltipFade', scale: 'tooltipScale' };
  applyStyledAnim('animTooltip', '--anim-tooltip', 'animTooltipStyle', tooltipStyles, 'float', 0.3);

  // 6. Background Transitions (Global)
  const filterTransitionsEnabled = globalEnabled && getBool('animBackgroundFilterTransition', true);
  setVar('--anim-bg-filter-duration', filterTransitionsEnabled ? calculateDuration(0.3, 'animBackgroundFilterTransition') : '0s');
}

/**
 * It loads the settings from localStorage and applies them to the page.
 * @param hotreload - boolean
 */
export function loadSettings(hotreload, options = {}) {
  const { defer = false } = options;
  const storedTheme = localStorage.getItem('theme');
  const prefersDark = Boolean(
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  const isDark = storedTheme === 'dark' || (storedTheme === 'auto' && prefersDark);

  const applyThemeClasses = (el) => {
    if (!el) return;
    el.classList.toggle('dark', isDark);
    el.classList.toggle('light', !isDark);
  };

  // Theme classes must exist on an ancestor of <body> for selectors like `.dark body { ... }`.
  applyThemeClasses(document.documentElement);
  applyThemeClasses(document.body);

  // Ensure dark-mode background brightness key exists so dark theme can be slightly dimmer
  // without mutating the light-mode value.
  const DEFAULT_DARK_BRIGHTNESS = 70;
  const rawDarkBrightness = localStorage.getItem('brightnessDark');

  const clampPercent = (value, fallback) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return fallback;
    }
    return Math.max(0, Math.min(100, numeric));
  };

  if (rawDarkBrightness == null) {
    localStorage.setItem('brightnessDark', String(DEFAULT_DARK_BRIGHTNESS));
  } else {
    // Migration: previous versions auto-derived dark brightness as `brightness - 10`.
    // If the stored dark value still matches that legacy default, update it to the new 70% baseline.
    const baseBrightness = clampPercent(localStorage.getItem('brightness') ?? 90, 90);
    const legacyDefaultDark = clampPercent(baseBrightness - 10, 80);
    const currentDark = clampPercent(rawDarkBrightness, DEFAULT_DARK_BRIGHTNESS);
    if (currentDark === legacyDefaultDark) {
      localStorage.setItem('brightnessDark', String(DEFAULT_DARK_BRIGHTNESS));
    }
  }

  document.title = variables.getMessage('tabname');
  if (localStorage.getItem('tabName')) {
    localStorage.removeItem('tabName');
  }

  const applyNonCriticalSettings = () => {
    // `applyAnimationSettings()` is relatively expensive; avoid running it for hot reloads
    // triggered by non-animation settings (theme/fonts/custom css).
    if (hotreload !== true) {
      applyAnimationSettings();
    }

    // technically, this is text SHADOW, and not BORDER
    const textBorder = localStorage.getItem('textBorder');
    const center = document.getElementById('center');
    if (center) {
      center.classList.toggle('no-textBorder', textBorder === 'none');
    }

    const css = localStorage.getItem('customcss');
    upsertStyleTag('customcss', css || '');

    // 字体处理快速预检：热重载时若字体设置未变，跳过整个字体迁移和 CSS 生成块。
    const quickFontSig = [
      localStorage.getItem('fontEnglish') || 'system',
      localStorage.getItem('fontChinese') || 'system',
      localStorage.getItem('fontweight') || '400',
      localStorage.getItem('fontItalic') || 'false',
    ].join('|');
    if (hotreload === true && lastQuickFontSig !== null && quickFontSig === lastQuickFontSig) {
      // 字体设置未变，跳过
    } else {
    lastQuickFontSig = quickFontSig;

    const legacyFont = localStorage.getItem('font');
    if (!localStorage.getItem('fontEnglish') && legacyFont) {
      localStorage.setItem('fontEnglish', legacyFont);
    }
    if (!localStorage.getItem('fontChinese')) {
      localStorage.setItem('fontChinese', 'system');
    }
    if (localStorage.getItem('font')) {
      localStorage.removeItem('font');
    }
    if (localStorage.getItem('fontGoogle')) {
      localStorage.removeItem('fontGoogle');
    }
    if (localStorage.getItem('fontstyle')) {
      const legacyStyle = localStorage.getItem('fontstyle');
      localStorage.setItem('fontItalic', legacyStyle === 'italic' || legacyStyle === 'oblique');
      localStorage.removeItem('fontstyle');
    }

    const rawEnglish = localStorage.getItem('fontEnglish') || 'system';
    const rawChinese = localStorage.getItem('fontChinese') || 'system';
    const safeEnglish = ALLOWED_ENGLISH_FONTS.includes(rawEnglish) ? rawEnglish : 'system';
    const safeChinese = ALLOWED_CHINESE_FONTS.includes(rawChinese) ? rawChinese : 'system';
    if (safeEnglish !== rawEnglish) {
      localStorage.setItem('fontEnglish', safeEnglish);
    }
    if (safeChinese !== rawChinese) {
      localStorage.setItem('fontChinese', safeChinese);
    }
    let fontWeight = localStorage.getItem('fontweight') || 400;
    if (LIGHT_UNSUPPORTED_CHINESE_FONTS.has(safeChinese) && String(fontWeight) === '300') {
      fontWeight = 400;
      localStorage.setItem('fontweight', '400');
    }
    const fontStyle = localStorage.getItem('fontItalic') === 'true' ? 'italic' : 'normal';
    const uniqueFonts = (list) => [...new Set(list.filter(Boolean))];
    const formatFamily = (name) =>
      GENERIC_FAMILIES.has(name) ? name : `'${name.replace(/'/g, "\\'")}'`;
    const buildLocalSource = (list) =>
      uniqueFonts(list).map((name) => `local('${name.replace(/'/g, "\\'")}')`).join(', ');
    const expandWeightedNames = (names, weight) => {
      const suffixes = WEIGHT_SUFFIXES[weight] || [];
      const expanded = [];
      names.forEach((base) => {
        suffixes.forEach((suffix) => {
          expanded.push(`${base} ${suffix}`);
          expanded.push(`${base}-${suffix}`);
        });
        expanded.push(base);
      });
      return uniqueFonts(expanded);
    };
    const buildWeightedSource = (names, weight) =>
      buildLocalSource(expandWeightedNames(names, weight));
    const buildWeightedFaces = (family, names, unicodeRange) =>
      FONT_WEIGHTS
        .map(
          (weight) => `@font-face {
            font-family: '${family}';
            src: ${buildWeightedSource(names, weight)};
            font-display: swap;
            unicode-range: ${unicodeRange};
            font-weight: ${weight};
          }`,
        )
        .join('\n');

    const englishCandidates =
      safeEnglish === 'system'
        ? SYSTEM_ENGLISH_FONTS
        : [safeEnglish, ...SYSTEM_ENGLISH_FONTS];
    const chineseCandidates =
      safeChinese === 'system'
        ? SYSTEM_CHINESE_FONTS
        : [safeChinese, ...SYSTEM_CHINESE_FONTS];
    const useEnglishAlias = !WEB_FONTS.includes(safeEnglish);
    const englishFamily = useEnglishAlias ? 'YitabEnglish' : safeEnglish;
    const chineseStack = uniqueFonts(chineseCandidates).map(formatFamily).join(', ');
    const fallbackStack = [
      'system-ui',
      '-apple-system',
      'BlinkMacSystemFont',
      'Segoe UI',
      'Helvetica Neue',
      'Arial',
      'PingFang SC',
      'Hiragino Sans GB',
      'Microsoft YaHei',
      'SimSun',
      'Noto Sans CJK SC',
      'Noto Sans SC',
      'Noto Serif SC',
      'sans-serif',
    ]
      .map(formatFamily)
      .join(', ');

    const signature = JSON.stringify({
      englishFamily,
      chineseStack,
      fontWeight,
      fontStyle,
      useEnglishAlias,
    });

    const existingFontTag = document.getElementById('customfont');
    if (existingFontTag && existingFontTag.textContent && existingFontTag.getAttribute('data-font-sig') === signature) {
      return;
    }

    if (pendingFontHandle) {
      cancelIdle(pendingFontHandle);
      pendingFontHandle = null;
    }

    // Font CSS generation can be expensive; schedule it when the browser is idle so it doesn't
    // interfere with interaction responsiveness in the settings UI.
    pendingFontHandle = requestIdle(() => {
      pendingFontHandle = null;
      // font-weight 和 font-style 是可继承属性，只需在 :root 上设置即可。
      // font-family 需要用 * 覆盖（MUI 等组件库会在元素上显式设置 font-family）。
      // 将 font-weight/font-style 从 * 移到 :root 可减少浏览器对每个元素的样式计算量。
      const customFontCss = `
        :root {
          font-weight: ${fontWeight} !important;
          font-style: ${fontStyle} !important;
        }
        * {
          font-family: ${formatFamily(englishFamily)}, ${chineseStack}, ${fallbackStack} !important;
        }
        ${useEnglishAlias ? buildWeightedFaces('YitabEnglish', englishCandidates, LATIN_RANGE) : ''}
      `;
      upsertStyleTag('customfont', customFontCss);
      const tag = document.getElementById('customfont');
      if (tag) {
        tag.setAttribute('data-font-sig', signature);
      }
    }, { timeout: 2500 });
    } // end else (font changed)
  };

  const shouldDefer = defer === true;
  if (pendingNonCriticalHandle) {
    cancelIdle(pendingNonCriticalHandle);
    pendingNonCriticalHandle = null;
  }

  const runNonCritical = () => {
    pendingNonCriticalHandle = null;
    applyNonCriticalSettings();
  };

  const handle = shouldDefer
    ? (hotreload === true
      ? scheduleTimeout(runNonCritical, 0)
      : requestIdle(runNonCritical, { timeout: 2000 }))
    : null;

  pendingNonCriticalHandle = handle;

  if (!shouldDefer) {
    runNonCritical();
  }

  const clampScale = (value, min, max, fallback) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, numeric));
  };
  const SCREEN_SCALE_MIN = 50;
  const SCREEN_SCALE_MAX = 200;
  const SETTINGS_SCALE_MIN = 80;
  const SETTINGS_SCALE_MAX = 130;
  const rawScreenScale = localStorage.getItem('screenScale');
  const rawSettingsScale = localStorage.getItem('settingsScale');
  const screenScale = clampScale(rawScreenScale ?? 100, SCREEN_SCALE_MIN, SCREEN_SCALE_MAX, 100);
  const settingsScale = clampScale(
    rawSettingsScale ?? 100,
    SETTINGS_SCALE_MIN,
    SETTINGS_SCALE_MAX,
    100,
  );

  if (String(screenScale) !== rawScreenScale) {
    localStorage.setItem('screenScale', screenScale);
  }
  if (String(settingsScale) !== rawSettingsScale) {
    localStorage.setItem('settingsScale', settingsScale);
  }

  setVarIfChanged(document.documentElement, '--screen-scale', `${screenScale / 100}`);
  setVarIfChanged(document.documentElement, '--settings-scale', `${settingsScale / 100}`);

  return handle;
}
