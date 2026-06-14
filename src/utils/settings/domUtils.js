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

export const requestIdle = (callback, { timeout = 1500 } = {}) => {
  if (typeof window === 'undefined') return null;
  if (typeof window.requestIdleCallback === 'function') {
    return window.requestIdleCallback(callback, { timeout });
  }
  const id = window.setTimeout(() => callback({ didTimeout: true, timeRemaining: () => 0 }), 0);
  return { __fallback: true, id };
};

export const cancelIdle = (handle) => {
  if (!handle || typeof window === 'undefined') return;
  if (handle.__fallback) {
    window.clearTimeout(handle.id);
    return;
  }
  if (typeof window.cancelIdleCallback === 'function') {
    window.cancelIdleCallback(handle);
  }
};

export const setVarIfChanged = (el, name, value) => {
  if (!el) return;
  if (el.style.getPropertyValue(name) === value) {
    return;
  }
  el.style.setProperty(name, value);
};

export const upsertStyleTag = (id, cssText) => {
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

export const scheduleTimeout = (callback, delay = 0) => {
  if (typeof window === 'undefined') return null;
  const id = window.setTimeout(callback, delay);
  return { __fallback: true, id };
};

export const uniqueFonts = (list) => [...new Set(list.filter(Boolean))];
export const formatFamily = (name) =>
  GENERIC_FAMILIES.has(name) ? name : `'${name.replace(/'/g, "\\'")}'`;

export const buildLocalSource = (list) =>
  uniqueFonts(list)
    .map((name) => `local('${name.replace(/'/g, "\\'")}')`)
    .join(', ');

export const expandWeightedNames = (names, weight) => {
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

export const buildWeightedSource = (names, weight) =>
  buildLocalSource(expandWeightedNames(names, weight));

export const buildWeightedFaces = (family, names, unicodeRange) =>
  FONT_WEIGHTS.map(
    (weight) => `@font-face {
      font-family: '${family}';
      src: ${buildWeightedSource(names, weight)};
      font-display: swap;
      unicode-range: ${unicodeRange};
      font-weight: ${weight};
    }`,
  ).join('\n');

export const buildFontCss = ({
  englishFamily,
  chineseStack,
  fontWeight,
  fontStyle,
  useEnglishAlias,
  englishCandidates,
}) => {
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

  return `
    :root {
      font-weight: ${fontWeight} !important;
      font-style: ${fontStyle} !important;
    }
    * {
      font-family: ${formatFamily(englishFamily)}, ${chineseStack}, ${fallbackStack} !important;
    }
    ${useEnglishAlias ? buildWeightedFaces('YitabEnglish', englishCandidates, LATIN_RANGE) : ''}
  `;
};

export const computeFontCandidates = (safeEnglish, safeChinese) => {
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

  return {
    englishCandidates,
    chineseCandidates,
    useEnglishAlias,
    englishFamily,
    chineseStack,
  };
};

export const safeFontSettings = (settingsStorage) => {
  const rawEnglish = settingsStorage.get('fontEnglish') || 'system';
  const rawChinese = settingsStorage.get('fontChinese') || 'system';
  const safeEnglish = ALLOWED_ENGLISH_FONTS.includes(rawEnglish) ? rawEnglish : 'system';
  const safeChinese = ALLOWED_CHINESE_FONTS.includes(rawChinese) ? rawChinese : 'system';
  if (safeEnglish !== rawEnglish) {
    settingsStorage.set('fontEnglish', safeEnglish);
  }
  if (safeChinese !== rawChinese) {
    settingsStorage.set('fontChinese', safeChinese);
  }

  let fontWeight = settingsStorage.get('fontweight') || 400;
  if (LIGHT_UNSUPPORTED_CHINESE_FONTS.has(safeChinese) && String(fontWeight) === '300') {
    fontWeight = 400;
    settingsStorage.set('fontweight', '400');
  }
  const fontStyle = settingsStorage.get('fontItalic') === 'true' ? 'italic' : 'normal';

  return {
    safeEnglish,
    safeChinese,
    fontWeight,
    fontStyle,
  };
};

const variablesProxy = variables;
export const getDocumentTitle = () => variablesProxy.getMessage('tabname');
