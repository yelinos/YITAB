export const ALLOWED_ENGLISH_FONTS = [
  'system',
  'Lexend Deca',
  'Montserrat',
  'Arial',
  'Helvetica',
  'Georgia',
  'Times New Roman',
];

export const ALLOWED_CHINESE_FONTS = [
  'system',
  'KaiTi',
  'STKaiti',
  'SimSun',
  'Microsoft YaHei',
  'PingFang SC',
  'Noto Serif SC',
];

export const WEB_FONTS = ['Lexend Deca', 'Montserrat'];

export const LATIN_RANGE =
  'U+0000-00FF, U+0100-024F, U+0259, U+1E00-1EFF, U+2000-206F, U+2070-209F, ' +
  'U+20A0-20CF, U+2113, U+2122, U+2190-21FF, U+2C60-2C7F, U+A720-A7FF, ' +
  'U+FEFF, U+FFFD';

export const SYSTEM_ENGLISH_FONTS = [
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

export const SYSTEM_CHINESE_FONTS = [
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

export const GENERIC_FAMILIES = new Set([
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

export const FONT_WEIGHTS = [300, 400, 700];

export const WEIGHT_SUFFIXES = {
  300: ['Light', 'Thin', 'ExtraLight', 'UltraLight', 'W3'],
  400: ['Regular', 'Book', 'Normal', 'Roman', 'W4'],
  700: ['SemiBold', 'Semibold', 'DemiBold', 'Medium', 'Bold', 'Black', 'W6', 'W7', 'W8'],
};

export const LIGHT_UNSUPPORTED_CHINESE_FONTS = new Set(['KaiTi']);

