import variables from 'config/variables';

/**
 * It loads the settings from localStorage and applies them to the page.
 * @param hotreload - boolean
 */
export function loadSettings(hotreload) {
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

  if (hotreload === true) {
    // remove old custom stuff and add new
    const custom = ['customcss', 'customfont'];
    custom.forEach((element) => {
      try {
        document.head.removeChild(document.getElementById(element));
      } catch {
        // Disregard exception if custom stuff doesn't exist
      }
    });
  }

  if (localStorage.getItem('animations') === 'false') {
    document.body.classList.add('no-animations');
  } else {
    document.body.classList.remove('no-animations');
  }

  // technically, this is text SHADOW, and not BORDER
  // however it's a mess and we'll just leave it at this for now
  const textBorder = localStorage.getItem('textBorder');

  // remove actual default shadow
  if (textBorder === 'none') {
    document.getElementById('center').classList.add('no-textBorder');
  } else {
    document.getElementById('center').classList.remove('no-textBorder');
  }

  const css = localStorage.getItem('customcss');
  if (css) {
    document.head.insertAdjacentHTML('beforeend', '<style id="customcss">' + css + '</style>');
  }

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

  const allowedEnglishFonts = [
    'system',
    'Lexend Deca',
    'Montserrat',
    'Arial',
    'Helvetica',
    'Georgia',
    'Times New Roman',
  ];
  const allowedChineseFonts = [
    'system',
    'KaiTi',
    'STKaiti',
    'SimSun',
    'Microsoft YaHei',
    'PingFang SC',
    'Noto Serif SC',
  ];
  const rawEnglish = localStorage.getItem('fontEnglish') || 'system';
  const rawChinese = localStorage.getItem('fontChinese') || 'system';
  const safeEnglish = allowedEnglishFonts.includes(rawEnglish) ? rawEnglish : 'system';
  const safeChinese = allowedChineseFonts.includes(rawChinese) ? rawChinese : 'system';
  if (safeEnglish !== rawEnglish) {
    localStorage.setItem('fontEnglish', safeEnglish);
  }
  if (safeChinese !== rawChinese) {
    localStorage.setItem('fontChinese', safeChinese);
  }
  let fontWeight = localStorage.getItem('fontweight') || 400;
  const lightUnsupportedChineseFonts = new Set(['KaiTi']);
  if (lightUnsupportedChineseFonts.has(safeChinese) && String(fontWeight) === '300') {
    fontWeight = 400;
    localStorage.setItem('fontweight', '400');
  }
  const fontStyle = localStorage.getItem('fontItalic') === 'true' ? 'italic' : 'normal';
  const webFonts = ['Lexend Deca', 'Montserrat'];
  const latinRange =
    'U+0000-00FF, U+0100-024F, U+0259, U+1E00-1EFF, U+2000-206F, U+2070-209F, ' +
    'U+20A0-20CF, U+2113, U+2122, U+2190-21FF, U+2C60-2C7F, U+A720-A7FF, ' +
    'U+FEFF, U+FFFD';
  const systemEnglishFonts = [
    'SF Pro Text',
    'SF Pro Display',
    'Segoe UI',
    'Helvetica Neue',
    'Arial',
    'Noto Sans',
    'Roboto',
    'Ubuntu',
    'Cantarell',
    'Fira Sans',
    'Droid Sans',
  ];
  const systemChineseFonts = [
    'PingFang SC',
    'Hiragino Sans GB',
    'Microsoft YaHei',
    'SimSun',
    'STHeiti',
    'Heiti SC',
    'WenQuanYi Micro Hei',
    'Noto Sans CJK SC',
    'Noto Sans SC',
    'Source Han Sans SC',
    'Noto Serif SC',
  ];
  const genericFamilies = new Set([
    'serif',
    'sans-serif',
    'monospace',
    'cursive',
    'fantasy',
    'system-ui',
    'ui-serif',
    'ui-sans-serif',
    'ui-monospace',
    'ui-rounded',
    'emoji',
    'math',
    'fangsong',
  ]);
  const uniqueFonts = (list) => [...new Set(list.filter(Boolean))];
  const formatFamily = (name) =>
    genericFamilies.has(name) ? name : `'${name.replace(/'/g, "\\'")}'`;
  const buildLocalSource = (list) =>
    uniqueFonts(list).map((name) => `local('${name.replace(/'/g, "\\'")}')`).join(', ');
  const fontWeights = [300, 400, 700];
  const weightSuffixes = {
    300: ['Light', 'Thin', 'ExtraLight', 'UltraLight', 'W3'],
    400: ['Regular', 'Book', 'Normal', 'Roman', 'W4'],
    700: ['SemiBold', 'Semibold', 'DemiBold', 'Medium', 'Bold', 'Black', 'W6', 'W7', 'W8'],
  };
  const expandWeightedNames = (names, weight) => {
    const suffixes = weightSuffixes[weight] || [];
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
    fontWeights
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
      ? systemEnglishFonts
      : [safeEnglish, ...systemEnglishFonts];
  const chineseCandidates =
    safeChinese === 'system'
      ? systemChineseFonts
      : [safeChinese, ...systemChineseFonts];
  const useEnglishAlias = !webFonts.includes(safeEnglish);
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

  document.head.insertAdjacentHTML(
    'beforeend',
    `
      <style id='customfont'>
        * {
          font-family: ${formatFamily(englishFamily)}, ${chineseStack}, ${fallbackStack} !important;
          font-weight: ${fontWeight} !important;
          font-style: ${fontStyle} !important;
        }
        ${useEnglishAlias ? buildWeightedFaces('YitabEnglish', englishCandidates, latinRange) : ''}
      </style>
    `,
  );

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

  document.documentElement.style.setProperty('--screen-scale', `${screenScale / 100}`);
  document.documentElement.style.setProperty('--settings-scale', `${settingsScale / 100}`);

  // everything below this shouldn't run on a hot reload event
  if (hotreload === true) {
    return;
  }
}
