import variables from 'config/variables';
import {
  upsertStyleTag,
  requestIdle,
  cancelIdle,
  scheduleTimeout,
  buildFontCss,
  computeFontCandidates,
  safeFontSettings,
} from './domUtils';
import { applyAnimationSettings } from './animations';
import { runAllMigrations } from './migrations';
import { settingsStorage } from './settingsStorage';
import { normalizeScaleSettings, parseBool } from './normalize';

let pendingNonCriticalHandle = null;
let pendingFontHandle = null;
let lastQuickFontSig = null;

const getDocumentTitle = () => variables.getMessage('tabname');

const buildFontSignature = (params) =>
  JSON.stringify({
    englishFamily: params.englishFamily,
    chineseStack: params.chineseStack,
    fontWeight: params.fontWeight,
    fontStyle: params.fontStyle,
    useEnglishAlias: params.useEnglishAlias,
  });

const applyFontSettings = (hotreload) => {
  const quickFontSig = [
    settingsStorage.get('fontEnglish') || 'system',
    settingsStorage.get('fontChinese') || 'system',
    settingsStorage.get('fontweight') || '400',
    settingsStorage.get('fontItalic') || 'false',
  ].join('|');

  if (hotreload === true && lastQuickFontSig !== null && quickFontSig === lastQuickFontSig) {
    return;
  }
  lastQuickFontSig = quickFontSig;

  const { safeEnglish, safeChinese, fontWeight, fontStyle } = safeFontSettings(settingsStorage);
  const {
    englishCandidates,
    useEnglishAlias,
    englishFamily,
    chineseStack,
  } = computeFontCandidates(safeEnglish, safeChinese);

  const signature = buildFontSignature({
    englishFamily,
    chineseStack,
    fontWeight,
    fontStyle,
    useEnglishAlias,
  });

  const existingFontTag = document.getElementById('customfont');
  if (existingFontTag?.textContent && existingFontTag.getAttribute('data-font-sig') === signature) {
    return;
  }

  if (pendingFontHandle) {
    cancelIdle(pendingFontHandle);
    pendingFontHandle = null;
  }

  pendingFontHandle = requestIdle(() => {
    pendingFontHandle = null;
    const customFontCss = buildFontCss({
      englishFamily,
      chineseStack,
      fontWeight,
      fontStyle,
      useEnglishAlias,
      englishCandidates,
    });
    upsertStyleTag('customfont', customFontCss);
    const tag = document.getElementById('customfont');
    if (tag) {
      tag.setAttribute('data-font-sig', signature);
    }
  }, { timeout: 2500 });
};

const applyCustomCss = () => {
  const css = settingsStorage.get('customcss');
  upsertStyleTag('customcss', css || '');
};

const applyTextBorder = () => {
  const textBorder = settingsStorage.get('textBorder');
  const center = document.getElementById('center');
  if (center) {
    center.classList.toggle('no-textBorder', textBorder === 'none');
  }
};

const applyScale = () => {
  const { screenScale, settingsScale } = normalizeScaleSettings(settingsStorage);
  document.documentElement.style.setProperty('--screen-scale', `${screenScale / 100}`);
  document.documentElement.style.setProperty('--settings-scale', `${settingsScale / 100}`);
};

const applyTheme = () => {
  const storedTheme = settingsStorage.get('theme');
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
};

const applyAnimationToggle = () => {
  if (!document.body) return;
  if (settingsStorage.get('animations') === 'false') {
    document.body.classList.add('no-animations');
  } else {
    document.body.classList.remove('no-animations');
  }
};

export function applyNonCriticalSettings(hotreload = false) {
  if (typeof document === 'undefined') {
    return;
  }

  applyTheme();
  applyAnimationToggle();

  if (hotreload !== true) {
    applyAnimationSettings();
  }

  applyTextBorder();
  applyCustomCss();
  applyFontSettings(hotreload);
  applyScale();
}

const runMigrationsAndTitle = () => {
  runAllMigrations(settingsStorage);
  document.title = getDocumentTitle();
};

export function loadSettings(hotreload, options = {}) {
  const { defer = false } = options;

  applyTheme();
  applyAnimationToggle();
  normalizeScaleSettings(settingsStorage);

  runMigrationsAndTitle();

  const shouldDefer = defer === true;
  if (pendingNonCriticalHandle) {
    cancelIdle(pendingNonCriticalHandle);
    pendingNonCriticalHandle = null;
  }

  const runNonCritical = () => {
    pendingNonCriticalHandle = null;
    applyNonCriticalSettings(hotreload);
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

  return handle;
}
